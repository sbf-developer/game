() => {
  // Rain and snow fall outside only: a height map of what lies overhead stops them, and all motion stays on the card.
  const check = (c, m) => { if (!c) throw Error(m); }; let n = performance.now(); const draw = renderer.render, st = (k, ms = 33) => { renderer.render = () => {}; for (let i = 0; i < k; i++) { n += ms; energy = 100; frame(n); } renderer.render = draw; };
  const U = downfall.uniforms, buf = new Uint16Array(160 * 160 * 4), look = () => { downfall.lookDown(); renderer.readRenderTargetPixels(downfall.roof, 0, 0, 160, 160, buf); }, over = (u, v) => { const k = (floor((-(v - z) / 48 + .5) * 160) * 160 + floor(((u - x) / 48 + .5) * 160)) * 4, f = T.DataUtils.fromHalfFloat; return f(buf[k + 3]) < .5 ? 0 : f(buf[k]) + downfall.roofAt.z; };
  const go = (u, v) => { x = u; z = v; y = ground(u, v); vy = 0; keys = {}; stream(true); st(8); };
  sanctuary = 1e9; third = false; tool = 0; day = 1; hours = 12; while (qualityIndex < 2) quality.click(); prefs.weather = "downpour"; weather.set("downpour", true); go(176, 176); st(60);
  look(); let worst = 0; for (const [a, b] of [[0, 0], [5, 0], [0, -8], [-9, 7], [12, -15]]) worst = max(worst, over(x + a, z + b) - ground(x + a, z + b), ground(x + a, z + b) - over(x + a, z + b)); check(worst < .4, "height map is off by " + worst);
  check(shower.visible && downfall.landing.visible && downfall.veil.visible, "downpour shows nothing"); const full = shower.geometry.instanceCount; check(U.way.value.y < -7 && U.amount.value > .8, "drops are slow " + U.way.value.y);
  go(16, -4); look(); let roofed = 0; for (let a = -12; a <= 12; a += 1.5) for (let b = -12; b <= 12; b += 1.5) roofed += over(x + a, z + b) > ground(x + a, z + b) + 2.5; check(roofed > 20, "castle has no cover " + roofed);
  const u0 = shower.geometry.attributes.seed.version; st(5); check(shower.geometry.attributes.seed.version === u0, "drops are moved by hand");
  // After the rain the eaves go on dripping, then stop.
  prefs.weather = "clear"; weather.set("clear", true); st(40); check(U.drip.value > .05 && shower.visible && shower.geometry.instanceCount < 500, "no drips after rain"); weather.wet = 0; st(2); check(!shower.visible, "drips never end");
  // Snow
  day = 3; prefs.weather = "blizzard"; weather.set("blizzard", true); go(176, 176); st(150); check(U.snow.value > .9 && U.way.value.y > -3 && U.gale.value > 4, "no blizzard " + [U.snow.value, U.way.value.y, U.gale.value]); check(U.drip.value === 0, "frozen eaves drip");
  while (qualityIndex) quality.click(); st(3); check(shower.geometry.instanceCount < full * .6 && !downfall.landing.visible, "Economy is no lighter"); while (qualityIndex < 2) quality.click();
  n += 16; frame(n); const bad = renderer.info.programs?.filter(q => q.diagnostics && !q.diagnostics.runnable); check(!bad?.length, "shader fails");
}
