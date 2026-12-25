() => {
  const check = (c, m) => { if (!c) throw Error(m); };
  let n = performance.now(); const draw = renderer.render; renderer.render = () => {}; const st = (k, ms = 16.7) => { for (let i = 0; i < k; i++) { n += ms; energy = 100; frame(n); } };
  const M = mill, X = M.plot.x, Z = M.plot.z, B = M.plot.h; sanctuary = t + 1e6; third = false; tool = 0; keys = {}; hours = 11;
  const here = () => [x - X, z - Z, y - B], put = (a, b, h = .05) => { x = X + a; z = Z + b; y = B + h; vy = 0; travelX = travelZ = 0; keys = {}; stream(true); st(4); }, say_ = p => p.map(v => v.toFixed(2)).join();
  const go = (a, b, most = 500) => { for (let i = 0; i < most; i++) { const [p, q] = here(); if (hypot(a - p, b - q) < .2) break; yaw = Math.atan2(-(a - p), -(b - q)); keys = { KeyW: true }; st(1); } keys = {}; st(8); return here(); };
  put(5, 0); M.raise(); st(4); check(M.built && !annex.list.some(o => o.broken), "did not build"); let p = go(1.4, 0); check(p[0] < 1.8 && abs(p[1]) < .5, "cannot walk in " + say_(p)); check(M.within > .3 && M.on === "stepWood", "not indoors");
  // Up both flights and back to the floor.
  go(-.4, -3.2); go(-.3, -3.95); p = go(-6.0, -4.2); check(p[2] > 3.1, "first stair " + say_(p)); p = go(-6.0, -2.6); go(-3.2, -1.4); go(.7, -.8); go(.7, 3.2); go(-.3, 4.2); p = go(-6.0, 4.2); check(p[2] > 6.0, "second stair " + say_(p)); p = go(-6, 1.5); check(p[2] > 6.0 && p[1] < 2, "loft floor " + say_(p)); p = go(-3.2, 4.0, 140); check(p[2] > 6 && p[1] < 3.7, "no rail round the loft opening " + say_(p));
  // Walls, stones and the wheel stop you.
  put(5, -3.4); p = go(1, -3.4, 160); check(p[0] > 3.5, "through the gable " + say_(p)); put(-3, 6.2); p = go(-3, 2, 160); check(p[1] > 5.1, "through the side wall " + say_(p)); put(-7, 0, .15); p = go(-11, 0, 200); check(p[0] > -9.3, "into the gears " + say_(p));
  // The sluice stops the wheel with its weight behind it, and starts it again.
  put(2, 0, .15); st(60, 33); check(M.speed > .8, "wheel slow " + M.speed); const r0 = M.mv.wheel.rotation.x, u0 = M.mv.up.rotation.y; st(30, 33); check(M.mv.wheel.rotation.x > r0 + .3 && M.mv.up.rotation.y > u0 + .8, "nothing turns");
  put(-4, 5.75); check(/sluice/.test(M.hint()), "no sluice: " + M.hint()); M.use(); st(30, 33); check(M.speed > .5, "stops dead"); st(900, 33); check(M.speed < .02, "still turning " + M.speed); const s1 = M.mv.wheel.rotation.x; st(30, 33); check(abs(M.mv.wheel.rotation.x - s1) < .01, "creeps"); M.use(); st(500, 33); check(M.speed > .8, "never starts again");
  // Meal and paper.
  crowns = 20; bag.Herbs = 0; const f0 = bag.Provisions; put(-7.0, -1.7, .15); check(/Grind/.test(M.hint()), "no stones to use: " + M.hint()); M.use(); check(bag.Provisions === f0 + 2 && crowns === 18, "no meal"); check(!/Grind/.test(M.hint()), "grinds without end"); put(1.6, 1.0, .15); check(/ream/.test(M.hint()), "no paper: " + M.hint()); M.use(); check(crowns === 16, "paper is free");
  check(M.crew.length >= 4 && M.crew.every(w => w.body.visible), "no crew"); renderer.render = draw;
}
