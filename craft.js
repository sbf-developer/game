const logs = [],
  pieces = [],
  plans = ["Foundation", "Wall", "Window", "Doorway", "Gable roof", "Pillar"];
let carried = null,
  design = false,
  plan = 0,
  turn = 0,
  preview = null,
  cachePlan = "";
const wood = 0x663f2c;
function fell(o) {
  const tree = figures.loaded && typeof timber !== "undefined" ? timber.topple(o) : null, d = tree?.userData.dir;
  harvested.add(o.id);
  erase(o);
  found.add(o.name);
  const made = [];
  for (let i = -1; i <= 1; i++) {
    const s = 1.15 + (i + 1) * 1.7,
      u = d ? o.x + d.x * s : o.x + i * 0.49,
      v = d ? o.z + d.z * s : o.z;
    const m = logMesh();
    if (d) m.rotation.set(PI / 2, Math.atan2(d.x, d.z), 0, "YXZ");
    else m.rotation.x = PI / 2;
    m.position.set(u, max(ground(u, v), -0.1) + 0.2, v);
    m.visible = !tree;
    scene.add(m);
    logs.push(m);
    made.push(m);
  }
  if (tree) tree.userData.logs = made;
  if (logs.length > 90) remove(logs.shift());
  say("Three logs · E Lift · P Process · X Set down");
}
// Bark, growth rings on both sawn ends and a few cut branch stubs.
let logShape;
function logMesh() {
  if (!logShape) {
    const K = new craft.Kit(), r = (a, v) => 0.172 * (1 + 0.035 * sin(a * 5 + v * 3) + 0.02 * sin(a * 13)) * (1 + 0.03 * sin(v * 9));
    K.grid((u, v) => { const a = -u * tau, k = r(a, v); return [k * cos(a), (v - 0.5) * 1.92, k * sin(a)]; }, 24, 12, craft.TIMBER, (u, v) => new T.Color(0x54402f).multiplyScalar(0.8 + 0.35 * abs(sin(u * 40 + sin(v * 14) * 2))).getHex(), { wrap: true, turn: true });
    for (const s of [-1, 1]) K.grid((u, v) => { const a = u * tau * -s, k = r(-a, s > 0 ? 1 : 0) * v; return [k * cos(a), s * 0.96, k * sin(a)]; }, 24, 9, craft.TIMBER, (u, v) => v > 0.92 ? 0x4a3527 : floor(v * 9) % 2 ? 0xdcb381 : 0xc89a63, { wrap: true, uv: (u, v) => [v * 0.5, 0.2] });
    for (const [h, a] of [[0.3, 0.7], [-0.45, 2.9]]) K.tube([[0.15 * cos(a), h, 0.15 * sin(a)], [0.235 * cos(a), h + 0.05, 0.235 * sin(a)]], (v) => 0.034 - 0.008 * v, craft.TIMBER, 0x6b4d35, { n: 9 });
    logShape = K.geometry();
  }
  const m = new T.Mesh(logShape.clone(), craft.mat);
  m.receiveShadow = true;
  return m;
}
function closestLog() {
  return logs.find(
    (m) =>
      hypot(x - m.position.x, z - m.position.z) < 2.9 &&
      abs(y - m.position.y) < 2,
  );
}
function carry(m) {
  dynamics.release(m);
  logs.splice(logs.indexOf(m), 1);
  m.visible = m.userData.taken = true;
  carried = m;
  tool = 0;
  say("Carrying a log · P Process · X Set down");
}
function setDown() {
  if (!carried) return;
  let u = x - 1.3 * sin(yaw),
    v = z - 1.3 * cos(yaw);
  if(!dynamics.active&&ground(u,v)<.2)return say("Set down on land");
  carried.position.set(u,max(ground(u,v)+.21,waterLevel(u,v)+.27,y+.22),v);
  carried.userData.speed=new Vec(travelX*.56,0,travelZ*.56);
  carried.rotation.set(PI / 2, yaw, 0, "YXZ");
  logs.push(carried);
  carried = null;
}
function processLog() {
  if (!carried) return say("Lift a log with E first");
  remove(carried);
  carried = null;
  bag.Timber += 3;
  journal();
  say("+3 timber · N Lodge · K Free build");
}
function segment(kind, k) {
  let wall = k === 3 ? 0xe1b884 : k === 2 ? 0xa9bbc0 : 0xe9cda6;
  if (!kind) {
    box(0, -3.3, 0, 3, 3.22, 3, 0x7f7877);
    for (let i = 0; i < 10; i++)
      box(
        0,
        -0.09,
        -1.35 + 0.3 * i,
        3,
        0.09,
        0.295,
        i % 2 ? 0xa9754d : 0x986941,
      );
  } else if (kind === 4) {
    for (let s of [-1, 1]) {
      let a = [1.57 * s, 2.77, -1.58],
        b = [1.57 * s, 2.77, 1.58],
        c = [0, 4.22, 1.58],
        d = [0, 4.22, -1.58];
      let tile = [0x944632, 0x364457, 0xdfedf4, 0xba7135][k];
      tri(a, b, c, tile);
      tri(a, c, d, tile);
      tri(
        [-1.49, 2.8, s * 1.49],
        [1.49, 2.8, s * 1.49],
        [0, 4.2, s * 1.49],
        wood,
      );
      for (let j = 0; j < 7; j++)
        box(
          s * (j + 0.5) * 0.223,
          4.143 - 0.207 * j,
          0,
          0.24,
          0.082,
          3.2,
          tile + 0x090704,
        );
    }
  } else if (kind === 5) {
    box(0, 0, 0, 0.21, 2.8, 0.21, wood);
  } else {
    for (let s of [-1, 1]) {
      box(1.425 * s, 0, 0, 0.15, 2.8, 0.17, wood);
      box(1.055 * s, 0, 0, 0.59, 2.71, 0.12, wall);
      box(0.72 * s, 0, 0, 0.088, 2.7, 0.17, wood);
    }
    box(0, 2.68, 0, 3, 0.12, 0.19, wood);
    box(0, 2.25, 0, 1.46, 0.43, 0.13, wall);
    box(0, 2.19, 0, 1.49, 0.083, 0.18, wood);
    if (kind !== 3) box(0, 0, 0, 1.49, kind === 1 ? 2.23 : 0.86, 0.13, wall);
    if (kind === 2) {
      box(0, 0.85, 0, 1.6, 0.105, 0.27, wood);
    }
  }
}
function drawHouse(u, w, v, name, k) {
  let start = pos.length;
  // Rubble footing, stepped down until every corner sits on the land.
  const sill = w - footing(u, v, 1.75, -1.75, 1.75);
  if (sill > 0.12)
    for (let j = 0, h = 0.02; h < sill + 0.5; j++) {
      const course = min(1.1, sill + 0.5 - h);
      box(0, -h - course, 0, 3.3 + j * 0.16, course, 3.3 + j * 0.16, j % 2 ? 0x726a66 : 0x7f7670);
      h += course;
    }
  function place(kind, angle) {
    let at = pos.length;
    segment(kind, k);
    if (kind === 2) {
      const shutter = [0x2d635e, 0x84472d, 0x334557, 0x307b87][k];
      for (const s of [-1, 1]) {
        for (let l = 0; l < 3; l++)
          box(
            s * (0.827 + l * 0.139),
            0.948,
            0.11,
            0.134,
            1.21,
            0.074,
            shutter,
          );
        for (let h of [1.08, 1.95])
          box(s * 0.965, h, 0.152, 0.44, 0.066, 0.052, wood);
        ring(
          s * 1.39,
          0.14,
          0.118,
          0.053,
          0.68,
          0.053,
          wood,
          6,
          1,
          -s * 0.59,
          0,
        );
      }
      box(0, 0.66, 0.19, 1.56, 0.19, 0.31, 0x693e28);
      box(0, 0.806, 0.19, 1.6, 0.057, 0.34, 0xa96c43);
      for (let j = -3; j <= 3; j++) {
        const a = j * 0.206,
          h = 0.925 + 0.112 * sin(j * 4);
        oval(a, 0.888, 0.235, 0.159, 0.119, 0.149, 0x466327, 5);
        oval(
          a,
          h + 0.065,
          0.302,
          0.058,
          0.065,
          0.06,
          j % 2 ? 0xd95d52 : 0xffcd6e,
          5,
        );
      }
    }
    for (let i = at; i < pos.length; i += 3) {
      let a = pos[i],
        b = pos[i + 2] + 1.5;
      pos[i] = a * cos(angle) + b * sin(angle);
      pos[i + 2] = b * cos(angle) - a * sin(angle);
    }
  }
  for (let j = 0; j < 4; j++)
    place(j === 0 ? 3 : j === 2 ? 1 : 2, (j * PI) / 2);
  segment(0, k);
  for (let side of [-1, 1]) {
    box(side * 0.84, 1.91, 1.67, 0.055, 0.32, 0.13, wood);
    box(side * 0.84, 1.89, 1.78, 0.142, 0.215, 0.142, 0xffcf74);
    ring(side * 0.84, 2, 1.78, 0.146, 0.11, 0.036, wood, 6);
    box(side * 0.84, 1.76, 1.78, 0.18, 0.05, 0.18, wood);
  }
  // Deep, staggered entrance stones and a regional enamel crest.
  for (const side of [-1, 1])
    for (let i = 0; i < 8; i++) {
      const w = i % 2 ? 0.157 : 0.196;
      box(
        side * (0.61 + w * 0.5),
        0.016 + i * 0.279,
        1.533,
        w,
        0.27,
        0.15,
        i % 2 ? 0x887968 : 0xa29580,
      );
    }
  for (let i = 0; i < 9; i++) {
    const a = (PI * (i + 0.5)) / 9;
    ring(
      0.47 * cos(a),
      2.447 + 0.24 * sin(a),
      1.53,
      0.074,
      0.113 * sin(a),
      0.089,
      0xc3ac87,
      6,
      0.86,
      0.134 * cos(a),
      0.015,
    );
  }
  ring(0, 2.44, 1.556, 0.16, 0.3, 0.16, realms[k][2], 6, 0.43);
  round(0, 2.61, 1.638, 0.056, 0.076, 0.035, 0xf5c574);
  // Carved corbels and projecting lintel over the south door.
  for (const side of [-1, 1]) {
    for (let j = 0; j < 5; j++)
      box(
        side * 0.718,
        j * 0.109,
        1.55,
        0.213 - j * 0.014,
        0.107,
        0.232 - j * 0.015,
        0x726465,
      );
    ring(side * 0.74, 1.96, 1.56, 0.06, 0.36, 0.065, wood, 7, 1, 0, 0.36);
    ring(
      side * 1.39,
      1.79,
      1.59,
      0.043,
      0.86,
      0.043,
      wood,
      6,
      1,
      -side * 0.54,
      0,
    );
  }
  box(0, 2.28, 1.75, 1.92, 0.1, 0.51, wood);
  box(0, 2.38, 1.75, 1.98, 0.061, 0.55, k === 2 ? 0xe7f4ff : 0x735145);
  if (name === "Star archive") observatory(k);
  else if (k === 2) snowLodge();
  else if (k === 3) {
    box(0, 2.75, 0, 3.37, 0.19, 3.37, 0xc17c47);
    round(0, 2.96, 0, 1.17, 1.13, 1.17, 0x318888, 12);
    for (let i of [-1, 1])
      for (let s of [-1, 1])
        ring(i * 1.4, 2.79, s * 1.4, 0.174, 0.67, 0.092, 0xf5daa3);
  } else {
    segment(4, k);
    if (k === 1) {
      for (let side of [-1, 1]) {
        box(side * 1.62, 2.47, 0, 0.63, 0.12, 3.41, wood);
        for (let j = -3; j <= 3; j++)
          box(side * 1.88, 2.51, j * 0.49, 0.081, 0.58, 0.08, wood);
        box(side * 1.88, 3.08, 0, 0.089, 0.092, 3.45, wood);
      }
    }
    for (let s of [-1, 1]) {
      ring(s * 1.53, 2.77, 1.625, 0.078, 1.45, 0.063, wood, 6, 1, -s * 1.53, 0);
      box(0, 2.75, 1.56, 0.103, 1.4, 0.103, wood);
      for (let j = 0; j < 5; j++)
        box(s * 1.5, 2.53, j * 0.694 - 1.37, 0.32, 0.195, 0.09, wood);
    }
    box(-0.8, 2.86, -0.87, 0.42, 1.55, 0.42, 0x887568);
    box(-0.8, 4.39, -0.87, 0.53, 0.133, 0.53, wood);
  }
  if (name === "Granary") {
    // Banded grain bins, trestle shelves and folded sacks flank a central aisle.
    for (const side of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const a = side * 1.03,
          b = -0.95 + j * 0.81;
        ring(a, 0, b, 0.31, 0.89, 0.34, wood, 12);
        for (const h of [0.11, 0.72])
          ring(a, h, b, 0.346, 0.057, 0.346, 0x35373b, 12);
        oval(a, 0.86, b, 0.33, 0.15, 0.33, 0xddaa52, 10);
      }
      box(side * 0.98, 1.3, -0.25, 0.78, 0.08, 2.55, wood);
      for (let j = 0; j < 5; j++)
        round(
          side * 0.98,
          1.51,
          -1.15 + j * 0.45,
          0.31,
          0.18,
          0.21,
          j % 2 ? 0xc99d6d : 0xac774f,
        );
      box(side * 1.28, 0.05, 1.62, 0.12, 2.61, 0.12, wood);
    }
    for (let i = 0; i < 5; i++)
      ring(
        (i - 2) * 0.083,
        2.5,
        1.87,
        0.016,
        0.32,
        0.045,
        0xecc06e,
        6,
        1,
        (i - 2) * 0.072,
        0,
      );
  } else if (sacred(name)) {
    for (let s of [-1, 1])
      for (let i = 0; i < 3; i++) {
        box(s * 0.89, 0.35, i * 0.72 - 0.5, 0.88, 0.13, 0.33, wood);
        box(s * 0.89, 0, i * 0.72 - 0.35, 0.88, 0.79, 0.09, wood);
      }
    box(0, 0.1, -1.47, 1.42, 0.84, 0.48, 0xb8a787);
    for (let s of [-1, 1]) {
      box(s * 0.45, 0.94, -1.4, 0.08, 0.23, 0.08, 0xffebb2);
      oval(s * 0.45, 1.2, -1.4, 0.04, 0.09, 0.04, 0xffb141);
    }
    let h = k === 2 ? 5.16 : k === 3 ? 3.65 : 3.98;
    bellTowers(name, h);
    box(0, h, 0, 0.79, 1.14, 0.79, 0xdbbe90);
    ring(0, h + 1.14, 0, 0.88, 1.91, 0.01, 0x263954, 8);
    oval(0, h + 3.06, 0, 0.13, 0.13, 0.13, 0xedbe5a);
  } else if (name === "Crown stables") {
    for (let s of [-1, 1]) {
      box(-1.3 + s * 0.94, 0, 3, 0.12, 2, 0.12, wood);
      box(-1.3, 0.91 + s * 0.29, 3, 2, 0.09, 0.09, wood);
      box(s * 0.95, 0, -0.96, 0.81, 0.62, 0.7, 0xd19a48);
    }
    box(-1.3, 1.96, 2.52, 2.19, 0.15, 1.32, 0x663428);
  } else if (name === "Guild armoury" || name === "Cloth market") {
    for (let j = 0; j < 9; j++) {
      let a = (j - 4) * 0.29;
      box(
        a,
        0.72,
        -1.54,
        0.26,
        1.43,
        0.07,
        [0x235360, 0x943935, 0xc5964b][j % 3],
      );
      if (name === "Guild armoury")
        ring(a, 1.71, -1.49, 0.12, 0.08, 0.12, 0xffcb76, 8, 1, 0, 0.085);
    }
    box(0, 0, -0.94, 2.86, 0.89, 0.41, wood);
    box(0, 0.89, -0.94, 3, 0.09, 0.5, 0xc28b51);
  } else if (name === "Royal library" || name === "Star archive") {
    for (let j = 0; j < 3; j++) {
      box(0, 0.33 + j * 0.58, -1.23, 2.59, 0.094, 0.36, wood);
      for (let i = 0; i < 11; i++)
        box(
          -1.11 + i * 0.215,
          0.425 + j * 0.58,
          -1.24,
          0.19,
          0.3 + hash(i, j) * 0.16,
          0.24,
          [0x69373a, 0x25535d, 0xaf7035][(i + j) % 3],
        );
    }
  } else if (name !== "Star archive") {
    box(-0.94, 0, -0.31, 0.78, 0.34, 1.84, wood);
    box(-0.94, 0.34, -0.31, 0.77, 0.13, 1.81, realms[k][2]);
    box(-0.94, 0.47, -0.92, 0.66, 0.083, 0.44, 0xffddb4);
    box(0.99, 0, -0.96, 0.68, 0.76, 0.62, wood);
    ring(0.99, 0.76, -0.96, 0.057, 0.27, 0.055, 0xffdf96);
    oval(0.99, 1.08, -0.96, 0.047, 0.093, 0.05, 0xff8021);
  }
  for (let i = start; i < pos.length; i += 3) {
    pos[i] = u + pos[i] * 1.35;
    pos[i + 1] += w;
    pos[i + 2] = v + pos[i + 2] * 1.35;
  }
  for (let step = 0; step < 7; step++) {
    let d = 2.14 + 0.26 * step,
      y = mix(ground(u, v + d), w, min(1, (3.86 - d) / 1.76));
    box(u, y - 0.83, v + d, 1.95, 0.832, 0.265, step % 2 ? 0x885535 : 0x815338);
  }
}
function deck(u, v) {
  let h = ground(u, v);
  for (let s of [-1, 1])
    for (let j of [-1, 1]) h = max(h, ground(u + s * 2, v + j * 2));
  return h + 0.064;
}
function walkSurface(u, v, local) {
  let h = ground(u, v);
  h = max(h,dynamics.surface(u,v), railway.surface(u,v), spans.surface(u,v), works.surface(u,v), foundry.surface(u,v), annex.surface(u,v), wharf(u, v), benchTop(u, v));
  const deckY = max(shipFloor(u, v),escortDeck(u,v));
  if (y >= deckY - 0.25) h = max(h, deckY);
  for (let c of local)
    for (let o of c.objects) {
      if (o.lodge) {
        const d = hypot(u-o.x,v-o.z);
        if (d < o.r + 1.6) h = max(h,mix(o.deck,h,max(0,(d-o.r)/1.6)));
      }
      const top = roof(o, u, v);
      if (y >= top - 0.25) h = max(h, top);
      if(o.cafe&&abs(u-o.x)<5.7&&v-o.z>2&&v-o.z<8.17)h=max(h,o.deck-.03);
      if (o.open) {
        let a = abs(u - o.x),
          b = v - o.z;
        if (o.hall ? inHall(o, u, v) : a < 2.1 && abs(b) < 2.1)
          h = max(h, o.deck);
        else if (o.hall && !o.cafe && !o.lotus && o.name !== "Snowcrest Hotel") h = max(h, y > stairTop(o, u, v) - 0.6 ? stairTop(o, u, v) : h);
        else if (a < 1.01 && b >= 2.1 && b < 3.86)
          h = mix(h, o.deck, (3.86 - b) / 1.76);
      }
    }
  for (let p of pieces)
    if (!p.kind && abs(u - p.x) <= 1.51 && abs(v - p.z) <= 1.51)
      h = max(h, p.y);
  return h;
}
function blocked(u, v, o) {
  if (o.hall) return hallWall(o, u, v);
  let a = abs(u - o.x),
    b = v - o.z;
  return (
    (abs(a - 2.025) < 0.23 && abs(b) < 2.22) ||
    (a < 2.18 &&
      (abs(b + 2.025) < 0.23 ||
        (abs(b - 2.025) < 0.23 && (a > 0.75 || !o.unlatched))))
  );
}
function solidPiece(u,v) {
  return groundTravel.built(u,v,y,mounted ? groundTravel.rider : groundTravel.foot);
}
function proposal() {
  let a = x - 3.1 * sin(yaw),
    b = z - 3.1 * cos(yaw),
    u = 3 * Math.round(a / 3),
    v = 3 * Math.round(b / 3),
    h = ground(u, v);
  let base = pieces.find((p) => p.kind === 0 && p.x === u && p.z === v);
  let beside = pieces.find(
    (p) => p.kind === 0 && abs(p.x - u) + abs(p.z - v) === 3,
  );
  let w = base?.y ?? beside?.y ?? deck(u, v) + 0.035;
  let valid = plan === 0 ? !base && h > 0 && abs(h - w) < 1.25 : !!base;
  if (plan > 0 && plan < 4) {
    u += 1.5 * Math.round(sin((turn * PI) / 2));
    v += 1.5 * Math.round(cos((turn * PI) / 2));
  }
  if (
    pieces.some(
      (p) =>
        p.x === u &&
        p.z === v &&
        (p.kind === plan || (p.kind > 0 && p.kind < 4 && plan > 0 && plan < 4)),
    )
  )
    valid = false;
  if (!plan) {
    for (let c of chunks.values())
      if (
        c.objects.some(
          (o) => o.r && !o.gone && hypot(o.x - u, o.z - v) < o.r + 1.6,
        )
      )
        valid = false;
    if (builds.some((o) => hypot(o.x - u, o.z - v) < o.r + 1.6)) valid = false;
  }
  const candidate={x:u,y:w,z:v,turn,kind:plan,valid};
  if(valid&&plan){
    const covers=(p,b)=>groundTravel.piece(candidate,p.x,p.z,p.y,b);
    if(covers({x,y,z},mounted?groundTravel.rider:groundTravel.foot))candidate.valid=false;
    for(const c of chunks.values())if(c.actors.some(o=>o.body?.visible&&!o.down&&!o.gone&&
      covers(o,groundTravel.profile(o.name))))candidate.valid=false;
  }
  return candidate;
}
function createPart(p, ghost) {
  segment(p.kind, province(p.x, p.z));
  let m = mesh(
    ghost
      ? new T.MeshBasicMaterial({
          transparent: true,
          opacity: 0.48,
          depthWrite: false,
          side: T.DoubleSide,
          color: p.valid ? 0x71ffba : 0xff625a,
        })
      : mat,
  );
  m.position.set(p.x, p.y, p.z);
  m.rotation.y = (p.turn * PI) / 2;
  m.castShadow = !ghost;
  scene.add(m);
  return m;
}
function updateCraft() {
  if (carried) {
    carried.position.set(x + cos(yaw) * 0.42, y + 1.03, z - sin(yaw) * 0.42);
    carried.rotation.set(PI / 2, yaw, 0, "YXZ");
  }
  let p = design ? proposal() : null,
    key = JSON.stringify(p);
  if (key !== cachePlan) {
    cachePlan = key;
    if (preview) {
      remove(preview);
      preview.material.dispose();
      preview = null;
    }
    if (p) preview = createPart(p, true);
  }
  if (design)
    hint.textContent =
      plans[plan] +
      " · " +
      bag.Timber +
      " timber · [ ] Piece · R Rotate · Click Place · U Undo · K Exit";
  else if (carried) hint.textContent = "P Process log · X Set down";
  else if (closestLog()) hint.textContent = "E Lift log";
}
function buildPart() {
  let p = proposal();
  if (!p.valid)
    return say(
      plan
        ? "Aim at a free edge of a foundation"
        : "Try a clear patch of flat land",
    );
  if (!bag.Timber) return say("Process logs for timber first");
  if (pieces.length >= 180) return say("Construction limit reached");
  p.m = createPart(p, false);
  pieces.push(p);
  bag.Timber--;
  journal();
  renderer.shadowMap.needsUpdate = true;
}
function undoPart() {
  let o = pieces.at(-1);
  if (!o || hypot(o.x - x, o.z - z) > 10)
    return say("Move closer to the last piece");
  remove(pieces.pop().m);
  bag.Timber++;
  journal();
  renderer.shadowMap.needsUpdate = true;
}
function observatory(k) {
  const metal = 0xba8645;
  box(0, 2.77, 0, 3.38, 0.22, 3.38, 0x354654);
  ring(0, 2.94, 0, 1.42, 0.97, 1.21, 0x8c8173, 12);
  ring(0, 3.88, 0, 1.36, 0.15, 1.36, metal, 12);
  round(0, 4.05, 0, 1.28, 1.04, 1.28, 0x285465, 12);
  ring(0, 4.91, 0, 0.24, 0.63, 0.079, metal);
  for (let i = 0; i < 8; i++) {
    let a = (i * PI) / 4;
    box(1.29 * sin(a), 3.29, 1.29 * cos(a), 0.18, 0.43, 0.18, 0xffd480);
  }
  ring(0, 0, -0.79, 0.396, 0.89, 0.26, wood);
  ring(0, 0.88, -0.79, 0.54, 0.11, 0.54, metal);
  round(0, 1.36, -0.79, 0.33, 0.33, 0.33, 0x36c0d0, 12);
  for (let i = 0; i < 24; i++) {
    let a = (i * PI) / 12;
    oval(
      0.53 * cos(a),
      1.36 + 0.55 * sin(a),
      -0.79,
      0.074,
      0.098,
      0.064,
      metal,
    );
  }
}
function snowLodge() {
  for (let side of [-1, 1]) {
    let a = [side * 2.03, 1.95, -1.86],
      b = [side * 2.03, 1.95, 1.86],
      c = [0, 5.6, 1.86],
      d = [0, 5.6, -1.86];
    tri(a, b, c, 0xd7e9ef);
    tri(a, c, d, 0xf4ffff);
    tri(
      [-1.59, 2.72, side * 1.52],
      [1.59, 2.72, side * 1.52],
      [0, 5.6, side * 1.52],
      0x534135,
    );
    box(0, 3.23, side * 1.56, 0.54, 0.82, 0.09, 0xffcb71);
    for (const i of [-1, 0, 1]) {
      box(i * 0.276, 3.19, side * 1.62, 0.038, 0.91, 0.06, wood);
      box(0, 3.21 + 0.41 * (1 + i), side * 1.62, 0.62, 0.045, 0.07, wood);
    }
    box(0, 3.12, side * 1.66, 0.86, 0.084, 0.28, wood);
    box(0, 3.195, side * 1.67, 0.88, 0.042, 0.3, 0xe9f3ff);
    for (const i of [-1, 1]) {
      ring(
        i * 1.57,
        2.77,
        side * 1.61,
        0.086,
        2.81,
        0.065,
        wood,
        6,
        1,
        -i * 1.57,
        0,
      );
      for (let j = 0; j < 7; j++)
        ring(
          i * (1.16 + j * 0.124),
          3.49 - j * 0.225 - 0.31 * hash(j, i),
          side * 1.9,
          0,
          0.3 + 0.36 * hash(j, i),
          0.045,
          0xadcce1,
          6,
        );
    }
    for (let j = 0; j < 10; j++)
      box(
        side * (j + 0.48) * 0.2,
        5.48 - j * 0.365,
        0,
        0.23,
        0.119,
        3.84,
        0xd3e0e9,
      );
  }
}
