// Window glass. A bullet stars it, a second shot, a blade, a fist or a cannon brings
// the window down, and it stays down.
const panes = (() => {
  const sheets = new Map(), V = (...a) => new Vec(...a);
  function add(mesh_) {
    const ix = mesh_.geometry.index, p = mesh_.geometry.attributes.position, up = Int32Array.from({ length: p.count }, (_, i) => i), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    for (let k = 0; k < ix.count; k += 3) { const a = root(ix.getX(k)); up[root(ix.getX(k + 1))] = a; up[root(ix.getX(k + 2))] = a; }
    const of = []; for (let k = 0; k < ix.count; k += 3) of.push(root(ix.getX(k))); mesh_.raycast = T.Mesh.prototype.raycast; sheets.set(mesh_, { of, hits: new Map(), down: new Set() }); return mesh_;
  }
  function strike(h, w, dir) {
    const s = sheets.get(h.object); if (!s || h.faceIndex === undefined) return false; const id = s.of[h.faceIndex]; if (s.down.has(id)) return true; const n = (s.hits.get(id) || 0) + (!w.speed || w.id === "cannon" ? 2 : 1); s.hits.set(id, n); if (n < 2) return false;
    s.down.add(id); const g = h.object.geometry, ix = g.index, p = g.attributes.position, a = V(), b = V(), c = V(), tris = []; s.of.forEach((q, k) => { if (q === id) tris.push(k); });
    for (const k of tris) { a.fromBufferAttribute(p, ix.getX(k * 3)); b.fromBufferAttribute(p, ix.getX(k * 3 + 1)); c.fromBufferAttribute(p, ix.getX(k * 3 + 2)); for (let j = 0; j < 3; j++) { let u = Math.random(), v = Math.random(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const q = a.clone().multiplyScalar(1 - u - v).addScaledVector(b, u).addScaledVector(c, v).applyMatrix4(h.object.matrixWorld), near_ = Math.exp(-q.distanceTo(h.point)); impacts.chip(q, dir.clone().multiplyScalar(.2 + near_).setY(-.1), 1, 0xd8eff6, { size: .05, speed: 1 + 4 * near_, bounce: .22, life: 14 }); } }
    for (const k of tris) for (let j = 0; j < 3; j++) ix.setX(k * 3 + j, 0); ix.needsUpdate = true; foley.play("glass", { at: h.point, gain: 1, rate: .85 }); foley.play("glass", { at: h.point, gain: .6, rate: 1.1, delay: .12 }); return true;
  }
  return { add, strike, sheets };
})();
