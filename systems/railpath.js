// Centre line of the double-tracked Crown & Skeld loop: valley, viaduct, summit
// halt and mountain tunnel. Everything that needs the track asks this one table.
const railPath = (() => {
  const P = [], M = Math, rad = M.PI / 180;
  for (let u = 16; u < 392; u += 12) P.push([u, 16]);
  for (let a = -90; a <= 90; a += 9) P.push([392 + 50 * M.cos(a * rad), 66 + 50 * M.sin(a * rad)]);
  P.push([380, 116.1], [368, 116.8], [357, 117.6]); for (let u = 346; u >= 290; u -= 8) P.push([u, 118]);
  P.push([278, 117], [264, 113.4], [247, 107.4], [228, 101.4], [208, 97.2], [186, 95], [164, 95], [142, 97], [120, 100], [98, 103], [76, 105], [56, 106], [36, 106]);
  for (let a = 90; a <= 266; a += 8) P.push([16 + 45 * M.cos(a * rad), 61 + 45 * M.sin(a * rad)]);
  const at4 = (p0, p1, p2, p3, t) => .5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
  const fine = []; for (let i = 0; i < P.length; i++) { const n = P.length, a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], d = P[(i + 2) % n]; for (let k = 0; k < 24; k++) fine.push([at4(a[0], b[0], c[0], d[0], k / 24), at4(a[1], b[1], c[1], d[1], k / 24)]); }
  const S = [0]; for (let i = 1; i <= fine.length; i++) { const a = fine[i - 1], b = fine[i % fine.length]; S.push(S[i - 1] + M.hypot(b[0] - a[0], b[1] - a[1])); }
  const length = S[fine.length], N = M.round(length), step = length / N, X = new Float32Array(N), Z = new Float32Array(N), Y = new Float32Array(N), A = new Float32Array(N);
  for (let i = 0, k = 0; i < N; i++) { const s = i * step; while (S[k + 1] < s) k++; const f = (s - S[k]) / (S[k + 1] - S[k]), a = fine[k], b = fine[(k + 1) % fine.length]; X[i] = a[0] + (b[0] - a[0]) * f; Z[i] = a[1] + (b[1] - a[1]) * f; }
  const chain = (u, v) => { let b = 0, d = 1e9; for (let i = 0; i < N; i++) { const q = M.hypot(X[i] - u, Z[i] - v); if (q < d) { d = q; b = i; } } return b * step; };
  // Gradients never exceed about one in twenty-five.
  const grade = [[0, 10], [376, 10], [chain(442, 66), 12.4], [chain(392, 116), 15.2], [chain(346, 118), 17], [chain(290, 118), 17], [chain(228, 101.4), 18.8], [chain(142, 97), 19], [chain(56, 106), 16], [chain(-29, 61), 12.4], [chain(4, 17.7), 10.1], [length, 10]];
  for (let i = 0; i < N; i++) { const s = i * step; let k = 0; while (k < grade.length - 2 && grade[k + 1][0] < s) k++; const [a, h] = grade[k], [b, q] = grade[k + 1]; let f = M.min(1, M.max(0, (s - a) / (b - a))); Y[i] = h + (q - h) * f; }
  const chainHold = [chain(347, 118), chain(289, 118)];
  for (let pass = 0; pass < 60; pass++) { let last = Y[N - 1]; const first = Y[0]; for (let i = 0; i < N; i++) { const s = i * step, n = i === N - 1 ? first : Y[i + 1], c = Y[i]; const flat = s < 374 || s > chainHold[0] && s < chainHold[1]; if (!flat) Y[i] = c * .5 + (last + n) * .25; last = c; } }
  for (let i = 0; i < N; i++) { const a = (i + N - 2) % N, b = (i + 2) % N; A[i] = M.atan2(Z[b] - Z[a], X[b] - X[a]); }
  const wrap = s => ((s % length) + length) % length;
  const lerpA = (a, b, f) => a + M.atan2(M.sin(b - a), M.cos(b - a)) * f;
  // Point at a chainage, `side` metres to the +z hand of an eastbound train.
  function at(s, side = 0, out = {}) { const q = wrap(s) / step, i = M.floor(q) % N, j = (i + 1) % N, f = q - M.floor(q), a = lerpA(A[i], A[j], f); out.a = a; out.x = X[i] + (X[j] - X[i]) * f - M.sin(a) * side; out.z = Z[i] + (Z[j] - Z[i]) * f + M.cos(a) * side; out.y = Y[i] + (Y[j] - Y[i]) * f; out.slope = (Y[j] - Y[i]) / step; return out; }
  const cells = new Map(), key = (i, j) => i * 4096 + j, reach = 34; for (let i = 0; i < N; i += 2) { const a = M.floor((X[i] - reach) / 16), b = M.floor((X[i] + reach) / 16), c = M.floor((Z[i] - reach) / 16), d = M.floor((Z[i] + reach) / 16); for (let p = a; p <= b; p++) for (let q = c; q <= d; q++) { const k = key(p + 512, q + 512); (cells.get(k) || cells.set(k, []).get(k)).push(i); } }
  // Nearest place on the line: distance, signed side, chainage and level.
  function near(u, v, out = {}) { const l = cells.get(key(M.floor(u / 16) + 512, M.floor(v / 16) + 512)); if (!l) return null; let b = -1, d = 1e9; for (const i of l) { const q = (X[i] - u) ** 2 + (Z[i] - v) ** 2; if (q < d) { d = q; b = i; } } if (d > reach * reach) return null; const c = M.cos(A[b]), s = M.sin(A[b]), along = (u - X[b]) * c + (v - Z[b]) * s; out.s = wrap(b * step + along); out.side = -(u - X[b]) * s + (v - Z[b]) * c; out.d = M.abs(out.side); const j = M.floor(out.s / step) % N; out.y = Y[j]; out.i = j; return out; }
  const stops = [30, 180, 346, chain(318, 118)];
  return { at, near, length, stops, wrap, chain, X, Z, Y, A, N, step, bores: [[712, 882]], spans: [[398, 578]], inBore(s) { s = wrap(s); return this.bores.find(b => s > b[0] && s < b[1]); }, onSpan(s) { s = wrap(s); return this.spans.find(b => s > b[0] && s < b[1]); } };
})();
