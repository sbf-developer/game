// Ropes that can be cut. The modelling kit remembers where each line runs; a blade
// or a ball that crosses one parts it, and both ends fall, swing and come to rest.
const ropes = (() => {
  const V = (...a) => new Vec(...a), strands = [], N = 11, a_ = V(), b_ = V(), p_ = V(), q_ = V(), inv = new T.Matrix4(), g_ = V();
  // Closest points of two segments, as fractions along each.
  function meet(p1, q1, p2, q2) { const d1 = q1.clone().sub(p1), d2 = q2.clone().sub(p2), r = p1.clone().sub(p2), a = d1.dot(d1), e = d2.dot(d2), f = d2.dot(r), c = d1.dot(r), b = d1.dot(d2), k = a * e - b * b; let s = k > 1e-9 ? clamp((b * f - c * e) / k) : 0, u = clamp((b * s + f) / (e || 1)); s = clamp((b * u - c) / (a || 1)); u = clamp((b * s + f) / (e || 1)); return [s, u, p1.addScaledVector(d1, s).distanceTo(p2.clone().addScaledVector(d2, u))]; }
  const clamp = v => min(1, max(0, v));
  function find(from, to, tol) {
    let best = null; const mid = from.clone().lerp(to, .5), half = from.distanceTo(to) / 2; scene.traverseVisible(m => { const R = m.geometry?.userData.ropes; if (!R || m.userData.strand) return; const s = m.geometry.boundingSphere; if (s) { p_.copy(s.center).applyMatrix4(m.matrixWorld); if (p_.distanceTo(mid) > half + s.radius * m.matrixWorld.getMaxScaleOnAxis() + 1) return; } inv.copy(m.matrixWorld).invert(); a_.copy(from).applyMatrix4(inv); b_.copy(to).applyMatrix4(inv);
      for (const r of R) { if (r.cut) continue; for (let i = 0; i < r.path.length - 1; i++) { const [s, u, d] = meet(a_.clone(), b_.clone(), r.path[i], r.path[i + 1]); if (d < tol + r.r && (!best || s < best.s)) best = { s, m, r, i, u, p: r.path[i].clone().lerp(r.path[i + 1], u) }; } } }); return best;
  }
  function part(c) {
    const { m, r, i, p } = c; if (!m.userData.ropesOwn) { m.userData.ropesOwn = true; const g = m.geometry.clone(); g.userData = { ropes: m.geometry.userData.ropes.map(q => ({ ...q })) }; c.r = g.userData.ropes[m.geometry.userData.ropes.indexOf(r)]; m.geometry = g; } c.r.cut = true;
    const ix = m.geometry.index; for (let k = c.r.from; k < c.r.to; k++) ix.setX(k, 0); ix.needsUpdate = true; const world = p.clone().applyMatrix4(m.matrixWorld);
    loose(m, r, [...r.path.slice(0, i + 1), p], 0); loose(m, r, [p, ...r.path.slice(i + 1)].reverse(), 1); foley.play("cloth", { at: world, gain: .8, rate: 1.5 }); foley.play("creak", { at: world, gain: .5, rate: 1.4 }); impacts.chip(world, V(0, .4, 0), 7, 0xcbb487, { long: 5, size: .006, speed: 1.6, life: 3 }); strain(m, r); return world;
  }
  // One loose end: points on a string, held at the first.
  function loose(m, r, path, side) {
    let L = 0; const D = [0]; for (let k = 1; k < path.length; k++) D.push(L += path[k].distanceTo(path[k - 1])); if (L < .12) return; const pts = Array.from({ length: N }, (_, k) => { const w = L * k / (N - 1); let j = 1; while (j < D.length - 1 && D[j] < w) j++; return path[j - 1].clone().lerp(path[j], clamp((w - D[j - 1]) / (D[j] - D[j - 1] || 1))); });
    const K = new craft.Kit(), sides = 5; K.tube(pts.map(q => q.toArray()), r.r, craft.ROPE, r.col, { seg: N - 1, n: sides, cap: false }); const mesh = K.mesh(m.material); mesh.geometry.userData = {}; mesh.userData.strand = true; mesh.frustumCulled = false; mesh.raycast = () => {}; m.add(mesh); const pull = path[path.length - 1].clone().sub(path[0]).normalize();
    // It was under strain, so the end flies back before it drops.
    const o = pts.map((q, k) => q.clone().addScaledVector(pull, .10 * k / N).add(V(Math.random() - .5, 0, Math.random() - .5).multiplyScalar(.05 * k / N))); strands.push({ m, mesh, pts, old: o, len: L / (N - 1), r: r.r, sides, at: t, still: 0 }); if (strands.length > 40) strands.shift();
  }
  // Enough lines gone on one side, and the mast has nothing to lean against.
  function strain(m, r) { const g = gunnery.shipOf(m); if (!g || g.userData.dismasted || r.len < 2) return; const s = r.path[0].x + r.path.at(-1).x > .3 ? 1 : r.path[0].x + r.path.at(-1).x < -.3 ? -1 : 0, n = g.userData.lines ??= { 1: 0, 0: 0, [-1]: 0 }; n[s]++; const boat = g === vessel || visitors.some(q => q.group === g), need = boat ? 2 : 6; if (s && n[s] >= need) { g.updateMatrixWorld(true); gunnery.dismast(g, V(-s, 0, 0).applyQuaternion(g.getWorldQuaternion(new T.Quaternion()))); if (boat) g.userData.row = true; } else say(s ? "Rope cut · The mast leans on " + max(0, need - n[s]) + " more this side" : "Rope cut"); }
  const under = (u, v, h) => { let f = ground(u, v); if (typeof annex !== "undefined") for (const p of annex.list || []) { const q = p.surface?.(u, v, h + .3); if (q > f && q < h + .5) f = q; } const s = shipFloor(u, v); if (s > f && s < h + .6) f = s; const w = wharf(u, v); return max(f, w > 0 && w < h + .5 ? w : f, -.12); };
  function frame(dt) {
    if (!dt) return; const h = min(.03, dt), k2 = h * h; for (const s of strands) {
      if (s.still > 1.2 || !s.mesh.parent) continue; const gone = hypot(s.m.matrixWorld.elements[12] - x, s.m.matrixWorld.elements[14] - z) > 70; if (gone) continue; inv.copy(s.m.matrixWorld).invert(); g_.set(sin(t * 1.3 + s.at) * .7 * (windPower.value ?? 1), -9.8, cos(t * 1.7 + s.at) * .5).transformDirection(inv).multiplyScalar(9.8); let quick = 0;
      for (let i = 1; i < N; i++) { const p = s.pts[i], o = s.old[i]; q_.copy(p); p.addScaledVector(p_.copy(p).sub(o), .985).addScaledVector(g_, k2); o.copy(q_); quick = max(quick, p.distanceTo(o)); }
      for (let j = 0; j < 9; j++) for (let i = 1; i < N; i++) { const a = s.pts[i - 1], b = s.pts[i], d = p_.copy(b).sub(a), l = d.length() || 1e-6, f = (l - s.len) / l; if (i === 1) b.addScaledVector(d, -f); else { a.addScaledVector(d, f * .5); b.addScaledVector(d, -f * .5); } }
      for (let i = 1; i < N; i++) { q_.copy(s.pts[i]).applyMatrix4(s.m.matrixWorld); const f = under(q_.x, q_.z, q_.y) + s.r; if (q_.y < f) { q_.y = f; s.pts[i].copy(q_.applyMatrix4(inv)); s.old[i].lerp(s.pts[i], .6); } }
      const P = s.mesh.geometry.attributes.position, W = s.sides + 1; for (let i = 0; i < N; i++) { p_.copy(s.pts[min(N - 1, i + 1)]).sub(s.pts[max(0, i - 1)]).normalize(); a_.set(abs(p_.y) > .8 ? 1 : 0, abs(p_.y) > .8 ? 0 : 1, 0).cross(p_).normalize(); b_.copy(p_).cross(a_); for (let k = 0; k < W; k++) { const w = k / s.sides * tau; P.setXYZ(i * W + k, s.pts[i].x + (a_.x * cos(w) + b_.x * sin(w)) * s.r, s.pts[i].y + (a_.y * cos(w) + b_.y * sin(w)) * s.r, s.pts[i].z + (a_.z * cos(w) + b_.z * sin(w)) * s.r); } } P.needsUpdate = true; s.still = quick < .0015 && t - s.at > 3 || t - s.at > 25 ? s.still + dt : 0;
    }
  }
  // A shot takes the first line on its way. A blade sweeps an arc and takes up to two.
  function shot(path, reach = .035) { for (let i = 0; i < path.length - 1; i++) { const c = find(path[i], path[i + 1], reach); if (c) return part(c); } return null; }
  function slash(slot) { const w = impacts.meleeSpec(slot); if (!w || !["axe", "sword", "knife"].includes(w.id)) return false; const from = V(x, y + 1.5 - feel.drop, z), dir = cam.getWorldDirection(V()), to = from.clone().addScaledVector(dir, w.id === "knife" ? 1.6 : 2.2); let n = 0; while (n < 2) { const c = find(from, to, w.id === "knife" ? .10 : .17); if (!c) break; part(c); n++; } return n > 0; }
  return { frame, shot, slash, find, part, strands };
})();
