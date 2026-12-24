// The south entrance stays on the village street. Extend each nave north.
function hallPlan(name) {
  if (name === "Hearth inn")
    return { width: 4.22, back: 5.2, eaves: 4.45, rise: 2.33, bar: true };
  if (name === "Dawn cathedral")
    return {
      width: 4.34,
      back: 5.86,
      eaves: 8.6,
      rise: 3.64,
      spire: 16,
      church: true,
    };
  if (name === "Royal library")
    return { width: 3.51, back: 4.29, eaves: 5.48, rise: 2.08, spire: 0 };
  return null;
}
function footing(x, z, w, back, front) {
  let low = Infinity;
  for (let i = -2; i <= 2; i++)
    for (let k = 0; k <= 4; k++) low = min(low, ground(x + (i * w) / 2, z + mix(back, front, k / 4)));
  return low;
}
// Steps of a comfortable rise from a doorway down to wherever the land is.
function stairs(u, deckY, v, start = 2.38) {
  const list = [];
  for (let k = 0; k < 60; k++) {
    const run = start + k * 0.3, rise = 0.05 + k * 0.19, land = ground(u, v + run);
    list.push([k, rise, run]);
    if (deckY - rise <= land + 0.1) break;
  }
  return list;
}
// Height of a flight under someone's feet, or -Infinity beside it.
function stairTop(o, u, v) {
  if (abs(u - o.x) > 1.2 || v - o.z < 2.2) return -Infinity;
  o.flight ??= stairs(o.x, o.deck, o.z);
  const last = o.flight.at(-1), run = v - o.z;
  if (run > last[2] + 0.2) return -Infinity;
  return o.deck - max(0, ((run - 2.38) / 0.3) * 0.19 + 0.05);
}
function hallDeck(x, z, h) {
  let base = deck(x, z);
  for (let i = -1; i <= 1; i++)
    for (let v = -h.back; v < 2; v += 1.9)
      base = max(base, ground(x + i * h.width, z + v) + 0.09);
  return base;
}
function inHall(o, u, v) {
  return abs(u - o.x) < o.hall.width && v - o.z < 2.1 && v - o.z > -o.hall.back;
}
function hallWall(o, u, v) {
  const dx = abs(u - o.x),
    dz = v - o.z,
    h = o.hall;
  if(o.cafe&&civic.wall(o,u,v))return true;
  if (abs(dx - h.width) < 0.28 && dz < 2.32 && dz > -h.back - 0.25) return true;
  if (dx > h.width + 0.2) return false;
  if (
    abs(dz + h.back) < 0.27 ||
    (abs(dz - 2.04) < 0.27 && (dx > 0.7 || !o.unlatched))
  )
    return true;
  if (dz < -h.back || dz > 2) return false;
  if(o.lotus){
    if(dx<1.6 && dz< -h.back+1.4)return true;
    return o.temple ? abs(dx-2.85)<.5&&(abs(dz)<.5||abs(dz+3)<.5) :
      abs(dx-h.width+1.12)<.81&&abs(dz-(2.04-h.back)/2)<1.07;
  }
  if (h.bar)
    return (
      (abs(dz + 1.5) < 0.29 && dx > 1.08) ||
      (dx < 2.1 && abs(dz + 3.74) < 0.51) ||
      (abs(dx - 2.56) < 0.93 && abs(dz - 0.33) < 1.1)
    );
  return h.church
    ? (abs(dx - 2.64) < 0.42 &&
        [0.6, -1.9, -4.4].some((p) => abs(dz - p) < 0.43)) ||
        (dx < 1.38 && dz < -4.46) ||
        (abs(dx - 1.68) < 0.88 &&
          [0.1, -1.26, -2.62].some((p) => abs(p - dz) < 0.33))
    : dx > h.width - 0.65 ||
        dz < -h.back + 0.74 ||
        (dx < 1.33 && abs(dz + 1.37) < 0.72);
}
function hallTop(o, a, b) {
  const h = o.hall;
  if (a > h.width + 0.24 || b > 2.34 || b < -h.back - 0.25) return -Infinity;
  if (h.church && abs(a - 3.54) < 0.91 && b > 0.48) return o.deck + h.spire;
  return o.deck + h.eaves + h.rise * (1 - a / h.width);
}
function buildHall(u, y, v, h) {
  const start = pos.length,
    w = h.width,
    b = h.back,
    H = h.eaves,
    peak = H + h.rise;
  const stone = h.church ? 0xb7afb0 : 0xc19665,
    trim = 0xe6cf9e,
    roofColor = h.church ? 0x243b59 : 0x674038;
  const oak = 0x5b3324,
    glass = [0x235786, 0xac4251, 0x459997, 0xf5c462];
  // The plinth is stepped down to bedrock on every side, with battered courses.
  const under = footing(u, v, w + 0.25, -b - 0.2, 2.3), depth = max(1.2, y - under + 0.8);
  box(0, -0.32, -b / 2 + 1, w * 2 + 0.36, 0.32, b + 2.56, trim);
  for (let k = 0, h = 0.32; h < depth; k++) {
    const course = min(2.4, depth - h), grow = 0.16 + k * 0.13;
    box(0, -h - course, -b / 2 + 1, w * 2 + grow * 2, course, b + 2.2 + grow * 2, k % 2 ? 0x5f5962 : 0x6b646c);
    h += course;
  }
  if (depth > 3.2)
    for (const s of [-1, 1])
      for (let k = 0; k < 3; k++) box(s * (w + 0.45), -depth, 1 - k * (b + 1) / 2, 0.9, depth - 0.5, 0.8, 0x5f5962);
  // A solid flight continues outward until it meets the ground.
  for (const [k, rise, run] of stairs(u, y, v)) {
    const foot = min(ground(u - 1.1, v + run), ground(u, v + run), ground(u + 1.1, v + run)) - y - 0.5;
    box(0, foot, run, 2.3, -rise - foot, 0.31, k % 2 ? 0x99918b : 0xa79f99);
    if (depth > 2.4 && k % 4 === 0) for (const s of [-1, 1]) { box(s * 1.22, foot, run, 0.2, -rise - foot + 0.95, 0.2, 0x847b76); }
  }
  box(0, 0.01, -1.46, 1.43, 0.026, b + 1, 0x8c2935);
  box(0, 0, -b, 2 * w, H, 0.33, stone);
  box(0, 2.18, 2.04, w * 2, H - 2.18, 0.32, stone);
  for (const side of [-1, 1]) {
    const X = side * w;
    box(side * (w + 0.79) * 0.5, 0, 2.04, w - 0.79, 2.19, 0.33, stone);
    box(X, 0, 1 - b * 0.5, 0.34, H, b + 2.1, stone);
    for (const end of [-b, 2.04])
      tri([0, peak, end], [X, H, end], [0, H, end], stone);
    const A = [X, H, -b - 0.23],
      B = [X, H, 2.3],
      C = [0, peak, 2.3],
      D = [0, peak, -b - 0.23];
    tri(A, B, C, roofColor);
    tri(A, C, D, roofColor);
    box(X, H - 0.19, 1 - b * 0.5, 0.58, 0.25, b + 2.6, trim);
    for (let i = 0; i < 3; i++) {
      const z = 0.6 - i * (h.church ? 2.5 : 2);
      box(X, 0, z, 0.82, H - 0.37, 0.47, 0x847b76);
      box(X, H - 0.84, z, 0.95, 0.18, 0.61, trim);
      for (const face of [-1, 1]) {
        const px = X + face * 0.19;
        for (let j = 0; j < 4; j++)
          box(
            px,
            1.7 + (j * (H - 3)) / 4,
            z - 0.96,
            0.07,
            (H - 3) / 4 - 0.06,
            1.01,
            glass[(i + j) % 4],
          );
        box(px, 1.6, z - 0.96, 0.12, H - 2.9, 0.075, trim);
      }
      if (h.church) {
        const col = side * 2.64;
        ring(col, 0, z, 0.31, 5.86, 0.22, stone, 10);
        for (const base of [0, 5.69])
          ring(col, base, z, 0.43, 0.27, 0.39, trim, 10);
        for (let j = 0; j < 7; j++) {
          const a = (j * PI) / 14,
            k = ((j + 1) * PI) / 14;
          ring(
            col * cos(a),
            5.91 + 3.64 * sin(a),
            z,
            0.17,
            3.64 * (sin(k) - sin(a)),
            0.17,
            trim,
            8,
            1,
            col * (cos(k) - cos(a)),
          );
        }
        box(side * 1.68, 0.37, 0.1 - i * 1.36, 1.44, 0.15, 0.46, oak);
        box(side * 1.68, 0, 0.32 - i * 1.36, 1.44, 0.98, 0.11, oak);
      }
    }
    if (h.church) {
      const tower = side * 3.54;
      box(tower, 0, 1.41, 1.66, 11.44, 1.74, 0x958c88);
      for (let j = 0; j < 4; j++)
        box(tower, 2.94 + j * 2.72, 1.41, 1.81, 0.16, 1.92, trim);
      for (const dx of [-0.32, 0, 0.32])
        box(tower + dx, 8.94, 2.304, 0.19, 1.9, 0.07, 0x242c38);
      ring(tower, 11.43, 1.41, 1.34, 4.52, 0.04, roofColor, 8);
      round(tower, 16, 1.41, 0.12, 0.19, 0.12, 0xffcb65);
      for (let i = 0; i < 6; i++)
        box(
          side * (0.33 + i * 0.32),
          1,
          -b + 0.25,
          0.22,
          5.13 - i * 0.49,
          0.22,
          0xc99b59,
        );
    } else if (h.bar) {
      box(side * 2.7, 0, -1.5, 3.06, 3.32, 0.19, oak);
      box(0, 3.32, -1.5, w * 2, 1.14, 0.2, oak);
      box(side * 2.56, 0.74, 0.33, 1.56, 0.14, 1.1, oak);
      for (const d of [-1, 1]) {
        box(side * 2.56, 0, 0.33 + d * 0.85, 1.61, 0.43, 0.33, oak);
        box(side * 2.56, 0, 0.33 + d * 0.35, 1.23, 0.75, 0.11, oak);
        ring(side * 2.56 + d * 0.42, 0.88, 0.33, 0.09, 0.19, 0.12, trim);
      }
      ring(side * 3.48, 0, -4, 0.46, 1.32, 0.46, oak, 12);
      for (const l of [0.19, 1.08])
        ring(side * 3.48, l, -4, 0.48, 0.12, 0.48, roofColor, 12);
    } else {
      for (let j = 0; j < 5; j++) {
        const z = 1.09 - j * 1.12;
        box(side * (w - 0.24), 0, z, 0.42, 3.08, 1.08, oak);
        for (let k = 0; k < 5; k++) {
          box(side * (w - 0.46), k * 0.58, z, 0.21, 0.08, 1.08, trim);
          for (let l = 0; l < 5; l++)
            box(
              side * (w - 0.46),
              0.08 + k * 0.58,
              z - 0.42 + 0.21 * l,
              0.126,
              0.31 + 0.18 * hash(j * 5 + k, l),
              0.18,
              glass[(j + k + l) % 4],
            );
        }
      }
      box(side * 1.46, 0, 2.26, 0.24, H, 0.24, oak);
      box(side * 2.37, 1.12, 2.24, 1.19, 2.55, 0.1, 0x385065);
    }
  }
  if (h.church) {
    for (const face of [1.85, 2.23, -b + 0.22]) {
      const center = [0, 5.83, face];
      for (let i = 0; i < 32; i++) {
        const p = (a) => [1.84 * cos(a), 5.83 + 1.84 * sin(a), face];
        tri(
          center,
          p((i * tau) / 32),
          p(((i + 1) * tau) / 32),
          glass[floor(i / 2) % 4],
        );
        const q = p((i * tau) / 32);
        round(...q, 0.144, 0.144, 0.114, trim, 6);
      }
      round(...center, 0.48, 0.48, 0.08, 0xffda73);
    }
    box(0, 0.04, -4.97, 2.5, 0.98, 0.76, stone);
    box(0, 1, -4.97, 2.72, 0.1, 0.91, trim);
    box(0, 0.05, -3.76, 1.25, 0.04, 1.02, oak);
  } else if (h.bar) {
    box(0, 0, -3.74, 4, 1, 0.62, oak);
    box(0, 1, -3.74, 4.14, 0.11, 0.73, trim);
    for (let i = 0; i < 3; i++) {
      box(0, 1 + i * 0.54, -4.89, 4.33, 0.08, 0.32, oak);
      for (let j = -7; j <= 7; j++) {
        ring(
          j * 0.27,
          1.08 + i * 0.54,
          -4.89,
          0.09,
          0.26,
          0.081,
          glass[(j + 8 + i) % 4],
        );
        ring(j * 0.27, 1.34 + i * 0.54, -4.89, 0.04, 0.12, 0.04, trim);
      }
    }
    box(0, 2.77, 2.3, 2.15, 1, 0.13, oak);
    ring(0, 2.94, 2.54, 0.27, 0.57, 0.35, giltEdge, 12);
  } else {
    box(0, 0.72, -1.37, 2.21, 0.13, 1.13, oak);
    for (const s of [-1, 1]) {
      box(s * 0.87, 0, -1.37, 0.15, 0.73, 0.92, oak);
      box(s * 0.29, 0.86, -1.37, 0.56, 0.06, 0.65, 0xffe6af);
    }
    box(0, 3.68, 2.27, 2.35, 0.61, 0.12, oak);
    for (let j = -4; j <= 4; j++)
      box(j * 0.22, 3.73, 2.36, 0.16, 0.41, 0.09, glass[(j + 4) % 4]);
  }
  for (let i = start; i < pos.length; i += 3) {
    pos[i] += u;
    pos[i + 1] += y;
    pos[i + 2] += v;
  }
}
function shopHours() {
  return hours >= 8 && hours < 19;
}
function staffShop(shop, objects, actors, spawn, k) {
  const home =
    objects.find(
      (o) =>
        o.open &&
        o !== shop &&
        !o.hall &&
        !["Guild armoury", "Cloth market"].includes(o.name),
    ) || shop;
  const location = shopHours() ? shop : home;
  spawn(
    "Wayfarer",
    location.x,
    location.z - 0.22,
    hash(shop.x, shop.z) < 0.5 ? 2 : 4,
  );
  const o = actors.at(-1);
  o.region = k;
  o.work = shop;
  o.residence = home;
  o.home = location;
  o.role = "Clerk";
  o.visit = 4;
  o.y = location.deck;
  o.body.position.set(o.x, o.y, o.z);
  o.body.material = regionalCloth(k, o.body.material);
  o.plan = shopHours() ? "At the counter" : "Resting";
  shop.clerk = o;
}
function clerkRoutine(o, dt) {
  const goal = shopHours() ? o.work : o.residence;
  if (o.visit === 4 && o.home === goal) {
    o.plan = shopHours() ? "At the counter" : "Resting";
    faceTraveller(o, x - o.x, z - o.z, dt);
    o.body.position.set(o.x, o.y, o.z);
    return true;
  }
  if (o.visit) return visitHouse(o, dt);
  o.plan = goal === o.work ? "Opening shop" : "Going home";
  o.next = t + 1;
  o.goalX = goal.x;
  o.goalZ = goal.z + 4.24;
  if (hypot(o.x - o.goalX, o.z - o.goalZ) < 0.21) {
    o.home = goal;
    o.visitAt = t;
    return visitHouse(o, dt);
  }
  return false;
}
function staffed(o) {
  const c = o?.clerk;
  return (
    !!c &&
    shopHours() &&
    !c.down &&
    !c.gone &&
    !(c.hostile > t) &&
    c.home === o &&
    c.visit === 4
  );
}
