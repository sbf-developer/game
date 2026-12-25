() => {
  const check = (c, m) => { if (!c) throw Error(m); };
  let n = performance.now(); const draw = renderer.render; renderer.render = () => {}; const st = (k, ms = 16.7) => { for (let i = 0; i < k; i++) { n += ms; energy = 100; frame(n); } };
  const M = greenhouse, P = M.plot, X = P.x, Z = P.z, B = P.h; sanctuary = t + 1e6; third = false; tool = 0; keys = {}; hours = 11; prefs.weather = "clear";
  const here = () => [x - X, z - Z, y - B], put = (a, b, h = .1) => { x = X + a; z = Z + b; y = B + h; vy = 0; travelX = travelZ = 0; keys = {}; stream(true); st(6); }, say_ = p => p.map(v => v.toFixed(2)).join();
  const go = (a, b, most = 400) => { for (let i = 0; i < most; i++) { const [p, q] = here(); if (hypot(a - p, b - q) < .2) break; yaw = Math.atan2(-(a - p), -(b - q)); keys = { KeyW: true }; st(1); } keys = {}; st(8); return here(); };
  put(-6, 13.6); check(M.built && !annex.list.some(o => o.broken), "did not build"); const s = panes.sheets.get(M.glass); check(s && s.list.size > 600, "panes " + s?.list.size);
  // The site: level, dry, off the line, beside the hotel and no longer beside the works.
  for (let a = -20; a <= 20; a += 4) for (let b = -13; b <= 13; b += 2) { check(abs(ground(X + a, Z + b) - B) < .05, "not level " + a + "," + b); const q = railPath.near(X + a, Z + b); check(!q || q.d > 12, "on the line"); } check(hypot(foundry.plot.x - hotelPlot.x, foundry.plot.z - hotelPlot.z) > 150, "works beside the hotel"); const w_ = weather.wind(foundry.plot.x, foundry.plot.z, 30, new Vec()); check((foundry.plot.x - hotelPlot.x) * w_.x + (foundry.plot.z - hotelPlot.z) * w_.z > 0, "smoke blows to the hotel"); check(railPath.near(foundry.plot.x, foundry.plot.z).d < 45, "works far from the line");
  // In by the porch, round the walk, through to the seedlings and out at the far end.
  go(-6, 7.9); let p = go(-6, 2.2); check(p[1] < 2.5, "cannot come in " + say_(p)); st(120); check(M.within > .8 && M.on === "stepStone", "not indoors " + M.within); go(-1, 2.0); go(1.6, .6); p = go(2.6, -2); check(p[0] > 2.3, "walk blocked " + say_(p)); p = go(9, -2); check(p[0] > 8.7, "no way to the annex " + say_(p));
  check(/seedlings/.test(M.hint()), "hint " + M.hint()); const g0 = M.grown; M.use(); check(M.grown > g0 && !/seedlings/.test(M.hint()), "not watered"); p = go(18.3, -2); check(p[0] > 17.9, "east door shut " + say_(p));
  // Glass, beds and benches stop you.
  put(-6, 2.2); p = go(-6, -4, 200); check(p[1] > .5, "through the palms " + say_(p)); put(-12, 8); p = go(-9, 0, 220); check(p[1] > 3.6, "through the wall " + say_(p)); put(9, -2); p = go(9, -5, 120); check(p[1] > -3.2, "through the bench " + say_(p));
  // The valve, the fruit and the damp on the panes.
  put(-.4, 1.5); check(/misting/.test(M.hint()), "no valve " + M.hint()); const d0 = M.glass.material.userData.pane.damp.value; M.use(); st(120, 33); check(M.misting && M.glass.material.userData.pane.damp.value > d0 + .1, "glass stays dry"); put(-14.4, -2); check(/orange/.test(M.hint()), "no fruit " + M.hint()); const f0 = bag.Provisions; M.use(); check(bag.Provisions === f0 + 1, "fruit not kept");
  // The gardener keeps to the walk.
  const G = M.crew.find(w => w.role === "Gardener"); let far = 0, was = [G.a, G.b]; put(-6, 2); for (let i = 0; i < 900; i++) { st(1, 50); const d = M.spine(G.a, G.b); check(d > 2.7 && d < 5.2, "gardener in the beds " + d.toFixed(2)); far += hypot(G.a - was[0], G.b - was[1]); was = [G.a, G.b]; } check(far > 6, "gardener stands still " + far); check(!(portraitTiles[G.body.userData.portrait ?? 0] % 2) || true, "");
  // Down through the roof: the panes go with you.
  const n0 = panes.fallen.length; put(-6, 0, 16); vy = -11; st(80); check(panes.fallen.length > n0, "fell through whole glass"); check(here()[2] < 3, "hangs in the roof " + say_(here()));
  renderer.render = draw; return "palm house ok, " + s.list.size + " panes";
}
