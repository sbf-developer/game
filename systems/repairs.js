// What gets broken gets mended. Every fallen light has its own hour: some are seen to within a
// few hours, others wait more than a day. If you are near when the hour comes, a glazier of that
// kingdom walks up with the pane under his arm, a ladder if he needs one, picks out the teeth,
// sets the glass, pins it and runs the putty round. A labourer fills shell holes the same way.
// Guns send him off, and he, or another, comes back later. Out of sight it is simply done.
// Nothing here runs unless something is broken.
const repairs = (() => {
  const V = (...a) => new Vec(...a), rnd = (a, b) => a + (b - a) * Math.random(), clamp = (v, a = 0, b = 1) => max(a, min(b, v)), now = () => day * 24 + hours, UP = V(0, 1, 0), HIGH = 4.6;
  let job = null, askAt = 0, scare = null, restUntil = 0; const left = []; // ladders and tools left behind
  // Hours until somebody comes. Worked out from the moment and the pane, so it survives the pane being streamed away.
  function wait(at, id) { const a = hash(floor(at * 1000) % 99991, id % 9973), b = hash(id % 9973 + 7, floor(at * 1000) % 99991); return a < .35 ? 3 + 5 * b : a < .8 ? 8 + 16 * b : 24 + 20 * b; }
  const due = q => q.due ??= q.at + wait(q.at, q.id);
  // ---- Looking and finding a way ----
  const view = new T.Frustum(), shot = new T.Matrix4(), ball = new T.Sphere();
  function watched(p, r = 1) { const d = cam.position.distanceTo(p); if (d > 75) return false; view.setFromProjectionMatrix(shot.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); ball.center.copy(p); ball.radius = r; if (!view.intersectsSphere(ball)) return false; if (d < 4) return true; const dir = p.clone().sub(cam.position).normalize(), h = impacts.trace(cam.position, dir, d - 1.2, { lifeless: true, after: .4 }); return !h || h.kind === "glass" || h.kind === "leaf"; }
  const floorAt = (u, v, h) => panes.surface(u, v, h + .35);
  const clear = (u, v, h) => h > .08 && !manners.solid(u, v, h) && !railReserve(u, v);
  function leg(u, v, h, a, far, out = []) { const s = sin(a), c = cos(a); let n = 0; for (let d = .4; d <= far; d += .4) { const p = u + s * d, q = v + c * d, f = floorAt(p, q, h); if (abs(f - h) > .30 || !clear(p, q, f)) break; h = f; out.push([p, h, q]); n = d; } return n; }
  // From the work outward: one straight stretch, then another, ending where you would not see him appear.
  function way(u, v, h, a0) {
    const starts = []; let best = null; for (const off of [0, .5, -.5, 1, -1, 1.35, -1.35]) { const line = []; if (leg(u, v, h, a0 + off, 16, line) > 1.6) starts.push([a0 + off, line]); }
    for (const [a, line] of starts) for (const k of [line.length - 1, floor(line.length * .6), floor(line.length * .3)]) { const p = line[k]; if (!p) continue; for (const b of [0, .8, -.8, 1.6, -1.6, 2.4, -2.4]) { const l2 = []; leg(p[0], p[2], p[1], a + b, 20, l2); const e = l2.at(-1) || p, d = hypot(e[0] - u, e[2] - v); if (d < 7) continue; const at = V(e[0], e[1] + 1, e[2]), near = hypot(e[0] - x, e[2] - z); if (near < 8 || best && d <= best.d) continue; if (watched(at, 1.2) || impacts.trace(at, UP, 24, { lifeless: true })) continue; best = { d, path: [[u, h, v], p, e] }; } if (best && best.d > 15) return best.path; }
    return best?.path || null;
  }
  // ---- Things he brings ----
  const kit = f => { const k = new craft.Kit(); f(k); const m = k.mesh(); m.castShadow = true; m.raycast = () => {}; return m; };
  const { TIMBER, METAL, WICKER } = craft; let props = null; const panelLook = panes.look({ alpha: .20, tint: 0xd8e9e6 });
  function goods() {
    if (props) return props; const g = new T.PlaneGeometry(1, 1), leaf = new Float32Array(16); g.setAttribute("leaf", new T.BufferAttribute(leaf, 4)); const sheet = new T.Mesh(g, panelLook); sheet.raycast = () => {}; sheet.renderOrder = 3; sheet.frustumCulled = false;
    const hammer = kit(k => { k.tube([[0, -.10, 0], [0, .17, 0]], .012, TIMBER, 0x7a5a3a, { n: 7 }); k.box(0, .18, .01, .028, .03, .11, METAL, 0x6a6e72, { bevel: .006 }); }), chisel = kit(k => { k.tube([[0, -.05, 0], [0, .05, 0]], .014, TIMBER, 0x8a5a34, { n: 7 }); k.box(0, .11, 0, .035, .13, .004, METAL, 0xb4babf); }), spade = kit(k => { k.tube([[0, -.55, 0], [0, .50, 0]], .016, TIMBER, 0x8b6a44, { n: 7 }); k.box(0, .52, 0, .13, .026, .026, TIMBER, 0x8b6a44); k.box(0, -.68, .01, .19, .27, .012, METAL, 0x5d5a56, { bevel: .004 }); });
    const bag = kit(k => { k.box(0, .12, 0, .16, .20, .36, TIMBER, 0x5a4330, { bevel: .02 }); for (const s of [-1, 1]) k.box(0, .25, s * .15, .02, .16, .02, TIMBER, 0x7a5a3a); k.tube([[0, .33, -.17], [0, .33, .17]], .012, TIMBER, 0x8b6a44, { n: 7 }); k.box(.03, .24, .05, .02, .16, .03, METAL, 0x8a8e92); k.ball(-.02, .23, -.07, .045, craft.PAINT, 0xd8cdb4); });
    return props = { sheet, hammer, chisel, spade, bag };
  }
  function ladderOf(L) { return kit(k => { for (const s of [-1, 1]) k.tube([[s * .19, 0, 0], [s * .17, L, 0]], .024, TIMBER, 0xa9834f, { n: 7 }); for (let i = .28; i < L - .08; i += .29) k.tube([[-.185, i, 0], [.185, i, 0]], .014, TIMBER, 0xc09a62, { n: 6 }); }); }
  const cut = (w, h) => { const s = goods().sheet, a = s.geometry.attributes.leaf; [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([p, q], i) => a.setXYZW(i, p, q, 320 + w / 2, h / 2)); a.needsUpdate = true; s.scale.set(w, h, 1); };
  // ---- Who comes ----
  function hire(role, u, v, id) {
    const men = [0, 1, 2, 3, 4].filter(i => !(portraitTiles[i] % 2)), body = villager(men[floor(hash(floor(id * 13), 5) * men.length)]), dune = province(u, v) === 3; body.userData.job = role; body.userData.attire = lianzhou(u, v) ? "hanM" : dune ? "duneM" : "smith"; body.userData.allegiance = province(u, v); body.rotation.order = "YXZ"; body.visible = false; scene.add(body); return body;
  }
  const still = m => { let o = m; while (o && o !== scene) { if (liners.some(c => c.g === o) || airFleet.some(b => b.g === o) || o === brig || o === vessel || railway.panes.includes(o)) return false; o = o.parent; } return !!o; };
  const frameOf = q => { const m = q.s.mesh; m.updateWorldMatrix(true, false); const c = q.c.clone().applyMatrix4(m.matrixWorld), e = V().setFromMatrixScale(m.matrixWorld).x || 1; return { c, u: q.u.clone().transformDirection(m.matrixWorld), v: q.v.clone().transformDirection(m.matrixWorld), n: q.n.clone().transformDirection(m.matrixWorld), w: q.w * 2 * e, h: q.h * 2 * e }; };
  function planPane(q) {
    if (!still(q.s.mesh)) return null; const f = frameOf(q); if (abs(f.n.y) > .3 || f.w > 2.4 || f.h > 2.4 || min(f.w, f.h) < .16) return null;
    for (const s of [1, -1]) { const nx = f.n.x * s, nz = f.n.z * s, l = hypot(nx, nz), a = Math.atan2(nx, nz);
      for (const off of [.52, .66, .8, .95, 1.15]) { const u = f.c.x + nx / l * off, v = f.c.z + nz / l * off, h = floorAt(u, v, f.c.y - .3); if (!Number.isFinite(h) || !clear(u, v, h)) continue; const rise = f.c.y - h; if (rise < .25 || rise > HIGH + 1.3) break; const step = max(0, rise - 1.45), high = step > .35; if (!high && off > .9) break; const base = high ? max(.55, .27 * (step + .6)) : off; let U = u, W = v, H = h; if (high) { U = f.c.x + nx / l * (base + .12); W = f.c.z + nz / l * (base + .12); H = floorAt(U, W, h); if (abs(H - h) > .3 || !clear(U, W, H)) break; }
        const eye = V(U, H + (high ? step : 0) + 1.35, W), dir = f.c.clone().sub(eye), d = dir.length(), hit = impacts.trace(eye, dir.normalize(), max(.1, d - .16), { lifeless: true, after: .05 }); if (hit && hit.kind !== "glass") break;
        const path = way(U, W, H, a); if (!path) break; return { kind: "pane", q, f, side: s, face: Math.atan2(-nx, -nz), path, step: high ? step : 0, base, off, nx: nx / l, nz: nz / l }; } }
    return null;
  }
  function planPit(b) { for (let i = 0; i < 8; i++) { const a = i * PI / 4 + hash(floor(b.x), 3) * 6, u = b.x + sin(a) * (b.r + .42), v = b.z + cos(a) * (b.r + .42), h = floorAt(u, v, groundRaw(u, v) + .4); if (!clear(u, v, h)) continue; const path = way(u, v, h, a); if (path) return { kind: "pit", b, face: a + PI, path, step: 0 }; } return null; }
  // ---- A visit ----
  function start(plan) {
    const P = goods(), e = plan.path.at(-1), pane_ = plan.kind === "pane"; job = { ...plan, i: plan.path.length - 1, x: e[0], y: e[1], z: e[2], v: 0, phase: "come", at: t, since: t, done: 0, facing: Math.atan2(plan.path.at(-2)[0] - e[0], plan.path.at(-2)[2] - e[2]), up: 0, tap: 0, walked: 0 }; job.body = hire(pane_ ? "Glazier" : "Labourer", e[0], e[2], now() + e[0]);
    if (pane_) { cut(min(1.25, plan.f.w), min(1.0, plan.f.h)); scene.add(P.sheet, P.bag, P.hammer, P.chisel); P.sheet.visible = true; if (plan.step) { job.L = hypot(topOf(job), plan.base) + .02; job.ladder = ladderOf(job.L); scene.add(job.ladder); } } else scene.add(P.spade); pose(0); return job;
  }
  const topOf = j => max(j.step + .55, j.f.c.y - j.path[0][1] - j.f.h / 2 - .04);
  const phase = s => { job.phase = s; job.at = t; job.tap = 0; };
  function clearAway() { const P = props; for (const m of [P.sheet, P.bag, P.hammer, P.chisel, P.spade]) m.removeFromParent(); }
  function finish_(leaveLadder) { if (!job) return; if (job.ladder) { if (leaveLadder) left.push({ m: job.ladder, at: t }); else drop(job.ladder); } job.body.visible = false; job.body.removeFromParent(); clearAway(); job = null; restUntil = t + 4; }
  const drop = m => { m.removeFromParent(); m.geometry.dispose(); };
  const later = (a, b) => { const until = now() + rnd(a, b); if (job.kind === "pane") { for (const q of panes.fallen) if (due(q) < until && q.world?.distanceTo(job.f.c) < 6) q.due = until + rnd(0, 2); } else job.b.due = t + rnd(60, 200); };
  // The pane slips and is gone.
  function lose() { const s = props.sheet; if (job.kind === "pane" && s.visible && s.parent) { s.visible = false; const p = s.position.clone(); foley.play("glass", { at: p, gain: .4, rate: .95 }); for (let i = 0; i < 9; i++) panes.shed(p.clone().add(V(rnd(-.2, .2), rnd(-.3, .3), rnd(-.2, .2))), V(rnd(-.7, .7), rnd(0, .8), rnd(-.7, .7)), rnd(.05, .12), 0xd5e9e6); } }
  function run() { later(3, 11); lose(); if (job.ladder) job.fled = true; job.down = job.up; phase("flee"); job.i = 1; const u = job.body.userData; u.grip = null; if (typeof banter !== "undefined" && hypot(job.x - x, job.z - z) < 22 && !dialogue.busy) foley.play("grunt", { at: job.body.position, gain: .35 }); }
  { const loud = touch.noise; touch.noise = (p, k = 1) => { loud(p, k); if (job && k > .5 && hypot(p.x - job.x, p.z - job.z) < 45) scare = t + rnd(.15, .6); }; }
  const battle = () => { const B = wars.battle; return !!B && B.sides?.some(S => S.regs.some(r => hypot(r.x - job.x, r.z - job.z) < 70)); };
  // Walk along the way to point i; he stops for whoever stands before him.
  function stride(dt, i, top) {
    const p = job.path[i], dx = p[0] - job.x, dz = p[2] - job.z, d = hypot(dx, dz), block = hypot(x - job.x, z - job.z) < 1.1 && abs(y - job.y) < 1.5 && (x - job.x) * dx + (z - job.z) * dz > 0 && top < 2; const want = d < .06 || block ? 0 : min(top, .15 + d * 2.2); job.v += clamp(want - job.v, -3.5 * dt, 2.2 * dt); if (block && job.v < .1) return false; const go = min(d, job.v * dt); if (d > .02) { job.x += dx / d * go; job.z += dz / d * go; job.walked += go; turn(Math.atan2(dx, dz), dt, 5); } job.y += (floorAt(job.x, job.z, job.y) - job.y) * min(1, dt * 12); return d < .08;
  }
  function turn(a, dt, k = 6) { const e = a - job.facing; job.facing += Math.atan2(sin(e), cos(e)) * (1 - Math.exp(-dt * k)); }
  const G_ = V(), local = (a, h, b) => { const s = sin(job.facing), c = cos(job.facing); return G_.set(job.x + a * c + b * s, job.y + job.up + h, job.z - a * s + b * c).clone(); };
  const hand = (m, side, dx, dy, dz, tilt) => { const r = figures.live.get(job.body); if (!r) { m.visible = false; return; } r.root.updateWorldMatrix(true, false); const p = r.root.localToWorld(r.at(figures.ix["hand" + side], V()).clone()); m.visible = true; const s = sin(job.facing), c = cos(job.facing); m.position.set(p.x + dx * c + dz * s, p.y + dy, p.z - dx * s + dz * c); m.rotation.set(tilt, job.facing, 0, "YXZ"); };
  const qa = new T.Quaternion(), qb = new T.Quaternion(), mat = new T.Matrix4();
  function carry() { qa.setFromAxisAngle(UP, job.facing + PI / 2); props.sheet.quaternion.copy(qa); props.sheet.position.copy(local(.335, .62 + props.sheet.scale.y * .36, .06)); }
  function pose(dt) {
    const j = job, P = props, u = j.body.userData, k = j.phase, s = t - j.at, pane_ = j.kind === "pane"; let grip = null; for (const m of [P.hammer, P.chisel, P.spade]) m.visible = false;
    const walking = k === "come" || k === "go" || k === "flee";
    if (pane_ && walking && k !== "flee") { const lad = j.ladder && j.ladder.parent; grip = { L: P.sheet.visible ? [.29, .66, .16] : undefined, R: lad ? [-.24, 1.40, .24] : [-.27, .80, .05], lean: .03 }; if (P.sheet.visible) carry(); if (lad) { j.ladder.position.copy(local(-.23, 1.40, -j.L * .5)); j.ladder.rotation.set(PI / 2, j.facing, 0, "YXZ"); } P.bag.visible = !lad; if (!lad) { P.bag.position.copy(local(-.29, .46, .03)); P.bag.rotation.set(0, j.facing, 0); } }
    if (!pane_ && walking && k !== "flee") { grip = { R: [-.21, 1.22, .20] }; P.spade.visible = true; P.spade.position.copy(local(-.21, 1.48, -.22)); P.spade.rotation.set(2.25, j.facing, 0, "YXZ"); }
    if (pane_ && !walking) {
      const f = j.f, lift = f.c.y - j.y - j.up, ahead = max(.30, j.reach ?? .5), edge = clamp(f.w / 2 - .02, .08, .42), low = clamp(1.05 - lift) * .75, H = clamp(lift, .55, 1.65);
      P.bag.visible = true; P.bag.position.set(j.bag[0], j.bag[1], j.bag[2]); P.bag.rotation.set(0, j.face + .5, 0);
      if (k === "ladder") { const e = smooth(clamp(s / 1.6)), lean_ = Math.atan2(j.base, topOf(j)); j.ladder.position.copy(local(-.23, 1.40, -j.L * .5).lerp(V(j.foot[0], j.foot[1], j.foot[2]), e)); j.ladder.rotation.set(mix(PI / 2, lean_, e), j.facing, 0, "YXZ"); grip = { R: [-.18, 1.35, .32], L: [.18, 1.2, .34], lean: .1 }; carry(); }
      if (k === "climb" || k === "descend") { const c = j.up / .29, a = c % 1, b = (c + .5) % 1; grip = { R: [-.17, 1.18 + .30 * (k === "climb" ? 1 - a : a), .32], L: [.17, 1.18 + .30 * (k === "climb" ? 1 - b : b), .32], lean: .12, crouch: .10 + .12 * abs(sin(c * PI)) }; if (P.sheet.visible) { P.sheet.position.copy(local(.02, .95, -.18)); P.sheet.quaternion.setFromAxisAngle(UP, j.facing); } }
      if (k === "clean") { const q = s * 1.5, a = q % 1, e = Math.min(3, floor(s / 1.25)), at = [[-edge, .7], [edge, .7], [edge, -.7], [-edge, -.7]][e], X = -at[0], Y = H + at[1] * f.h * .4, jab = .05 * sin(a * tau); grip = { R: [clamp(X, -.42, .30), clamp(Y, .5, 1.75) + jab, ahead - .06], L: [clamp(X + .16, -.25, .44), clamp(Y - .12, .5, 1.7), ahead - .08], lean: .10 + low * .4, crouch: low }; hand(P.chisel, "R", 0, .03, .04, 1.0); if (j.step) rest(); else rest(); if (floor(q) > j.tap) { j.tap = floor(q); if (j.tap % 2) { const p = local(X, Y, ahead); foley.play("glassFall", { at: p, gain: .10, rate: rnd(1.15, 1.5) }); panes.shed(p, V(rnd(-.2, .2), .1, rnd(-.2, .2)), .035, 0xd5e9e6); } } }
      if (k === "set") { const e = smooth(clamp(s / 2.4)), a = V(j.from.x, j.from.y, j.from.z), m = props.sheet; mat.makeBasis(f.u, f.v, f.n); qb.setFromRotationMatrix(mat); if (!j.turned) { j.turned = true; qa.copy(m.quaternion); j.q0 = qa.clone(); const flip = new T.Quaternion().setFromAxisAngle(f.n, PI); if (abs(qa.clone().multiply(new T.Quaternion()).dot(qb)) < abs(qa.dot(qb.clone().premultiply(flip)))) j.flip = flip; } m.quaternion.copy(j.q0).slerp(qb, e); m.position.lerpVectors(a, f.c, e); m.position.y += .12 * sin(PI * e); m.scale.set(mix(j.size[0], f.w * .985, e), mix(j.size[1], f.h * .985, e), 1); const rel = m.position.y - j.y - j.up, d = mix(.34, ahead, e); grip = { R: [-edge, clamp(rel - .10, .5, 1.6), d - .05], L: [edge, clamp(rel - .10, .5, 1.6), d - .05], lean: .10 + low * .4, crouch: mix(.3, low, e) }; }
      if (k === "pin") { const q = s / .46, a = q % 1, side = floor(s / 1.9) % 2 ? 1 : -1, up_ = a < .6 ? smooth(a / .6) : 1 - smooth(min(1, (a - .6) / .16)), X = side * edge * .8, Y = clamp(H - f.h * .32 + .3 * (floor(s / 1.9) > 1), .5, 1.6); grip = { R: [X - .10, Y + .05 + .10 * up_, ahead - .10 - .06 * up_], L: [X + .06, Y - .02, ahead - .06], lean: .12 + low * .4, crouch: low }; hand(P.hammer, "R", 0, .03, .04, 1.2 - .7 * up_); if (floor(q) > j.tap) { j.tap = floor(q); if (j.tap % 4) foley.play("mallet", { at: local(X, Y, ahead), gain: .13, rate: rnd(1.5, 1.7) }); } }
      if (k === "putty") { const e = clamp(s / 4.2) * 4, i = min(3, floor(e)), g = smooth(e - i), C = [[-1, 1], [1, 1], [1, -1], [-1, -1], [-1, 1]], a = mix(C[i][0], C[i + 1][0], g), b = mix(C[i][1], C[i + 1][1], g); grip = { R: [clamp(-a * edge, -.45, .32), clamp(H + b * f.h * .42, .5, 1.75), ahead - .04], L: j.step ? [.20, 1.0, .30] : [.16, clamp(H - .25, .5, 1.2), .26], lean: .13 + low * .4, twist: a * .10, crouch: low }; if (s > j.tap * .9) { j.tap++; foley.play("cloth", { at: local(0, H, ahead), gain: .07, rate: 1.2 }); } }
      if (k === "look") manners.act?.(j.body, "look-over", 2);
    }
    if (k === "dig") { const q = s / 2.6, a = q % 1, dip = a < .35 ? smooth(a / .35) : a < .6 ? 1 : 1 - smooth((a - .6) / .4), toss = a > .45 ? sin(PI * clamp((a - .45) / .4)) : 0, sw = (a < .5 ? -.55 : .1) * .7; grip = { R: [-.16, .98 - .22 * dip + .15 * toss, .24], L: [.06, .70 - .28 * dip + .30 * toss, .50 + .10 * toss], lean: .30 + .34 * dip - .2 * toss, twist: sw * (1 - toss), crouch: .30 * dip }; const r = local(-.05, .62 - .16 * dip + .28 * toss, .58 + .22 * toss); P.spade.visible = true; P.spade.position.copy(r); P.spade.rotation.set(-.62 - .75 * toss, j.facing, 0, "YXZ"); if (floor(q + .5) > j.tap) { j.tap = floor(q + .5); const p = V(mix(j.x, j.b.x, .75), 0, mix(j.z, j.b.z, .75)); p.y = ground(p.x, p.z) + .25; foley.play("earth", { at: p, gain: .24, rate: rnd(.9, 1.1) }); impacts.chip(p, UP, 7, { sand: 0xe6bd7c, mud: 0x33291d }[j.b.what] || 0x4b3d2b, { size: .022, speed: 1.1, bounce: .05, life: 1.6 }); } }
    const b = j.body; b.position.set(j.x, j.y + j.up, j.z); const e = j.facing + PI - b.rotation.y; b.rotation.y += Math.atan2(sin(e), cos(e)); u.grip = grip && !(u.shoved && t - u.shoved.at < .9) && !(typeof banter !== "undefined" && banter.aimed.has(b)) ? grip : null; b.visible = realm === "home" && !inside && !u.defeated;
  }
  // While he cleans the frame the new pane leans beside him, or hangs on his back up the ladder.
  function rest() { const s = props.sheet; if (job.step) { s.position.copy(local(.02, .95, -.18)); s.quaternion.setFromAxisAngle(UP, job.facing); } else { const a = job.face, X = s.scale.x / 2 + .34, p = V(job.f.c.x + job.nx * .15, floorAt(job.x + cos(a) * X, job.z - sin(a) * X, job.y) + s.scale.y / 2 + .01, job.f.c.z + job.nz * .15); s.position.set(p.x + cos(a) * X, p.y, p.z - sin(a) * X); s.rotation.set(.12, a, 0, "YXZ"); } }
  function sweepUp(p) { for (const b of panes.bits) if (b.on && b.rest && hypot(b.p.x - p.x, b.p.z - p.z) < 1.7 && abs(b.p.y - job.y) < 1.2) b.on = false; panes.stir(); }
  function next() { // another light within reach of the same spot
    const j = job; if (++j.done > 3) return null; for (const q of panes.fallen) { if (q === j.q || !still(q.s.mesh)) continue; const f = frameOf(q); if (f.c.distanceTo(j.f.c) > 5 || due(q) > now() + 14 || abs(f.n.y) > .3 || f.w > 2.4 || f.h > 2.4 || min(f.w, f.h) < .16) continue; return q; } return null; }
  function visit(dt) {
    const j = job, u = j.body.userData, P = props; if (u.defeated || u.limp) { later(8, 26); lose(); finish_(!!j.ladder); return; }
    if (realm !== "home" || hypot(j.x - x, j.z - z) > 130 || t - j.since > 240) { if (j.kind === "pane" && panes.fallen.includes(j.q)) panes.mend(j.q); finish_(false); return; }
    if (j.kind === "pane" && ["come", "ladder", "climb", "clean", "set"].includes(j.phase) && !panes.fallen.includes(j.q)) { P.sheet.visible = false; phase(j.up ? "descend" : "go"); }
    if (j.kind === "pit" && j.phase !== "go" && j.phase !== "flee" && !scars.list.includes(j.b)) phase("go");
    const why = j.phase === "flee" ? 0 : scare && t > scare ? "noise" : u.stunned > t ? "struck" : battle() ? "battle" : 0; if (why) { scare = null; j.why = why; run(); } if (j.phase === "flee") scare = null;
    const held = typeof banter !== "undefined" && banter.aimed.has(j.body); if (held && j.phase !== "flee") { j.at += dt; j.v = 0; turn(Math.atan2(x - j.x, z - j.z), dt, 5); pose(dt); return; }
    const s = t - j.at;
    if (j.phase === "come") { if (stride(dt, j.i - 1, 1.2) && --j.i === 0) { j.v = 0; if (j.kind === "pit") { phase("dig"); j.b.born = min(j.b.born, t - (j.b.what === "sand" ? 200 : 420)); } else { const c = cos(j.face), q = sin(j.face); j.bag = [j.x - .55 * c, 0, j.z + .55 * q]; j.bag[1] = floorAt(j.bag[0], j.bag[2], j.y); j.foot = [j.f.c.x + j.nx * j.base, j.y, j.f.c.z + j.nz * j.base]; j.size = [P.sheet.scale.x, P.sheet.scale.y]; j.reach = j.step ? .44 : j.off - .02; phase(j.step ? "ladder" : "clean"); } } }
    else if (j.phase === "ladder") { turn(j.face, dt); if (s > .8 && !j.tap) { j.tap = 1; } if (s > 1.6) { foley.play("wood", { at: j.body.position, gain: .22, rate: 1.1 }); phase("climb"); } }
    else if (j.phase === "climb" || j.phase === "descend") { const to = j.phase === "climb" ? j.step : 0, d = to - j.up; j.up += Math.sign(d) * min(abs(d), dt * .62); turn(j.face, dt); const r = 1 - j.up / topOf(j), bx = j.path[0], w = clamp(j.up / .5), k = max(.31, j.base * r + .06); j.x = mix(bx[0], j.f.c.x + j.nx * k, w); j.z = mix(bx[2], j.f.c.z + j.nz * k, w); if (floor(j.up / .29) !== j.tap) { j.tap = floor(j.up / .29); foley.play("stepWood", { at: j.body.position, gain: .10 }); } if (j.phase === "climb") j.reach = k; if (abs(d) < .01) { if (to) phase("clean"); else { phase("look"); } } }
    else if (j.phase === "clean") { turn(j.face, dt); if (s > 5) { sweepUp(j.f.c); j.from = P.sheet.position.clone(); j.turned = false; phase("set"); } }
    else if (j.phase === "set") { turn(j.face, dt); if (s > 2.6) { P.sheet.visible = false; panes.mend(j.q); foley.play("wood", { at: j.f.c, gain: .10, rate: 1.5 }); phase("pin"); } }
    else if (j.phase === "pin") { turn(j.face, dt); if (s > 5.6) phase("putty"); }
    else if (j.phase === "putty") { turn(j.face, dt); if (s > 4.4) phase(j.step ? "descend" : "look"); }
    else if (j.phase === "look") { turn(j.face, dt); if (s > 1.8) { const q = next(), plan = q && planPane(q); if (plan) { if (j.ladder) { drop(j.ladder); j.ladder = null; } const m = P.sheet; Object.assign(j, plan, { path: [plan.path[0], j.path[0], ...j.path.slice(1)], i: 1, L: 0, up: 0 }); cut(min(1.25, plan.f.w), min(1.0, plan.f.h)); m.visible = true; if (plan.step) { j.L = hypot(topOf(j), plan.base) + .02; j.ladder = ladderOf(j.L); scene.add(j.ladder); } j.since = t; phase("come"); if (!route(j.path[0], j.path[1])) { j.path.splice(0, 1); P.sheet.visible = false; j.i = 0; phase("go"); } } else { j.i = 0; phase("go"); } } }
    else if (j.phase === "dig") { turn(j.face, dt); if (s > 60) phase("go"); }
    else if (j.phase === "go" || j.phase === "flee") { if (j.up) { j.up = max(0, j.up - dt * 2.6); } const run_ = j.phase === "flee"; if (j.i === 0) j.i = 1; const end = j.i >= j.path.length; if (!end && stride(dt, j.i, run_ ? 3.6 : 1.25)) j.i++; if (j.i >= j.path.length) { j.v = 0; const p = j.body.position; if (!watched(p.clone().setY(p.y + 1), 1) || p.distanceTo(cam.position) > 60 || s > 90) { finish_(run_ && !!j.ladder); return; } } }
    pose(dt);
  }
  const route = (a, b) => { const d = hypot(b[0] - a[0], b[2] - a[2]); return d < .5 || leg(a[0], a[2], a[1], Math.atan2(b[0] - a[0], b[2] - a[2]), d) > d - .5; };
  // ---- Who is due ----
  const day_ = () => hours > 6 && hours < 20.5;
  function look() {
    if (inside || realm !== "home") return; const clock = now(), late = []; for (const q of [...panes.fallen]) { if (clock < due(q) || q === job?.q) continue; if (!q.world || !q.s.mesh.parent) continue; const d = q.world.distanceTo(cam.position); if (d > 55) { panes.mend(q); continue; } late.push([d, q]); }
    for (const q of [...panes.starred]) if (clock > due(q) + 8) { let o = q.s.mesh; while (o && o !== scene) o = o.parent; if (!o) { panes.starred.delete(q); continue; } const c = q.c.clone().applyMatrix4(q.s.mesh.matrixWorld); if (c.distanceTo(cam.position) > 30) panes.mend(q); }
    for (let i = left.length - 1; i >= 0; i--) if (t - left[i].at > 60 && !watched(left[i].m.position, 2)) { drop(left[i].m); left.splice(i, 1); }
    if (job || t < restUntil) return; late.sort((a, b) => a[0] - b[0]); let tries = 0;
    for (const [d, q] of late) { if (q.tried > t) continue; if (++tries > 2) return; if (day_() && d < 45 && !shelter?.hall) { const plan = planPane(q); if (plan) { start(plan); return; } } q.tried = t + 5; q.missed = (q.missed || 0) + 1; if ((q.missed > 2 || !day_()) && d > 5 && !watched(q.world, max(q.w, q.h))) panes.mend(q); }
    if (day_()) for (const b of scars.list) { b.due ??= b.born + 110 + 260 * hash(floor(b.x * 3), floor(b.z * 3)); if (t < b.due || hypot(b.x - x, b.z - z) > 45 || hypot(b.x - x, b.z - z) < b.r + 1.5) continue; b.due = t + 20; const plan = planPit(b); if (plan) { start(plan); return; } }
  }
  function frame(dt) {
    if (!dt) return; if (job) visit(dt); if (t < askAt && t > askAt - 3) return; askAt = t + .7; if (panes.fallen.length || panes.starred.size || scars.list.length || left.length) { if (figures.loaded && finish.loaded) look(); }
  }
  return annex.add({ name: "Repairs", frame, due, wait, planPane, planPit, start, watched, get job() { return job; }, get left() { return left; }, get crew() { return job ? [job] : []; }, near: (r = 26) => !!job && job.phase !== "flee" && hypot(job.x - x, job.z - z) < r });
})();
