// One shared stereo noise field, filtered into independent environmental layers.
// All event envelopes run on the audio clock, independent of render speed.
function createSoundscape(ctx) {
  const out = ctx.createGain(),
    limiter = ctx.createDynamicsCompressor();
  const bed = ctx.createGain(), fx = ctx.createGain();
  bed.connect(out); fx.connect(out);
  function balance() { bed.gain.setTargetAtTime(prefs.nature / 80, ctx.currentTime, .05); fx.gain.setTargetAtTime(prefs.effects / 100, ctx.currentTime, .05); }
  balance();
  // Catch peaks only: no pumping, so quiet things stay quiet after a shot.
  limiter.threshold.value = -9; limiter.knee.value = 8; limiter.ratio.value = 7; limiter.attack.value = .002; limiter.release.value = .16;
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
  // Recorded beds fade in under the noise layers as soon as they are decoded.
  const recorded = {};
  function bed_(name) {
    let level, filter, stereo;
    return (gain, hz = 9000, pan = 0) => {
      const b = typeof foley !== "undefined" && foley.beds.get(name);
      if (!b) return false;
      if (!level) {
        const src = ctx.createBufferSource(); level = ctx.createGain(); filter = ctx.createBiquadFilter(); stereo = ctx.createStereoPanner();
        src.buffer = b; src.loop = true; filter.type = "lowpass"; level.gain.value = 0; src.connect(filter).connect(level).connect(stereo).connect(bed); src.start(0, Math.random() * b.duration); recorded[name] = level;
      }
      level.gain.setTargetAtTime(gain, ctx.currentTime, .4); filter.frequency.setTargetAtTime(hz, ctx.currentTime, .4); stereo.pan.setTargetAtTime(pan, ctx.currentTime, .3);
      return true;
    };
  }
  const windBed = bed_("wind"), seaBed = bed_("sea"), riverBed = bed_("river"), rainBed = bed_("rain"), birdBed = bed_("birds"), fireBed = bed_("fire");
  // Thunder: torn noise close by, a long low roll far off. Made once, played late.
  const claps = [];
  function clap(near_) {
    const r = ctx.sampleRate, len = near_ ? 5 : 7, b = ctx.createBuffer(1, len * r, r), a = b.getChannelData(0), hits = [];
    for (let i = 0; i < 16; i++) { const o = near_ ? 2.6 * Math.random() ** 2 : .1 + 4.6 * Math.random(); hits.push([o, (.35 + .65 * Math.random()) * Math.exp(-o * (near_ ? .8 : .28)), near_ ? 3.2 + 3 * Math.random() : 1.1 + 1.4 * Math.random(), .02 + (near_ ? .03 : .20) * Math.random()]); } if (near_) hits.push([0, 1.4, 5, .004]);
    const env = new Float32Array(Math.ceil(a.length / 64) + 1); for (let i = 0; i < env.length; i++) { const u = i * 64 / r; let e = 0; for (const [o, g, d, k] of hits) if (u > o) e += g * (1 - Math.exp(-(u - o) / k)) * Math.exp(-(u - o) * d); env[i] = e * min(1, (len - u) * 1.4); }
    let low = 0, deep_ = 0, top = 0; for (let i = 0; i < a.length; i++) { const w = Math.random() * 2 - 1; low += (w - low) * .10; deep_ += (low - deep_) * .03; const k = i >> 6, f = (i & 63) / 64; a[i] = (deep_ * 5 + low * (near_ ? .9 : .25) + (near_ && i < r * .35 ? w * .22 * Math.exp(-i / r * 13) : 0)) * (env[k] * (1 - f) + env[k + 1] * f); top = max(top, abs(a[i])); }
    for (let i = 0; i < a.length; i++) a[i] /= top || 1; return b;
  }
  function thunder(d, pan = 0) {
    const near_ = d < 420, b = claps[+near_] ??= clap(near_), src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner(), room = inside || shelter || weather.indoors > .5;
    src.buffer = b; src.playbackRate.value = .82 + .3 * Math.random(); f.type = "lowpass"; f.frequency.value = (room ? .28 : 1) * (150 + 3400 * Math.exp(-d / 330)); g.gain.value = (room ? .55 : 1) * .62 / (1 + d / 620); p.pan.value = max(-.8, min(.8, pan));
    src.connect(f).connect(g).connect(p).connect(bed); src.start(); src.onended = () => p.disconnect();
  }
  let flame = 0, flamePan = 0;
  const near = (kind, level, pan = 0) => { if (kind === "fire" && level > flame) { flame = level; flamePan = pan; } };
  const wind = layer(290, "lowpass"),
    surf = layer(820),
    rustle = layer(2900),
    rain = layer(4800),
    deep = layer(128, "lowpass");
  if (typeof foley !== "undefined") foley.load(ctx); else setTimeout(() => foley.load(ctx), 0);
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
    const windy = windBed(open ? min(.27, .012 + .0145 * weather.gale + .02 * gust * min(1, weather.gale / 5)) + flightSpeed * .30 + (y > 24 ? .04 : 0) : room ? .010 + .012 * min(1.5, windPower.value) : 0, open ? 480 + 60 * weather.gale + 350 * gust + flightSpeed * 1400 : 320);
    wind(
      windy ? flightSpeed * (wyrm.riding ? .05 : .16) :
      open
        ? 0.065 +
            0.008 * weather.gale +
            0.058 * gust +
            flightSpeed * (wyrm.riding ? 0.1 : 0.35)
        : realm === "city"
          ? 0.09
          : 0.014,
      230 + 100 * gust + flightSpeed * 540,
    );
    const river = waterName() === "Willow River" || waterName() === "Mirror Lake", side_ = 0.67 * (coastX * cos(yaw) - coastZ * sin(yaw));
    const watery = seaBed(river ? 0 : shore * shore * .15, 1200 + 3000 * shore, side_); riverBed(river ? shore * shore * .11 : 0, 1400 + 3200 * shore, side_);
    // Birds sing by day over grass and trees, not in rain, at height or over the sea.
    const song = open && !air && weather.rain < .1 && weather.thunder < .3 && weather.dust < .3 ? (1 - .6 * weather.cover) * sunLevel.value * max(0, 1 - max(0, y - 14) / 12) * (ground(x, z) > .6 ? 1 : .25) * (snowfall.value ? .15 : 1) : 0; birdBed(song * .075, 4200);
    flame *= .9; fireBed(.35 * min(.7, flame), 5000, flamePan);
    surf(
      watery ? 0 : shore * (0.046 + 0.052 * (0.5 + 0.5 * sin(1.43 * now + sin(now * 0.46)))),
      waterName() === "Willow River" ? 1450 : 630 + gust * 250,
      0.67 * (coastX * cos(yaw) - coastZ * sin(yaw)),
    );
    rustle(open && !swim && !air ? (y < 18 ? 0.0012 + 0.0007 * weather.gale * (.5 + gust) : 0) + .012 * weather.dust : 0, weather.dust > .3 ? 1900 : 2900);
    // Drizzle is a hush, rain a patter, a downpour a roar with weight under it.
    const heavy = weather.air.size, R = weather.rain, wetted = rainBed(open ? R * (.07 + .17 * heavy) : room ? R * (.03 + .05 * heavy) : 0, open ? 2600 + 5600 * heavy : 700 + 700 * heavy);
    const roar = R * max(0, heavy - .45) * 1.8; rain(wetted ? (open ? .040 : room ? .016 : 0) * roar : open ? R * 0.069 : room ? R * 0.012 : 0, wetted ? 620 : 4800);
    deep(wet ? 0.52 : home ? (room ? 0.016 : 0.006) : 0.22, wet ? 164 : 96);
    if (home && swim !== wasWet) foley.play(swim && previousVy < -6 ? "plunge" : "splash", { gain: swim ? .45 : .25 });
    if (home && glide !== previousGlide) foley.play("cloth", { gain: .9, rate: .7 });
    if (home && !swim && !air && previousVy < -3 && vy === 0)
      foley.step(foley.ground(), 1.6);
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
      if (swim) foley.play("splash", { gain: .14, rate: .8 });
      else if (mounted) {
        foley.play("hoof", { gain: .42, vary: .1, rate: wood ? 1.12 : .95 });
      } else {
        const load = min(1, pace / 7);
        foley.step(foley.ground(), load);
      }
      if (mounted) foley.play("hoof", { gain: .30, vary: .1, delay: .092 });
    }
    if (home && !wet && now > nextEmber) {
      nextEmber = now + .06;
      for (const { o } of fires) { const d = hypot(o.x - x, o.z - z, o.y - y); if (d < 14) near("fire", .55 * (1 - d / 14) ** 2, ((o.x - x) * cos(yaw) - (o.z - z) * sin(yaw)) / (d || 1) * .7); }
    }
    if (open && coach.placed && coach.cart.visible && coach.speed>.1 && !coach.stop &&
        coach.phase >= (coach.nextClop ?? 0)) {
      const p = coach.draft.position,
        d = hypot(p.x - x, p.y - y, p.z - z);
      if (d < 18) {
        foley.play("hoof", { at: p, gain: .5 }); foley.play("hoof", { at: p, gain: .4, delay: .1 });
        coach.nextClop = coach.phase + PI/4;
      }
    }
    if (now < nextCall) return;
    const pan = Math.random() * 1.6 - 0.8;
    nextCall = now + 2 + Math.random() * 4;
    // Other realms keep a low hum. The meadow has wind, leaves and water: no beeps.
    if (!home) {
      const root = realm === "syntax" ? 165 : realm === "city" ? 110 : 55;
      event(root, root * 1.003, 0.022, 3, 0, pan);
      event(root * 1.5, root * 1.5, 0.012, 3.8, 0.12, -pan);
    }
  }
  return {
    ctx,
    out,
    fx,
    balance,
    mixWorld,
    event,
    near,
    thunder,
    recorded,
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
