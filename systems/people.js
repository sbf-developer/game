// Merge normals only across coincident vertices of the same colour. Keep
// the unindexed triangle layout used by the rest of the model builder.
function soften(m) {
  const { position: p, color: c, normal: n } = m.geometry.attributes;
  const sums = new Map(),
    vertices = [];
  for (let i = 0; i < p.count; i++) {
    const key = [
      p.getX(i),
      p.getY(i),
      p.getZ(i),
      c.getX(i),
      c.getY(i),
      c.getZ(i),
    ]
      .map((f) => Math.round(f * 5000))
      .join("/");
    if (!sums.has(key)) sums.set(key, new T.Vector3());
    const sum = sums.get(key);
    vertices.push(sum);
    sum.x += n.getX(i);
    sum.y += n.getY(i);
    sum.z += n.getZ(i);
  }
  for (let v of sums.values()) v.normalize();
  vertices.forEach((v, i) => n.setXYZ(i, v.x, v.y, v.z));
  return m;
}
function portrait(style, skin, hair) {
  // Oval skull with a narrower jaw, cheekbones, brow and recessed temples.
  const profile = [
    [1.426, 0.036, 0.053, -0.059],
    [1.458, 0.082, 0.092, -0.041],
    [1.52, 0.118, 0.123, -0.012],
    [1.566, 0.131, 0.142, 0],
    [1.61, 0.126, 0.14, 0.006],
    [1.653, 0.129, 0.146, 0.008],
    [1.717, 0.108, 0.122, 0.01],
    [1.761, 0.036, 0.036, 0.01],
  ];
  // Vary jaw, cheeks and brow independently between townsfolk.
  const jaw = [0.96, 1.11, 0.84, 0.91, 1.06][style] || 1;
  profile[1][1] *= jaw;
  profile[2][1] *= jaw;
  profile[3][1] *= 1 + (jaw - 1) * 0.39;
  for (let j = 1; j < profile.length; j++) {
    const [y, r, d, z] = profile[j - 1],
      [top, r2, d2, z2] = profile[j];
    const point = (a, y, r, d, z) => [r * sin(a), y, z - d * cos(a)];
    for (let i = 0; i < 18; i++) {
      let a = (i * tau) / 18,
        b = ((i + 1) * tau) / 18;
      const A = point(a, y, r, d, z),
        B = point(b, y, r, d, z),
        C = point(a, top, r2, d2, z2),
        D = point(b, top, r2, d2, z2);
      tri(A, C, B, skin);
      tri(B, C, D, skin);
    }
  }
  for (let s of [-1, 1]) {
    round(s * 0.127, 1.553, 0.006, 0.02, 0.041, 0.025, skin);
    round(s * 0.051, 1.57, -0.131, 0.026, 0.011, 0.01, 0xffe6d2);
    round(s * 0.05, 1.57, -0.14, 0.011, 0.011, 0.005, 0x29302c);
    oval(s * 0.047, 1.574, -0.145, 0.003, 0.003, 0.002, 0xf6faf9);
    ring(
      s * 0.02,
      1.597,
      -0.143,
      0.007,
      0.006,
      0.004,
      hair,
      7,
      1,
      0.065 * s,
      0.024,
    );
    round(s * 0.121, 1.61, 0.033, 0.021, 0.081, 0.065, hair);
    ring(
      s * 0.001,
      1.488,
      -0.142,
      0.006,
      0.004,
      0.003,
      0x783932,
      7,
      0.84,
      0.034 * s,
      0.006,
    );
  }
  ring(0, 1.519, -0.152, 0.018, 0.078, 0.008, skin, 9, 0.96, 0, 0.022);
  round(0, 1.519, -0.151, 0.019, 0.012, 0.017, skin);
  round(0, 1.684, 0.025, 0.146, 0.114, 0.166, hair, 14);
  round(0, 1.478, -0.138, 0.027, 0.006, 0.007, 0x9e5948, 9);
  for (let s of [-1, 1]) {
    round(s * 0.048, 1.582, -0.133, 0.033, 0.004, 0.007, hair, 8);
    round(s * 0.016, 1.514, -0.149, 0.009, 0.006, 0.011, skin);
    round(s * 0.089, 1.639, -0.091, 0.033, 0.064, 0.043, hair, 9);
  }
  for (let j = 0; j < 10; j++) {
    const a = j * 0.69;
    round(
      0.106 * sin(a),
      1.705 + 0.015 * cos(j * 2),
      0.018 + 0.115 * cos(a),
      0.047,
      0.063,
      0.049,
      hair + (j % 3) * 0x040302,
      8,
    );
  }
  for (let i = 0; i < 9; i++) {
    const a = (i - 4) * 0.31,
      s = style === 2 || style === 3 ? -1 : 1;
    const u = 0.126 * sin(a),
      v = -0.143 * cos(a);
    ring(
      u,
      1.638 + 0.022 * sin(2 * a * s),
      v,
      0.009,
      0.093,
      0.037,
      hair + (i % 3) * 0x070402,
      7,
      0.81,
      0.032 * s,
      0.045,
    );
  }
  for (const s of [-1, 1]) {
    round(s * 0.048, 1.559, -0.133, 0.026, 0.004, 0.006, skin, 8);
    round(
      s * 0.123,
      1.525,
      -0.006,
      0.009,
      0.011,
      0.01,
      style % 2 ? hair : 0xffbd66,
      7,
    );
  }
  if (style === 1 || style === 4)
    round(0, 1.463, -0.049, 0.101, 0.079, 0.094, hair, 10);
  if (style === 2 || style === 3)
    for (let s of [-1, 1])
      round(0.09 * s, 1.52, 0.091, 0.068, 0.207, 0.083, hair);
}
