// Mines use the existing interior scene. One tile per plan coordinate,
// with corner heights shared across junctions to make walkable ramps.
const oreBag = { Coal: 0, "Iron ore": 0, "Copper ore": 0, Gold: 0, Diamond: 0 };
const oreColors = [0x302935, 0xc45e38, 0x53b594, 0xffcb43, 0x9fe5ff];
const galleries = new Map();
let swingAt = -10;
function mineLevel(i, j) {
  return inside.levels?.get([i, j].join()) ?? 0;
}
function mineCorner(i, j) {
  let sum = 0,
    count = 0;
  for (let a of [i - 1, i])
    for (let b of [j - 1, j])
      if (inside.cells.has([a, b].join())) {
        sum += mineLevel(a, b);
        count++;
      }
  return sum / max(1, count);
}
function mineFloor(u, v) {
  const i = floor(u / 3 + 0.5),
    j = floor(v / 3 + 0.5),
    a = u / 3 + 0.5 - i,
    b = v / 3 + 0.5 - j;
  const L = mineCorner(i, j),
    R = mineCorner(i + 1, j + 1);
  return a + b <= 1
    ? L * (1 - a - b) + mineCorner(i + 1, j) * a + mineCorner(i, j + 1) * b
    : R * (a + b - 1) +
        mineCorner(i + 1, j) * (1 - b) +
        mineCorner(i, j + 1) * (1 - a);
}
function vein(i, j, depth) {
  const r = hash(floor(inside.x ?? x) + i * 17, floor(inside.z ?? z) + j * 31);
  if (depth >= 15 && r < 0.028) return 4;
  if (depth >= 6 && r < 0.12) return 3;
  return r < 0.26 ? 2 : r < 0.46 ? 1 : r < 0.64 ? 0 : -1;
}
function gradeTile(start, i, j) {
  const a = mineCorner(i, j),
    b = mineCorner(i + 1, j),
    c = mineCorner(i, j + 1),
    d = mineCorner(i + 1, j + 1);
  for (let n = start; n < pos.length; n += 3) {
    const u = pos[n] / 3 + 0.5 - i,
      v = pos[n + 2] / 3 + 0.5 - j;
    pos[n + 1] +=
      u + v <= 1
        ? a * (1 - u - v) + b * u + c * v
        : d * (u + v - 1) + b * (1 - v) + c * (1 - u);
  }
}
function workPick() {
  if (inside?.mine) return dig();
  if (inside?.cave || inside?.crypt) {
    const id = [inside.name, Math.round(x), Math.round(z)].join();
    if (!galleries.has(id))
      galleries.set(id, {
        mine: true,
        name: "Side gallery",
        cells: new Set(["0,0"]),
        x,
        z,
      });
    const parent = { inside, roomX, roomZ, yaw, pitch };
    inside = galleries.get(id);
    inside.parentRoom = parent;
    roomX = roomZ = yaw = 0;
    pitch = -0.11;
    keys = {};
    rebuild();
    return;
  }
  if (
    inside ||
    realm !== "home" ||
    shelter ||
    mounted ||
    glide ||
    falling ||
    swim ||
    sailing ||
    climb ||
    heldProp ||
    carried ||
    design ||
    balloonRide ||
    abs(y - ground(x, z)) > 0.35
  )
    return say("Stand on dry ground outdoors");
  construct("mine");
}
function mineLabel() {
  return Object.entries(oreBag)
    .map(([name, n]) => name + " " + n)
    .join(" · ");
}
const rockPick = new T.Group();
ring(0, -0.35, 0, 0.026, 0.81, 0.024, 0x88532c, 9);
for (const s of [-1, 1]) {
  ring(0, 0.42, 0, 0.049, -0.06, 0.032, 0x8899a6, 8, 1, s * 0.18);
  ring(0.18 * s, 0.36, 0, 0.032, -0.082, 0.004, 0xbbcdd2, 8, 1, s * 0.13);
}
box(0, 0.38, 0, 0.11, 0.09, 0.09, 0xb0783b);
rockPick.add(mesh());
eye.add(rockPick);
room.add(eye);
function pickMotion() {
  rockPick.visible = !!inside.mine;
  const f = min(1, (t - swingAt) / 0.39),
    s = sin(f * PI);
  rockPick.position.set(0.36, -0.31 + 0.075 * s, -0.69 - 0.12 * s);
  rockPick.rotation.set(-0.35 - 1.08 * s, 0, -0.39 + 0.38 * s);
}
