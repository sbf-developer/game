// Regional fauna share cached geometry. Keep field rewards independent of
// tile lifetime so circling back cannot farm the same observation.
const uplandGame = ["Alpine ibex", "Dune oryx"];
const raptors = ["Golden eagle", "Black kite", "Snow falcon"];
const pelagic = ["Blue whale", "Reef shark", "Giant octopus"];
const fieldBounty = new Map([
  ...uplandGame.map((n) => [n, 5]),
  ...raptors.map((n) => [n, 4]),
  ["Pack camel", 6],
  ["Frost seal", 8],
  ["Blue whale", 18],
  ["Reef shark", 10],
  ["Giant octopus", 15],
  ["Dolphin", 8],
]);
function recordSpecies(o) {
  if (found.has(o.name) || !fieldBounty.has(o.name)) return false;
  const reward = fieldBounty.get(o.name);
  crowns += reward;
  found.add(o.name);
  journal();
  say(o.name + " · Field notes +" + reward + " crowns");
  return true;
}
function skySpecies(region, u, v) {
  if (ground(u, v) < 1 || hash(floor(u), floor(v)) < 0.24) return "Gull";
  return ["Black kite", "Golden eagle", "Snow falcon", "Black kite"][region];
}
function raptorMesh(name) {
  const eagle = name === "Golden eagle",
    snow = name === "Snow falcon";
  const coat = snow ? 0xd4dce0 : eagle ? 0x684029 : 0x493830;
  const span = eagle ? 1.19 : snow ? 0.67 : 0.85;
  round(0, 0, 0, 0.115, 0.134, 0.37, coat, 10);
  round(0, 0.086, 0.307, 0.1, 0.1, 0.124, eagle ? 0xb28145 : coat);
  oval(0, 0.069, 0.439, 0.046, 0.039, 0.079, 0xd19b38);
  for (const s of [-1, 1]) {
    round(s * 0.078, 0.118, 0.367, 0.019, 0.018, 0.02, 0x21180e);
    const a = [0, 0, 0.23],
      b = [0, 0, -0.17],
      c = [s * span * 0.58, 0.114, 0.19],
      d = [s * span * 0.72, 0.066, -0.19];
    tri(a, b, c, coat);
    tri(c, b, d, coat);
    for (let i = 0; i < 7; i++) {
      const f = i / 7;
      const root = [s * span * (0.42 + 0.2 * f), 0.073, 0.17 - f * 0.35];
      tri(
        root,
        [s * span * (0.48 + 0.2 * f), 0.075, 0.23 - f * 0.35],
        [s * span * (1 - 0.18 * f * f), 0.025, 0.07 - f * 0.49],
        i % 2 ? 0x352e30 : coat,
      );
    }
    tri(
      [0, 0, -0.15],
      [s * 0.18, 0, -0.63],
      [0, 0.04, name === "Black kite" ? -0.41 : -0.63],
      coat,
    );
  }
}
function marineGiant(name) {
  if (name === "Giant octopus") {
    round(0, 0.49, -0.18, 0.74, 0.95, 0.72, 0x983f37, 14);
    round(0, 0.14, 0.36, 0.61, 0.41, 0.42, 0xba5843, 12);
    for (const s of [-1, 1]) {
      round(s * 0.44, 0.34, 0.61, 0.137, 0.124, 0.116, 0xeaab46);
      round(s * 0.46, 0.34, 0.705, 0.082, 0.027, 0.039, 0x301924);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4;
      let u = 0.31 * sin(a),
        v = 0.31 * cos(a),
        h = 0.04;
      for (let j = 0; j < 10; j++) {
        const du = 0.245 * sin(a + j * 0.092),
          dv = 0.245 * cos(a + j * 0.092),
          rise = -0.18 + 0.034 * j;
        ring(
          u,
          h,
          v,
          0.18 - 0.017 * j,
          rise,
          0.163 - 0.017 * j,
          0xb75541,
          7,
          1,
          du,
          dv,
        );
        if (j % 2 === 0)
          round(u, h - 0.115, v, 0.064, 0.043, 0.063, 0xffbb86, 5);
        u += du;
        v += dv;
        h += rise;
      }
    }
    return;
  }
  const whale = name === "Blue whale",
    skin = whale ? 0x395c78 : 0x456479;
  // Tapered cross sections, dorsal ridge, pale underside and paired fins.
  const sections = [
    [-2.25, 0.046, 0.09],
    [-1.85, 0.108, 0.13],
    [-1.22, 0.25, 0.24],
    [-0.42, 0.398, 0.39],
    [0.36, 0.44, 0.44],
    [1.04, 0.376, 0.34],
    [1.52, whale ? 0.31 : 0.18, 0.17],
    [1.78, 0.036, 0.025],
  ];
  const vertex = ([z, w, h], j) => [
    w * cos((j * PI) / 8),
    h * sin((j * PI) / 8),
    z,
  ];
  for (let i = 1; i < sections.length; i++)
    for (let j = 0; j < 16; j++) {
      const a = vertex(sections[i - 1], j),
        b = vertex(sections[i], j),
        c = vertex(sections[i], j + 1),
        d = vertex(sections[i - 1], j + 1);
      const tone = j >= 9 && j < 15 ? 0xb3cad1 : skin;
      tri(a, b, c, tone);
      tri(a, c, d, tone);
    }
  tri([0, 0.31, 0.22], [0, whale ? 0.58 : 0.93, -0.35], [0, 0.29, -0.48], skin);
  for (const s of [-1, 1]) {
    round(s * 0.369, 0.077, 1.02, 0.04, 0.038, 0.053, 0x101a22);
    tri(
      [s * 0.31, 0, 0.85],
      [s * 1.14, -0.38, -0.58],
      [s * 0.31, -0.17, 0.23],
      skin,
    );
    tri(
      [0, 0, -1.92],
      whale ? [s * 0.93, 0.04, -2.62] : [0, s * 0.69, -2.67],
      whale ? [s * 0.21, 0, -2.39] : [0, s * 0.19, -2.29],
      skin,
    );
    for (let i = 0; i < 4; i++)
      round(
        s * 0.404,
        -0.09,
        0.52 + i * 0.08,
        0.017,
        0.106,
        0.019,
        0x29435e,
        5,
      );
  }
}
function deepFrame(o) {
  if (sealife.has(o.name) && o.body.userData.sea) return sealife.frame(o, 0.016);
  const whale = o.name === "Blue whale",
    oct = o.name === "Giant octopus";
  const radius = whale ? 9 : oct ? 1.6 : 5;
  const angle = o.phase + t * (whale ? 0.24 : oct ? 0.25 : 0.62);
  o.x = o.ox + radius * sin(angle);
  o.z = o.oz + radius * cos(angle);
  const bed = ground(o.x, o.z);
  const depth = oct ? ground(o.ox, o.oz) + 2.4 : whale ? -13 : -7;
  o.y = max(bed + (whale ? 3 : 1.55), depth + sin(angle * 2) * 1.15);
  o.body.visible = y < 1.6 && o.y < (whale ? -3 : -1.6);
  o.body.position.set(o.x, o.y, o.z);
  o.body.rotation.set(
    0.053 * sin(angle * 2),
    angle + PI / 2,
    -0.12 * cos(angle),
    "YXZ",
  );
}
function deepMotion(name) {
  if (name === "Blue whale")
    return "transformed.y+=sin(beat*1.8+position.z*1.6)*.32*(1.-smoothstep(-2.4,.15,position.z));";
  if (name === "Reef shark")
    return "transformed.x+=sin(beat*4.3+position.z*1.7)*.43*(1.-smoothstep(-2.5,-.1,position.z));";
  return `float reach=length(position.xz);
  float curl=sin(beat*2.7+reach*2.6+atan(position.x,position.z+.001)*4.);
  transformed.y+=curl*.14*reach;
  transformed.xz*=1.+.084*cos(beat*2.7+reach*1.3);`;
}

// Rows follow the local terrain. A whole row is harvested as one object.
function orchard(X, Z, objects, add, region) {
  const u = X + 15,
    v = Z + 24;
  if (
    region === 2 ||
    objects.some((o) => o.r && hypot(o.x - u, o.z - v) < o.r + 6)
  )
    return;
  const h = ground(u, v);
  if (h < 1.6 || h > 15 || onPlain(u, v, 8)) return;
  for (let i = -4; i <= 4; i++)
    for (let j = -3; j <= 3; j++)
      if (abs(ground(u + i, v + j) - h) > 1.24) return;
  for (let i = -3; i <= 3; i++) {
    const start = pos.length;
    for (let j = 0; j < 21; j++) {
      const a = u + i + 0.12 * (hash(i, j) - 0.5),
        b = v - 2.6 + j * 0.25,
        w = ground(a, b);
      const H = 0.53 + 0.36 * hash(j, i + X);
      for (const s of [-1, 1]) {
        tri(
          [a - 0.094, w - 0.07, b],
          [a + 0.094, w - 0.07, b],
          [a + s * 0.16, w + H, b + 0.03],
          0x91904a,
        );
        tri(
          [a, w + H * 0.66, b - 0.09],
          [a + 0.13 * s, w + H + 0.15, b],
          [a, w + H * 0.82, b + 0.09],
          region === 3 ? 0xcb7132 : 0xe6b04c,
        );
      }
    }
    add(region === 3 ? "Millet" : "Barley", u + i, v);
    Object.assign(objects.at(-1), {
      begin: start,
      end: pos.length,
      crop: true,
    });
  }
  for (const s of [-1, 1])
    for (let j = -3; j <= 3; j += 2) {
      const a = u + 4 * s,
        b = v + j;
      box(a, ground(a, b) - 0.13, b, 0.115, 1.04, 0.115, 0x765033);
      if (j < 3)
        for (const level of [0.25, 0.68])
          ring(
            a,
            ground(a, b) + level,
            b,
            0.054,
            ground(a, b + 2) - ground(a, b),
            0.054,
            0x96673b,
            5,
            1,
            0,
            2,
          );
    }
}

// A slowly drifting orbit keeps each flyer near its streamed home. The
// derivatives give a continuous heading and a bank proportional to turn rate.
function skyPath(o, dt) {
  const bird = o.name === "Gull" || raptors.includes(o.name);
  const eagle = o.name === "Golden eagle";
  const rate = bird ? (eagle ? 0.31 : 0.46) + 0.039 * sin(o.phase) : 1.24;
  const radius = bird ? (eagle ? 14 : 9) + 1.4 * cos(o.phase) : 1.09;
  const a = t * rate + o.phase,
    b = 1.73 * a + o.phase,
    c = 0.42 * a + o.phase;
  const offset = bird ? 0.21 : 0.39;
  const u = o.ox + radius * (sin(a) + offset * sin(b) + 0.29 * sin(c));
  const v = o.oz + radius * (0.86 * cos(a) + offset * cos(b) - 0.37 * cos(c));
  const du = cos(a) + offset * 1.73 * cos(b) + 0.29 * 0.42 * cos(c);
  const dv = -0.86 * sin(a) - offset * 1.73 * sin(b) + 0.37 * 0.42 * sin(c);
  const heading = Math.atan2(du, dv);
  const turn = heading - o.body.rotation.y;
  const bank = dt > 0 && o.placed ? Math.atan2(sin(turn), cos(turn)) / dt : 0;
  const clearance =
    (bird
      ? (eagle ? 14 : 8.8) + 2 * sin(c) + 1.3 * sin(b)
      : 0.87 + 0.28 * sin(b) + 0.11 * sin(t * 4.3 + o.phase)) +
    max(0, (o.startled || 0) - t) * 2;
  const level = max(0, ground(u, v));
  let ahead = max(0, ground(u + du * radius * 0.31, v + dv * radius * 0.31));
  if (bird)
    for (const chunk of neighbourhood)
      for (const house of chunk.objects) {
        if (
          !house.door ||
          house.gone ||
          abs(house.x - u) > 12 ||
          abs(house.z - v) > 12
        )
          continue;
        ahead = max(ahead, roof(house, u + du * 3, v + dv * 3));
      }
  const target = max(level + clearance, ahead + (bird ? 3 : 0.42));
  const blend = 1 - Math.exp(-dt * (bird ? 2.36 : 5));
  const h = o.placed
    ? max(level + 0.32 * clearance, mix(o.y, target, blend))
    : target;
  const climbAngle = max(
    -0.44,
    min(0.44, ((h - o.y) / max(dt, 0.001)) * -0.122),
  );
  o.body.rotation.set(
    o.placed ? mix(o.body.rotation.x, climbAngle, blend) : 0,
    heading,
    mix(
      o.body.rotation.z,
      bird ? max(-0.57, min(0.57, -bank * 0.48)) : 0.16 * sin(a * 8),
      blend,
    ),
    "YXZ",
  );
  o.x = u;
  o.y = h;
  o.z = v;
  o.placed = true;
  o.body.position.set(u, h, v);
}

function sealModel() {
  round(0, 0, 0, 0.29, 0.26, 0.71, 0x899ca1, 12);
  round(0, 0.154, 0.53, 0.215, 0.21, 0.23, 0xb7c4c6, 10);
  round(0, 0.1, 0.713, 0.152, 0.096, 0.104, 0xe2d9be);
  round(0, 0.15, 0.8, 0.059, 0.03, 0.034, 0x20262e);
  for (const s of [-1, 1]) {
    round(s * 0.129, 0.215, 0.692, 0.037, 0.04, 0.034, 0x142230);
    round(s * 0.355, -0.073, 0.164, 0.186, 0.051, 0.098, 0x657880);
    round(s * 0.099, -0.012, -0.68, 0.105, 0.054, 0.246, 0x64757c);
    for (let i = 0; i < 5; i++)
      round(s * 0.204, 0.164, -0.4 + i * 0.152, 0.035, 0.019, 0.052, 0x54636e);
  }
}
function coastalFauna(o, dt) {
  const a = o.phase + 0.42 * t;
  if (o.name === "Pack camel") {
    o.body.position.set(o.x, o.y, o.z);
    o.body.rotation.y = 0.27 * sin(a);
    return;
  }
  // Turn back into the water when a swimming arc reaches a sandbank.
  o.course ??= a;
  o.course += dt * (0.49 + 0.32 * sin(a));
  const u = o.x + 1.25 * dt * sin(o.course),
    v = o.z + 1.25 * dt * cos(o.course);
  if (ground(u, v) > -0.68 || hypot(u - o.ox, v - o.oz) > 8) {
    o.course = Math.atan2(o.ox - o.x, o.oz - o.z);
  } else {
    o.x = u;
    o.z = v;
  }
  const surface = waterLevel(o.x, o.z);
  o.y = max(ground(o.x, o.z) + 0.31, surface - 0.035 - 2.6 * max(0, sin(a)));
  o.body.position.set(o.x, o.y, o.z);
  const turn = o.course - o.body.rotation.y;
  o.body.rotation.y += Math.atan2(sin(turn), cos(turn)) * min(1, dt * 5);
  o.body.rotation.x = 0.19 * cos(a);
}
