// Detailed vessels and aircraft. Every model keeps the dimensions its old mesh
// had, because decks, walls, sails and seats are tested against those numbers.
const shipwright = (() => {
  const { Kit } = craft, { PLANK, TIMBER, SAIL, METAL, PLATE, ROPE, WICKER, PAINT, SILK, GLASS } = craft.L;
  const oak = 0x7a4c2c, dark = 0x4a2d1c, pale = 0xa9794c, tar = 0x2a211c, gilt = 0xb8893f, iron = 0x3c4148, hemp = 0xa98e62, cream = 0xe4d6b4, navy = 0x1c3145, copper = 0x7d5a41, lamp = 0xffc56e;
  const sin1 = q => sin(min(1, max(0, q)) * PI);
  // --- shared parts ---
  function lantern(K, x_, y_, z_, s = 1) {
    K.at(x_, y_, z_, 0, 0, 0, s); K.lathe([[0, 0], [.10, 0], [.10, 0], [.12, .02], [.12, .05], [.09, .06]], METAL, gilt, { n: 8 }).lathe([[.085, .06], [.10, .16], [.085, .27]], GLASS, lamp, { n: 8, glow: 1.6, metal: 0 }).lathe([[.12, .27], [.12, .29], [.12, .29], [.07, .36], [.035, .38], [.035, .42], [0, .43]], METAL, gilt, { n: 8 });
    for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * tau; K.tube([[.092 * cos(a), .05, .092 * sin(a)], [.106 * cos(a), .16, .106 * sin(a)], [.092 * cos(a), .28, .092 * sin(a)]], .007, METAL, gilt, { n: 5 }); } K.ringAt(0, .455, 0, .03, .006, METAL, gilt, { axis: "z", seg: 12, n: 5 }); K.pop();
  }
  function barrelAt(K, x_, y_, z_, r = .24, h = .62, lie = false) { K.at(x_, y_, z_, lie ? PI / 2 : 0); K.lathe([[0, 0], [r * .86, 0], [r * .86, 0], [r * .97, h * .22], [r, h * .5], [r * .97, h * .78], [r * .86, h], [r * .86, h], [r * .80, h - .02], [0, h - .02]], PLANK, oak, { n: 20, turn: true }); for (const q of [.06, .26, .74, .94]) K.lathe([[r * (.875 + .115 * sin(q * PI)), h * q - .018], [r * (.89 + .12 * sin(q * PI)), h * q - .016], [r * (.89 + .12 * sin(q * PI)), h * q + .016], [r * (.875 + .115 * sin(q * PI)), h * q + .018]], METAL, iron, { n: 20 }); K.pop(); }
  function coil(K, x_, y_, z_, r = .17) { const P = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * tau * 5, q = r * (1 - .10 * floor(i / 12) * .5); P.push([x_ + q * cos(a), y_ + .02 + i / 60 * .09, z_ + q * sin(a)]); } K.tube(P, .016, ROPE, hemp, { seg: 90, n: 6 }); }
  function blockAt(K, x_, y_, z_, s = 1) { K.ball(x_, y_, z_, [.035 * s, .055 * s, .045 * s], TIMBER, dark, { n: 10, m: 6 }); }
  // A square sail: bolt rope, reef bands and points, clew lines. Matches battery.cloth().
  function square(K, z_, base, W, H, o = {}) {
    const deep = o.deep ?? .9, at = (q, v) => { const u = q * 2 - 1; return [u * W * (1 - .12 * v), base + H * v - .34 * (o.deep ? .5 : 1) * (1 - u * u), z_ - deep * sin(PI * v) * (1.23 - u * u)]; }, weight = (q, v, p) => max(.0001, z_ - p[2]);
    K.grid(at, 30, 18, SAIL, o.paint || ((u, v) => u < .035 || u > .965 || v < .03 ? 0x7d2a28 : cream), { sway: weight, uv: (u, v) => [u * 2 * W, v * H] });
    const off = (q, v, d) => { const p = at(q, v); p[2] -= d; return p; }, sw = p => (u, v, q) => max(.0001, z_ - q[2]);
    K.tube([...Array(13)].map((_, i) => at(i / 12, 0)), .022, ROPE, hemp, { sway: sw(), seg: 36, n: 6 }); for (const q of [0, 1]) K.tube([...Array(9)].map((_, i) => at(q, i / 8)), .02, ROPE, hemp, { sway: sw(), seg: 24, n: 6 });
    for (const v of o.reef || [.72, .84]) { K.tube([...Array(13)].map((_, i) => off(i / 12, v, .012)), .010, SAIL, 0xc9b78e, { sway: sw(), seg: 30, n: 5 }); for (let i = 1; i < 14; i++) for (const s of [-1, 1]) { const p = off(i / 14, v, s * .02), w = max(.0001, z_ - p[2]); K.tube([p, [p[0], p[1] - .09, p[2] - s * .015], [p[0] + .01, p[1] - .19, p[2] - s * .008]], .006, ROPE, hemp, { sway: () => w, n: 4, seg: 4, cap: false }); } }
    if (o.crest) { const ring = (r0, r1, n, c, wav) => K.grid((u, v) => { const a = u * tau, r = mix(r0, wav ? r1 * (1 + .38 * (abs(((u * n) % 1) - .5) * 2 - .5)) : r1, v), q = .5 + r * cos(a) / (2 * W), w = .46 + r * sin(a) / H, p = at(q, w); p[2] -= .02; return p; }, wav ? n * 4 : 40, 2, SAIL, c, { sway: sw() }); ring(0, .52, 0, o.crest); ring(.66, 1.02, 12, o.crest, true); ring(.30, .38, 0, 0xd9b56a); }
  }
  function yardArm(K, z_, h, W, r = .085) { K.tube([[-W, h, z_], [-W * .5, h + .02, z_], [0, h + .03, z_], [W * .5, h + .02, z_], [W, h, z_]], v => r * (.42 + .58 * sin1(.5 * (v < .5 ? v * 2 : 2 - v * 2)) ** .7), TIMBER, oak, { n: 12, seg: 20 }); for (const q of [-.93, -.55, 0, .55, .93]) K.ringAt(q * W, h + .02, z_, r * (abs(q) > .9 ? .62 : 1.02), .012, METAL, iron, { axis: "x", seg: 14, n: 5 }); for (const s of [-1, 1]) { K.tube([[s * W * .94, h, z_ + .05], [s * W * .7, h - .42, z_ + .12], [s * W * .35, h - .46, z_ + .12], [s * .12, h - .06, z_ + .08]], .011, ROPE, hemp, { n: 5 }); K.tube([[s * W * .95, h + .04, z_], [0, h + 1.25, z_ + .12]], .010, ROPE, tar, { n: 5 }); blockAt(K, s * W * .95, h - .07, z_); } for (let i = 0; i < 16; i++) { const u = (i + .5) / 16 * 2 - 1; K.ringAt(u * W * .92, h - .02, z_, r * .95, .009, ROPE, hemp, { axis: "x", seg: 10, n: 4 }); } }
  function mast(K, z_, y0, y1, r0, r1) { K.tube([[0, y0, z_], [0, mix(y0, y1, .5), z_], [0, y1, z_]], v => mix(r0, r1, v), TIMBER, oak, { n: 16, seg: 10 }); for (let q = y0 + .5; q < y1 - 1; q += 1.15) { const r = mix(r0, r1, (q - y0) / (y1 - y0)); K.lathe([[r, q], [r + .012, q + .01], [r + .012, q + .07], [r, q + .08]].map(p => p), METAL, iron, { n: 16 }) && 0; } }
  // Mast hoops need the mast's own axis.
  function mastAt(K, z_, y0, y1, r0, r1) { K.at(0, 0, z_); mast(K, 0, y0, y1, r0, r1); K.ball(0, y1 + .06, 0, [.075, .06, .075], METAL, gilt, { m: 7, n: 12 }); K.pop(); }
  function shrouds(K, s, u, y0, z_, top, spread, n = 4) {
    const foot = i => [s * u(z_ + (i / (n - 1) - .5) * 2 * spread), y0, z_ + (i / (n - 1) - .5) * 2 * spread], head = [s * .06, top, z_], at = (i, f) => { const p = foot(i); return p.map((v, k) => mix(v, head[k], f)); };
    for (let i = 0; i < n; i++) { K.tube([at(i, .06), at(i, 1)], .017, ROPE, tar, { n: 6 }); for (const f of [.0, .045]) { const p = at(i, f + .01); K.ball(...p, [.028, .045, .045], TIMBER, dark, { n: 9, m: 6 }); } K.tube([at(i, .01), at(i, .055)], .012, ROPE, hemp, { n: 4 }); }
    for (let f = .10; f < .9; f += .042) K.tube([at(0, f), at((n - 1) / 2, f - .003), at(n - 1, f)], .008, ROPE, tar, { n: 4, seg: 3, cap: false });
  }
  const pennant = (K, y_, z_, len, h, c) => K.grid((u, v) => [0, y_ + (v - .5) * h * (1 - .82 * u) - .10 * u, z_ + u * len], 14, 3, SAIL, (u, v) => v > .3 && v < .7 ? 0xd8b46a : c, { sway: u => -max(.002, u * len) });
  // Lofted hull. `half(z)` is the deck outline that the walking tests use.
  function hull(K, o) {
    const { L, half, keel, deck, rail, paint, stern = 1 } = o, sheer = q => rail + o.sheer * abs(q) ** 3.2;
    const at = (s, q, h) => { // q -1 (bow) .. 1 (stern), h absolute height
      const kl = keel + (q < 0 ? .62 * (-q) ** 5 : .30 * q ** 6) * (rail - keel), f = min(1, max(0, (h - kl) / (deck + .1 - kl))), e = abs(q), fine = mix(.42, 1.75, q < 0 ? e ** 1.7 : e ** 2.4), full = f <= 0 ? 0 : (1 - (1 - f) ** 2.3) ** fine, tumble = h > deck ? 1 - .035 * (h - deck) : 1.012 + .03 * sin1(f) * (1 - e);
      const zz = q * L * (1 + (q < 0 ? .030 * (f - 1) + .02 * max(0, h - deck) : .008 * (h - deck))); return [s * max(q < 0 ? .055 : stern ? .30 * o.B * f * e ** 8 : .05, half(q * L * .985) * full * tumble), max(h, kl), zz]; };
    const nz = o.nz ?? 56, bands = o.bands;
    for (const s of [-1, 1]) {
      for (const [lo, hi, n, layer, col, metal] of bands) K.grid((u, v) => at(s, u * 2 - 1, mix(typeof lo === "function" ? lo(u * 2 - 1) : lo, typeof hi === "function" ? hi(u * 2 - 1) : hi, v)), nz, n, layer, col, { flip: s > 0, metal, uv: (u, v, p) => [p[2], p[1] * 1.04 + (layer === PLANK ? p[0] * .12 * s : 0)] });
      // Inner bulwark, cap rail, wales and gilt lines follow the same surface.
      K.grid((u, v) => { const p = at(s, (u * 2 - 1) * .985, mix(deck, sheer(u * 2 - 1), v)); p[0] -= s * min(abs(p[0]), .085); return p; }, nz, 2, PAINT, paint.inner, { flip: s < 0, uv: (u, v, p) => [p[2], p[1]] });
      const line = (h, out, r, flat, layer, col, m) => K.tube([...Array(33)].map((_, i) => { const q = i / 16 - 1, p = at(s, q * .998, typeof h === "function" ? h(q) : h); p[0] += s * out; return p; }), r, layer, col, { flat, seg: 64, n: 8, metal: m });
      K.grid((u, v) => { const q = u * 2 - 1, p = at(s, q, sheer(q)); const a = v * tau; return [p[0] - s * .04 + .085 * cos(a), p[1] + .02 + .032 * sin(a), p[2]]; }, nz, 8, TIMBER, paint.rail, { uv: (u, v, p) => [p[2], v * .3] });
      for (const [h, r, c, l] of o.wales) line(h, .012, r, 1, l, c);
    }
    if (stern) { const P = [...Array(13)].map((_, i) => { const h = mix(keel + .30 * (rail - keel), sheer(1), i / 12); return [at(-1, 1, h), at(1, 1, h)]; }); K.grid((u, v) => { const r = P[Math.round(v * 12)]; return r[0].map((q, k) => mix(q, r[1][k], u) + (k === 2 ? .10 * sin1(u) : 0)); }, 10, 12, PLANK, paint.stern, {}); }
    return { at, sheer };
  }
  const planking = (K, half, L, y_, c, z0 = -.98, z1 = .98) => K.grid((u, v) => { const zz = mix(z0, z1, v) * L; return [(u * 2 - 1) * half(zz) * .985, y_, zz]; }, 12, 48, PLANK, c, { uv: (u, v, p) => [p[2], p[0]] });
  // ---------------- The Dawnstar ----------------
  function flagship() {
    const K = new Kit(), half = z_ => 3.12 * Math.sqrt(max(0, 1 - (z_ / 9) ** 2)), deck = 1.78, sheerAt = q => 2.46 + .42 * abs(q) ** 3.2;
    const H = hull(K, { L: 9, B: 3.12, half, keel: -1.75, deck, rail: 2.46, sheer: .42, nz: 72, paint: { inner: 0x7e2f2a, rail: dark, stern: oak }, bands: [[-1.9, .12, 12, PLATE, copper, .55], [.12, .98, 7, PLANK, 0x6a4128, 0], [.98, 1.58, 4, PLANK, navy, 0], [1.58, sheerAt, 6, PLANK, 0x8a5a34, 0]], wales: [[.14, .035, dark, TIMBER], [.62, .05, dark, TIMBER], [.98, .055, tar, TIMBER], [1.58, .045, gilt, METAL], [2.12, .026, gilt, METAL]] });
    planking(K, half, 9, deck, 0xb98d5c);
    for (const s of [-1, 1]) for (let j = -5; j <= 5; j++) { // gun ports with hinged lids
      const z_ = j * 1.28, p = H.at(s, z_ / 9, 1.27); if (abs(j) === 5) continue; const a = Math.atan2(H.at(s, z_ / 9 + .03, 1.27)[0] - p[0], .27) * 1; K.at(p[0] + s * .012, 1.27, p[2], 0, s > 0 ? a : a, 0); K.box(0, 0, 0, .05, .36, .40, METAL, 0x15110f, { metal: .1 }); for (const e of [-1, 1]) { K.box(s * .02, 0, e * .22, .06, .44, .045, TIMBER, gilt); K.box(s * .02, e * .20, 0, .06, .045, .46, TIMBER, gilt); } K.at(s * .05, .22, 0, 0, 0, s * .95).box(0, .17, 0, .035, .34, .40, PLANK, 0x7e2f2a).pop(); K.at(s * .06, 0, 0, 0, 0, -s * PI / 2).lathe([[.07, 0], [.075, .16], [.075, .16], [.085, .17], [.085, .20], [.05, .205], [.05, .12]], METAL, iron, { n: 14 }).pop(); K.pop();
    }
    // Stem, beakhead, figurehead, bowsprit with jib boom
    K.tube([[0, -1.2, -8.0], [0, .4, -8.85], [0, 1.6, -9.25], [0, 2.5, -9.7], [0, 2.95, -10.1]], v => .13 - .03 * v, TIMBER, dark, { n: 10, flat: .7 });
    K.tube([[0, 2.2, -8.2], [0, 3.0, -10.4], [0, 3.75, -12.6]], v => .17 - .09 * v, TIMBER, oak, { n: 14 }); for (const q of [.25, .5, .72]) K.ringAt(0, mix(2.2, 3.75, q), mix(-8.2, -12.6, q), .16 - .08 * q, .014, ROPE, hemp, { axis: "z", seg: 14, n: 5 });
    K.at(0, 2.62, -9.95, .5); K.ball(0, .05, 0, [.16, .24, .15], TIMBER, gilt, { metal: .6 }).ball(0, .42, -.02, [.11, .14, .12], TIMBER, gilt, { metal: .6 }); for (const s of [-1, 1]) { K.grid((u, v) => [s * (.10 + .62 * u), .22 + .50 * u * (1 - .4 * u) - v * (.34 - .20 * u), .06 + .42 * u - .05 * sin(v * 9)], 10, 6, TIMBER, gilt, { metal: .6 }); } for (let i = 0; i < 9; i++) { const a = i / 9 * tau; K.tube([[.09 * cos(a), .44 + .10 * sin(a), .06], [.21 * cos(a), .46 + .22 * sin(a), .08]], v => .018 * (1.05 - v), METAL, gilt, { n: 5 }); } K.pop();
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) K.tube([[s * .9, 1.75 + i * .22, -8.15], [s * .55, 1.9 + i * .22, -9.0], [s * .07, 2.3 + i * .16, -9.75]], .028, TIMBER, i % 2 ? gilt : dark, { n: 7 });
    // Rudder and stern
    K.box(0, .1, 9.12, .12, 2.9, .62, PLANK, dark, { along: 1 }); for (const h of [-.8, .2, 1.1]) K.box(0, h, 9.0, .17, .09, .66, METAL, iron);
    // Masts, yards, sails, running rigging
    for (const [z_, h] of [[-3.6, 10], [1.5, 13]]) {
      mastAt(K, z_, deck, h + 1.75, .20, .075);
      square(K, z_ - .23, 4.87, 4.48, 3.64, { crest: z_ > 0 ? 0x8c3a2c : 0 }); square(K, z_ - .23, 9.1, 3.13, h - 8.33, { reef: [.8] });
      yardArm(K, z_ - .23, 4.87 + 3.64 + .05, 4.35, .10); yardArm(K, z_ - .23, .85 + h, 2.95, .075); yardArm(K, z_ - .23, 4.62, 4.62, .085);
      pennant(K, h + 1.45, z_ + .05, 2.6, .62, 0x9d2c2a);
      for (const s of [-1, 1]) { shrouds(K, s, q => half(q) * 1.0, deck + .5, z_ + .35, 8.6, .95, 5); K.tube([[s * 4.3, 4.62, z_ - .23], [s * 3.4, 3.4, z_ + 1.2], [s * half(z_ + 2.4) * .97, 2.5, z_ + 2.4]], .012, ROPE, hemp, { n: 5 }); K.tube([[s * .5, 8.7, z_ + .1], [s * half(z_ + 2.9) * .98, 2.55, z_ + 2.9]], .013, ROPE, tar, { n: 5 }); }
      K.box(0, deck + .30, z_ + .55, 1.3, .10, .14, TIMBER, oak); for (const s of [-1, 1]) K.box(s * .5, deck + .16, z_ + .55, .11, .32, .11, TIMBER, dark); for (let i = -4; i <= 4; i++) K.lathe([[0, 0]], METAL, gilt) && K.tube([[i * .13, deck + .22, z_ + .55], [i * .13, deck + .48, z_ + .55]], .015, TIMBER, pale, { n: 6 }); coil(K, .42, deck, z_ + .95, .16); coil(K, -.45, deck, z_ + .98, .15);
    }
    K.tube([[0, 8.7, -3.6], [0, 3.62, -12.2]], .018, ROPE, tar, { n: 6 }); K.tube([[0, 11.2, -3.6], [0, 3.78, -12.6]], .014, ROPE, tar, { n: 6 }); K.tube([[0, 9.2, 1.5], [0, 2.3, -3.3]], .018, ROPE, tar, { n: 6 }); K.tube([[0, 14.2, 1.5], [0, 11.3, -3.6]], .012, ROPE, tar, { n: 5 }); K.tube([[0, 12.6, 1.5], [0, 4.5, 7.3]], .014, ROPE, tar, { n: 5 });
    // Two staysails between bowsprit and foremast
    for (const [a, b, c] of [[[0, 8.0, -4.2], [0, 3.95, -11.2], [.55, 3.35, -5.0]], [[0, 6.2, -4.4], [0, 3.35, -9.6], [.35, 3.15, -5.4]]]) K.grid((u, v) => { const p = [0, 1, 2].map(k => mix(mix(a[k], b[k], v), c[k], u * 1)); p[0] += .42 * sin(PI * u) * sin(PI * v); return p; }, 10, 12, SAIL, u => u > .95 ? 0x7d2a28 : cream, {});
    // Foremast rungs and lookout top
    for (let j = 0; j < 13; j++) { K.tube([[-.33, 2 + j * .345, -3.28], [.33, 2 + j * .345, -3.28]], .024, TIMBER, pale, { n: 7 }); } for (const s of [-1, 1]) K.tube([[s * .33, 1.78, -3.28], [s * .33, 6.6, -3.28]], .03, TIMBER, dark, { n: 7 });
    K.at(0, 0, -3.6).lathe([[.12, 6.34], [1.0, 6.42], [1.06, 6.44], [1.06, 6.44], [1.06, 6.56], [1.06, 6.56], [0, 6.59]], PLANK, oak, { n: 28, uv: (u, v) => [u * 5, v * .5] }); for (let i = 0; i < 14; i++) { const a = i / 14 * tau; if (abs(sin(a)) > .92 && sin(a) > 0) continue; K.tube([[1.02 * cos(a), 6.56, 1.02 * sin(a)], [1.04 * cos(a), 7.08, 1.04 * sin(a)]], .018, TIMBER, dark, { n: 6 }); } K.ringAt(0, 7.1, 0, 1.04, .026, ROPE, hemp, { arc: tau * .82, from: PI * .68 }).pop();
    // Gratings, hatch, capstan-free working deck, casks and coils against the rail
    for (const z_ of [-1.1, -5.2]) { K.box(0, deck + .035, z_, 1.35, .07, 1.05, TIMBER, dark); for (let i = -5; i <= 5; i++) { K.box(i * .115, deck + .075, z_, .035, .03, .95, TIMBER, pale); K.box(0, deck + .078, z_ + i * .085, 1.25, .028, .03, TIMBER, pale); } }
    for (const [a, b] of [[2.55, -3.0], [2.5, -.4], [-2.5, -2.6]]) barrelAt(K, a, deck, b, .22, .58); coil(K, -2.35, deck, .3); coil(K, 1.9, deck, -5.6);
    // Great cabin: panelled, glazed, with a railed roof
    const cz = 5.5, col = 0x4e2f1f;
    for (const s of [-1, 1]) {
      K.box(s * 1.71, deck + .48, cz, .13, .96, 3.28, PLANK, col); K.box(s * 1.71, 3.85, cz, .13, .50, 3.28, PLANK, col); for (let i = 0; i < 4; i++) { const v = 3.96 + (i + .5) * .79; K.box(s * 1.785, deck + .48, v, .03, .62, .56, PAINT, navy); K.box(s * 1.80, deck + .48, v, .02, .44, .38, PAINT, 0x27455c); }
      K.grid((u, v) => [s * 1.715, 2.74 + v * .87, 3.98 + u * 3.1], 1, 1, GLASS, 0xe8d9a0, { glow: .55, uv: (u, v) => [u * 3.1, v * .87] });
      for (let i = 0; i <= 4; i++) { const v = 3.96 + i * .79; K.box(s * 1.73, 3.17, v, .16, .92, .10, TIMBER, dark); K.at(s * 1.80, 0, v).lathe([[.05, 2.72], [.035, 2.8], [.03, 3.1], [.035, 3.5], [.055, 3.6]], METAL, gilt, { n: 10 }).pop(); } for (const h of [2.70, 3.63, 4.06]) K.box(s * 1.75, h, cz, .19, .07, 3.36, TIMBER, h > 4 ? gilt : dark);
      for (const v of [3.95, 7.09]) { K.box(s * 1.72, 2.93, v, .23, 2.34, .23, TIMBER, dark); for (const h of [2.0, 3.3]) K.box(s * 1.72, h, v, .27, .07, .27, METAL, gilt); }
      K.box(s * 1.08, 2.9, 3.94, 1.25, 2.28, .115, PLANK, col); K.box(s * 1.12, 2.4, 3.87, .72, .82, .03, PAINT, navy); K.grid((u, v) => [s * 1.12 + (u - .5) * .66, 3.0 + v * .66, 3.872], 1, 1, GLASS, 0xe8d9a0, { glow: .55 }); K.box(s * .46, 2.9, 3.94, .10, 2.28, .20, TIMBER, dark);
      K.box(s * 1.22, 2.0, 5.69, .75, .46, 2.2, PLANK, dark); K.box(s * 1.22, 2.27, 5.66, .72, .10, 2.14, SAIL, 0x31536a); K.ball(s * 1.22, 2.38, 6.5, [.30, .08, .17], SAIL, cream);
      lantern(K, s * 1.55, 3.05, 7.45, 1.15); lantern(K, s * .81, 2.76, 3.74, .75); K.tube([[s * 1.55, 3.56, 7.45], [s * 1.55, 3.72, 7.35], [s * 1.55, 3.72, 7.12]], .018, METAL, iron, { n: 6 });
    }
    K.box(0, 3.95, 3.94, .92, .26, .2, TIMBER, dark); K.box(0, 2.25, 7.11, 3.47, .94, .14, PLANK, col); K.box(0, 3.85, 7.11, 3.47, .5, .14, PLANK, col); K.grid((u, v) => [(u - .5) * 3.3, 2.72 + v * .9, 7.13], 1, 1, GLASS, 0xe8d9a0, { glow: .7, uv: (u, v) => [u * 3.3, v * .9] }); for (let i = -3; i <= 3; i++) K.box(.55 * i, 3.17, 7.13, .07, .92, .13, TIMBER, gilt); for (const h of [2.70, 3.62, 4.05]) K.box(0, h, 7.13, 3.6, .07, .2, TIMBER, gilt);
    K.at(0, 3.84, 7.24, PI / 2); K.lathe([[0, .05], [.09, .045], [.10, 0]], PAINT, 0x2e8b90, { n: 16 }); for (let i = 0; i < 16; i++) { const a = i / 16 * tau, l = i % 2 ? .16 : .25; K.tube([[.09 * cos(a), .02, .09 * sin(a)], [l * cos(a), .012, l * sin(a)]], v => .022 * (1.08 - v), METAL, gilt, { n: 5 }); } K.pop();
    K.grid((u, v) => [(u - .5) * 3.86, 4.18 + .10 * sin1(u), 3.70 + v * 3.62], 14, 2, PLANK, 0x8d6844, { uv: (u, v, p) => [p[2], p[0]] }); K.box(0, 4.13, cz, 3.9, .12, 3.64, TIMBER, dark); K.box(0, 4.20, 3.70, 3.94, .06, .06, METAL, gilt); K.box(0, 4.20, 7.32, 3.94, .06, .06, METAL, gilt);
    for (const s of [-1, 1]) { for (let i = 0; i <= 9; i++) K.at(s * 1.86, 4.2, 3.78 + i * .384).lathe([[.035, 0], [.022, .06], [.034, .18], [.018, .30], [.03, .38]], TIMBER, cream, { n: 8 }).pop(); K.box(s * 1.86, 4.6, cz, .09, .05, 3.6, TIMBER, dark); }
    // Binnacle and wheel pedestal
    K.box(0, 2.32, 2.92, .22, 1.08, .20, TIMBER, dark); K.box(0, 2.0, 2.92, .34, .10, .30, TIMBER, oak); K.at(.62, deck, 2.45).lathe([[.17, 0], [.17, 0], [.13, .08], [.11, .7], [.16, .82], [.16, .82], [.16, .92], [0, .93]], TIMBER, oak, { n: 16 }).lathe([[.12, .93], [.10, 1.02], [0, 1.06]], METAL, gilt, { n: 16 }).pop();
    // Anchors
    for (const s of [-1, 1]) { const p = H.at(s, -.80, 1.9); K.at(p[0] + s * .10, 1.75, p[2], 0, 0, s * .12); K.tube([[0, .5, 0], [0, -.55, 0]], .035, METAL, iron, { n: 8 }); K.tube([[0, -.30, -.42], [0, -.52, -.24], [0, -.62, 0], [0, -.52, .24], [0, -.30, .42]], .035, METAL, iron, { n: 8 }); K.box(0, .42, 0, .09, .09, .75, TIMBER, dark); K.ringAt(0, .60, 0, .09, .016, METAL, iron, { axis: "z", seg: 14 }); K.pop(); }
    const m = brig.children[0]; K.geometry(m.geometry); m.material = craft.mat; m.castShadow = m.receiveShadow = true; m.rotation.set(0, 0, 0);
    // Ship's wheel
    const W = new Kit(); W.ringAt(0, 0, 0, .47, .036, TIMBER, oak, { axis: "z", seg: 40, n: 10 }).ringAt(0, 0, .03, .47, .012, METAL, gilt, { axis: "z", seg: 40, n: 6 }).ringAt(0, 0, 0, .20, .016, METAL, gilt, { axis: "z", seg: 26 }); for (let j = 0; j < 10; j++) { const a = j / 10 * tau, q = (r, w) => [r * cos(a), r * sin(a), 0]; W.tube([q(.06), q(.2), q(.34), q(.47), q(.53), q(.60), q(.66)], v => .017 + .011 * sin1(v * 3 % 1) + (v > .86 ? .004 : 0), TIMBER, dark, { n: 8, seg: 24 }); } W.at(0, 0, 0, PI / 2).lathe([[0, -.09], [.08, -.09], [.095, -.05], [.095, .05], [.08, .09], [0, .11]], METAL, gilt, { n: 18 }).pop();
    helm.wheel.traverse(o => { if (o.isMesh) { W.geometry(o.geometry); o.material = craft.mat; } });
  }
  // ---------------- Clinker skiff ----------------
  function skiffHull() {
    const K = new Kit(), L = 2.35, half = q => .96 * (1 - abs(q) ** 2.5) ** .72, rail = q => .60 + .74 * abs(q) ** 3.4, keel = q => -.34 + .72 * abs(q) ** 5, N = 7;
    const at = (s, q, f) => { const k = keel(q), r = rail(q), w = half(q) * sin(min(1, f) * 1.42) ** .72 / sin(1.42) ** .72; return [s * max(.022, w), mix(k, r, f ** 1.18), q * (L - .16 * (1 - f))]; };
    for (const s of [-1, 1]) {
      for (let j = 0; j < N; j++) K.grid((u, v) => { const q = u * 2 - 1, p = at(s, q, (j + v * 1.10) / N * .97); p[0] += s * (.020 * (1 - v)) * (1 - abs(q) ** 6); return p; }, 34, 2, TIMBER, [0x8a5a34, 0x7a4d2c, 0x93623a][j % 3], { flip: s > 0, uv: (u, v, p) => [p[2] + j * .7, v * .17 + j * .23] });
      K.grid((u, v) => { const q = (u * 2 - 1) * .97, p = at(s, q, .30 + v * .70); p[0] -= s * .045 * min(1, abs(p[0]) * 4); return p; }, 34, 4, PLANK, 0x8f663f, { flip: s < 0, uv: (u, v, p) => [p[2], p[1]] });
      for (let j = 0; j < N; j++) for (let i = -9; i <= 9; i++) { const p = at(s, i / 10.5, (j + .10) / N * .97); K.ball(p[0] + s * .024, p[1], p[2], .009, METAL, 0x6b6257, { n: 6, m: 4 }); }
      K.tube([...Array(25)].map((_, i) => at(s, i / 12 - 1, 1)), .032, TIMBER, dark, { seg: 50, n: 8 }); K.tube([...Array(25)].map((_, i) => { const p = at(s, (i / 12 - 1) * .98, .93); p[0] += s * .02; return p; }), .013, TIMBER, gilt, { seg: 50, n: 6 });
      for (let i = -5; i <= 5; i++) K.tube([0, .25, .5, .75, 1].map(f => { const p = at(s, i / 6.4, .28 + f * .68); p[0] -= s * .058; return p; }), .021, TIMBER, 0x6b442a, { n: 6 });
      for (const z_ of [-.10, .92]) { const p = at(s, z_ / L, 1); K.box(p[0], p[1] + .05, p[2], .05, .08, .20, TIMBER, dark); for (const e of [-1, 1]) K.tube([[p[0], p[1] + .06, p[2] + e * .06], [p[0], p[1] + .19, p[2] + e * .045]], .014, TIMBER, oak, { n: 6 }); }
      // Shipped oars
      K.tube([[s * .62, .72, -1.25], [s * .66, .62, 1.05]], .021, TIMBER, pale, { n: 8 }); K.grid((u, v) => { const a = u * tau; return [s * (.62 - .008 * v) + .085 * cos(a) * sin1(.2 + v * .7), .724 + .012 * sin(a), -1.25 - v * .52]; }, 12, 7, TIMBER, 0xb98d5c, { wrap: true });
      K.tube([[s * .045, 3.95, -.56], [s * .84, .66, -.02]], .012, ROPE, hemp, { n: 5 }); K.tube([[s * 1.16, 1.18, -.62], [s * .8, .75, .75]], .010, ROPE, hemp, { n: 5 }); blockAt(K, s * .83, .74, 0, .7);
    }
    for (const e of [-1, 1]) K.tube([[0, keel(0) - .05, 0], [0, -.33, e * 1.4], [0, .15, e * 2.2], [0, .95, e * 2.42], [0, 1.5, e * 2.46], [0, 1.78, e * 2.36], [0, 1.84, e * 2.22], [0, 1.74, e * 2.14], [0, 1.66, e * 2.20]], v => .055 - .030 * max(0, v - .45), TIMBER, dark, { n: 9, seg: 40 });
    K.grid((u, v) => { const z_ = (v * 2 - 1) * 1.92; return [(u * 2 - 1) * half(z_ / L) * .86, .425, z_]; }, 6, 24, PLANK, 0xa2784e, { uv: (u, v, p) => [p[2], p[0]] });
    for (const [z_, c] of [[1.1, 0xa2784e], [-1.35, 0xa2784e]]) K.box(0, .57, z_, 1.62 * half(z_ / L), .05, .27, TIMBER, c); K.box(0, .50, -.57, .5, .14, .26, TIMBER, dark);
    K.at(0, 0, -.57); mast(K, 0, .2, 4.1, .062, .036); K.ball(0, 4.14, 0, .05, METAL, gilt, { n: 10, m: 6 }); K.pop();
    square(K, -.62, 1.2, 1.22, 2.5, { deep: .42, reef: [.62, .8], paint: (u, v) => floor(u * 8) % 2 ? 0xa33c2c : 0xe2d2ab }); yardArm(K, -.62, 3.75, 1.24, .042); pennant(K, 4.05, -.54, .85, .2, 0xa33c2c);
    K.tube([[0, 4.0, -.57], [0, 1.6, -2.35]], .010, ROPE, hemp, { n: 5 }); K.tube([[0, 4.0, -.57], [0, 1.5, 2.35]], .010, ROPE, hemp, { n: 5 });
    K.box(0, .32, 2.44, .045, 1.5, .26, TIMBER, oak, { along: 1 }); K.tube([[0, 1.08, 2.42], [0, 1.06, 1.95], [.05, 1.0, 1.55]], .021, TIMBER, dark, { n: 7 }); coil(K, .36, .43, 1.62, .11); barrelAt(K, -.36, .43, 1.62, .13, .34);
    K.geometry(vessel.geometry); scene.traverse(o => { if (o.isMesh && o.geometry === vessel.geometry) { o.material = craft.mat; o.castShadow = o.receiveShadow = true; } });
  }
  // ---------------- Warships ----------------
  function warship(id, cloth, large) {
    const K = new Kit(), L = 4.85, half = z_ => 1.80 * Math.sqrt(max(0, 1 - (z_ / L) ** 2)) ** .9, deck = 1.17, style = [{ hull: 0x7a4c2c, band: navy }, { hull: 0x3f3029, band: 0x54646c }, { hull: 0x5b3a28, band: 0x86332d }, { hull: 0x9a6b3e, band: 0x2f6f6c }][id] || { hull: oak, band: navy }, c = "#" + new T.Color(cloth).getHexString(), flag = new T.Color(cloth).getHex();
    const H = hull(K, { L, B: 1.8, half, keel: -.95, deck, rail: 1.54, sheer: id === 1 ? .95 : .42, nz: 48, paint: { inner: flag, rail: dark, stern: style.hull }, bands: [[-1, .06, 8, PLATE, id === 1 ? tar : copper, id === 1 ? .1 : .5], [.06, .64, 5, PLANK, style.hull, 0], [.64, 1.05, 3, PLANK, style.band, 0], [1.05, q => 1.54 + (id === 1 ? .95 : .42) * abs(q) ** 3.2, 4, PLANK, 0x8a5a34, 0]], wales: [[.08, .025, dark, TIMBER], [.62, .035, tar, TIMBER], [1.06, .028, gilt, METAL]] });
    planking(K, half, L, deck, 0xb08555);
    K.box(0, 1.60, 2.66, 1.9, .72, 1.51, PLANK, style.hull); K.box(0, 2.0, 2.66, 2.1, .08, 1.68, TIMBER, flag); for (const s of [-1, 1]) { K.grid((u, v) => [s * .955, 1.55 + v * .34, 2.05 + u * 1.2], 1, 1, GLASS, 0xf2d79a, { glow: .7, uv: (u, v) => [u * 1.2, v * .34] }); for (let i = 0; i < 4; i++) K.box(s * .97, 1.72, 2.05 + i * .4, .05, .4, .05, TIMBER, gilt); lantern(K, s * .8, 2.05, 3.42, .7); shrouds(K, s, half, deck + .32, .35, 6.4, .7, 4); }
    mastAt(K, 0, deck, 8.05, .12, .05); pennant(K, 7.75, .05, 2.3, .5, flag);
    if (id === 3) { for (const sgn of [1]) K.grid((u, v) => { const a = [mix(-2.3, 2.0, v), mix(1.95, 7.2, v), -.1], b = [mix(-2.3, 2.0, v) + (1 - v) * 3.6, 2.0 + v * 5.2, -.1]; return [mix(a[0], b[0], u), mix(a[1], b[1], u) - .2 * sin1(u) * (1 - v), -.1 - .8 * sin(PI * u) * sin(PI * v) ** .8 * (1 - v * .4)]; }, 18, 18, SAIL, (u, v) => floor(v * 9) % 3 === 1 ? flag : 0xeadcb8, { sway: (u, v, p) => max(.0001, -.1 - p[2]) }); K.tube([[-2.6, 1.6, -.08], [-.2, 4.6, -.08], [2.2, 7.5, -.08]], v => .05 * (1.2 - abs(v - .5)), TIMBER, oak, { n: 9 }); }
    else { square(K, 0, 2.56, 2.11, 4.27, { reef: id === 2 ? [] : [.74, .87], crest: id === 2 ? 0 : flag, paint: id === 2 ? (u, v) => 0xa8462f : (u, v) => id === 1 ? (floor(u * 9) % 2 ? 0xd9d3c4 : flag) : cream }); yardArm(K, 0, 6.88, 2.05, .065); if (id === 2) for (let j = 0; j < 7; j++) { const v = (j + .5) / 7.2; K.tube([...Array(9)].map((_, i) => { const u = i / 4 - 1; return [u * 2.11 * (1 - .12 * v), 2.56 + 4.27 * v - .34 * (1 - u * u), -.9 * sin(PI * v) * (1.23 - u * u) - .02]; }), .024, TIMBER, 0xc49a55, { n: 6, seg: 16, sway: (a, b, p) => max(.0001, -p[2]) }); } else yardArm(K, 0, 2.38, 2.15, .055); }
    // Prow by region: ram, dragon, lotus scroll, crescent
    K.tube([[0, -.4, -L * .9], [0, .6, -L], [0, 1.7, -L - .30], id === 1 ? [0, 2.7, -L - .42] : [0, 2.15, -L - .5]], v => .09 - .03 * v, TIMBER, dark, { n: 9 });
    if (id === 1) { K.ball(0, 2.85, -L - .52, [.13, .14, .24], TIMBER, dark, { n: 10 }).ball(0, 2.80, -L - .80, [.08, .07, .15], TIMBER, dark, { n: 10 }); for (const s of [-1, 1]) K.tube([[s * .08, 2.95, -L - .42], [s * .16, 3.12, -L - .30], [s * .15, 3.25, -L - .16]], v => .03 * (1.1 - v), METAL, gilt, { n: 6 }); } else { K.tube([[0, 1.55, -L + .5], [0, 2.1, -L - .6], [0, 2.55, -L - 1.6]], v => .08 - .04 * v, TIMBER, oak, { n: 9 }); K.ball(0, 2.2, -L - .58, [.12, .16, .12], METAL, gilt); }
    K.tube([[0, 6.6, 0], [0, 2.3, -L - .9]], .013, ROPE, tar, { n: 5 }); K.tube([[0, 7.2, 0], [0, 2.1, 3.3]], .012, ROPE, tar, { n: 5 }); K.box(0, .15, L + .05, .08, 1.8, .4, PLANK, dark, { along: 1 }); barrelAt(K, -.9, deck, -1.9, .17, .44); barrelAt(K, -.55, deck, -2.2, .17, .44); coil(K, .8, deck, -2.3, .13); K.box(0, deck + .03, -1.05, .9, .06, .7, TIMBER, dark); for (let i = -4; i <= 4; i++) K.box(i * .09, deck + .07, -1.05, .03, .03, .62, TIMBER, pale);
    for (const s of [-1, 1]) for (let i = -3; i <= 3; i++) { const p = H.at(s, (i * .8 + .4) / L, 1.36); K.at(p[0] + s * .05, 1.36, p[2], 0, 0, -s * PI / 2).lathe([[0, .10], [.05, .09], [.055, .05], [.24, .03], [.26, 0]], i % 2 ? PAINT : TIMBER, i % 2 ? flag : cream, { n: 18 }).lathe([[.262, -.005], [.275, .012], [.262, .03]], METAL, iron, { n: 18 }).pop(); }
    if (large) { mastAt(K, -2.36, deck, 5.7, .083, .045); K.grid((u, v) => { const a = [0, mix(1.45, 5.5, v), mix(-L - .6, -2.4, v)], b = [0, mix(1.9, 5.5, v), -2.4]; const p = a.map((q, k) => mix(q, b[k], u)); p[0] += .4 * sin(PI * u) * sin(PI * v); return p; }, 10, 12, SAIL, cream); }
    return K.mesh();
  }
  // ---------------- Balloon ----------------
  const smoothProfile = q => { const P = balloonProfile, f = q * (P.length - 1), i = min(P.length - 2, floor(f)), u = f - i, g = k => { const [a, b, c, d] = [P[max(0, i - 1)][k], P[i][k], P[i + 1][k], P[min(P.length - 1, i + 2)][k]]; return .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3); }; return [max(0, g(1)), g(0)]; };
  function envelope(color) {
    const K = new Kit(), navy_ = 0x173349, radius = (r, a) => r * (1 - .042 * cos(12 * a) - .010 * cos(24 * a)), at = (u, q, off = 0) => { const [r, h] = smoothProfile(q), a = u * tau, k = max(.02, radius(r, a) + off); return [sin(a) * k, h, cos(a) * k]; }, sway = (u, v, p) => max(.0001, sin(((p[1] - 4.5) * PI) / 8.15)) * .36;
    const paint = (u, v, p) => { const h = p[1], g = floor(u * 12 + .001) % 12, s = (u * 12) % 1; if (h < 4.72 || h > 12.42) return gilt; if (h < 5.7 || h > 11.6) return navy_; if (abs(h - 5.76) < .09 || abs(h - 11.5) < .09) return 0xd3a850; return g % 3 === 0 ? 0xeadbb8 : color; };
    K.grid((u, v) => at(u, v), 144, 64, SILK, paint, { wrap: true, sway, flip: false, uv: (u, v, p) => [u * 24, p[1]] });
    // Inlaid diamonds are cut as their own cloth so their edges stay straight.
    const lift = (u, h, off) => { let lo = 0, hi = 1; for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; smoothProfile(m)[1] < h ? lo = m : hi = m; } return at(u, lo, off); };
    for (let i = 0; i < 12; i++) { const c = (i + .5) / 12, dia = (k, off, col) => K.grid((u, v) => { const h = v * 2 - 1, w = (1 - abs(h)) * k * .036; return lift(c + (u * 2 - 1) * w, 8.9 + h * 1.75 * k, off); }, 6, 24, SILK, col, { sway, uv: (u, v, p) => [u * 1.2, p[1]] }); dia(1, .014, 0xd3a850); dia(.80, .022, i % 3 ? color : 0xeadbb8); dia(.46, .030, i % 2 ? 0xe9d3a0 : navy_); }
    for (let i = 0; i < 12; i++) K.tube([...Array(22)].map((_, j) => at(i / 12, .004 + j / 21 * .985, .018)), .013, ROPE, hemp, { seg: 44, n: 5, sway, cap: false });
    for (const q of [.24, .47, .70]) K.tube([...Array(49)].map((_, j) => at(j / 48, q, .012)), .010, ROPE, hemp, { seg: 96, n: 5, sway, cap: false });
    // Load patches round the skirt and a crown ring
    for (let i = 0; i < 12; i++) { const p = at(i / 12, .012, .02); K.ringAt(p[0], p[1] - .05, p[2], .035, .008, METAL, gilt, { axis: "z", seg: 10, n: 5 }); } K.ringAt(0, 12.6, 0, .30, .03, METAL, gilt, { seg: 28 });
    return K;
  }
  function basket() {
    const K = new Kit(), W = 1.22, D = .98, wall = (u, v) => { const a = u * tau, c = cos(a), s = sin(a), e = .30, q = [Math.sign(c) * abs(c) ** e, Math.sign(s) * abs(s) ** e], b = 1 + .045 * sin1(v) - .02 * (1 - v); return [q[0] * W * b, .06 + v * .84, q[1] * D * b]; };
    K.grid(wall, 72, 7, WICKER, 0xb98a52, { wrap: true, uv: (u, v) => [u * 7.6, v * .84] }); K.grid((u, v) => { const p = wall(u, v); return [p[0] * .955, p[1], p[2] * .945]; }, 72, 5, WICKER, 0xa87a46, { wrap: true, flip: true, uv: (u, v) => [u * 7.6, v * .84] });
    const rim = (v, r, l, c, o = {}) => K.tube([...Array(49)].map((_, i) => { const p = wall(i / 48, v); return [p[0] * .98, p[1], p[2] * .98]; }), r, l, c, { seg: 120, n: 10, ...o }); rim(1.02, .052, SAIL, 0x5b3420); rim(.02, .045, TIMBER, dark); rim(.5, .020, WICKER, 0x8a5f33); for (let i = 0; i < 44; i++) { const p = wall(i / 44, 1.02); K.at(p[0] * .98, p[1], p[2] * .98, 0, -Math.atan2(p[2], p[0]), 0).ringAt(0, 0, 0, .054, .006, ROPE, 0xd9c391, { axis: "z", seg: 10, n: 4 }).pop(); }
    K.box(0, .09, 0, 2.3, .08, 1.84, PLANK, oak); for (const s of [-1, 1]) K.box(s * .7, .02, 0, .10, .08, 2.0, TIMBER, dark);
    for (const s of [-1, 1]) for (const e of [-1, 1]) { const f = [s * 1.12, .10, e * .90]; K.tube([f, [s * 1.10, 1.0, e * .88], [s * .72, 2.6, e * .60], [s * .42, 3.78, e * .40]], .026, SAIL, 0x6a3f27, { n: 9 }); K.tube([[s * .42, 3.86, e * .40], [s * .60, 4.45, e * .44]], .010, ROPE, hemp, { n: 5 });
      for (const l of [.3, .62]) K.ringAt(s * 1.17, l, e * .94, .05, .012, ROPE, hemp, { seg: 12, n: 5 });
      // Sandbags hung from toggles
      K.at(s * 1.32, .34, e * .42, 0, e, .06 * s).lathe([[0, 0], [.09, .01], [.125, .08], [.12, .20], [.075, .29], [.035, .32], [.055, .37], [.03, .38]], SAIL, 0xa98a5c, { n: 14 }).tube([[0, .33, 0], [-s * .06, .5, 0], [-s * .10, .56, 0]], .009, ROPE, hemp, { n: 5 }).pop(); }
    // Burner frame: hoop, coil, fuel flasks and gauge
    K.ringAt(0, 3.82, 0, .56, .032, METAL, 0x8c6a3a).ringAt(0, 3.62, 0, .16, .016, METAL, gilt); for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * tau; K.tube([[.56 * cos(a), 3.82, .56 * sin(a)], [.18 * cos(a), 3.74, .18 * sin(a)]], .018, METAL, iron, { n: 7 }); }
    K.at(0, 3.62, 0).lathe([[0, 0], [.07, 0], [.09, .04], [.09, .10], [.09, .10], [.14, .13], [.20, .30], [.215, .30], [.15, .11]], METAL, 0xb87545, { n: 24 }).pop(); K.tube([...Array(46)].map((_, i) => { const a = i / 45 * tau * 5; return [.185 * cos(a), 3.74 + i / 45 * .17, .185 * sin(a)]; }), .011, METAL, 0xc98654, { seg: 130, n: 6 });
    K.at(.98, .14, -.62).lathe([[0, 0], [.13, 0], [.15, .04], [.15, .46], [.11, .55], [.04, .58], [.04, .64], [0, .65]], METAL, 0x8f6b3e, { n: 20 }).pop(); K.at(.70, .14, -.70).lathe([[0, 0], [.11, 0], [.13, .04], [.13, .40], [.09, .48], [.035, .5], [.035, .56], [0, .57]], METAL, 0x9d5d35, { n: 20 }).pop(); K.tube([[.98, .78, -.62], [1.02, 1.6, -.66], [.70, 2.9, -.5], [.3, 3.7, -.2], [.1, 3.66, 0]], .013, METAL, 0xb87545, { n: 6 });
    coil(K, -.75, .13, -.55, .18); for (const s of [-1, 1]) lantern(K, s * 1.24, .95, 0, .5); K.tube([[-1.24, .84, .3], [-1.45, .2, .5], [-1.42, -.1, .55]], .012, ROPE, hemp, { n: 5 });
    return K;
  }
  function flameKit(k) { const K = new Kit(); K.lathe([[.02, 0], [.14, .10], [.19, .28], [.13, .62], [.05, .98], [0, 1.18]].map(([r, h]) => [r * k, h * (k < 1 ? .72 : 1)]), SAIL, 0xffffff, { n: 14 }); return K; }
  const fireMat = c => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .62, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false });
  const outer = fireMat(0xff7a1c), core = fireMat(0xffe7a0), blue = fireMat(0x3d7dff);
  function balloon(b, i) {
    const old = b.g.children[0], K = basket(); K.geometry(old.geometry); old.material = craft.mat; old.castShadow = old.receiveShadow = true;
    const env = envelope([0x9f2f2f, 0x246178, 0x2a6b52, 0xb0662a][i % 4]); env.geometry(b.cloth.geometry); b.cloth.material = craft.surface(true); b.cloth.restShape = undefined; b.cloth.castShadow = true; b.fabric = b.cloth.material.userData.cloth; b.fabric.sagAt.value.set(4.5, 8.2);
    const F = flameKit(1); F.geometry(b.flame.geometry); b.flame.material = outer; b.flame.add(new T.Mesh(flameKit(.55).geometry(), core), new T.Mesh(flameKit(.34).geometry(), blue)); b.flame.position.y = 3.86; const l = b.glow = new T.PointLight(0xffa24a, 0, 9, 1.6); l.position.set(0, 5.4, 0); b.g.add(l);
  }
  // ---------------- Airship envelope, engines and gondola trim ----------------
  function airship(c) {
    const K = new Kit(), body = a => { const s = sin(a); return 4.36 * s * (1 + .12 * cos(a)); }, teal = 0x1c4a52;
    const at = (u, v, off = 0) => { const a = v * PI, r = body(a), t_ = u * tau, rib = .985 + .015 * cos(t_ * 16) ** 2 + .012 * abs(cos(a * 9)) ** 6, k = max(.004, r * rib + off); return [k * sin(t_), 8.35 + k * .94 * cos(t_), -16.5 * cos(a)]; };
    K.grid(at, 96, 120, SILK, (u, v, p) => { const z_ = p[2]; if (v < .115 || v > .925) return 0x7f2b2a; if (abs(v - .125) < .010 || abs(v - .915) < .010) return 0xc9a052; if (abs(v - .27) < .012 || abs(v - .74) < .012) return 0x7f2b2a; const f = u * 8 % 1; if (abs(u - .25) < .045 || abs(u - .75) < .045) return 0x7f2b2a; if (abs(abs(u - .5) - .25) < .058) return 0xc9a052; return floor(u * 32) % 4 === 0 ? 0xd1b179 : 0xe6d5ab; }, { wrap: true, flip: true, uv: (u, v, p) => [p[2], u * 26] });
    // Transverse rings and net lines read as rigid framing beneath the fabric.
    for (let j = 1; j < 9; j++) K.tube([...Array(41)].map((_, i) => at(i / 40, j / 9, .02)), .022, ROPE, hemp, { seg: 80, n: 5, cap: false }); for (let i = 0; i < 16; i++) K.tube([...Array(25)].map((_, j) => at(i / 16, .03 + j / 24 * .94, .014)), .011, ROPE, hemp, { seg: 48, n: 4, cap: false });
    c.skin.geometry = K.geometry(); c.skin.material = craft.surface(true); c.fabric = c.skin.material.userData.cloth; c.fabric.sagAt.value.set(4.1, 8.5); c.skin.restShape = undefined; c.skin.castShadow = c.skin.receiveShadow = true;
    // Aluminium skeleton inside the skin, only exposed by fire.
    const F = new Kit(); for (let j = 1; j < 12; j++) F.tube([...Array(33)].map((_, i) => at(i / 32, j / 12, -.14)), .05, METAL, 0x8c8f93, { seg: 48, n: 5, cap: false }); for (let i = 0; i < 12; i++) F.tube([...Array(17)].map((_, j) => at(i / 12, .04 + j / 16 * .92, -.12)), .038, METAL, 0x8c8f93, { seg: 32, n: 5, cap: false }); F.tube([[0, 8.35, -16.2], [0, 8.35, 16.2]], .05, METAL, 0x777b80, { n: 6 }); c.frame = F.mesh(); c.frame.visible = false; c.g.add(c.frame);
    // Nose cap, fins, rudder
    const R = new Kit(); R.at(0, 8.35, -16.1, -PI / 2).lathe([[.02, .62], [.10, .52], [.55, .18], [1.02, -.12], [1.05, -.16]], METAL, 0x9aa1a8, { n: 32 }).pop(); R.ringAt(0, 8.35, -16.85, .16, .03, METAL, gilt, { axis: "x", seg: 18 });
    const fin = (rot, len, c0) => { R.at(0, 8.35, 0, 0, 0, rot); R.grid((u, v) => { const span = v * len, chord0 = 8.4 + v * 4.0, chord1 = 16.3 + v * .7 - .8 * v * v, z_ = mix(chord0, chord1, u); return [1.0 + span + 0, .10 * sin1(u) * (1 - .6 * v) + .012 * cos(u * 40), z_]; }, 24, 12, SILK, (u, v) => v > .9 ? 0xc9a052 : c0, {}); R.grid((u, v) => { const span = v * len, z_ = mix(8.4 + v * 4, 16.3 + v * .7 - .8 * v * v, u); return [1.0 + span, -.10 * sin1(u) * (1 - .6 * v) - .012 * cos(u * 40), z_]; }, 24, 12, SILK, (u, v) => v > .9 ? 0xc9a052 : c0, { flip: true }); for (const q of [.68]) R.tube([[1.4, .10, mix(8.4, 16.3, q)], [1 + len * .95, .05, mix(12.2, 16.3, q)]], .02, ROPE, hemp, { n: 5 }); R.pop(); };
    fin(0, 4.1, 0x7f2b2a); fin(PI, 4.1, 0x7f2b2a); fin(PI / 2, 4.6, 0x8a302c); fin(-PI / 2, 3.2, 0x8a302c);
    // Suspension lines, catenary, keel walkway and hull belly
    for (const s of [-1, 1]) { for (let j = -5; j <= 5; j++) R.tube([[s * 2.08, 2.92, j * 1.25], [s * 2.55, 4.3, j * 1.65], [s * 2.9, 5.55, j * 2.0]], .018, ROPE, tar, { n: 5 }); R.tube([[s * 2.12, 2.98, -7], [s * 2.12, 2.98, 7]], .055, METAL, gilt, { n: 9 }); }
    R.box(0, 3.55, 0, 1.6, 1.2, 9.6, PLANK, teal, { along: 2 }); for (let j = -4; j <= 4; j++) for (const s of [-1, 1]) R.box(s * .82, 3.55, j * 1.1, .07, 1.2, .09, TIMBER, dark);
    R.grid((u, v) => { const a = u * PI, z_ = (v * 2 - 1) * 7.35, e = 1 - abs(v * 2 - 1) ** 5 * .55; return [2.16 * cos(a) * (e * .35 + .65), -.17 - .62 * sin(a) * e, z_]; }, 22, 30, PLANK, 0x6a3426, { uv: (u, v, p) => [p[2], u * 4.6] }); for (const s of [-1, 1]) { R.tube([[s * 2.17, -.12, -7.2], [s * 2.18, -.12, 0], [s * 2.17, -.12, 7.2]], .045, METAL, gilt, { n: 9 }); for (let j = 0; j < 7; j++) { R.at(s * 2.16, .42, j * 2 - 6, 0, 0, -s * PI / 2).lathe([[.20, 0], [.24, .015], [.24, .04], [.19, .05]], METAL, gilt, { n: 20 }).lathe([[0, .02], [.19, .025]], GLASS, 0xffe0a0, { n: 20, glow: .7 }).pop(); } for (const z_ of [-5, 5]) { R.tube([[s * 1.4, -.5, z_], [s * 1.6, -.8, z_]], .05, METAL, iron, { n: 8 }); R.at(s * 1.6, -.70, z_, 0, 0, PI / 2).lathe([[.0, -.09], [.16, -.09], [.19, -.05], [.19, .05], [.16, .09], [0, .09]], SAIL, tar, { n: 18 }).pop(); } lantern(R, s * 1.95, 2.55, -7.35, .9); }
    // Engine cars
    for (const s of [-1, 1]) for (const z_ of [-4.25, 4.25]) { R.at(s * 3.65, .59, z_, PI / 2).lathe([[0, 1.36], [.13, 1.33], [.30, 1.15], [.40, .8], [.40, .8], [.46, .74], [.50, .2], [.47, -.5], [.32, -1.05], [.12, -1.32], [0, -1.36]], PLATE, 0x7a2f2c, { n: 26, metal: .5 }).lathe([[.405, .78], [.48, .70], [.48, .62], [.44, .60]], METAL, gilt, { n: 26 }).pop(); for (const e of [-.42, .42]) R.tube([[s * 2.1, 1.15, z_ + e], [s * 3.3, .92, z_ + e]], .04, METAL, iron, { n: 8 }); R.tube([[s * 2.1, -.05, z_], [s * 3.3, .3, z_]], .05, METAL, iron, { n: 8 }); for (let k = 0; k < 4; k++) R.tube([[s * 3.65, 1.02, z_ - .5 + k * .24], [s * 3.65, 1.17, z_ - .5 + k * .24], [s * 3.75, 1.22, z_ - .42 + k * .24]], .035, METAL, 0x8a5a3c, { n: 8 }); }
    const trim = R.mesh(); c.g.add(trim); c.trim = trim;
    for (const p of c.props) { const P = new Kit(); P.lathe([[0, -.16], [.12, -.13], [.15, -.02], [.13, .10], [0, .22]], METAL, gilt, { n: 18 }); for (let i = 0; i < 4; i++) { P.at(0, 0, 0, 0, i * PI / 2, 0); P.grid((u, v) => { const r = .10 + v * 1.02, w = .15 * (.45 + sin1(.15 + v * .72)), tw = .85 - .55 * v, a = (u - .5) * 2 * w; return [r, a * sin(tw) + .012 * sin1(u), a * cos(tw)]; }, 5, 10, TIMBER, (u, v) => v > .9 ? gilt : 0x8d5a33, {}); P.pop(); } p.traverse(o => { if (o.isMesh) o.visible = false; }); const m = P.mesh(); p.add(m); }
    // The old block parts outside the cabin give way to the pieces above.
    for (const m of c.g.children) if (m.isMesh && m !== c.skin && m !== trim && m !== c.frame && !m.material.transparent && m.geometry.attributes.color) craft.refinish(m); else if (m.isMesh && m.material.transparent) m.material = craft.glass;
  }
  function hideOutside(c) { // drop old fins, nacelles and struts from the refinished gondola mesh
    for (const m of c.g.children) { if (!m.userData?.refinished) continue; const p = m.geometry.attributes.position; let cut = 0; for (let i = 0; i < p.count; i += 3) { let hi = -9, wide = 0; for (let k = i; k < i + 3; k++) { hi = max(hi, p.getY(k)); wide = max(wide, abs(p.getX(k))); } if (hi > 3.02 || wide > 2.3 || hi < -.2) { for (let k = i; k < i + 3; k++) p.setXYZ(k, 0, 1, 0); cut++; } } if (cut) p.needsUpdate = true; }
  }
  // ---------------- Glider ----------------
  function glider() {
    const K = new Kit(), S = 3.25, foil = (u, v, side) => { const q = u * 2 - 1, e = abs(q), chord = 1.70 * (1 - .62 * e ** 1.8), lead = -1.02 + 1.50 * e ** 1.7, y_ = 2.52 - .50 * e ** 2.1, cell = .030 * abs(sin(u * PI * 14)) ** .6; const h = .17 * (1 - e * .75) * (1.48 * Math.sqrt(v) - .63 * v - 1.75 * v * v + 1.42 * v ** 3 - .52 * v ** 4) * 1.6; return [q * S, y_ + (side > 0 ? h + cell * sin1(v) : -h * .30 - cell * .3 * sin1(v)), lead + chord * v]; };
    const stripe = (u, v) => { const q = abs(u * 2 - 1); return q > .94 ? 0xc9a052 : v < .07 ? 0x6d2020 : floor(q * 7) % 2 ? 0xe6d8b8 : 0xa5302a; };
    K.grid((u, v) => foil(u, v ** 1.5, 1), 112, 14, SILK, stripe, { flip: true, uv: (u, v) => [u * 6.5, v * 1.3] }); K.grid((u, v) => foil(u, v ** 1.5, -1), 112, 8, SILK, (u, v) => floor(abs(u * 2 - 1) * 7) % 2 ? 0xcbb993 : 0x7d2723, { uv: (u, v) => [u * 6.5, v * 1.3] });
    for (let i = 0; i <= 14; i++) { const u = i / 14; K.tube([0, .15, .35, .6, .85, 1].map(v => { const p = foil(u, v, 1); p[1] += .008; return p; }), .012, TIMBER, 0x8a6236, { n: 5 }); } K.tube([...Array(29)].map((_, i) => foil(i / 28, 0, 1)), .026, TIMBER, 0x6a4326, { seg: 56, n: 8 });
    // Suspension lines gather at the harness rings beside the shoulders
    for (const s of [-1, 1]) { for (const q of [.12, .30, .48, .66, .82]) for (const v of [.12, .62]) K.tube([foil(.5 + s * q / 2, v, -1), [s * .30, 1.62, -.04 + v * .1]], .0055, ROPE, 0xd9cba6, { n: 4 }); K.ringAt(s * .30, 1.60, 0, .035, .007, METAL, gilt, { axis: "x", seg: 12, n: 5 }); K.tube([[s * .30, 1.57, 0], [s * .20, 1.40, .10], [s * .17, 1.1, .12]], .016, SAIL, 0x5b3420, { n: 6 }); }
    const m = wing.children[0]; K.geometry(m.geometry); scene.traverse(o => { if (o.isMesh && o.geometry === m.geometry) o.material = craft.mat; }); m.material = craft.mat; m.frustumCulled = false;
  }
  flagship(); skiffHull(); airFleet.forEach(balloon); glider();
  for (const c of liners) { if (c.air) { airship(c); hideOutside(c); } else for (const m of [...c.g.children]) if (m.isMesh && m.material.transparent) m.material = craft.glass; else if (m.isMesh && m.geometry.attributes.color && m.material.vertexColors) craft.refinish(m, q => { q.getHSL({}); const h = {}; q.getHSL(h, T.SRGBColorSpace); return h.h > .42 && h.h < .6 && h.l < .3 ? [PLATE, .55, 0x2f6468] : craft.guess(q); }); }
  const craftOf = () => [brig, vessel, ...airFleet.map(b => b.g), ...liners.map(c => c.g)], still = new Map();
  function settle(dt) {
    for (const g of craftOf()) { let s = still.get(g); if (!s) still.set(g, s = { p: g.position.clone(), r: 0, cast: true }); const moved = s.p.distanceToSquared(g.position) > (dt * .25) ** 2; s.p.copy(g.position); s.r = moved ? 0 : s.r + dt; const cast = s.r > .8; if (cast !== s.cast) { s.cast = cast; g.traverse(o => { if (o.isMesh && o.material === craft.mat || o === g.cloth) o.castShadow = cast; }); if (g.position.distanceTo(cam.position) < 60) renderer.shadowMap.needsUpdate = true; } }
  }
  function frame(dt) {
    if (dt) settle(dt);
    for (const b of airFleet) { if (!b.fabric) continue; const on = b.flame.visible && !b.damage; b.glow.intensity = on ? (6 + 5 * b.flame.scale.y + 2 * sin(t * 23)) * (.35 + craft.evening.value) : 0; b.flame.children.forEach((m, i) => { m.scale.set(1 + .06 * sin(t * 31 + i), 1 + .1 * sin(t * 27 + i * 2), 1); }); b.flame.rotation.y = t * 3; b.fabric.limp.value = mix(b.fabric.limp.value, b.damage ? min(.95, .12 + b.damage * .13) * (b.repair ? max(0, min(1, (b.repair - t) / 5)) : 1) : 0, 1 - Math.exp(-dt * 2.5)); }
  }
  return { warship, frame, envelope, lantern, barrelAt, coil, square, refit: c => airship(c) };
})();
