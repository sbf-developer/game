// One shared stereo noise field, filtered into independent environmental layers.
// All event envelopes run on the audio clock, independent of render speed.
function createSoundscape(ctx) {
  const out = ctx.createGain(),
    limiter = ctx.createDynamicsCompressor();
  const bed = ctx.createGain(), fx = ctx.createGain();
  bed.connect(out); fx.connect(out);
  function balance() { bed.gain.setTargetAtTime(prefs.nature / 80, ctx.currentTime, .05); fx.gain.setTargetAtTime(prefs.effects / 100, ctx.currentTime, .05); }
  balance();
  out.gain.value = 0;
  out.connect(limiter).connect(ctx.destination);
  const noise = ctx.createBuffer(2, ctx.sampleRate * 5, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = noise.getChannelData(channel);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  function source(frequency, filterType = "bandpass") {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter();
    src.buffer = noise;
    src.loop = true;
    filter.type = filterType;
    filter.frequency.value = frequency;
    filter.Q.value = 0.74;
    src.connect(filter);
    return { src, filter };
  }
  function layer(freq, type) {
    const { src, filter } = source(freq, type),
      level = ctx.createGain();
    level.gain.value = 0;
    const stereo = ctx.createStereoPanner();
    filter.connect(level).connect(stereo).connect(bed);
    src.start(0, Math.random() * 4);
    return (gain, hz = freq, pan = 0) => {
      stereo.pan.setTargetAtTime(pan, ctx.currentTime, 0.25);
      level.gain.setTargetAtTime(gain, ctx.currentTime, 0.32);
      filter.frequency.setTargetAtTime(hz, ctx.currentTime, 0.4);
    };
  }
  const wind = layer(290, "lowpass"),
    surf = layer(820),
    rustle = layer(2900),
    rain = layer(4800),
    deep = layer(128, "lowpass");
  function event(hz, end, volume, length, delay = 0, pan = 0, noisy = false) {
    const begin = ctx.currentTime + delay,
      finish = begin + length;
    const env = ctx.createGain(),
      stereo = ctx.createStereoPanner();
    const { src, filter } = noisy
      ? source(hz)
      : { src: ctx.createOscillator() };
    const voice = filter || src;
    voice.frequency.setValueAtTime(hz, begin);
    voice.frequency.exponentialRampToValueAtTime(end, finish);
    stereo.pan.value = max(-1, min(1, pan));
    env.gain.setValueAtTime(0, begin);
    env.gain.linearRampToValueAtTime(volume, begin + min(0.035, length * 0.14));
    env.gain.exponentialRampToValueAtTime(0.00001, finish);
    voice.connect(env).connect(stereo).connect(fx);
    src.start(begin, noisy ? Math.random() * 4 : 0);
    src.stop(finish + 0.02);
  }
  let nextCall = 0,
    nextStep = 0,
    nextEmber = 0,
    side = 1,
    lastUpdate = -1,
    wasWet = false,
    previousGlide = false,
    previousVy = 0;
  // Sample the nearby coastline at low frequency, including narrow streams.
  let coastAt = -1,
    coastDistance = 24,
    coastX = 0,
    coastZ = 0;
  function locateShore(now) {
    if (now < coastAt) return;
    coastAt = now + 0.34;
    coastDistance = 24;
    coastX = coastZ = 0;
    if (ground(x, z) <= 0) {
      coastDistance = 0;
      return;
    }
    for (let r = 3; r <= 21; r += 3) {
      let hits = 0;
      for (let i = 0; i < 12; i++) {
        const a = (tau * i) / 12;
        if (ground(x + r * cos(a), z + r * sin(a)) < 0) {
          coastX += cos(a);
          coastZ += sin(a);
          hits++;
        }
      }
      if (hits) {
        coastDistance = r;
        coastX /= hits;
        coastZ /= hits;
        return;
      }
    }
  }
  function mixWorld() {
    const now = ctx.currentTime;
    if (now - lastUpdate < 0.055) return;
    lastUpdate = now;
    const home = realm === "home",
      room = home && (inside || shelter || weather.cabin || (passageDeck && !passageDeck.top)),
      wet = home && !room && cam.position.y < 0;
    const open = home && !room && !wet,
      air = glide || falling;
    if (open) locateShore(now);
    const pace = hypot(forwardPace, sidePace),
      shore = open ? max(0, 1 - hypot(coastDistance, y) / 24) : 0;
    const gust = 0.5 + 0.5 * sin(now * 0.83 + sin(now * 0.32));
    const flightSpeed = air ? min(1, (glide ? airspeed : abs(vy)) / 26) : 0;
    wind(
      open
        ? 0.065 +
            0.044 * windPower.value +
            0.058 * gust +
            flightSpeed * (wyrm.riding ? 0.1 : 0.35)
        : realm === "city"
          ? 0.09
          : 0.014,
      230 + 100 * gust + flightSpeed * 540,
    );
    surf(
      shore * (0.046 + 0.052 * (0.5 + 0.5 * sin(1.43 * now + sin(now * 0.46)))),
      waterName() === "Willow River" ? 1450 : 630 + gust * 250,
      0.67 * (coastX * cos(yaw) - coastZ * sin(yaw)),
    );
    rustle(open && y < 18 && !swim && !air ? 0.009 + 0.013 * gust : 0);
    rain(open ? weather.rain * 0.069 : room ? weather.rain * 0.012 : 0);
    deep(wet ? 0.52 : home ? (room ? 0.103 : 0.028) : 0.22, wet ? 164 : 96);
    if (home && swim !== wasWet) event(1700, 260, 0.31, 0.68, 0, 0, true);
    if (home && glide !== previousGlide)
      event(2700, 340, 0.16, 0.54, 0, 0, true);
    if (home && !swim && !air && previousVy < -3 && vy === 0)
      event(190, 44, 0.39, 0.29, 0, 0, true);
    wasWet = home && swim;
    previousGlide = home && glide;
    previousVy = home ? vy : 0;
    if (
      home &&
      !inside &&
      !helm.active &&
      !air &&
      !climb &&
      !sailing &&
      (mounted ? abs(horseSpeed) > 1 : pace > 0.65) &&
      now > nextStep &&
      (swim || vy === 0)
    ) {
      side = -side;
      const wood =
          shelter || passageDeck ||
          shipFloor(x, z) > 0 ||
          wharf(x, z) > 0 ||
          benchTop(x, z) > 0,
        stone = y > 18;
      nextStep =
        now +
        (swim
          ? 0.63
          : mounted
            ? max(0.19, 0.42 - abs(horseSpeed) * 0.015)
            : max(
                0.23,
                min(
                  0.48,
                  PI / max(1, strideRate(hypot(forwardPace, sidePace))),
                ),
              ));
      if (swim) event(1100, 270, 0.135, 0.43, 0, side * 0.19, true);
      else if (mounted) {
        event(wood ? 410 : 730, 130, 0.135, 0.15, 0, side * 0.19, true);
        event(238, 55, 0.089, 0.11, 0, side * 0.15);
      } else {
        const load = min(1, pace / 7);
        foley.play(foley.ground(), { gain: 0.3 + 0.34 * load, rate: 0.94 + 0.12 * load, vary: 0.09 });
        if (weather.wet > 0.35) event(1900, 700, 0.03, 0.09, 0.01, side * 0.15, true);
      }
      if (mounted) event(340, 105, 0.17, 0.1, 0.092, -side * 0.19, true);
    }
    if (home && !wet && now > nextEmber) {
      nextEmber = now + 0.074 + Math.random() * 0.16;
      for (const { o } of fires) {
        const distance = hypot(o.x - x, o.z - z, o.y - y);
        if (distance < 10)
          event(
            1200 + Math.random() * 3100,
            380,
            0.21 / (1 + distance),
            0.14,
            0,
            ((o.x - x) * cos(yaw) - (o.z - z) * sin(yaw)) / (distance || 1),
            true,
          );
      }
    }
    if (open && coach.placed && coach.cart.visible && coach.speed>.1 && !coach.stop &&
        coach.phase >= (coach.nextClop ?? 0)) {
      const p = coach.draft.position,
        d = hypot(p.x - x, p.y - y, p.z - z);
      if (d < 18) {
        const pan = ((p.x - x) * cos(yaw) - (p.z - z) * sin(yaw)) / (d || 1);
        event(390, 104, 0.19 / (1 + 0.24 * d), 0.14, 0, pan, true);
        event(256, 91, 0.15 / (1 + 0.24 * d), 0.12, 0.097, pan, true);
        coach.nextClop = coach.phase + PI/4;
      }
    }
    if (now < nextCall) return;
    const pan = Math.random() * 1.6 - 0.8;
    nextCall = now + 2 + Math.random() * 4;
    if (wet || inside?.cave || inside?.mine) {
      event(640, 1230, 0.04, 0.16, 0, pan);
      event(910, 1580, 0.022, 0.21, 0.23, pan);
    } else if (!home) {
      const root = realm === "syntax" ? 330 : realm === "city" ? 110 : 55;
      event(root, root * 1.003, 0.022, 3, 0, pan);
      event(root * 1.5, root * 1.5, 0.012, 3.8, 0.12, -pan);
    } else if (open && y < 25 && !air && weather.rain < 0.5) {
      const night = sunLevel.value < 0.4,
        base = night ? 3730 : 1690 + Math.random() * 880;
      for (let i = 0; i < (night ? 6 : 3); i++)
        event(
          base * (i % 2 ? 1.19 : 1),
          base * (night ? 1.03 : i % 2 ? 0.76 : 1.55),
          night ? 0.007 : 0.014,
          night ? 0.067 : 0.18,
          i * (night ? 0.093 : 0.19),
          pan,
        );
    }
  }
  return {
    ctx,
    out,
    fx,
    balance,
    mixWorld,
    event,
    volume(value) {
      out.gain.setTargetAtTime(value, ctx.currentTime, 0.053);
    },
  };
}
let soundscape = null,
  soundLevel = 2;
const soundControl = document.getElementById("soundControl");
function setMix() {
  soundControl.textContent = "F8 · Sound " + ["off", "low", "on"][soundLevel];
  soundscape?.volume(
    active && !document.hidden ? ([0, 0.24, 0.63][soundLevel] * prefs.master) / 100 : 0,
  );
}
function enableSound() {
  if (!window.AudioContext || !soundLevel) return;
  try {
    soundscape ??= createSoundscape(new AudioContext());
    soundscape.ctx.resume().catch(() => {});
    setMix();
  } catch {
    soundControl.textContent = "Sound unavailable";
  }
}
soundControl.onclick = () => {
  soundLevel = (soundLevel + 2) % 3;
  setMix();
  if (active && soundLevel) enableSound();
};
document.addEventListener("visibilitychange", setMix);
