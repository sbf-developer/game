// Door state belongs to the streamed structure. Only nearby doors need meshes.
const leaves = new Map();
function threshold(o) {
  return o.keep ? 3.94 : o.cave ? 0.76 : 2.08;
}
function handleDoor(o) {
  const d = z - o.z - threshold(o);
  if (o.cave) return say("Walk into the grotto");
  if (abs(x - o.x) > 1.65 || abs(d) > 2.7)
    return say("Approach the south entrance");
  if (abs(d) < 0.34) return say("Step clear of the doorway");
  o.unlatched = !o.unlatched;
  o.manualClose = !o.unlatched;
  soundscape?.event(320, 86, 0.19, 0.34, 0, 0, true);
  soundscape?.event(166, 93, 0.028, 0.29, 0.03);
}
function doorFrame(local, dt) {
  const activeDoors = new Set();
  for (const c of local)
    for (const o of c.objects) {
      if (!(o.keep || o.open) || o.gone || hypot(o.x - x, o.z - z) > 32)
        continue;
      const approach = abs(x-o.x) < 1.25 && abs(z-o.z-threshold(o)) < 1.85 &&
        abs(y-(o.keep ? o.y : o.deck)) < 2 && !mounted;
      if (!approach) o.manualClose = false;
      else if (!o.manualClose) o.unlatched = true;
      activeDoors.add(o);
      let m = leaves.get(o);
      const w = o.keep ? 1.98 : 1.55,
        h = o.keep ? 3 : 2.17;
      if (!m) {
        for (let j = 0; j < 8; j++)
          box(
            (w * (j + 0.5)) / 8,
            0,
            0,
            w / 8 - 0.009,
            h,
            0.105,
            j % 2 ? 0x704126 : 0x62311c,
          );
        for (let row of [0.14, 0.77, 0.94]) {
          box(w * 0.5, h * row, 0.063, w, 0.087, 0.048, 0x353544);
          for (let j = 0; j < 5; j++)
            oval(
              w * (0.06 + j * 0.22),
              h * row + 0.04,
              0.102,
              0.026,
              0.026,
              0.02,
              0xffcb70,
              6,
            );
        }
        round(w * 0.85, h * 0.43, 0.14, 0.087, 0.087, 0.082, 0xf1ad47);
        m = mesh(doorFinish);
        scene.add(m);
        leaves.set(o, m);
        m.position.set(
          o.x - w * 0.5,
          o.keep ? o.y - 0.12 : o.deck,
          o.z + threshold(o),
        );
      }
      m.rotation.y = mix(
        m.rotation.y,
        o.unlatched ? -1.57 : 0,
        1 - Math.exp(-11 * dt),
      );
    }
  for (const [o, m] of leaves)
    if (!activeDoors.has(o)) {
      remove(m);
      leaves.delete(o);
    }
}
function stepThrough(o, u, v) {
  const dx = abs(u - o.x),
    dz = v - o.z,
    edge = threshold(o);
  if (dx > (o.keep ? 0.91 : 0.77) || z < o.z + edge || dz > edge || v >= z)
    return false;
  if (o.keep && !o.unlatched) return false;
  if (swim || mounted || carried || abs(y - o.y) > 3) return false;
  x = o.x;
  z = o.z + edge + 0.85;
  y = ground(x, z);
  enter(o);
  return true;
}
function royalHall(banner) {
  const trim = 0xe6b762,
    stone = 0xb3a99a;
  for (let side of [-1, 1]) {
    for (let v of [-2.7, 0.45, 3.54]) {
      const u = 2.55 * side;
      ring(u, 0, v, 0.32, 4.92, 0.23, stone, 10);
      for (let h of [0.05, 0.31, 3.42, 3.72])
        ring(u, h, v, 0.39, 0.13, 0.39, h === 0.31 ? trim : stone, 10);
      for (let j = 0; j < 8; j++) {
        const a = (j * PI) / 16,
          b = ((j + 1) * PI) / 16;
        ring(
          u * cos(a),
          3.6 + 1.32 * sin(a),
          v,
          0.126,
          1.32 * (sin(b) - sin(a)),
          0.126,
          stone,
          7,
          1,
          u * (cos(b) - cos(a)),
          0,
        );
      }
    }
    // Book-lined council alcove and armour gallery flank the throne.
    for (let v of [-3.4, 0.89]) {
      box(side * 4.63, 0.02, v, 0.42, 2.52, 1.54, 0x432839);
      for (let j = 0; j < 4; j++) {
        box(side * 4.37, 0.23 + j * 0.56, v, 0.5, 0.064, 1.55, 0x87513a);
        if (side < 0)
          for (let l = 0; l < 9; l++)
            box(
              -4.33,
              0.3 + j * 0.56,
              v - 0.61 + l * 0.15,
              0.28,
              0.22 + hash(j, l) * 0.24,
              0.13,
              [0x3e5863, banner, 0xa18349][l % 3],
            );
      }
      if (side > 0) {
        round(4.09, 1.4, v, 0.13, 0.66, 0.54, banner, 10);
        round(3.96, 1.4, v, 0.1, 0.26, 0.23, trim, 10);
      }
    }
    box(side * 3.47, 0, 2.5, 1.59, 0.66, 0.63, 0x50352a);
    box(side * 3.47, 0.66, 2.5, 1.68, 0.083, 0.69, trim);
  }
  for (let i = 0; i < 16; i++) {
    let a = (i * tau) / 16;
    ring(
      1.37 * cos(a),
      3.53,
      1.37 * sin(a),
      0.045,
      1.39,
      0.015,
      trim,
      6,
      1,
      -1.37 * cos(a),
      -1.37 * sin(a),
    );
    ring(1.37 * cos(a), 3.46, 1.37 * sin(a), 0.095, 0.24, 0.062, 0xffdf8f);
  }
}
function roomWalkable(u, v) {
  if (inside.cave) return hypot(u, v) < 4.34;
  if (!inside.keep)
    return (
      abs(u) < 4.35 &&
      abs(v) < 4.31 &&
      !(abs(u) > 2.29 && v < 0.55 && v > -3.39) &&
      !(abs(u) < 1.9 && v < -3.1)
    );
  if (abs(u) > 3.82) {
    if (abs(u) < 5.34) return abs(v + 1.23) < 0.69;
    if (abs(u) > 8.62 || abs(v + 1.23) > 1.86) return false;
    if (u < 0) return !(u < -7.24 && v < -0.38);
    return !(u > 7.23 && abs(v + 1.23) < 1.07);
  }
  return (
    abs(u) < 3.86 &&
    abs(v) < 4.34 &&
    !(abs(u) < 2.06 && v < -2.43) &&
    hypot(abs(u)-1.77,v+2.03) > 0.44 &&
    hypot(u,v+2.95) > 0.58 &&
    !(abs(u) > 2.46 && abs(v - 2.5) < 0.59) &&
    ![-2.7, 0.45, 3.54].some((h) => hypot(abs(u) - 2.55, v - h) < 0.49)
  );
}

// Both tower chambers share the hall floor and use the same local coordinates.
function keepWing(s, stone, banner) {
  const oak = 0x5a3429,
    brass = 0xc89b5d;
  const panel = (x, y, z, w, h, d, c) => box(s * x, y, z, w, h, d, c);
  panel(5, 0, -3.57, 0.25, 5, 2.86, stone);
  panel(5, 0, 2.34, 0.25, 5, 5.32, stone);
  panel(5, 2.77, -1.23, 0.25, 2.23, 1.82, stone);
  for (const z of [-2.16, -0.3]) panel(5, 0, z, 0.42, 2.76, 0.14, brass);
  panel(5, 2.7, -1.23, 0.46, 0.14, 2.04, brass);
  panel(7, -0.14, -1.23, 4, 0.14, 4.6, oak);
  panel(7, 3.8, -1.23, 4, 0.19, 4.6, oak);
  panel(9, 0, -1.23, 0.25, 3.8, 4.6, stone);
  for (const z of [-3.53, 1.07]) {
    panel(7, 0, z, 4.18, 3.8, 0.26, stone);
    panel(7, 0.94, z + (z < 0 ? 0.15 : -0.15), 1.6, 2, 0.07, banner);
    panel(7, 2.84, z + (z < 0 ? 0.2 : -0.2), 1.71, 0.12, 0.1, brass);
  }
  for (let i = -1; i < 2; i++)
    panel(8.84, 1.36, -1.23 + i * 0.58, 0.13, 1.82, 0.46, 0xffdb94);
  panel(6.36, 0.002, -1.23, 1.87, 0.02, 3.65, banner);
  if (s < 0) {
    panel(8, 0.01, -1.79, 1.65, 0.49, 2.62, oak);
    panel(8, 0.5, -1.79, 1.59, 0.24, 2.58, banner);
    panel(8, 0.74, -2.62, 1.35, 0.17, 0.59, 0xffe6c6);
    for (let x of [7.23, 8.75])
      for (let z of [-3.04, -0.55]) panel(x, 0, z, 0.11, 2.69, 0.11, brass);
    panel(8, 2.69, -1.79, 1.84, 0.18, 2.87, banner);
  } else {
    ring(8, 0.03, -1.23, 0.37, 0.76, 0.21, oak);
    ring(8, 0.79, -1.23, 1, 0.1, 1, brass, 24);
    panel(8, 0.89, -1.23, 1.16, 0.021, 0.84, 0xebd2a2);
    for (let i = 0; i < 8; i++)
      ring(
        7.6 + hash(i, 6) * 0.8,
        0.91,
        -1.52 + hash(3, i) * 0.6,
        0.049,
        0.15,
        0.02,
        i < 4 ? banner : oak,
      );
  }
}
