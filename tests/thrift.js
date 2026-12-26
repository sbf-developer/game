() => {
  // Distance drawings are lighter, close the same space, and never leak into the game's own models.
  const check = (c, m) => { if (!c) throw Error(m); };
  let n = performance.now(); const draw = renderer.render; renderer.render = () => {}; const st = k => { for (let i = 0; i < k; i++) { n += 16; energy = 100; frame(n); } };
  sanctuary = t + 1e6; keys = {}; day = 1; hours = 11; prefs.weather = "clear"; x = 172; z = 182; y = ground(x, z); third = false; stream(true); st(140); renderer.render = draw;
  const full = new Map(); const tri = on => { thrift.on = on; let k = 0; const r = renderer.render; renderer.render = function (...a) { const v = r.apply(this, a); k += renderer.info.render.triangles; return v; }; n += .01; frame(n); renderer.render = r; return k; };
  const a = tri(false); thrift.on = true; st(1); check(thrift.heavy.length > 10, "found nothing heavy"); for (const m of thrift.heavy) full.set(m, m.geometry); for (let i = 0; i < 20000; i++) { thrift.frame(); if (i % 400 === 0) { n += .01; frame(n); if (thrift.idle) break; } }
  const b = tri(true); check(b < a * .82, "saves too little " + b + " of " + a); for (const [m, g] of full) check(m.geometry === g, "the lighter model stayed on");
  // One reduced by hand: nothing sticks out of the original, and every corner is a real one.
  const m = thrift.heavy.find(m => !m.isInstancedMesh && m.geometry.index), e = { g: m.geometry, scale: 1, lods: [], count: 0 }; for (const _ of thrift.reduce(e, 2)); const o = e.lods[2]; if (o) { m.geometry.computeBoundingBox(); const box = m.geometry.boundingBox.clone().expandByScalar(.05), p = o.attributes.position, v = new Vec(); for (let i = 0; i < p.count; i++) check(box.containsPoint(v.fromBufferAttribute(p, i)), "a corner flew off"); check(o.index.count < m.geometry.index.count * .86, "not lighter"); let top = 0; for (let i = 0; i < o.index.count; i++) top = max(top, o.index.getX(i)); check(top < p.count, "points at nothing"); }
}
