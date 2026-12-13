// Hammered steel, brass edging and a turquoise star. All pieces share
// one moving breastplate so the decorative work follows the torso.
function fitRegalia() {
  const steel = 0x465b76,
    edge = 0xf0c16e,
    shade = 0x263344;
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const u = sign * (0.353 - j * 0.038),
        h = 1.19 + j * 0.073,
        r = 0.149 - j * 0.006;
      ring(u, h, 0, r, 0.017, r, edge, 16, 1.31);
      ring(
        u,
        h + 0.017,
        0,
        r,
        0.081,
        r * 0.72,
        j === 1 ? shade : steel,
        16,
        1.31,
      );
      for (let k = -1; k <= 1; k += 2) {
        round(u, h + 0.04, k * r * 1.22, 0.024, 0.024, 0.015, edge);
      }
    }
    round(sign * 0.29, 1.39, 0, 0.132, 0.068, 0.149, steel, 16);
    ring(sign * 0.29, 1.435, 0, 0.088, 0.012, 0.082, edge, 16, 1.36);
    for (let i = 0; i < 4; i++) {
      let h = 1.037 + i * 0.072;
      ring(
        0,
        h,
        -0.153 - i * 0.012,
        0.025,
        0.05,
        0.016,
        edge,
        8,
        1,
        sign * (0.16 + 0.012 * i),
        0.054,
      );
    }
  }
  ring(0, 1.015, 0, 0.202, 0.274, 0.278, steel, 20, 0.78);
  ring(0, 1.289, 0, 0.279, 0.017, 0.278, edge, 20, 0.78);
  for (let j = 0; j < 8; j++) {
    const a = (tau * j) / 8;
    tri(
      [0.04 * sin(a - 0.39), 1.236 + 0.04 * cos(a - 0.39), -0.217],
      [0.04 * sin(a + 0.39), 1.236 + 0.04 * cos(a + 0.39), -0.217],
      [0.111 * sin(a), 1.236 + 0.11 * cos(a), -0.225],
      edge,
    );
  }
  round(0, 1.236, -0.23, 0.041, 0.046, 0.023, 0x1ac4cc);
  const alloy = new T.MeshPhongMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    shininess: 34,
    specular: 0xa69a84,
  });
  const plate = soften(mesh(alloy));
  hero.children[0].add(plate);
  orbitTorso.add(plate.clone());
}
fitRegalia();
