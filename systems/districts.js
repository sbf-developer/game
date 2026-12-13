// Fixed active window. Store only edited lesson values when a district unloads.
const syntax = new T.Scene(),
  districts = new Map(),
  lessonValues = new Map();
syntax.background = new T.Color(0x051331);
syntax.fog = new T.Fog(0x071738, 18, 89);
syntax.add(new T.HemisphereLight(0xeeffff, 0x9390ce, 2.1));
const labLight = new T.DirectionalLight(0xffebdc, 2);
labLight.position.set(-5, 9, 4);
syntax.add(labLight);
function enterSyntax() {
  say("E · Change a value and watch the result");
  realm = "syntax";
  landing = 11;
  keys = {};
  yaw = 0;
  homeLook.beforeLab = spaceView;
  spaceView = false;
  pitch = 0.12;
  localPlace = syntax;
  syntax.add(astro);
  groundPilot.set(0, 0, 9);
  streamDistricts(true);
}
const lessons = [
  (n) => [
    "C · array index",
    "int a[] = {2, 4, 1, 3};",
    "int i = " + n + ";   // zero based",
    "a[i]  →  " + [2, 4, 1, 3][n],
  ],
  (n) => [
    "Python · instances",
    "class Tower: pass",
    "city = [Tower() for _ in range(" + (n + 1) + ")]",
    "len(city)  →  " + (n + 1),
  ],
  (n) => [
    "SQL · filter rows",
    "SELECT height FROM towers",
    "WHERE height > " + n + ";",
    "Result  →  " + [1, 2, 3, 4].filter((i) => i > n).join("   "),
  ],
  (n) => [
    "HTML · ordered list",
    "<ol>  " + "<li>Light</li>".repeat(min(2, n + 1)),
    "      " + "<li>Light</li>".repeat(max(0, n - 1)),
    "</ol>",
  ],
  (n) => [
    "CSS · layout",
    ".garden { display: grid;",
    "  grid-template-columns:",
    "    repeat(" + (n + 1) + ", 1fr); }",
  ],
];
const screens = new Map();
function panel(lines) {
  const id = lines.join("|");
  if (screens.has(id)) return screens.get(id).clone();
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 340;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#061631";
  ctx.fillRect(0, 0, 1024, 340);
  ctx.fillStyle = "#44e6d3";
  ctx.fillRect(0, 0, 8, 340);
  lines.forEach((line, j) => {
    ctx.font = j ? "34px monospace" : "bold 36px system-ui";
    ctx.fillStyle = j ? "#f0f3ff" : "#55e4d3";
    ctx.fillText(line, 40, 66 + j * 74, 955);
  });
  const texture = new T.CanvasTexture(c);
  texture.colorSpace = T.SRGBColorSpace;
  let screen = new T.Mesh(
    new T.PlaneGeometry(10.24, 3.4),
    new T.MeshBasicMaterial({ map: texture }),
  );
  screens.set(id, screen);
  return screen.clone();
}
function lab(block) {
  const { a, b, key, group } = block;
  const k = (block.k = (((a - b * 2) % 5) + 5) % 5),
    n = lessonValues.get(key) ?? 1;
  const board = panel(lessons[k](n));
  group.add(board);
  board.position.set(0, 4.4, -3);
  const accent = [0x4ed5cd, 0xffbb60, 0x63acff, 0xff8064, 0xc88dff][k];
  box(0, 2.52, -3.18, 10.74, 3.77, 0.17, 0x233e5d);
  for (const s of [-1, 1]) {
    box(0, 4.4 + s * 1.88, -3, 10.69, 0.048, 0.12, accent);
    box(s * 5.31, 2.56, -3, 0.05, 3.76, 0.12, accent);
    box(s * 4.68, 0.026, 2, 0.058, 0.018, 10, accent);
    for (let j = 0; j < 6; j++) {
      box(s * (4.68 - j * 0.27), 0.019, 7 - j * 0.24, 0.3, 0.04, 0.06, accent);
      box(
        s * 5.5,
        0.18 * j,
        -3,
        1.55 - 0.17 * j,
        0.17,
        1.4 - 0.14 * j,
        0x274666,
      );
    }
  }

  box(0, -0.22, 0, 24, 0.21, 24, 0x122847);
  for (let i = -12; i < 12; i += 3) {
    box(i, 0.002, 0, 0.026, 0.008, 24, 0x397584);
    box(0, 0.002, i, 24, 0.008, 0.026, 0x397584);
  }
  for (let s of [-1, 1]) {
    ring(s * 5.5, 0, -3, 0.14, 6.6, 0.083, 0x44e6cf);
    for (let i = 0; i < 5; i++) {
      let h = 4 + hash(a * 11 + i, b + s) * 26;
      ring(s * (9 + hash(a, i)), 0, i * 4 - 10, 1.1, h, 0.89, 0x193b69, 6);
      for (let j = 1; j < 5; j++)
        ring(
          s * (9 + hash(a, i)),
          (j * h) / 5,
          i * 4 - 10,
          1.13 - j * 0.042,
          0.075,
          1.13 - j * 0.042,
          j === 2 ? accent : 0x355580,
          6,
        );
      ring(s * (9 + hash(a, i)), h, i * 4 - 10, 0.94, 0.18, 0.94, 0x43efdf, 6);
    }
  }
  for (let i = 0; i < (k === 4 ? 8 : 4); i++) {
    if ((k === 1 || k === 3) && i > n) continue;
    let u = (i - 1.5) * 1.98,
      v = 0,
      h = k === 0 ? [2, 4, 1, 3][i] : k === 2 ? i + 1 : 2;
    if (k === 4) {
      u = ((i % (n + 1)) - n * 0.5) * 1.6;
      v = floor(i / (n + 1)) * 0.88 - 1.5;
      h = 0.55;
    }
    const color =
      (k === 0 && n !== i) || (k === 2 && h <= n) ? 0x283e66 : 0x36d5ce;
    if (k === 3) {
      u = -2;
      v = -1 + i;
      h = 0.3;
      let row = panel([i + 1 + ". Light"]);
      row.scale.set(0.36, 0.2, 1);
      row.position.set(0, 2.23 - i * 0.6, 1);
      group.add(row);
    }
    if (k === 1) {
      ring(u, 0, v, 0.82, 2, 0.61, 0x659bc6, 8);
      ring(u, 2, v, 0.89, 0.95, 0, 0xe6b977, 8);
    } else {
      box(u, 0, v, 1.34, h * 0.56, 0.74, color);
      box(
        u,
        h * 0.56,
        v,
        1.37,
        0.06,
        0.77,
        color === 0x36d5ce ? 0xffcd76 : color,
      );
    }
  }
  worldPiece(group);
}
function closestLab() {
  return districts.get(
    Math.round(groundPilot.x / 24) + "," + Math.round(groundPilot.z / 24),
  );
}
function editLab() {
  const block = closestLab();
  if (!block || groundPilot.distanceTo(block.group.position) > 10)
    return say("Approach a code installation");
  lessonValues.set(block.key, ((lessonValues.get(block.key) ?? 1) + 1) % 4);
  disposeBlock(block);
  lab(block);
}
function disposeBlock(block) {
  for (let m of [...block.group.children]) {
    if (!m.material.map) m.geometry.dispose();

    block.group.remove(m);
  }
}
function cityBlock(block) {
  let { a, b, group } = block;
  const district = zone(a * 24, b * 24),
    tone = [0xc4dde1, 0xe8cba1, 0xb7bdde, 0xc0daad][district];
  box(0, -0.35, 0, 24, 0.32, 24, tone);
  for (let s of [-1, 1]) {
    box(s * 10.6, 0, 0, 0.12, 0.02, 24, 0xcfffff);
    box(0, 0, s * 10.6, 24, 0.02, 0.12, 0xcfffff);
  }
  // Light rails and planted street furniture are baked into the block batch.
  const accent = [0x58eeed, 0xffbb60, 0xd18cfa, 0xb5ffa1][district];
  for (const s of [-1, 1]) {
    for (let i = -2; i <= 2; i++)
      box(11.9 * s, 0.006, i * 4.8, 0.087, 0.015, 2.1, accent);
    if (hash(a + s, b) < 0.44) {
      box(8.83 * s, 0.02, 3, 0.8, 0.39, 3, 0x283949);
      box(8.83 * s, 0.41, 3, 1, 0.095, 3.2, tone);
      for (const q of [-1, 1])
        ring(8.85 * s, 0.48, 3 + q * 1.32, 0.08, 2.18, 0.06, 0x284352);
      box(8.85 * s, 2.66, 3, 2.03, 0.12, 3.5, accent);
    }
  }
  if (a * a + b * b > 33 && hash(a + 87, b) < 0.31) {
    for (let j = 0; j < 3; j++) {
      const v = -6 + j * 5.2;
      box(8.7, 0.01, v, 1.4, 0.51, 2.8, 0x405862);
      for (let l = 0; l < 8; l++)
        ring(
          8.7,
          0.51,
          v,
          0.14,
          1.3 + hash(l, j),
          0.016,
          0x3e9877,
          5,
          1,
          0.64 * sin(l * 2.4),
          0.84 * cos(l * 2.4),
        );
    }
  }
  if (a * a + b * b > 33) {
    for (let side of [-1, 1]) {
      const u = side * 9.7;
      ring(u, 0, 8, 0.094, 4.2, 0.06, 0x243b51);
      ring(u, 3.8, 8, 0.16, 0.52, 0.16, 0xabffff);
      box(u, 0.01, -5, 1.08, 0.61, 6.8, 0x345268);
      for (let j = 0; j < 4; j++)
        round(
          u,
          0.8,
          -7.4 + j * 1.6,
          0.68,
          0.64,
          0.78,
          district === 1 ? 0xc3785c : 0x468566,
          6,
        );
    }
  }
  if (a * a + b * b <= 33) {
    worldPiece(group);
    return;
  }
  let r = 5 + hash(a, b) * 3,
    h = 16 + hash(a + 11, b) * 76;
  if (hash(a - 1, b + 3) < 0.24) {
    ring(0, 0, 0, 8, 0.35, 8, 0x4aa8aa, 18);
    ring(0, 0.35, 0, 8, 0.02, 0, 0x52bbbd, 18);
    for (let i = 0; i < 14; i++) {
      const a = (tau * i) / 14;
      ring(
        3 * cos(a),
        0.34,
        3 * sin(a),
        0.38,
        4 + 3 * sin(a * 2),
        0.135,
        tone,
        6,
        1,
        -1.7 * sin(a),
        1.7 * cos(a),
      );
    }
    for (let i = 0; i < 9; i++)
      round(
        6 * cos(i * 0.7),
        0.4,
        6 * sin(i * 0.7),
        1.45,
        0.75,
        1.38,
        0x529e69,
        6,
      );
    worldPiece(group);
    return;
  }
  let sides = [8, 4, 12, 6][district];
  block.collider = { u: a * 24, v: b * 24, h, r, shell: [group] };
  for (let i = 0; i < 6; i++) {
    let y = (i * h) / 6,
      size = r * (1 - i * 0.045);
    ring(0, y, 0, size, 0.46, size, tone, sides);
    ring(0, y + 0.44, 0, size, 0.25, size, 0x3e8462, sides);
  }
  for (let j = 0; j < sides; j++) {
    const theta = ((j + 0.5) * tau) / sides,
      dx = cos(theta),
      dz = sin(theta);
    ring(
      dx * r,
      0,
      dz * r,
      0.105,
      h,
      0.064,
      j % 3 ? 0x486076 : accent,
      4,
      1,
      -0.25 * r * dx,
      -0.25 * r * dz,
    );
  }
  ring(0, h + 0.25, 0, r * 0.78, 0.22, r * 0.78, accent, sides);
  ring(0, h, 0, r * 0.8, 0.3, 0, tone, sides);
  if (district === 2) ring(0, h, 0, 1.2, 12, 0.06, 0xfce6be);
  worldPiece(group);
  ring(0, 0, 0, r * 0.98, h, r * 0.73, 0xffffff, sides);
  worldPiece(group, glass);
}
function zone(u, v) {
  return (((floor((u + 60) / 144) + floor((v + 60) / 144) * 3) % 4) + 4) % 4;
}
function streamDistricts(force = false) {
  const size = 24,
    a = Math.round(groundPilot.x / size),
    b = Math.round(groundPilot.z / size);
  const city = realm === "city",
    radius = city ? (qualityIndex === 0 ? 4 : 5) : 3;
  for (let [key, block] of districts) {
    if (
      block.world !== realm ||
      abs(block.a - a) > radius ||
      abs(block.b - b) > radius
    ) {
      disposeBlock(block);
      block.group.removeFromParent();
      districts.delete(key);
    }
  }
  let budget = force ? 200 : 3;
  for (let d = 0; d <= radius; d++)
    for (let i = -d; i <= d; i++)
      for (let j = -d; j <= d; j++) {
        if (max(abs(i), abs(j)) !== d) continue;
        let key = a + i + "," + (b + j);
        if (districts.has(key)) continue;
        if (!budget--) return;
        let group = new T.Group();
        localPlace.add(group);
        group.position.set((a + i) * size, 0, (b + j) * size);
        let block = { key, group, a: a + i, b: b + j, world: realm };
        districts.set(key, block);
        if (city) cityBlock(block);
        else lab(block);
      }
}
function towerAt(u, v) {
  const block = districts.get(Math.round(u / 24) + "," + Math.round(v / 24));
  const o = block?.collider;
  return o && hypot(u - o.u, v - o.v) < o.r + 0.38
    ? o
    : skyline.find((o) => hypot(u - o.u, v - o.v) < o.r + 0.38);
}
