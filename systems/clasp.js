// Hands close on the real weapon surface. The palm is brought into contact
// first, each finger then curls until it touches, and the thumb is placed to
// oppose them. Every hand and weapon pair is solved ahead of time by
// tools/grips/bake.cjs. A pair that is missing there is solved here, once.
const clasp = (() => {
  const V = armory.V, Q = T.Quaternion, memo = new Map(), near = V(), side_ = { v: 0 };
  function shell(model, centre, reach) {
    model.updateMatrixWorld(true); const inv = new T.Matrix4().copy(model.matrixWorld).invert(), d = model.userData, skip = new Set([d.trigger, d.bolt, d.hammer, d.arrow, ...(d.strings || [])]), out = [], m = new T.Matrix4(), a = V(), b = V(), c = V();
    model.traverse(o => {
      if (!o.isMesh || skip.has(o) || !o.geometry.attributes.aux) return; m.multiplyMatrices(inv, o.matrixWorld); const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count, g = i => ix ? ix.getX(i) : i;
      for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(p, g(i)).applyMatrix4(m); b.fromBufferAttribute(p, g(i + 1)).applyMatrix4(m); c.fromBufferAttribute(p, g(i + 2)).applyMatrix4(m); const R = max(a.distanceTo(b), a.distanceTo(c)); if (min(a.distanceTo(centre), b.distanceTo(centre), c.distanceTo(centre)) > reach + R * .5) continue; const e = b.clone().sub(a), f = c.clone().sub(a), k = e.cross(f), l = k.length(); if (l < 1e-10) continue; k.multiplyScalar(1 / l); out.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, k.x, k.y, k.z); }
    }); return new Float64Array(out);
  }
  // Signed distance from a point to the nearest triangle.
  function gap(S, x_, y_, z_) {
    let best = 1e9, sign = 1;
    for (let i = 0; i < S.length; i += 12) {
      const ax = S[i], ay = S[i + 1], az = S[i + 2], abx = S[i + 3] - ax, aby = S[i + 4] - ay, abz = S[i + 5] - az, acx = S[i + 6] - ax, acy = S[i + 7] - ay, acz = S[i + 8] - az, px = x_ - ax, py = y_ - ay, pz = z_ - az, nx = S[i + 9], ny = S[i + 10], nz = S[i + 11], h = px * nx + py * ny + pz * nz; if (h * h > best) continue;
      const d1 = abx * px + aby * py + abz * pz, d2 = acx * px + acy * py + acz * pz, g11 = abx * abx + aby * aby + abz * abz, g12 = abx * acx + aby * acy + abz * acz, g22 = acx * acx + acy * acy + acz * acz, det = g11 * g22 - g12 * g12; let u = (g22 * d1 - g12 * d2) / det, v = (g11 * d2 - g12 * d1) / det;
      if (u < 0 || v < 0 || u + v > 1) { let bu = 0, bv = 0, bd = 1e9; const tryE = (k, w) => { const X = px - abx * k - acx * w, Y = py - aby * k - acy * w, Z = pz - abz * k - acz * w, q = X * X + Y * Y + Z * Z; if (q < bd) { bd = q; bu = k; bv = w; } }; tryE(max(0, min(1, d1 / g11)), 0); tryE(0, max(0, min(1, d2 / g22))); const s = max(0, min(1, (d2 - d1 + g11 - g12) / (g11 - 2 * g12 + g22))); tryE(1 - s, s); u = bu; v = bv; }
      const X = px - abx * u - acx * v, Y = py - aby * u - acy * v, Z = pz - abz * u - acz * v, q = X * X + Y * Y + Z * Z; if (q < best - 1e-12) { best = q; sign = h < 0 ? -1 : 1; }
    } return sign * Math.sqrt(best);
  }
  function solve(model, cast, side, grip, pad = 0) {
    const d = model.userData, key = d.id + cast.name + side + (grip.tag || ""); if (memo.has(key)) return memo.get(key);
    const kept = api.stored?.[key]; if (kept) { const out = { p: V(kept[0], kept[1], kept[2]), axis: grip.axis, face: grip.face, gap: kept[3], thumb: kept[4], q: {} }; let i = 5; for (let f = 1; f < 6; f++) for (let j = 1; j < 4; j++, i += 4) out.q["f" + f + j] = new Q(kept[i], kept[i + 1], kept[i + 2], kept[i + 3]).normalize(); memo.set(key, out); return out; }
    const ix = figures.ix, R = cast.rest, h = cast.hand[side], s = cast.scale, S = shell(model, grip.p, .15), gd = (p, r) => gap(S, p.x, p.y, p.z) - pad - r;
    // The same frame as Rig.grasp, in weapon space.
    const Y = grip.axis.clone().normalize(), Zp = grip.face.clone().addScaledVector(Y, -grip.face.dot(Y)).normalize(), X = h.mirrored ? V().crossVectors(Y, Zp.clone().negate()) : V().crossVectors(Y, Zp), Z = h.mirrored ? Zp.clone().negate() : Zp;
    const turn = new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, Z)).multiply(h.basis.clone().invert()), hand = R[ix["hand" + side]], rest = n => R[ix[n + side]].clone().sub(hand).multiplyScalar(s), palmward = Zp.clone();
    const flesh = [[.045, .012], [.070, .015], [.070, -.012], [.050, -.018], [.084, .018], [.084, 0], [.080, -.024]].map(([u, v]) => h.along.clone().multiplyScalar(u * s).addScaledVector(h.across, v * s)), centre = h.centre.clone().multiplyScalar(s).applyQuaternion(turn);
    let wrist = grip.p.clone().sub(centre).addScaledVector(palmward, -.05), moved = -.05;
    for (; moved < .045; moved += .0015) { wrist.addScaledVector(palmward, .0015); let touch = 1; for (const f of flesh) touch = min(touch, gd(f.clone().applyQuaternion(turn).add(wrist), .0145)); if (touch < 0) break; }
    const out = { p: grip.p.clone().addScaledVector(palmward, moved), axis: grip.axis, face: grip.face, q: {}, gap: 0 };
    const chain = i => { const a = [1, 2, 3].map(j => rest("f" + i + j)), tip = a[2].clone().sub(a[1]); return { a, seg: [a[1].clone().sub(a[0]), tip.clone(), tip.normalize().multiplyScalar(i === 1 ? .026 * s : i === 5 ? .017 * s : .021 * s)] }; };
    const run = (c, qs) => { const p = [c.a[0].clone().applyQuaternion(turn).add(wrist)], g = turn.clone(); for (let j = 0; j < 3; j++) { g.multiply(qs[j]); p.push(c.seg[j].clone().applyQuaternion(g).add(p[j])); } return p; }, fat = [.0098, .0086, .0074].map(v => v * s);
    const curlQ = (i, a) => a.map((v, j) => new Q().setFromAxisAngle(h.curls["f" + i + (j + 1)], v)), bones = {};
    for (let i = 2; i < 6; i++) {
      const c = chain(i); let a = [-.05, .05, .02], lock = 0; const lim = [1.45, 1.75, 1.15], rate = [.045, .055, .035];
      if (i === 2 && side === "R" && d.trigger) {
        // The index lies along the frame and its pad rests on the trigger.
        const goal = d.trigger.position.clone().add(V(.004, -.016, -.006)); let best = 1e9, pick;
        for (let y_ = -.35; y_ <= .30; y_ += .13) for (let u = -.2; u < 1.2; u += .1) for (let v = 0; v < 1.6; v += .1) for (const w of [.2, .5, .8]) { const qs = curlQ(2, [u, v, v * w]); qs[0].premultiply(new Q().setFromAxisAngle(h.palm, y_)); const p = run(c, qs), pad_ = p[3].clone().lerp(p[2], .35), e = pad_.distanceTo(goal), clash = max(0, .006 - gd(p[2], 0)) + max(0, .007 - gd(p[1].clone().lerp(p[2], .5), 0)); const score = e * 40 + clash * 130 + .02 * (u * u + v * v) + .06 * y_ * y_; if (score < best) { best = score; pick = qs; } }
        bones[i] = pick; out.gap = max(out.gap, 0); continue;
      }
      for (let n = 0; n < 60 && lock < 3; n++) {
        for (let j = lock; j < 3; j++) a[j] = min(lim[j], a[j] + rate[j]); const p = run(c, curlQ(i, a)); let hit = -1;
        for (let j = lock; j < 3; j++) for (const u of [.35, .7, 1]) if (gd(p[j].clone().lerp(p[j + 1], u), fat[j]) < 0) hit = max(hit, j); if (hit >= 0) lock = hit + 1; else if (a[lock] >= lim[lock]) lock++;
      }
      bones[i] = curlQ(i, a); const p = run(c, bones[i]); out.gap = max(out.gap, min(gd(p[3], fat[2]), gd(p[2], fat[1])));
    }
    const c = chain(1), index = run(chain(2), bones[2]), middle = run(chain(3), bones[3]); let best = 1e9, pick;
    const apart = (p, L) => { let m = 1; for (let j = 0; j < 3; j++) { const e = L[j + 1].clone().sub(L[j]), k = max(0, min(1, p.clone().sub(L[j]).dot(e) / e.lengthSq())); m = min(m, p.distanceTo(L[j].clone().addScaledVector(e, k))); } return m; };
    const twist = h.mirrored ? 1 : -1;
    for (let o = -1.7; o <= 1.7; o += .2) for (let u = -.5; u <= .9; u += .2) for (let v = -.1; v <= 1.1; v += .24) for (const w of [.1, .5, 1]) {
      const qs = curlQ(1, [u, v, v * w]); qs[0].premultiply(new Q().setFromAxisAngle(h.along, o * twist)); const p = run(c, qs), g3 = gd(p[3], .0088 * s), g2 = gd(p[2], .0098 * s), gm = gd(p[1].clone().lerp(p[2], .5), .011 * s); let through = 0; for (const e of [.3, .55, .8]) through += max(0, -gd(p[2].clone().lerp(p[3], e), .0085 * s) - .0015);
      const f = min(apart(p[3], index), apart(p[3], middle), apart(p[2], index)), score = abs(g3) * 55 + through * 160 + max(0, -g2) * 150 + max(0, -gm) * 120 + max(0, g2 - .02) * 6 + max(0, .0155 * s - f) * 90 - p[3].clone().sub(grip.p).dot(palmward) * 9 + .07 * (u * u + v * v * .6 + o * o * .5);
      if (score < best) { best = score; pick = qs; out.thumb = g3; }
    }
    bones[1] = pick; for (let i = 1; i < 6; i++) for (let j = 1; j < 4; j++) out.q["f" + i + j] = bones[i][j - 1]; memo.set(key, out); return out;
  }
  const grips = { revolver: .016 };
  function of(model, cast, side) {
    const d = model.userData; if (side === "R" ? d.kind === "bow" || !d.main : !d.off) return null;
    return solve(model, cast, side, side === "R" ? d.main : d.off, side === "L" ? grips[d.id] || 0 : 0);
  }
  // Blend a solved grip over whatever pose the fingers already have.
  function wrap(r, side, grip, w = 1) { if (!grip || w <= 0) return; for (const n in grip.q) { const b = r.bones[figures.ix[n + side]]; w >= 1 ? b.quaternion.copy(grip.q[n]) : b.quaternion.slerp(grip.q[n], w); } }
  const api = { of, wrap, solve, memo, stored: typeof bakedGrips === "undefined" ? null : bakedGrips };
  return api;
})();
