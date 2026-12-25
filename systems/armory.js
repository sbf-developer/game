// Weapon models, mechanisms and grips. One model serves the close view, the
// traveller in third person and dropped equipment. Local axes: guns point down
// -z with +y up. Hafted tools and blades rise along +y with the edge toward +x.
const armory = (() => {
  const WOOL = 0, LINEN = 1, LEATHER = 2, STEEL = 4, BRASS = 6, WOOD = 9, V = (...a) => new Vec(...a);
  // ---- Shape tools ----
  function part(geo, colour, layer, metal = +(layer === STEEL || layer === BRASS), grain = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo; g.deleteAttribute("uv");
    const p = g.attributes.position, n = p.count, dye = new Uint8Array(n * 4), aux = new Uint8Array(n * 4), uv = new Int16Array(n * 2), a = V(), b = V(), c = V();
    if (!g.attributes.normal) g.computeVertexNormals();
    // Closed parts must face outward: hands are fitted against these surfaces.
    let bulk = 0; for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); bulk += a.dot(b.cross(c)); }
    const N = g.attributes.normal; if (bulk < 0) for (const f of [p, N]) for (let i = 0; i < n; i += 3) for (let k = 0; k < 3; k++) { const v = f.array[(i + 1) * 3 + k]; f.array[(i + 1) * 3 + k] = f.array[(i + 2) * 3 + k]; f.array[(i + 2) * 3 + k] = v; }
    for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c); for (let j = i; j < i + 3; j++) { c.fromBufferAttribute(N, j); if (c.dot(b) < 0) N.setXYZ(j, -c.x, -c.y, -c.z); } }
    const k = [colour >> 16, colour >> 8 & 255, colour & 255], other = [0, 1, 2].filter(i => i !== grain);
    for (let i = 0; i < n; i += 3) {
      a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c);
      const m = [abs(b.x), abs(b.y), abs(b.z)], across = m[other[0]] > m[other[1]] ? other[1] : other[0], along = m[grain] > max(m[other[0]], m[other[1]]) ? (across === other[0] ? other[1] : other[0]) : grain;
      for (let j = i; j < i + 3; j++) {
        const q = [p.getX(j), p.getY(j), p.getZ(j)]; uv[j * 2] = max(-4, min(4, q[across] * 1.7 + .13)) * 8000; uv[j * 2 + 1] = max(-4, min(4, q[along] * 1.7)) * 8000;
        dye.set([...k, 255], j * 4); aux.set([layer, 0, metal * 255, 0], j * 4);
      }
    }
    g.setAttribute("dye", new T.BufferAttribute(dye, 4, true)); g.setAttribute("aux", new T.BufferAttribute(aux, 4)); g.setAttribute("uv", new T.BufferAttribute(uv, 2, true));
    return g;
  }
  const names = ["position", "normal", "dye", "aux", "uv"];
  function join(list) {
    const out = new T.BufferGeometry(), n = list.reduce((s, g) => s + g.attributes.position.count, 0);
    for (const k of names) {
      const f = list[0].attributes[k], a = new f.array.constructor(n * f.itemSize); let o = 0;
      for (const g of list) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; }
      out.setAttribute(k, new T.BufferAttribute(a, f.itemSize, f.normalized));
    }
    return out;
  }
  const at = (g, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => g.applyMatrix4(new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), Array.isArray(s) ? V(...s) : V(s, s, s)));
  // Superellipse sections: [z, centre y, half width, half height, exponent, centre x]
  function loft(rows, n = 22, axis = "z", steps = 4) {
    const S = []; for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < steps; k++) {
      const P = [rows[max(0, i - 1)], rows[i], rows[i + 1], rows[min(rows.length - 1, i + 2)]], u = k / steps;
      S.push([0, 1, 2, 3, 4, 5].map(j => { const [a, b, c, d] = P.map(r => r[j] ?? (j === 4 ? 2.4 : 0)); return j === 0 ? mix(b, c, u) : .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u); }));
    } S.push([0, 1, 2, 3, 4, 5].map(j => rows.at(-1)[j] ?? (j === 4 ? 2.4 : 0)));
    const pos_ = [], ind = [], put = (u, v, w) => axis === "z" ? pos_.push(u, v, w) : pos_.push(u, w, -v);
    for (const [z, cy, w, h, e, cx] of S) for (let i = 0; i < n; i++) { const a = i / n * tau, c = cos(a), s = sin(a), q = 2 / e; put(cx + max(0, w) * Math.sign(c) * abs(c) ** q, cy + max(0, h) * Math.sign(s) * abs(s) ** q, z); }
    const flip = (S.at(-1)[0] < S[0][0]);
    for (let j = 0; j < S.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n; flip ? ind.push(a, c, b, b, c, d) : ind.push(a, b, c, b, d, c); }
    for (const [j, f] of [[0, !flip], [S.length - 1, flip]]) { const m = pos_.length / 3; put(S[j][5], S[j][1], S[j][0]); for (let i = 0; i < n; i++) f ? ind.push(m, j * n + (i + 1) % n, j * n + i) : ind.push(m, j * n + i, j * n + (i + 1) % n); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos_, 3)); g.setIndex(ind); g.computeVertexNormals(); return g;
  }
  const lathe = (pts, n = 28) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n);
  const barrel = (pts, n = 28) => at(lathe(pts, n), 0, 0, 0, -PI / 2);
  const slab = (pts, depth, bevel = .0015, holes = [], seg = 2) => { const s = new T.Shape(pts.map(p => new T.Vector2(...p))); for (const [x, y, r] of holes) { const h = new T.Path(); h.absarc(x, y, r, 0, tau); s.holes.push(h); } const g = new T.ExtrudeGeometry(s, { depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: seg, curveSegments: 12 }); return at(g, 0, 0, -depth / 2); };
  // side profile drawn in (z, y), extruded across x
  const side = (pts, width, bevel, holes, seg) => at(slab(pts, width, bevel, holes, seg), 0, 0, 0, 0, PI / 2, 0).applyMatrix4(new T.Matrix4().makeScale(1, 1, -1)).applyMatrix4(new T.Matrix4().makeScale(-1, 1, 1));
  const tube = (pts, r, n = 40, m = 8, closed = false) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p)), closed), n, r, m, closed);
  const cube = (w, h, d, b = .001) => { const x = w / 2 - b, y = h / 2 - b; return slab([[-x, -y], [x, -y], [x, y], [-x, y]], d - 2 * b, b); };
  const screw = (x, y, z, r = .0035, s = 1) => part(at(lathe([[0, 0], [r, 0], [r, .001], [r * .8, .002], [0, .0022]], 12), x, y, z, 0, 0, -s * PI / 2), 0x8c93a0, STEEL);
  const blued = 0x3a4350, bright = 0xb9c2cc, gild = 0xc79a4a, walnut = 0x573a26, ash = 0x94714a, hide = 0x5a3522, dark = 0x23252b;
  const glowing = new Map(), glow = c => { if (!glowing.has(c)) glowing.set(c, new T.MeshBasicMaterial({ color: c })); return glowing.get(c); };
  function build(id) {
    const root = new T.Group(), d = { id }, base = [], add = (g, c, l, m, n) => base.push(part(g, c, l, m, n));
    const moving = (name, list, x = 0, y = 0, z = 0) => { const m = new T.Mesh(join(list), figures.trim); m.position.set(x, y, z); d[name] = m; m.userData.rest = m.position.clone(); root.add(m); return m; };
    const light = (g, c, x = 0, y = 0, z = 0) => { const m = new T.Mesh(g, glow(c)); m.position.set(x, y, z); root.add(m); return m; };
    const grip = (p, axis, face) => ({ p: V(...p), axis: V(...axis).normalize(), face: V(...face).normalize() });
    const sights = (z0, z1, h) => { d.sight = V(0, h, z0); d.front = V(0, h, z1); };
    if (["rifle", "sniper", "carbine", "caster"].includes(id)) {
      const sn = id === "sniper", arcane = id !== "rifle", L = { rifle: .66, sniper: .78, carbine: .4, caster: .34 }[id], wood = { rifle: walnut, sniper: 0x3b2a22, carbine: 0x4d3022, caster: 0x5c3420 }[id], rim = arcane && !sn ? 0x9fb0bd : gild;
      // One-piece stock: butt, wrist, magazine bed and tapering fore-end.
      const F = -L * .74;
      add(loft([[.36, -.038, .019, .064, 2.8], [.33, -.036, .0225, .066, 2.6], [.24, -.026, .0215, .053, 2.5], [.15, -.010, .0185, .037, 2.3], [.095, .004, .0165, .0275, 2.2], [.055, .012, .0195, .030, 2.5], [.02, .018, .0245, .034, 3.2], [-.12, .021, .026, .031, 3.4], [-.2, .022, .0245, .027, 2.8], [-.3, .024, .023, .024, 2.6], [F + .02, .028, .0195, .0195, 2.4], [F, .030, .014, .014, 2.2]], 26), wood, WOOD, 0, 2);
      add(loft([[.374, -.038, .0195, .0655, 2.8], [.36, -.038, .0200, .0655, 2.8]], 26, "z", 1), blued, STEEL);
      // Pistol grip under the wrist
      add(loft([[-.030, -.040, .0150, .020, 2.3], [-.055, -.052, .0165, .0205, 2.3], [-.085, -.066, .0180, .022, 2.3], [-.104, -.074, .0170, .021, 2.3]].map(([y, z, w, h, e]) => [y, z, w, h, e]).reverse(), 20, "y"), wood, WOOD, 0, 1);
      // Receiver, ejection port, tang, magazine floorplate
      add(loft([[.075, .052, .0145, .0135, 2.2], [.05, .055, .0175, .0175, 2.6], [-.11, .055, .0180, .0180, 2.6], [-.145, .055, .0165, .0165, 2.1]], 22), blued, STEEL);
      add(at(cube(.004, .017, .062), .0165, .062, -.045), 0x0d0f13, STEEL, 1);
      add(at(cube(.034, .010, .150), 0, -.012, -.05), blued, STEEL); if (!arcane) { add(at(cube(.026, .034, .075, .002), 0, -.028, -.075), blued, STEEL); }
      add(tube([[0, -.012, -.022], [0, -.036, -.018], [0, -.044, .006], [0, -.036, .030], [0, -.012, .036]], .0026, 28, 8), blued, STEEL);
      moving("trigger", [part(tube([[0, 0, 0], [0, -.010, -.003], [0, -.019, .000], [0, -.024, .005]], .0021, 14, 7), 0xa9b1bb, STEEL)], 0, -.012, .010);
      // Barrel with crown and bore
      const r = arcane && !sn ? .0125 : .0092, B = -.14 - L;
      add(at(barrel([[r * 1.75, 0], [r * 1.7, .05], [r * 1.25, .11], [r * 1.08, L * .6], [r, L - .004], [r * .93, L], [r * .52, L], [r * .5, L - .03], [0, L - .03]]), 0, .055, -.14), blued, STEEL);
      d.muzzle = V(0, .055, B - .01);
      for (const z of sn ? [-.36, -.55] : arcane ? [-.26] : [-.33, -.52]) { const y = .037, w = .0215; add(at(new T.TorusGeometry(1, .13, 8, 30), 0, y + .002, z, 0, 0, 0, [w * 1.03, .0265, .022]), rim, arcane && !sn ? STEEL : BRASS); add(at(cube(.007, .006, .012), 0, y - .026, z), rim, BRASS); }
      add(at(new T.TorusGeometry(.011, .0018, 7, 18), 0, -.108 + .02, .26, 0, PI / 2), blued, STEEL); add(at(new T.TorusGeometry(.011, .0018, 7, 18), 0, .004, F * .8, 0, PI / 2), blued, STEEL);
      for (const s of [-1, 1]) { base.push(screw(s * .0255, .018, .025, .004, s), screw(s * .0262, .020, -.13, .004, s)); add(at(slab([[-.018, -.007], [.018, -.007], [.022, 0], [.018, .007], [-.018, .007], [-.022, 0]], .0012, .0004), s * .0212, -.03, .285, 0, PI / 2), rim, BRASS); }
      // Stitched cheek wrap
      add(loft([[.29, -.030, .0232, .0610, 2.55], [.18, -.0145, .0216, .0432, 2.42]], 26, "z", 5), hide, LEATHER, 0, 2);
      if (!sn) {
        add(at(cube(.012, .010, .008), 0, .072, B + .03), blued, STEEL); add(at(cube(.0019, .013, .004, .0004), 0, .0815, B + .03), bright, STEEL); add(at(new T.TorusGeometry(.0098, .0012, 6, 22, PI * 1.45), 0, .0815, B + .03, 0, 0, -PI * .225), blued, STEEL);
        add(at(cube(.017, .007, .05), 0, .0715, -.165), blued, STEEL); for (const s of [-1, 1]) add(at(cube(.0058, .010, .0035, .0005), s * .0051, .0800, -.146), blued, STEEL);
        sights(-.146, B + .03, .0840);
      } else {
        add(at(barrel([[.018, 0], [.0195, .004], [.0195, .05], [.0135, .075], [.0135, .20], [.0225, .245], [.0235, .30], [.0215, .305], [.0195, .303]]), 0, .101, .075), dark, STEEL);
        for (const z of [-.005, -.105]) { add(at(new T.TorusGeometry(.0155, .004, 8, 24), 0, .101, z), blued, STEEL); add(at(cube(.013, .020, .014), 0, .080, z), blued, STEEL); }
        add(at(lathe([[0, 0], [.0095, 0], [.0095, .012], [.008, .014], [0, .014]], 20), 0, .114, -.055), dark, STEEL); add(at(lathe([[0, 0], [.0095, 0], [.0095, .012], [.008, .014], [0, .014]], 20), .013, .101, -.055, 0, 0, -PI / 2), dark, STEEL);
        light(new T.CircleGeometry(.019, 28), 0x4d9fc4, 0, .101, -.2275).rotation.y = PI; sights(.075, -.23, .101);
      }
      if (id === "rifle" || sn) {
        // Turning bolt: lift, draw, close, lock. The body slides inside the receiver.
        moving("bolt", [part(barrel([[0, 0], [.0085, 0], [.0085, .100], [0, .100]], 18), bright, STEEL), part(at(barrel([[0, 0], [.0105, .002], [.0115, .016], [.009, .024], [0, .025]], 18), 0, 0, .022), blued, STEEL), part(tube([[.004, 0, -.006], [.022, -.004, -.005], [.040, -.016, .001], [.050, -.027, .006]], .0040, 22, 10), bright, STEEL), part(at(new T.SphereGeometry(.0098, 18, 14), .053, -.031, .008), bright, STEEL)], 0, .055, .062);
        d.case = { r: .0055, l: .052, port: V(.02, .066, -.04) }; d.cycle = sn ? [.22, .98] : [.16, .80];
      }
      if (id === "carbine") {
        const coil = []; for (let i = 0; i < 6; i++) coil.push(part(at(new T.TorusGeometry(.0215, .0036, 8, 26), 0, .055, -.185 - i * .034), 0xb06f3a, BRASS));
        moving("coils", coil); d.core = light(new T.CapsuleGeometry(.0148, .17, 6, 16), 0xb27cff, 0, .055, -.27); d.core.rotation.x = PI / 2;
        moving("cell", [part(at(cube(.024, .060, .040, .003), 0, -.03, 0), 0x55616e, STEEL)], 0, -.012, -.09); const w = light(new T.BoxGeometry(.0255, .034, .008), 0xcfa2ff, 0, -.04, -.09); d.cell.attach?.(w);
      }
      if (id === "caster") {
        for (let i = 0; i < 3; i++) { const a = i / 3 * tau + PI / 2; add(tube([[.016 * cos(a), .055 + .016 * sin(a), -.18], [.034 * cos(a), .055 + .034 * sin(a), -.32], [.028 * cos(a), .055 + .028 * sin(a), -.46], [.012 * cos(a), .055 + .012 * sin(a), -.535]], .0036, 30, 8), 0xb9814a, BRASS); }
        d.core = light(new T.OctahedronGeometry(.021, 2), 0x8df5ff, 0, .055, -.515); d.core.scale.z = 1.7; d.muzzle.z = -.56;
        moving("cell", [part(at(barrel([[0, 0], [.016, 0], [.018, .006], [.018, .05], [.016, .056], [0, .056]], 22), 0, 0, 0), 0x6f7f8c, STEEL)], 0, -.028, -.05); const g = light(new T.CylinderGeometry(.0186, .0186, .02, 20), 0x8df5ff, 0, -.028, -.078); g.rotation.x = PI / 2; d.cell.attach?.(g);
      }
      d.main = grip([0, -.052, .054], [0, .93, -.36], [-1, 0, 0]); d.off = grip([0, .026, arcane && !sn ? -.225 : -.29], [.16, .0, -1], [0, 1, 0]); d.kind = "gun"; d.long = true;
    } else if (id === "shotgun") {
      // Pump-action trench gun: outside hammer, tube magazine, ribbed slide and a slotted heat guard.
      add(loft([[.375, -.050, .0195, .066, 2.8], [.33, -.046, .0225, .066, 2.6], [.24, -.032, .0212, .051, 2.5], [.15, -.012, .0180, .034, 2.3], [.10, .004, .0160, .0250, 2.2], [.065, .016, .0170, .0260, 2.6]], 28), 0x5b3722, WOOD, 0, 2);
      add(loft([[.389, -.050, .0198, .0668, 2.8], [.375, -.050, .0200, .0668, 2.8]], 28, "z", 1), dark, LEATHER);
      add(loft([[.078, .026, .0145, .0230, 2.6], [.060, .034, .0185, .0330, 4], [-.030, .036, .0200, .0350, 5], [-.140, .036, .0200, .0350, 5], [-.156, .036, .0180, .0320, 3.4]], 28), 0x41464d, STEEL);
      add(at(cube(.004, .021, .078), .0192, .052, -.055), 0x0b0c0f, STEEL, 1); add(at(cube(.022, .004, .070), 0, .0015, -.060), 0x0b0c0f, STEEL, 1);
      add(tube([[0, .002, -.014], [0, -.026, -.012], [0, -.036, .012], [0, -.028, .036], [0, .000, .044]], .0028, 28, 8), 0x41464d, STEEL);
      moving("trigger", [part(tube([[0, 0, 0], [0, -.010, -.003], [0, -.019, .000], [0, -.024, .005]], .0022, 14, 7), 0xa9b1bb, STEEL)], 0, .000, .016);
      moving("spur", [part(side([[-.006, -.004], [-.010, .016], [-.002, .024], [.014, .030], [.018, .025], [.005, .015], [.008, -.004]], .0070, .0010), 0x8a93a0, STEEL)], 0, .046, .062);
      add(at(barrel([[.0160, 0], [.0155, .03], [.0132, .06], [.0122, .30], [.0118, .492], [.0110, .500], [.0092, .500], [.0092, .44], [0, .44]]), 0, .055, -.150), 0x41464d, STEEL);
      add(at(barrel([[.0128, 0], [.0128, .398], [.0142, .400], [.0142, .418], [.0120, .424], [0, .424]]), 0, .0185, -.150), 0x41464d, STEEL);
      for (let i = 0; i < 8; i++) add(at(new T.TorusGeometry(.0212, .0014, 6, 22, PI * 1.16), 0, .055, -.185 - i * .0385, 0, 0, -PI * .08, [1, 1, 3.6]), 0x2c333c, STEEL);
      for (let i = 0; i < 6; i++) { const a = -PI * .06 + i / 5 * PI * 1.12; add(at(cube(.0052, .0018, .278, .0005), .0212 * cos(a), .055 + .0212 * sin(a), -.320, 0, 0, a - PI / 2), 0x2c333c, STEEL); }
      add(at(cube(.030, .064, .016, .003), 0, .036, -.566), 0x41464d, STEEL); add(at(cube(.010, .010, .050, .002), 0, -.002, -.590), 0x41464d, STEEL); add(at(new T.SphereGeometry(.0030, 14, 10), 0, .0715, -.638), gild, BRASS); add(at(cube(.0040, .006, .010, .0006), 0, .0680, -.638), 0x41464d, STEEL);
      add(at(new T.TorusGeometry(.011, .0019, 7, 18), 0, -.112, .27, 0, PI / 2), 0x41464d, STEEL); for (const s of [-1, 1]) base.push(screw(s * .0202, .022, .030, .0042, s), screw(s * .0202, .046, .010, .0034, s), screw(s * .0202, .018, -.125, .0034, s));
      const rib = [[0, 0], [.0170, 0], [.0205, .004]]; for (let i = 0; i < 13; i++) { const z = .008 + i * .0092; rib.push([.0222, z], [.0222, z + .0050], [.0196, z + .0062], [.0196, z + .0082]); } rib.push([.0205, .130], [.0170, .134], [0, .134]);
      moving("pump", [part(at(barrel(rib, 30), 0, .0185, -.300), 0x62402a, WOOD, 0, 2), part(at(cube(.0034, .0105, .170, .0008), -.0172, .030, -.235), bright, STEEL)]);
      moving("breech", [part(at(cube(.0052, .0175, .066, .0012), .0170, .052, -.055), bright, STEEL)]);
      const hull = () => [part(at(barrel([[0, 0], [.0104, 0], [.0104, .0022], [.0094, .0026], [.0094, .012]], 18), 0, 0, .030), 0xcf9f52, BRASS), part(at(barrel([[.0092, 0], [.0092, .046], [.0072, .050], [0, .050]], 18), 0, 0, .018), 0x8e2f24, LINEN, 0)];
      moving("shell", hull(), 0, -.05, -.05); d.shell.visible = false;
      d.muzzle = V(0, .055, -.660); d.case = { r: .0095, l: .062, port: V(.024, .055, -.050) }; sights(-.02, -.638, .0790);
      d.main = grip([0, -.012, .094], [0, .80, -.60], [-1, 0, 0]); d.off = grip([0, .0185, -.366], [.14, .0, -1], [0, 1, 0]); d.kind = "gun"; d.long = true; d.slide = 0;
    } else if (["frag", "firepot", "smokepot", "powderball"].includes(id)) {
      const ring = (x_, y_, z_) => [part(at(new T.TorusGeometry(.0105, .0011, 7, 26), x_ + .0150, y_, z_, 0, 0, 0), bright, STEEL), part(at(barrel([[.0012, 0], [.0012, .024], [0, .024]], 8), x_ + .004, y_, z_, 0, PI / 2), bright, STEEL)];
      if (id === "frag") {
        // Cast iron in deep squares, a filling plug, a striker head, and a sprung lever held by the pin.
        const nu = 72, nv = 46, pos_ = [], ind = [], cut = (s, w) => { const q = abs(((s % 1) + 1) % 1 - .5) * 2; return ramp(1 - w, 1, q); };
        for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = i / nu * tau, q = j / nv * PI, s = sin(q), g = max(cut(i / nu * 8, .30), cut((j / nv - .10) / .80 * 5, .34)) * ramp(.30, .55, s), r = (.0315 * s ** .82 - .0030 * g), y_ = .0435 * cos(q); pos_.push(r * cos(a), y_ - .002, r * sin(a)); }
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; ind.push(a, a + 1, b, a + 1, b + 1, b); } const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos_, 3)); g.setIndex(ind); g.computeVertexNormals(); add(g, 0x3a3d38, STEEL, .55);
        add(at(lathe([[0, 0], [.0135, 0], [.0140, .004], [.0120, .007], [.0100, .009], [.0100, .019], [.0082, .022], [0, .022]], 30), 0, .036, 0), 0x8d7a4c, BRASS); add(at(lathe([[0, 0], [.0125, 0], [.0125, .004], [0, .004]], 26), 0, -.049, 0), 0x8d7a4c, BRASS); add(at(cube(.016, .0014, .0026, .0003), 0, -.0492, 0), dark, STEEL); for (const s of [-1, 1]) add(at(cube(.0022, .013, .010, .0005), s * .0068, .058, 0), 0x55595a, STEEL);
        moving("lever", [part(at(slab([[-.0058, 0], [.0058, 0], [.0062, .078], [-.0062, .078]], .0012, .0003), 0, -.040, .0350, -.10), 0x6d7376, STEEL), part(tube([[0, .036, .0275], [0, .050, .0230], [0, .0600, .0120], [0, .0615, .000]], .0030, 18, 8), 0x6d7376, STEEL)]);
        moving("pin", ring(.0060, .0590, 0)); d.size = .034;
      } else if (id === "powderball") { add(new T.SphereGeometry(.058, 40, 28), 0x2a2c30, STEEL, .6); add(at(lathe([[0, 0], [.018, 0], [.018, .010], [.013, .013], [0, .013]], 22), 0, .053, 0), 0x5a4c3a, STEEL); add(tube([[0, .062, 0], [.004, .082, 0], [.015, .098, .004]], .0032, 16, 7), 0xb9a477, LINEN); d.size = .058;
      } else {
        const fire = id === "firepot", R_ = fire ? .0285 : .0310, H = fire ? .056 : .062, body = fire ? 0x55372c : 0x5c665c, band = fire ? 0xa8281c : 0xe2ddcc;
        // Drawn steel can: rolled seams top and bottom, a painted band, stencil marks and a striker cap.
        add(lathe([[0, -H], [R_ * .92, -H], [R_ * 1.05, -H + .002], [R_ * 1.05, -H + .005], [R_, -H + .007], [R_, -H * .40], [R_ * .985, -H * .37], [R_, -H * .34], [R_, H * .34], [R_ * .985, H * .37], [R_, H * .40], [R_, H - .007], [R_ * 1.05, H - .005], [R_ * 1.05, H - .002], [R_ * .92, H], [0, H]], 40), body, STEEL, .45);
        add(lathe([[R_ * 1.006, -.010], [R_ * 1.012, -.009], [R_ * 1.012, .009], [R_ * 1.006, .010]], 40), band, LINEN, 0); for (let i = 0; i < 5; i++) add(at(cube(.0030, .0060 + .002 * (i % 2), .0006, .0002), R_ * 1.004 * sin((i - 2) * .16), .0235, R_ * 1.004 * cos((i - 2) * .16), 0, (i - 2) * .16), band, LINEN, 0);
        add(at(lathe([[0, 0], [.0120, 0], [.0125, .004], [.0098, .006], [.0098, .014], [.0076, .017], [0, .017]], 26), 0, H, 0), 0x8d7a4c, BRASS);
        if (!fire) for (let i = 0; i < 6; i++) { const a = i / 6 * tau; add(at(lathe([[0, 0], [.0034, 0], [.0034, .0008], [0, .0008]], 12), .0205 * cos(a), H, .0205 * sin(a)), 0x0c0d0f, STEEL, 0); } else for (let i = 0; i < 3; i++) add(at(new T.TorusGeometry(R_ * 1.004, .0011, 6, 40), 0, -.026 - i * .008, 0, PI / 2), 0x3c2a22, STEEL);
        moving("lever", [part(at(slab([[-.0055, 0], [.0055, 0], [.0055, H * 1.35], [-.0055, H * 1.35]], .0012, .0003), 0, -H * .38, R_ + .0035, -.02), 0x6d7376, STEEL), part(tube([[0, H * .95, R_ + .003], [0, H + .012, R_ * .7], [0, H + .017, .002]], .0028, 16, 8), 0x6d7376, STEEL)]); moving("pin", ring(.0055, H + .0135, 0)); d.size = R_;
      }
      d.kind = "bomb";
    } else if (id === "revolver") {
      add(side([[.050, .066], [.046, .080], [.030, .084], [-.066, .084], [-.074, .078], [-.074, .032], [-.060, .026], [-.004, .024], [.012, .010], [.034, .010], [.046, .034]], .0125, .0022, [], 3), blued, STEEL);
      add(at(cube(.0190, .044, .0520), 0, .056, -.0335), 0x15171b, STEEL);
      add(at(barrel([[.0112, 0], [.0104, .015], [.0092, .17], [.0092, .176], [.0082, .18], [.0050, .18], [.0048, .15], [0, .15]]), 0, .072, -.072), blued, STEEL);
      add(at(cube(.0068, .006, .165, .0008), 0, .0835, -.158), blued, STEEL); add(at(barrel([[.0052, 0], [.0052, .125], [.0040, .132], [0, .132]], 16), 0, .0545, -.076), blued, STEEL);
      add(side([[-.238, .0865], [-.222, .0985], [-.212, .0985], [-.208, .0865]], .0014, .0004), bright, STEEL); for (const s of [-1, 1]) add(at(cube(.0032, .0048, .010, .0004), s * .0040, .0868, .026), blued, STEEL);
      d.sight = V(0, .0975, .026); d.front = V(0, .0975, -.217);
      add(tube([[0, .024, -.030], [0, .000, -.034], [0, -.012, -.014], [0, -.004, .010], [0, .012, .018]], .0024, 28, 8), gild, BRASS);
      // Bird's head grip with a gilt cap
      const g = [[.022, .034, .0115, .0150], [.000, .046, .0142, .0165], [-.028, .058, .0160, .0180], [-.056, .070, .0166, .0200], [-.076, .077, .0140, .0195], [-.083, .078, .0070, .0110]];
      add(loft(g.map(([y, z, w, h]) => [y, -(-z), w, h, 2.4]).map(([y, z, w, h, e]) => [y, z * -1, w, h, e]), 24, "y"), walnut, WOOD, 0, 1);
      for (const s of [-1, 1]) add(at(lathe([[0, .0022], [.005, .0020], [.0066, .0006], [.0066, 0], [0, 0]], 18), s * .0148, -.018, .053, 0, 0, -s * PI / 2), gild, BRASS);
      // Fluted cylinder with six through chambers, on a crane that swings left
      const sh = new T.Shape(); for (let i = 0; i <= 144; i++) { const a = i / 144 * tau, r = .0212 - .0034 * max(0, cos(a * 6)) ** 3; i ? sh.lineTo(r * cos(a), r * sin(a)) : sh.moveTo(r, 0); }
      for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * tau, h = new T.Path(); h.absarc(.0132 * cos(a), .0132 * sin(a), .0050, 0, tau); sh.holes.push(h); }
      const cyl = at(new T.ExtrudeGeometry(sh, { depth: .042, bevelSize: .0012, bevelThickness: .0012, bevelSegments: 2, curveSegments: 10 }), 0, 0, -.021), crane = new T.Group(), rounds = [];
      crane.position.set(-.004, .034, -.034); root.add(crane); d.crane = crane; const drum = d.drum = new T.Mesh(join([part(cyl, 0x4a5360, STEEL), part(at(barrel([[0, 0], [.0040, 0], [.0040, .010], [0, .010]], 12), 0, 0, .031), bright, STEEL)]), figures.trim); drum.position.set(.004, .024, 0); crane.add(drum);
      for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * tau, m = new T.Mesh(join([part(at(barrel([[0, 0], [.0058, 0], [.0058, .0014], [.0047, .0016], [.0047, .030], [.0040, .034], [0, .040]], 14), 0, 0, .0235), 0xd0a052, BRASS), part(at(barrel([[0, -.0004], [.0020, -.0004], [.0020, .0002]], 10), 0, 0, .0236), 0x8f6a35, BRASS)]), figures.trim); m.position.set(.0132 * cos(a), .0132 * sin(a), 0); drum.add(m); rounds.push(m); } d.rounds = rounds;
      moving("hammer", [part(side([[-.004, -.006], [-.010, .018], [-.002, .026], [.012, .030], [.016, .025], [.004, .018], [.008, -.006]], .0062, .0010), 0x8a93a0, STEEL)], 0, .060, .044); moving("trigger", [part(tube([[0, 0, 0], [0, -.010, -.004], [0, -.018, .000], [0, -.022, .005]], .0021, 14, 7), bright, STEEL)], 0, .022, -.006);
      d.muzzle = V(0, .072, -.262); d.case = { r: .0047, l: .030, port: V(-.03, .05, .0) }; d.main = grip([0, -.022, .058], [0, .90, -.42], [-1, 0, 0]); d.off = grip([.002, -.030, .040], [0, .9, -.3], [1, .15, -.2]); d.kind = "gun";
    } else if (id === "bow" || id === "crossbow") {
      const cross = id === "crossbow"; d.kind = cross ? "gun" : "bow"; d.limbs = [];
      if (cross) {
        add(loft([[.30, -.030, .018, .054, 2.7], [.27, -.029, .0215, .056, 2.6], [.16, -.006, .0185, .036, 2.4], [.06, .012, .0190, .026, 2.8], [-.05, .018, .0215, .024, 3.4], [-.28, .022, .0190, .0205, 3.2], [-.335, .024, .0185, .0200, 3]], 26), 0x8a5a32, WOOD, 0, 2);
        add(loft([[-.026, -.056, .0150, .019, 2.3], [-.060, -.070, .0170, .021, 2.3], [-.094, -.084, .0165, .021, 2.3]].reverse(), 20, "y"), 0x8a5a32, WOOD, 0, 1);
        add(at(cube(.010, .0035, .30, .0006), 0, .0435, -.17), 0xd8c9a0, LINEN, 0); add(at(cube(.030, .026, .06, .003), 0, .036, .012), blued, STEEL); add(at(cube(.044, .05, .022, .003), 0, .028, -.335), blued, STEEL);
        add(tube([[-.026, .012, -.350], [-.030, .010, -.400], [0, .008, -.425], [.030, .010, -.400], [.026, .012, -.350]], .0042, 34, 9), blued, STEEL); add(tube([[0, -.010, -.012], [0, -.034, .000], [0, -.036, .030], [0, -.014, .046]], .0026, 24, 8), blued, STEEL);
        moving("trigger", [part(tube([[0, 0, 0], [0, -.012, -.003], [0, -.022, .004]], .0022, 14, 7), bright, STEEL)], 0, -.008, .02);
      } else {
        add(loft([[-.075, -.004, .0125, .0185, 2.5], [-.045, .000, .0150, .0205, 2.4], [0, .004, .0138, .0190, 2.3], [.045, .000, .0150, .0205, 2.4], [.075, -.004, .0125, .0185, 2.5]], 22, "y"), hide, LEATHER, 0, 1);
        for (const s of [-1, 1]) add(at(new T.TorusGeometry(1, .16, 7, 26), 0, s * .078, .004, PI / 2, 0, 0, [.0135, .0195, .012]), gild, BRASS); add(at(cube(.010, .004, .020, .001), .0145, .040, .0), hide, LEATHER);
      }
      // Two working limbs bend about their roots as the string comes back.
      for (const s of [-1, 1]) {
        const n = 9, limb = [], span = cross ? .30 : .64, start = cross ? .02 : .072; let parent = new T.Group(); root.add(parent); const roots = parent;
        parent.position.set(cross ? s * start : 0, cross ? .036 : s * start, cross ? -.335 : 0);
        for (let i = 0; i < n; i++) {
          const u = i / n, L_ = span / n, w = cross ? .0100 : mix(.0135, .0060, u), h = cross ? mix(.0065, .0040, u) : mix(.0090, .0045, u), joint = new T.Group(); parent.add(joint);
          const g = part(loft(cross ? [[0, 0, h, .015 * (1 - .4 * u), 3], [-L_ * 1.04, 0, h * .97, .015 * (1 - .4 * (u + 1 / n)), 3]] : [[0, 0, w, h, 2.8], [s * L_ * 1.04, 0, w * .95, h * .95, 2.8]], 14, cross ? "z" : "y", 1), cross ? 0x515a66 : i > 6 ? 0x3a2a20 : 0xa56f3b, cross ? STEEL : WOOD, +cross, cross ? 2 : 1); if (cross) g.applyMatrix4(new T.Matrix4().makeRotationY(-s * PI / 2));
          joint.add(new T.Mesh(join([g]), figures.trim)); const next = new T.Group(); next.position.set(cross ? s * L_ : 0, cross ? 0 : s * L_, 0); joint.add(next); joint.userData = { u, s }; limb.push(joint); parent = next;
        }
        limb.tip = parent; limb.root = roots; d.limbs.push(limb);
      }
      const cord = part(at(new T.CylinderGeometry(.0013, .0013, 1, 7), 0, 0, 0), 0xd9cba6, LINEN, 0); d.strings = [0, 1].map(() => { const m = new T.Mesh(join([cord]), figures.trim); m.frustumCulled = false; root.add(m); return m; });
      const shaft = cross ? .36 : .72, a = [part(at(new T.CylinderGeometry(.0034, .0034, shaft, 10), 0, 0, -shaft / 2, PI / 2), 0xb48a58, WOOD, 0, 2), part(at(slab([[0, .052], [.0095, .006], [.004, .010], [.0032, 0], [-.0032, 0], [-.004, .010], [-.0095, .006]], .0022, .0010), 0, 0, -shaft + .004, -PI / 2), bright, STEEL), part(at(new T.CylinderGeometry(.0042, .0036, .022, 10), 0, 0, -shaft + .002, PI / 2), 0x6f7782, STEEL)];
      for (let i = 0; i < 3; i++) { const g = slab([[0, 0], [.013, .006], [.013, .062], [0, .086]], .0006, .0002); at(g, .003, 0, 0); at(g, 0, 0, -.022, -PI / 2, 0, 0); at(g, 0, 0, 0, 0, 0, i / 3 * tau + PI / 2); a.push(part(g, i ? 0xe8e0cc : 0x9c3327, LINEN, 0, 2)); }
      moving("arrow", a); d.main = cross ? grip([0, -.054, .070], [0, .92, -.38], [-1, 0, 0]) : null; d.off = cross ? grip([0, .008, -.19], [.16, 0, -1], [0, 1, 0]) : grip([0, -.004, .004], [0, 1, 0], [-.35, 0, -1]); d.long = cross; d.muzzle = V(0, .05, -.4); d.cross = cross; if (cross) { d.sight = V(0, .066, .0); d.front = V(0, .066, -.32); }
    } else if (id === "sword" || id === "knife") {
      const kn = id === "knife", L = kn ? .21 : .82, w = kn ? .0150 : .0245, th = kn ? .0024 : .0034, y0 = kn ? .066 : .112;
      // Hollow-ground blade. The fuller is real geometry and stops short of the point.
      const rows = 40, P = [], I = [], prof = kn ? [[1, 0], [.35, .8], [-.55, 1], [-1, .9], [-1, -.9], [-.55, -1], [.35, -.8]] : [[1, 0], [.62, .52], [.24, .98], [.14, .40], [0, .30], [-.14, .40], [-.24, .98], [-.62, .52], [-1, 0], [-.62, -.52], [-.24, -.98], [-.14, -.40], [0, -.30], [.14, -.40], [.24, -.98], [.62, -.52]], m = prof.length;
      for (let i = 0; i <= rows; i++) { const u = i / rows, tip = kn ? smooth(max(0, (u - .58) / .42)) : max(0, (u - .86) / .14), W = w * (kn ? 1 : 1 - .30 * u) * (kn ? 1 : 1 - tip ** 1.7), H = th * (1 - .42 * u) * (1 - .55 * tip); for (const [a, b] of prof) { let x_ = a * W; if (kn) x_ = a > 0 ? a * W * (1 - tip * 1.75) : a * W + tip * W * .16; const inner = abs(a) < .2 && !kn ? mix(b, Math.sign(b) * .98, smooth(min(1, max(0, (u - .68) / .1)))) : b; P.push(x_, y0 + u * L, inner * H); } }
      for (let i = 0; i < rows; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; I.push(a, b, a + m, b, b + m, a + m); }
      const blade = new T.BufferGeometry(); blade.setAttribute("position", new T.Float32BufferAttribute(P, 3)); blade.setIndex(I); const flat = blade.index ? blade.toNonIndexed() : blade; flat.computeVertexNormals(); add(flat, 0xd3dae0, STEEL, 1, 1);
      if (kn) { add(loft([[-.052, 0, .0165, .0100, 2.6, -.002], [-.02, 0, .0150, .0105, 2.5], [.02, 0, .0138, .0100, 2.4], [.058, 0, .0158, .0095, 2.6]], 22, "y"), 0x6b3c22, WOOD, 0, 1); add(loft([[.056, 0, .0225, .0088, 3], [.067, 0, .0205, .0075, 3]], 22, "y", 1), gild, BRASS); add(loft([[-.066, 0, .0150, .0098, 2.6, -.002], [-.050, 0, .0172, .0106, 2.6, -.002]], 22, "y", 2), gild, BRASS); for (const y_ of [-.025, .028]) for (const s of [-1, 1]) add(at(new T.SphereGeometry(.0036, 12, 8), 0, y_, s * .0098, 0, 0, 0, [1, 1, .4]), gild, BRASS); }
      else {
        add(loft([[-.115, 0, .0118, .0098, 2.2], [-.05, 0, .0142, .0112, 2.2], [.02, 0, .0136, .0110, 2.2], [.098, 0, .0126, .0104, 2.2]], 20, "y"), 0x3b2016, LEATHER, 0, 1);
        const wire = []; for (let i = 0; i <= 190; i++) { const u = i / 190, a = u * tau * 13, y_ = mix(-.112, .095, u), r = .0118 + .0024 * sin(min(1, u * 1.2) * PI) ; wire.push([r * 1.06 * cos(a), y_, r * .86 * sin(a)]); } add(tube(wire, .0010, 380, 5), 0xd3a955, BRASS);
        // Cruciform guard with flared, slightly drooped quillons
        for (const s of [-1, 1]) { add(tube([[0, .106, 0], [s * .035, .106, 0], [s * .075, .111, 0], [s * .102, .121, 0]], .0062, 26, 10), gild, BRASS); add(at(new T.SphereGeometry(.0105, 18, 12), s * .105, .1225, 0, 0, 0, 0, [1, 1, .85]), gild, BRASS); }
        add(loft([[.094, 0, .0170, .0130, 2.8], [.106, 0, .0230, .0150, 3], [.120, 0, .0165, .0110, 2.6]], 22, "y"), gild, BRASS); add(at(lathe([[0, -.0085], [.014, -.0075], [.0235, -.0035], [.0245, 0], [.0235, .0035], [.014, .0075], [0, .0085]], 32), 0, -.137, 0, PI / 2), gild, BRASS); for (const s of [-1, 1]) add(at(new T.SphereGeometry(.0086, 18, 12), 0, -.137, s * .0072, 0, 0, 0, [1, 1, .5]), 0x127c86, STEEL, 0);
      }
      d.kind = "blade"; d.main = grip([0, kn ? 0 : .045, 0], [0, 1, 0], [0, 0, -1]); d.tip = V(0, y0 + L, 0);
    } else if (["axe", "pick", "spade"].includes(id)) {
      const long = id === "spade" ? .98 : id === "pick" ? .84 : .74, lo = -.22, hi = lo + long, bend = id === "axe" ? .012 : 0;
      add(loft([0, .06, .2, .4, .6, .8, .93, 1].map(u => [mix(lo, hi, u), 0, .0150 + .0022 * cos(u * 5) + (u < .05 && id !== "spade" ? .005 : 0), .0122 + .0012 * cos(u * 5), 2.3, bend * sin(u * tau * .95)]), 20, "y"), id === "axe" ? 0xb98a55 : ash, WOOD, 0, 1);
      add(loft([[-.10, 0, .0165, .0138, 2.3, bend * .8], [.02, 0, .0162, .0136, 2.3, bend * .9]], 20, "y"), hide, LEATHER, 0, 1);
      if (id === "axe") {
        // Bearded head: thick eye, hollow cheeks and a ground bevel
        const outline = [[-.030, -.026], [-.034, .026], [.020, .030], [.062, .040], [.104, .062], [.118, .020], [.121, -.030], [.108, -.082], [.074, -.052], [.040, -.030], [.012, -.026]], s = new T.Shape(outline.map(p => new T.Vector2(...p))), g = new T.ExtrudeGeometry(s, { depth: .030, bevelSize: .002, bevelThickness: .0015, bevelSegments: 2, steps: 1, curveSegments: 6 }), dense = refine(g.index ? g.toNonIndexed() : g, 3), p = dense.attributes.position;
        for (let i = 0; i < p.count; i++) { const X = p.getX(i), f = X < .016 ? 1 : mix(.62, .02, smooth(min(1, (X - .016) / .105))); p.setZ(i, (p.getZ(i) - .015) * f); } dense.computeVertexNormals(); add(at(dense, .004, hi - .040, 0), 0x868f99, STEEL); add(at(cube(.026, .004, .020, .001), .006, hi + .001, 0), ash, WOOD, 0); d.edge = V(.12, hi - .05, 0);
      } else if (id === "pick") {
        const arm = s => loft([0, .15, .35, .6, .85, 1].map(u => [s * mix(.010, .30, u), -.085 * u * u, mix(.0145, s < 0 ? .0060 : .0016, u), mix(.0190, s < 0 ? .0022 : .0024, u ** 1.4), 3]), 16, "z").applyMatrix4(new T.Matrix4().makeRotationY(PI / 2)); add(at(arm(1), 0, hi - .035, 0), 0x79828d, STEEL); add(at(arm(-1), 0, hi - .035, 0), 0x79828d, STEEL); add(loft([[hi - .066, 0, .0245, .0205, 3], [hi - .006, 0, .0225, .0190, 3]], 20, "y", 2), 0x67707b, STEEL); d.edge = V(.30, hi - .12, 0);
      } else {
        const g = refine(slab([[-.088, .0], [-.090, .10], [-.078, .19], [-.045, .245], [0, .268], [.045, .245], [.078, .19], [.090, .10], [.088, 0], [.03, -.012], [-.03, -.012]], .0022, .0008), 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + p.getX(i) ** 2 * 2.2 - .02 * ((p.getY(i) - .1) / .15) ** 2); g.computeVertexNormals(); add(at(g, 0, hi - .02, .008), 0x8c949d, STEEL); add(loft([[hi - .14, 0, .0195, .0165, 2.3], [hi + .02, 0, .0210, .0120, 2.4], [hi + .07, 0, .012, .004, 2.4]], 18, "y"), 0x6f7883, STEEL); add(at(new T.CapsuleGeometry(.0135, .085, 6, 14), 0, lo, 0, 0, 0, PI / 2), ash, WOOD, 0, 0); d.edge = V(0, hi + .24, 0);
      }
      d.kind = "haft"; d.main = grip([bend * .9, id === "spade" ? .28 : .10, 0], [0, 1, 0], [0, 0, -1]); d.off = grip([bend * .4, -.12, 0], [0, 1, 0], [0, 0, 1]);
    } else if (id === "seeds") {
      add(loft([[-.07, 0, .035, .032, 2.2], [-.055, 0, .062, .056, 2.2], [-.01, 0, .070, .062, 2.2], [.035, 0, .050, .046, 2.1], [.055, 0, .020, .019, 2], [.075, 0, .034, .031, 2]], 26, "y"), 0x8f6d43, LINEN, 0, 1); add(at(new T.TorusGeometry(.021, .003, 8, 24), 0, .055, 0, PI / 2), 0xd9cba6, LINEN, 0); d.kind = "pouch"; d.main = grip([0, .035, 0], [0, 1, 0], [-1, 0, 0]);
    }
    if (base.length) { const m = new T.Mesh(join(base), figures.trim); root.add(m); }
    root.traverse(o => { if (o.isMesh) { o.raycast = () => {}; } }); root.userData = d; root.userData.costume = false; return root;
  }
  // Split long triangles so a sheet can take a curve.
  function refine(g, times) {
    for (; times--;) { const p = g.attributes.position, o = [], a = V(), b = V(), c = V(); for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); const L = [a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)], k = L.indexOf(max(...L)); const [A, B, C] = k === 0 ? [a, b, c] : k === 1 ? [b, c, a] : [c, a, b]; if (L[k] < .02) { for (const v of [a, b, c]) o.push(v.x, v.y, v.z); continue; } const M = A.clone().lerp(B, .5); for (const v of [A, M, C, M, B, C]) o.push(v.x, v.y, v.z); } g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(o, 3)); } return g;
  }
  const slotModel = () => pickEquipped ? "pick" : ["empty", "spade", "seeds", "axe", bladeAlt ? "knife" : "sword", "bow", gunName(), "caster", "carbine", "sniper", "crossbow"][tool];

  // ---- Mechanisms ----
  // age: seconds since the shot. load: 0..1 through a reload, or -1.
  const ramp = (a, b, v) => smooth(min(1, max(0, (v - a) / (b - a)))), hump = (a, b, c, e, v) => ramp(a, b, v) * (1 - ramp(c, e, v));
  function operate(m, age, load, draw = 0, loaded = true, left = 6) {
    const d = m.userData;
    if (d.trigger) d.trigger.rotation.x = .38 * hump(-.02, 0, .10, .22, age);
    if (d.bolt) {
      const [a, b] = d.cycle, span = b - a, u = load >= 0 ? null : (age - a) / span;
      let lift = 0, back = 0; if (u !== null) { lift = hump(0, .2, .82, 1, u); back = hump(.18, .44, .55, .84, u); } else { lift = hump(.04, .10, .88, .95, load); back = hump(.09, .17, .80, .89, load); }
      d.bolt.rotation.z = 1.12 * lift; d.bolt.position.z = d.bolt.userData.rest.z + .078 * back;
    }
    if (d.drum) {
      const open_ = load >= 0 ? hump(.06, .2, .84, .95, load) : 0; d.crane.rotation.z = 1.5 * open_; const shots = 6 - left, turn = load >= 0 ? 0 : (shots - 1 + ramp(-.05, .05, age)) * tau / 6;
      d.drum.rotation.z = shots || load >= 0 ? turn : 0; d.hammer.rotation.x = .75 * (1 - ramp(0, .018, age)) * +(age < .02) + .75 * hump(.10, .22, .30, .34, age) * 0;
      const out = load >= 0 ? hump(.24, .32, .33, .36, load) : 0; d.rounds.forEach((r, i) => { r.position.z = .030 * out + (load > .55 && load < .74 ? .05 * (1 - ramp(.55, .70, load)) : 0); r.visible = load < 0 || load < .35 || load > .55; });
    }
    if (d.pump) {
      // Back, out goes the spent hull, forward again. Loading, each shell rides the hand into the tube.
      const c = trenchGun, s = load >= 0 ? load * c.refill : -1, fresh = load >= 0 && gesture.from === 0, last_ = c.refill - c.close, back = load < 0 ? hump(.19, .33, .41, .56, age) : fresh ? hump(last_ + .02, last_ + .16, last_ + .20, last_ + .36, s) : 0;
      d.slide = .086 * back; d.pump.position.z = d.slide; d.breech.position.z = d.slide * .72; d.spur.rotation.x = 1.05 * (load < 0 && age < .30 ? 1 - ramp(0, .016, age) * (1 - ramp(.20, .30, age)) : 1);
      const e = s - c.open, u = s >= c.open && s < last_ ? (e % c.each) / c.each : -1; d.feed = u; d.shell.visible = u >= 0 && u < .74; if (d.shell.visible) { const a = ramp(0, .42, u), b = ramp(.42, .72, u); d.shell.position.set(-.05 * (1 - a), mix(-.20, -.012, a) + .026 * b, mix(.10, -.030, a) - .070 * b); d.shell.rotation.x = .5 * (1 - a) + .20 * (1 - b); }
    }
    if (d.cell) { const q = load >= 0 ? hump(.10, .26, .60, .76, load) : 0; d.cell.position.y = d.cell.userData.rest.y - .16 * q; d.cell.position.z = d.cell.userData.rest.z + .03 * q; }
    if (d.core) { const heat = Math.exp(-max(0, age) * 7) * +(load < 0), s = 1 + .22 * heat + .025 * sin(t * 9); d.core.scale.set(s, s, s * (d.id === "caster" ? 1.7 : 1)); }
    if (d.limbs) {
      const rest = d.cross ? .055 : .035, bend = rest + draw * (d.cross ? .058 : .072), quiver = !loaded || age > 5 ? 0 : Math.exp(-max(0, age) * 9) * sin(age * 90) * .012;
      for (const limb of d.limbs) limb.forEach((j, i) => { const q = (bend + quiver) * (d.cross ? 1 : mix(1.15, i > 6 ? -.25 : .8, i / 8)); if (d.cross) j.rotation.y = -j.userData.s * q; else j.rotation.x = j.userData.s * q; });
      m.updateMatrixWorld(true); const inv = new T.Matrix4().copy(m.matrixWorld).invert(), tips = d.limbs.map(l => l.tip.getWorldPosition(new Vec()).applyMatrix4(inv)), zt = (tips[0].z + tips[1].z) / 2;
      const travel = d.cross ? .165 : .46, nock = d.nock = V(0, d.cross ? .047 : .010, zt + .004 + draw * travel + quiver * .5);
      d.strings.forEach((s, i) => { const v = nock.clone().sub(tips[i]); s.position.copy(tips[i]).addScaledVector(v, .5); s.scale.y = v.length(); s.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize()); });
      d.arrow.visible = loaded; d.arrow.position.copy(nock); if (!d.cross) { d.arrow.position.x = .0; d.arrow.lookAt; d.arrow.rotation.y = -Math.atan2(.020, .5) * 1; }
    }
  }

  // ---- Loose cases, smoke and flash in the world ----
  const cases = [], puffs = []; let soot;
  function world() {
    if (soot) return; const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,.75)"); r.addColorStop(.45, "rgba(255,255,255,.3)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); soot = new T.CanvasTexture(c);
    for (let i = 0; i < 26; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: soot, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; s.raycast = () => {}; scene.add(s); puffs.push({ s, life: 0, v: V() }); }
    for (let i = 0; i < 18; i++) { const m = new T.Mesh(join([part(at(lathe([[0, 0], [1, 0], [1, .05], [.86, .06], [.86, .75], [.62, .84], [.62, 1], [.5, 1], [.5, .1], [0, .1]].map(([a, b]) => [a, b]), 12), 0, -.5, 0), 0xcf9f52, BRASS)]), figures.trim); m.visible = false; scene.add(m); cases.push({ m, life: 0, v: V(), w: V(), bounced: 0 }); }
  }
  let puffAt = 0, caseAt = 0;
  function puff(p, v, n, tint, size) { world(); for (let i = 0; i < n; i++) { const q = puffs[puffAt++ % puffs.length]; q.life = q.max = .7 + Math.random() * .9; q.size = size * (.6 + Math.random() * .8); q.s.material.color.set(tint); q.s.position.copy(p).addScaledVector(v, i / n * .09); q.v.copy(v).multiplyScalar(.7 + Math.random()).add(V((Math.random() - .5) * .5, .15 + Math.random() * .25, (Math.random() - .5) * .5)); q.s.material.rotation = Math.random() * 6; q.s.visible = true; } }
  function eject(p, v, kind) { world(); const q = cases[caseAt++ % cases.length]; q.life = 9; q.bounced = 0; q.m.scale.set(kind.r, kind.l, kind.r); q.m.position.copy(p); q.v.copy(v); q.w.set(Math.random() * 26 - 13, Math.random() * 14 - 7, Math.random() * 26 - 13); q.m.visible = true; }
  function debris(dt) {
    for (const q of puffs) if (q.life > 0) { q.life -= dt; const u = 1 - max(0, q.life) / q.max; q.v.multiplyScalar(Math.exp(-dt * 2.6)); q.s.position.addScaledVector(q.v, dt); q.s.position.x += dt * windPower.value * .5; q.s.scale.setScalar(q.size * (.35 + u * 2.3)); q.s.material.opacity = .34 * (1 - u) ** 1.6; if (q.life <= 0) q.s.visible = false; }
    for (const q of cases) if (q.life > 0) {
      q.life -= dt; const p = q.m.position; if (q.bounced < 4) { q.v.y -= 9.8 * dt; p.addScaledVector(q.v, dt); q.m.rotation.x += q.w.x * dt; q.m.rotation.y += q.w.y * dt; q.m.rotation.z += q.w.z * dt; const floor_ = (abs(y - ground(x, z)) < .3 && !shelter ? ground(p.x, p.z) : y) + .006; if (p.y < floor_ && q.v.y < 0) { p.y = floor_; q.v.y *= -.36; q.v.x *= .55; q.v.z *= .55; q.w.multiplyScalar(.5); if (!q.bounced++ && /Wood|Stone/.test(foley.ground())) foley.play("case", { at: p, gain: .10 }); if (q.bounced === 4) q.m.rotation.set(PI / 2, q.m.rotation.y, 0); } }
      if (q.life <= 0) q.m.visible = false; else if (q.life < .6) q.m.scale.multiplyScalar(1 - dt * 3);
    }
  }

  // Shafts fly tip first and stay for a while where they lodge.
  const stuck = [], shafts = {};
  function arrow(cross) { const k = +cross; if (!shafts[k]) { const m = build(cross ? "crossbow" : "bow").userData.arrow; shafts[k] = m.geometry.clone().applyMatrix4(new T.Matrix4().makeRotationX(-PI / 2)); } const m = new T.Mesh(shafts[k], figures.trim); m.castShadow = true; m.raycast = () => {}; return m; }
  function lodge(m, dir) { m.position.addScaledVector(dir, -.03); stuck.push({ m, until: t + 40 }); while (stuck.length > 16 || stuck[0]?.until < t) scene.remove(stuck.shift().m); }

  // ---- Third person ----
  let held = null, heldId = null, ready = 0, lastId = null; const worldModels = new Map();
  const frameOf = (Y, Xe) => { const y_ = Y.clone().normalize(), x_ = Xe.clone().addScaledVector(y_, -Xe.dot(y_)).normalize(); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x_, y_, new Vec().crossVectors(x_, y_))); };
  const gunFrame = (dir, up = V(0, 1, 0)) => { const z_ = dir.clone().normalize().negate(), x_ = new Vec().crossVectors(up, z_).normalize(); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x_, new Vec().crossVectors(z_, x_), z_)); };
  const keyed = (keys, u) => { let i = 0; while (i < keys.length - 2 && u > keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1], f = smooth(min(1, max(0, (u - a[0]) / (b[0] - a[0])))); return [1, 2, 3].map(k => V(...a[k]).lerp(V(...b[k]), f)); };
  // Figure space looks along +z with the right hand toward -x: [time, hand, blade, edge]
  const swings = {
    blade: [[0, [-.30, 1.04, .22], [.10, .80, .62], [-.2, -.3, 1]], [.20, [-.34, 1.52, -.02], [-.35, .75, -.55], [-.2, .5, 1]], [.36, [-.18, 1.42, .40], [-.40, .55, .80], [.9, -.35, .3]], [.52, [.12, 1.08, .46], [.62, -.05, .78], [.75, -.65, 0]], [.72, [.20, .94, .26], [.90, -.42, .10], [.4, -.8, -.4]], [1, [-.30, 1.04, .22], [.10, .80, .62], [-.2, -.3, 1]]],
    haft: [[0, [-.22, 1.06, .26], [-.12, .82, .42], [0, -.3, 1]], [.30, [-.22, 1.62, .02], [-.25, .55, -.80], [0, .85, .5]], [.52, [-.06, 1.34, .46], [-.05, .45, .90], [0, -.8, .5]], [.64, [-.02, .98, .50], [.02, -.22, .98], [0, -1, -.1]], [.78, [-.02, 1.0, .48], [.02, -.15, .98], [0, -1, -.1]], [1, [-.22, 1.06, .26], [-.12, .82, .42], [0, -.3, 1]]]
  };
  function timing() {
    const active_ = gesture.slot === tool && !pickEquipped, c = performanceClips[tool], age = active_ && !gesture.loading ? gesture.age : 9, load = active_ && gesture.loading ? min(1, gesture.age / c.refill) : -1; return { age, load, c };
  }
  function carry(r, dt, on) {
    drone.unpose(); if (drone.posing()) { if (held) held.visible = false; if (gear[tool]) gear[tool].visible = false; return drone.pose(r, dt); }
    if (banner.pose(r, r.bones[0].position.y - r.cast.local[0].y)) { if (held) held.visible = false; return; }
    if (powder.hand) { const B = powder.hand, a = t - B.at, o_ = B.out >= 0 ? t - B.out : -1, back = ramp(.24, .44, a), go = o_ >= 0 ? ramp(0, .14, o_) : 0, end = o_ >= 0 ? ramp(.14, .42, o_) : 0, sunk = r.bones[0].position.y - r.cast.local[0].y; if (held) held.visible = false; if (gear[tool]) gear[tool].visible = false;
      const tw = -.55 * back * (1 - go) + .5 * go * (1 - end); r.setGlobal(figures.ix.chest, new T.Quaternion().setFromEuler(new T.Euler(.22 * go * (1 - end) - .16 * back * (1 - go), tw, 0)).multiply(r.g[figures.ix.chest])); r.globals();
      const P = V(-.10, 1.16 + sunk, .30).lerp(V(-.40, 1.66 + sunk, -.16), back).lerp(V(-.14, 1.70 + sunk, .52), go).lerp(V(.05, 1.02 + sunk, .36), end), f = V(.7, .1, .5).lerp(V(.25, -.2, 1), back).lerp(V(0, -.8, .6), go); r.grasp("R", P.clone(), V(0, .9, .3).lerp(V(0, .7, -.6), back).lerp(V(0, .5, .85), go), f, V(-.75, -.6, -.4), 1); r.grasp("L", V(.06, 1.22 + sunk, .32).lerp(V(.26, 1.42 + sunk, .46), back).lerp(V(.30, 1.0 + sunk, .10), go), V(-.4, .7, .4), V(-.8, 0, -.3), V(.75, -1, -.25), 1);
      for (const [s, pose_] of [["R", B.gone ? figures.relaxed : figures.hold], ["L", figures.relaxed]]) { r.curl(s, pose_, 1); for (let i = 1; i < 6; i++) for (let j = 1; j < 4; j++) { const k = figures.ix["f" + i + j + s]; r.bones[k].quaternion.copy(r.goal[k]); } } if (third && !aiming && B.m.parent !== r.root) r.root.add(B.m); if (B.m.parent === r.root) { B.m.position.copy(P).addScaledVector(f.normalize(), B.m.userData.size); } return; }
    const id = slotModel(), able = pickEquipped || tool && owned[tool] && readyPose() && !inside; let host = pickEquipped ? rockPick : gear[tool];
    if (!able || id === "empty" || !id || !host?.visible && !inside) { if (held) held.visible = false; return; }
    if (heldId !== id) { if (held) held.visible = false; if (!worldModels.has(id)) worldModels.set(id, build(id)); held = worldModels.get(id); heldId = id; r.root.add(held); }
    held.visible = true; host.visible = false; const d = held.userData, { age, load, c } = timing(), left = charges[tool];
    r.hold ??= 0; r.hold = mix(r.hold, 1, 1 - Math.exp(-dt * 12)); const wide = min(1, hypot(forwardPace, sidePace) / 7) * +on, bobbing = .014 * sin(strideClock * 2) * wide, tilt = -sin(pitch);
    const sunk = r.bones[0].position.y - r.cast.local[0].y; let pos_, q;
    if (d.kind === "gun") {
      const firing = age < 1.1 || aiming; ready = mix(ready, +firing, 1 - Math.exp(-dt * 11)); const kick = age < .5 ? Math.exp(-age * 11) * min(1, age * 60) : 0, long = d.long;
      const carryDir = long ? V(.62, .30, .62) : V(.05, .42, .9), aimDir = V(.05, sin(pitch), cos(pitch)); const dir = carryDir.lerp(aimDir, ready).normalize(); if (load >= 0) dir.lerp(V(.35, .30, .8), hump(0, .12, .88, 1, load)).normalize();
      pos_ = (long ? V(-.155, 1.10, .20) : V(-.24, 1.08, .26)).lerp(long ? V(-.118, 1.392, .235) : V(-.10, 1.42, .50), ready); pos_.y += bobbing + sunk + .04 * tilt * -ready; pos_.addScaledVector(dir, -.05 * kick); dir.y += .16 * kick; q = gunFrame(dir);
      operate(held, age, load, d.cross ? (load >= 0 ? ramp(.15, .55, load) : age < .04 ? 0 : left ? 1 : 0) : 0, d.cross ? (load > .7 || load < 0 && left > 0) : true, left);
    } else if (d.kind === "bow") {
      const cue = c?.cue || .48, pull = age < cue ? ramp(.06, cue * .92, age) : 0, up = age < cue + .3 ? 1 : 0; ready = mix(ready, +(up || aiming), 1 - Math.exp(-dt * 12)); pos_ = V(.24, .98, .28).lerp(V(.16, 1.38, .60), ready); pos_.y += sunk + bobbing; const dir = V(.35, -.25, .9).lerp(V(-.04, sin(pitch), cos(pitch)), ready).normalize(), top = V(.35, .8, .2).lerp(V(-.12, 1, 0), ready); q = gunFrame(dir, top); d.pull = pull; operate(held, age - cue, -1, pull, age < cue || age > cue + .34);
    } else {
      const u = pickEquipped ? min(1, max(0, (t - swingAt) / .39)) : age < (c?.length || .5) ? age / c.length : 1, own = !pickEquipped && bladeName() && (blow.move !== "cut" || d.id === "axe") && combat.strikes[blow.move === "sweep" ? "cut" : blow.move], q0 = (c?.cue || .2) / (c?.length || .6), K = own && u < 1 ? keyed(own, u < q0 ? u / q0 * .70 : .70 + (u - q0) / (1 - q0) * .30) : keyed(swings[d.kind === "haft" ? "haft" : "blade"], u); if (d.id === "knife" && u < 1) { const s = hump(0, .4, .5, 1, u); K[0].set(-.24 + .12 * s, 1.12 + .14 * s, .24 + .34 * s); K[1].set(.05, .55 - .5 * s, .8); K[2].set(0, -1, .3); }
      if (u >= 1) { K[0].y += bobbing; K[0].z += .05 * sin(strideClock) * wide; } K[0].y += sunk + .16 * tilt * +(u < 1); pos_ = K[0]; q = frameOf(K[1], K[2]);
      const twist = u < 1 ? sin(u * PI * 2) * .35 : 0; r.setGlobal(figures.ix.chest, new T.Quaternion().setFromEuler(new T.Euler(0, -twist, 0)).multiply(r.g[figures.ix.chest])); r.globals();
    }
    const GR = clasp.of(held, r.cast, "R"), GL = clasp.of(held, r.cast, "L"), anchor = d.kind === "bow" ? d.off : d.main; held.quaternion.copy(q); held.position.copy(pos_).sub(anchor.p.clone().applyQuaternion(q)); held.updateMatrix();
    const spot = g => [g.p.clone().applyQuaternion(q).add(held.position), g.axis.clone().applyQuaternion(q), g.face.clone().applyQuaternion(q)];
    const reach_ = (s, g, w = 1, pole) => { const [p, a, f] = spot(g); r.grasp(s, p, a, f, pole || V(s === "R" ? -.75 : .75, -1, -.25), w); };
    if (d.kind === "gun") { reach_("R", GR, 1); const away_ = load >= 0 ? hump(.02, .12, .86, .97, load) : 0; if (d.long || ready > .5) { const g = away_ ? { p: GL.p.clone().lerp(V(-.02, -.05, -.05), away_), axis: d.off.axis, face: d.off.face } : d.pump ? { ...GL, p: GL.p.clone().add(V(0, 0, d.slide)) } : GL; reach_("L", g, d.long ? 1 : ready); } }
    else if (d.kind === "bow") { reach_("L", GL, 1); const n = d.nock.clone().add(V(0, 0, .012)); if (ready > .15) { const pull = age < 9 ? 1 : ready; const [p] = [n.applyQuaternion(q).add(held.position)]; r.grasp("R", p, V(0, .25, 1).applyQuaternion(q).negate().setY(.95), V(1, 0, .1).applyQuaternion(q), V(-1, .15, -.4), pull * ready); } }
    else { reach_("R", GR, 1); if (d.kind === "haft" && d.off) reach_("L", GL, 1); }
    // Resettle fingers onto the grip after the arms have moved.
    for (const s of ["L", "R"]) { const used = s === "R" ? d.kind !== "bow" || ready > .4 : d.kind !== "blade" && (d.long || d.kind !== "gun" || ready > .5); if (used) { r.curl(s, s === "R" && d.kind === "gun" ? figures.trigger : figures.hold, dt); for (let i = 1; i < 6; i++) for (let j = 1; j < 4; j++) { const k = figures.ix["f" + i + j + s]; r.bones[k].quaternion.copy(r.goal[k]); } clasp.wrap(r, s, s === "R" ? GR : GL, 1); } }
  }
  return { build, arrow, lodge, operate, puff, eject, debris, carry, timing, slotModel, gunFrame, frameOf, keyed, ramp, hump, V, get held() { return held; } };
})();
