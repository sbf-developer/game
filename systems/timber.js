// Trees are cut where the edge lands: a wedge opens in the trunk, the crown
// shakes, and the last stroke sends the whole tree over away from the notch.
const timber = (() => {
  const V = (...a) => new Vec(...a), falling_ = [], notches = new Map(), stumpGeo = new Map();
  const slice = (g, a, b, names) => { const out = new T.BufferGeometry(); for (const n of names) { const s = g.attributes[n]; if (s) out.setAttribute(n, new T.BufferAttribute(s.array.slice(a * s.itemSize, b * s.itemSize), s.itemSize, s.normalized)); } return out; };
  function bodyOf(o) {
    const G = new T.Group(); G.position.set(o.x, o.y, o.z); const src = o.planted ? o.m : o.land; if (arbor.treeLike(o) && arbor.ready) { G.add(arbor.single(o)); arbor.dirty(); return G; } if (!src) return G;
    const g = o.planted ? src.geometry.clone() : slice(src.geometry, o.begin / 3, o.end / 3, Object.keys(src.geometry.attributes)); if (!o.planted) g.translate(-o.x, -o.y, -o.z); const m = new T.Mesh(g, Array.isArray(src.material) ? src.material[1] : src.material); m.castShadow = true; m.frustumCulled = false; m.raycast = () => {}; G.add(m);
    // Leaf cards live in an instanced layer keyed by anchor; copy this tree's share.
    if (o.sprays) { const c = [...chunks.values()].find(c => c.objects.includes(o)), cv = c?.cover; if (cv) { const s = cv.geometry, n = new T.InstancedBufferGeometry(); n.index = s.index; for (const k in s.attributes) { const a = s.attributes[k]; if (!a.isInstancedBufferAttribute) { n.setAttribute(k, a); continue; } const from = o.sprays.start / 4, to = o.sprays.end / 4, arr = a.array.slice(from * a.itemSize, to * a.itemSize); if (k === "anchor") for (let i = 0; i < arr.length; i += 4) { arr[i] -= o.x; arr[i + 1] -= o.y; arr[i + 2] -= o.z; } n.setAttribute(k, new T.InstancedBufferAttribute(arr, a.itemSize, a.normalized)); } n.instanceCount = (o.sprays.end - o.sprays.start) / 4; const leaves = new T.Mesh(n, cv.material); leaves.frustumCulled = false; leaves.raycast = () => {}; leaves.renderOrder = cv.renderOrder; leaves.userData.rel = n.attributes.anchor.array.slice(); G.add(leaves); G.userData.leaves = leaves; } }
    return G;
  }
  // The open wedge, pale heartwood inside a ragged bark lip.
  function notch(o, point, dir, depth) {
    let n = notches.get(o); const r = max(.16, min(.5, o.r || .28)), a = Math.atan2(point.x - o.x, point.z - o.z), h = point.y - o.y; if (!n) { n = { a, h: max(.45, min(1.35, h)), depth: 0, m: new T.Mesh(new T.BufferGeometry(), craft.mat) }; n.m.raycast = () => {}; n.m.receiveShadow = true; scene.add(n.m); notches.set(o, n); }
    n.depth = min(.86, n.depth + depth); const K = new craft.Kit(), d = n.depth, open = .10 + .20 * d; K.at(o.x, o.y + n.h, o.z, 0, n.a, 0);
    // Radius of the drawn trunk at this height, measured from its own vertices.
    let R = n.R; if (!R) { R = r; const g = (o.planted ? o.m : o.land)?.geometry.attributes.position; if (g) { let best = 0; const lo = o.planted ? 0 : o.begin / 3, hi = o.planted ? g.count : o.end / 3, bx = o.planted ? 0 : o.x, by = o.planted ? 0 : o.y, bz = o.planted ? 0 : o.z; for (let i = lo; i < hi; i++) { const y_ = g.getY(i) - by; if (y_ > .1 && y_ < 1.8) { const q = hypot(g.getX(i) - bx, g.getZ(i) - bz); if (q < .75) best = max(best, q); } } if (best > .08) R = min(best, .6); } n.R = R; }
    const at = (u, v) => { const ang = (u - .5) * PI * (.55 + .75 * d), out = R * 1.045, z_ = out * cos(ang), x_ = out * sin(ang), cut = (1 - abs(v * 2 - 1)), k = max(0, cos((u - .5) * PI)) ** .5 * d * 1.35, jag = 1 + .10 * sin(u * 41 + v * 17) + .07 * sin(u * 83); return [x_ * (1 - .16 * cut * k), (v - .5) * open * jag + .05 * cut, z_ - R * k * cut * jag]; };
    K.grid(at, 18, 10, craft.TIMBER, (u, v) => abs(v * 2 - 1) > .86 || u < .06 || u > .94 ? 0x3d2a1c : new T.Color(0xe0b884).multiplyScalar(.86 + .2 * abs(sin(u * 23 + v * 31))).getHex(), { uv: (u, v) => [u * .5, v * .5] }); K.geometry(n.m.geometry); return n;
  }
  function chop(o, h, w) { const p = h?.point || V(o.x + (x - o.x) * .2, o.y + 1, o.z + (z - o.z) * .2), dir = V(o.x - x, 0, o.z - z).normalize(); impacts.chip(p, dir.clone().negate().setY(.5).normalize(), 16, 0xdcb27a, { long: 2.4, size: .026, speed: 2.8 }); impacts.chip(p, dir.clone().negate().setY(.7).normalize(), 6, 0x4a3324, { size: .03, speed: 2.2 }); impacts.rustle(o, .9); notch(o, p, dir, .3); o.fallDir = dir; }
  function topple(o) {
    const G = bodyOf(o), n = notches.get(o), dir = (o.fallDir || V(o.x - x, 0, o.z - z)).clone().setY(0); if (dir.lengthSq() < 1e-4) dir.set(1, 0, 0); dir.normalize(); G.userData = { ...G.userData, o, dir, w: .16, a: 0, at: t, h: o.h || 6, cut: n?.h ?? .5, landed: 0, tint: { "Silver fir": 0x3f6b45, "Amber maple": 0xd98a34, Rosewood: 0xd66a7a }[o.name] || 0x6fa03c }; scene.add(G); falling_.push(G);
    foley.play("crackTimber", { at: o, gain: 1 }); stump(o, n); return G;
  }
  function stump(o, n) {
    const R = (n?.R || max(.16, min(.4, o.r || .28))) * .98, h = min(.8, max(.32, (n?.h ?? .5) - .05)), K = new craft.Kit(), jag = a => .05 * sin(a * 5) + .035 * sin(a * 11 + 1) + .02 * sin(a * 23); K.at(o.x, o.y - .12, o.z);
    K.grid((u, v) => { const a = -u * tau, r = R * (1.28 - .28 * Math.sqrt(v)) * (1 + .05 * sin(a * 7)); return [r * cos(a), v * (h + .12 + jag(a)), r * sin(a)]; }, 26, 6, craft.TIMBER, 0x3a2a20, { wrap: true, turn: true }); K.grid((u, v) => { const a = u * tau, r = R * v; return [r * cos(a), h + .12 + jag(a) * v + .02 * sin(a * 9 + v * 14), r * sin(a)]; }, 26, 7, craft.TIMBER, (u, v) => floor(v * 7) % 2 ? 0xd9b07c : 0xc7965f, { wrap: true, uv: (u, v) => [v * .9, .3] }); const m = K.mesh(); m.raycast = T.Mesh.prototype.raycast; m.userData.stump = true; scene.add(m); stumps.push(m); if (stumps.length > 24) { const old = stumps.shift(); scene.remove(old); old.geometry.dispose(); } if (n) { scene.remove(n.m); n.m.geometry.dispose(); notches.delete(o); } impacts.forget(o); renderer.shadowMap.needsUpdate = true; }
  const stumps = [], axis = V(), q = new T.Quaternion(), tip = V();
  // Leaf cards are drawn from world anchors, so carry them with the trunk.
  function carryLeaves(G) { const m = G.userData.leaves; if (!m) return; const a = m.geometry.attributes.anchor, r = m.userData.rel; for (let i = 0; i < r.length; i += 4) { tip.set(r[i], r[i + 1], r[i + 2]).applyQuaternion(G.quaternion).add(G.position); a.array[i] = tip.x; a.array[i + 1] = max(tip.y, ground(tip.x, tip.z) + .12); a.array[i + 2] = tip.z; } a.needsUpdate = true; }
  function frame(dt) {
    for (let i = falling_.length - 1; i >= 0; i--) {
      const G = falling_[i], d = G.userData, age = t - d.at; carryLeaves(G); axis.set(d.dir.z, 0, -d.dir.x);
      if (!d.landed) {
        // A rigid rod about its hinge: slow to start, then gathering speed.
        d.w += (1.5 * 9.81 / d.h) * sin(d.a + .035) * dt * (1 - .10 * d.w); d.a += d.w * dt; G.quaternion.setFromAxisAngle(axis, d.a); const f = min(1, d.a / 1.2); G.position.set(d.o.x + d.dir.x * .12 * f, d.o.y + d.cut * .0, d.o.z + d.dir.z * .12 * f);
        if (Math.random() < dt * 24 * f) { tip.set(0, d.h * rnd_(.45, .95), 0).applyQuaternion(G.quaternion).add(G.position); impacts.flutter(tip, 1, d.tint, .9); }
        // Whatever the crown reaches first stops it: ground, slope, wall or person.
        let hit = false; for (const s of [.5, .75, .95]) { tip.set(0, d.h * s, 0).applyQuaternion(G.quaternion).add(G.position); if (tip.y < ground(tip.x, tip.z) + .16 + .10 * (1 - s)) hit = true; }
        if (d.a > .5) for (const n of impacts.living()) { if (n.crushed || n.down || !n.body?.visible || n === mounted) continue; const u = n.x - G.position.x, v = n.z - G.position.z, l = u * d.dir.x + v * d.dir.z; if (l > .8 && l < d.h && abs(u * d.dir.z - v * d.dir.x) < .75 && l / max(.05, Math.tan(d.a)) + G.position.y < (n.y ?? 0) + 1.7) { n.crushed = true; impacts.wounds({ actor: n, part: "chest", boost: 1, point: V(n.x, n.y + 1.2, n.z) }, { dmg: 9, push: 5, id: "tree" }, d.dir.clone().setY(-.6).normalize()); } }
        if (d.a > .7) { const u = x - G.position.x, v = z - G.position.z, l = u * d.dir.x + v * d.dir.z; if (!d.hurt && l > .8 && l < d.h && abs(u * d.dir.z - v * d.dir.x) < .6 && l / max(.05, Math.tan(d.a)) + G.position.y < y + 1.6 && y < G.position.y + 2) { d.hurt = true; combat.hurt(35, d.dir.clone(), "tree"); } }
        if (hit || d.a > 2.2) { d.landed = t; d.bounce = d.w; foley.play("timberFall", { at: tip, gain: 1 }); for (let k = 0; k < 6; k++) { tip.set(0, d.h * (.3 + .13 * k), 0).applyQuaternion(G.quaternion).add(G.position); impacts.puff(tip, V(0, 1, 0), 2, 0x9a8a68, .7, .7); impacts.flutter(tip, 9, d.tint, 1.2); } if (hypot(tip.x - x, tip.z - z) < 14) landingDip = max(landingDip, .05); }
      } else { const s = t - d.landed; G.quaternion.setFromAxisAngle(axis, d.a - .045 * Math.exp(-s * 5) * abs(sin(s * 11)) * min(2, d.bounce)); if (s > 2.4) { if (!d.cutUp) { d.cutUp = true; for (const m of d.logs || []) if (!m.userData.taken) m.visible = true; impacts.flutter(tip.set(0, d.h * .6, 0).applyQuaternion(G.quaternion).add(G.position), 30, d.tint, 2); } G.scale.setScalar(1); G.position.y -= dt * .7; if (s > 4.4) { scene.remove(G); G.children.forEach(c => c.geometry.dispose()); falling_.splice(i, 1); } } }
    }
  }
  const rnd_ = (a, b) => a + (b - a) * Math.random();
  return { chop, topple, frame, notch, notches, stumps, get falling() { return falling_; } };
})();
