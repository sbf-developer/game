// Where a keel may go. The sea is felt out in cells of eight metres: deep enough in the middle and
// to every side, and part of a stretch large enough to be called sea. Lakes, rivers and closed
// coves fail that, so nothing larger than a sailing boat is ever sent, moored or raised there.
const seaway = (() => {
  const C = 8, WIDE = 130, deep = new Map(), wide = new Map(), key = (i, j) => (i + 4096) * 8192 + j + 4096, cell = u => floor(u / C), mid = i => (i + .5) * C, around = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  // Mirror Lake and Reed Lake lie in every basin, even where the sea reaches round them.
  const lake = (u, v) => { const [a, b] = basin(u, v); return hypot(a * .88, b) < 34 || hypot(u, v) > 280 && hypot((a - 57) * .88, b + 8) < 27; };
  // The highest ground under a cell: the shallowest a keel would find there.
  // The piers of the railway viaduct close the water under it to hulls and masts alike.
  const piers = (u, v) => { const r = railPath.near(u, v); return !!r && r.d < 12; };
  function shoal(i, j) { const k = key(i, j); let h = deep.get(k); if (h !== undefined) return h; const u = mid(i), v = mid(j); if (lake(u, v) || piers(u, v)) h = 9; else { h = ground(u, v); if (h < -1) for (const [a, b] of around) h = max(h, ground(u + a * 6.5, v + b * 6.5)); } if (deep.size > 90000) { deep.clear(); wide.clear(); } deep.set(k, h); return h; }
  // Is this the sea? Walk outward until enough water has been found, or none is left.
  function open(u, v) {
    const i0 = cell(u), j0 = cell(v), k0 = key(i0, j0); if (shoal(i0, j0) > -1.9) return false; if (wide.has(k0)) return wide.get(k0); const seen = new Set([k0]), q = [[i0, j0]]; let big = false;
    for (let n = 0; n < q.length; n++) { if (q.length > WIDE) { big = true; break; } for (const [a, b] of around) { const i = q[n][0] + a, j = q[n][1] + b, k = key(i, j); if (seen.has(k) || shoal(i, j) > -1.9) continue; if (wide.has(k)) { big = wide.get(k); q.length = big ? WIDE + 2 : q.length; break; } seen.add(k); q.push([i, j]); } if (big) break; }
    for (const k of seen) wide.set(k, big); return big;
  }
  // Every place that can be sailed to from here, nearest first, each knowing the one before it.
  function* reach(u, v, need = -2.6, most = 700) {
    let best = null; const i0 = cell(u), j0 = cell(v); for (let r = 0; r < 4 && !best; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (!best && shoal(i0 + a, j0 + b) < need) best = [i0 + a, j0 + b]; if (!best) return [];
    const list = [{ x: mid(best[0]), z: mid(best[1]), i: best[0], j: best[1], from: null, far: 0 }], seen = new Set([key(...best)]);
    for (let n = 0; n < list.length && list.length < most; n++) { const o = list[n]; for (const [a, b] of around) { const i = o.i + a, j = o.j + b, k = key(i, j); if (seen.has(k) || shoal(i, j) > need) continue; seen.add(k); list.push({ x: mid(i), z: mid(j), i, j, from: o, far: o.far + C }); } if (n % 24 === 23) yield; }
    return list;
  }
  const all = (...a) => { const g = reach(...a); let r; do r = g.next(); while (!r.done); return r.value; };
  // Straight water between two points.
  function clear(a, b, need = -2.6) { const d = hypot(b.x - a.x, b.z - a.z); for (let s = 0; s <= d; s += 5) { const k = s / max(1, d); if (shoal(cell(mix(a.x, b.x, k)), cell(mix(a.z, b.z, k))) > need) return false; } return true; }
  // The way to one of those places, with needless corners taken out.
  function way(o, need = -2.6) { const p = []; for (let q = o; q; q = q.from) p.unshift({ x: q.x, z: q.z }); const out = [p[0]]; for (let i = 0; i < p.length - 1;) { let j = p.length - 1; while (j > i + 1 && !clear(p[i], p[j], need)) j = j - i > 12 ? i + floor((j - i) * .6) : j - 1; out.push(p[j]); i = j; } return out; }
  return { C, shoal, open, reach, all, clear, way, lake, depth: (u, v) => shoal(cell(u), cell(v)) };
})();
