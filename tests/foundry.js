() => {
  const check = (c, m) => { if (!c) throw Error(m); };
  let n = performance.now(); const draw = renderer.render; renderer.render = () => {}; const st = (k, ms = 16.7) => { for (let i = 0; i < k; i++) { n += ms; energy = 100; frame(n); } };
  const F = foundry, X = F.plot.x, Z = F.plot.z; sanctuary = t + 1e6; third = false; tool = 0; keys = {}; hours = 11;
  const put = (a, b, h = .05) => { x = X + a; z = Z + b; y = F.plot.h + h; vy = 0; travelX = travelZ = 0; keys = {}; st(4); }, here = () => [x - X, z - Z, y - F.plot.h];
  // Walk toward a point on the plan and say where that ended.
  const go = (a, b, most = 700) => { for (let i = 0; i < most; i++) { const [p, q] = here(); if (hypot(a - p, b - q) < .22) break; yaw = Math.atan2(-(a - p), -(b - q)); keys = { KeyW: true }; st(1); } keys = {}; st(10); return here(); };
  put(0, 12); F.raise(); st(3); check(F.built, "never built"); check(abs(ground(X, Z) - F.plot.h) < .02, "ground is not level");
  let p = go(0, 5); check(abs(p[0]) < .4 && abs(p[1] - 5) < .4, "cannot walk in at the gate " + p.map(v => v.toFixed(2))); check(F.within > .3 && F.on, "not counted as indoors");
  p = go(6, 8, 300); put(6, 12); p = go(6, 7, 160); check(p[1] > 9.4, "walked through the front wall " + p.map(v => v.toFixed(2)));
  // Up the stair, along the gallery, into the office, and down again.
  put(13.3, 4.6); go(13.3, 6.2); p = go(6.8, 6.2); check(p[2] > 3.4, "stair does not climb " + p.map(v => v.toFixed(2))); p = go(6.8, 7.9); p = go(-8, 7.9, 1200); check(p[2] > 3.4 && p[0] < -7.5, "gallery " + p.map(v => v.toFixed(2))); p = go(-10.2, 7.9); p = go(-10.4, 6.2); check(p[2] > 3.4 && p[1] < 6.6, "office " + p.map(v => v.toFixed(2)));
  put(0, 7.9, 3.6); p = go(0, 5.6, 120); check(p[2] > 3.4 && p[1] > 6.8, "no rail on the gallery " + p.map(v => v.toFixed(2)));
  put(12.6, -1); p = go(16, -.6, 300); check(p[0] > 15, "boiler room door " + p.map(v => v.toFixed(2))); put(-10.5, 1.6); p = go(-10.5, -4, 200); check(p[1] > -1.4 || p[1] > .3, "walked into the furnace " + p.map(v => v.toFixed(2)));
  // The engine drives everything; shutting the steam off stops it.
  put(1, 3.5); st(120, 33); check(F.speed > .9, "engine slow"); const a = F.mv.fly.rotation.x, b0 = F.mv.shaft.rotation.x; st(30, 33); check(F.mv.fly.rotation.x < a - 1 && F.mv.shaft.rotation.x < b0 - 1, "nothing turns"); let up = 0; for (let i = 0; i < 90; i++) { st(1, 33); up = max(up, F.mv.lift[0]); } check(up > .9, "hammer never lifts");
  F.throttle = 0; st(400, 33); check(F.speed < .02, "steam off, still turning"); F.throttle = 1;
  // A full pour: ladle leaves the furnace, reaches the mould and returns.
  F.cycle = 0; let far = -99, high = 0; for (let i = 0; i < 1220; i++) { st(1, 33); far = max(far, F.mv.ladle.position.x); high = max(high, F.mv.ladle.position.y); check([F.mv.ladle.position.x, F.mv.beam.rotation.x, F.mv.rod.position.y].every(Number.isFinite), "machine broke"); } check(far > -7.3 && high > 1.8, "ladle never travelled"); check(F.crew.length >= 9 && F.crew.filter(w => w.body.visible).length >= 7, "no crew");
  put(11.4, -.6); st(2); 
  check(/throttle|engine|steam/i.test(F.hint()) || F.hint() === "", "throttle hint");
  put(3, 3.0 + .3); put(2.2, 2.9); check(/blade/i.test(F.hint()), "no whetstone " + F.hint()); st(120, 33); F.use(); check(F.keen, "blade not sharpened");
  // A window stars, then falls, and stays down.
  F.glass.updateWorldMatrix(true, false); const from = new Vec(X + 4, F.plot.h + 3, Z + 6), dir = new Vec(0, 0, 1), hit = () => { const r = new T.Raycaster(from, dir, 0, 8), q = r.intersectObject(F.glass)[0]; return q && Object.assign(q, { kind: "glass", normal: new Vec(0, 0, -1) }); }; const h1 = hit(); check(h1, "no glass in the window"); check(!panes.strike(h1, { speed: 400, id: "rifle" }, dir), "one bullet brings it all down"); check(panes.strike(hit(), { speed: 400, id: "rifle" }, dir), "second shot does nothing"); check(!hit(), "broken glass still in the frame");
  renderer.render = draw;
}
