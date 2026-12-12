// Kilometres and seconds. Use the existing J2000 positions as initial conditions.
// Integrate relative to the parent so small local orbits retain precision.
const orbitalPaths = [];
const axisY = new Vec(0, 1, 0);
function path(body, parent, mu, inclination = 0, node = 0) {
  const offset = body.at.clone().sub(parent.at);
  const normal = axisY
    .clone()
    .applyAxisAngle(new Vec(1, 0, 0), -inclination * deg)
    .applyAxisAngle(axisY, -node * deg);
  const velocity =
    initialVelocity.get(body.at) ||
    offset
      .clone()
      .cross(normal)
      .normalize()
      .multiplyScalar(Math.sqrt(mu / offset.length()));
  orbitalPaths.push({ body, parent, offset, mu, velocity });
}
for (let id of [1, 2, 3, 4, 5, 6, 7, 8])
  path(bodies[id], bodies[10], 132712440018);
path(bodies[0], bodies[8], 398600);
function orbitalObject(name, offset, r, type) {
  let m;
  if (type === "portal") m = gateway();
  else {
    const hull = 0xd9e4ef,
      blue = 0x304884;
    ring(0, -0.55, 0, 0.24, 1.1, 0.24, hull, 12);
    for (let s of [-1, 1]) {
      box(0.58 * s, -0.035, 0, 0.78, 0.07, 0.07, hull);
      for (let i = 0; i < 5; i++)
        box(s * (0.35 + 0.14 * i), -0.28, 0, 0.127, 0.56, 0.035, blue);
      ring(0, s * 0.49, 0, 0.257, 0.05, 0.257, 0xffac55);
    }
    if (type === "station")
      for (let j = 0; j < 28; j++) {
        let a = (j * tau) / 28,
          d = ((j + 1) * tau) / 28;
        ring(
          0.8 * cos(a),
          0.8 * sin(a),
          0.2,
          0.09,
          0.8 * (sin(d) - sin(a)),
          0.09,
          j % 4 ? hull : 0x50ccea,
          6,
          1,
          0.8 * (cos(d) - cos(a)),
          0,
        );
      }
    if (type === "ship") {
      ring(0, 0.5, 0, 0.24, 0.52, 0.03, hull);
      round(0, 0.3, 0.2, 0.17, 0.22, 0.11, blue);
    }
    m = mesh();
  }
  let body = {
    id: bodies.length,
    name,
    type,
    m,
    r,
    at: earthPos.clone().add(offset),
  };
  bodies.push(body);
  cosmos.add(m);
  if (type !== "portal") path(body, bodies[8], 398600);
}
orbitalObject("Syntax Gate", new Vec(-380000, 680000, 910000), 1100, "portal");
orbitalObject("Meridian Station", new Vec(5000, 3500, 4100), 0.55, "station");
orbitalObject("Aurora", new Vec(-5700, 2900, 5300), 0.17, "ship");
orbitalObject("Relay 07", new Vec(1200, -6200, 4300), 0.035, "satellite");
let tether = 8,
  ascend = 0;
function updateOrbits(dt) {
  const old = bodies[tether]?.at.clone(),
    earth = earthPos.clone();
  for (let { body, parent, offset, velocity, mu } of orbitalPaths) {
    const kick = () =>
      velocity.addScaledVector(offset, (-0.5 * dt * mu) / offset.length() ** 3);
    kick();
    offset.addScaledVector(velocity, dt);
    kick();
    body.at.copy(parent.at).add(offset);
  }
  for (let i of [9, 11]) bodies[i].at.add(earthPos).sub(earth);
  if (old) pilot.add(bodies[tether].at.clone().sub(old));
}
const labels = bodies.map((b) => {
  const el = document.createElement("span");
  el.textContent = "◇ " + b.name;
  constellation.append(el);
  return el;
});
function aimCourse() {
  const forward = new Vec(0, 0, -1).applyEuler(
    new T.Euler(pitch, yaw, 0, "YXZ"),
  );
  let best = -2,
    index = 8;
  for (const b of bodies) {
    if (b.id === 10) continue;
    const dot = b.at.clone().sub(pilot).normalize().dot(forward);
    if (dot > best) {
      index = b.id;
      best = dot;
    }
  }
  if (!cruise) destination = index;
  return best;
}
function drawNames() {
  let occupied = [];
  for (let b of [...bodies].sort(
    (a, b) => +(b.id === destination) - +(a.id === destination),
  )) {
    let el = labels[b.id],
      v = b.m.position.clone().project(lens);
    el.hidden =
      v.z > 1 || v.z < -1 || abs(v.x) > 0.96 || abs(v.y) > 0.85 || ascend > 0;
    if (el.hidden) continue;
    let u = ((v.x + 1) * innerWidth) / 2,
      w = ((1 - v.y) * innerHeight) / 2 + 17;
    while (occupied.some(([a, c]) => abs(a - u) < 118 && abs(c - w) < 21))
      w += 21;
    occupied.push([u, w]);
    el.style.left = u + "px";
    el.style.top = w + "px";
    el.className = b.id === destination ? "selected" : "";
  }
}
const cabin = new T.Scene();
function boardCraft(b) {
  if (!cabin.children.length) {
    cabin.background = new T.Color(0x051122);
    cabin.add(starfield(), new T.HemisphereLight(0xdffaff, 0x575671, 2));
    for (let i = -5; i <= 5; i++) {
      box(0, -0.2, 2 * i, 9, 0.2, 1.97, 0x344055);
      box(0, 4.7, 2 * i, 9, 0.2, 1.97, 0x425369);
      box(0, 0.006, 2 * i, 3.8, 0.009, 1.91, i % 2 ? 0x233349 : 0x2a3b50);
      box(0, 4.35, 2 * i, 2, 0.27, 1.93, 0x1f3141);
      box(0, 4.33, 2 * i, 1, 0.04, 0.16, 0xc0feff);
      for (let s of [-1, 1]) {
        box(s * 3.48, 1.08, 2 * i, 0.14, 0.08, 2, 0xecad53);
        box(s * 3.48, 0, 2 * i, 0.078, 1.08, 0.085, 0x667994);
        box(s * 1.68, 0.016, 2 * i, 0.079, 0.011, 0.39, 0xecad53);
        ring(
          s * 4.32,
          3.23,
          2 * i,
          0.18,
          1.34,
          0.23,
          0x6a8291,
          6,
          1,
          -1.7 * s,
          0,
        );
        box(s * 4.27, 1.12, 2 * i, 0.05, 0.024, 2, 0x6cdeff);
        if (i % 2 === 0) {
          box(s * 3.95, 0.05, 2 * i, 0.72, 0.68, 1.52, 0x142232);
          box(s * 3.95, 0.71, 2 * i, 0.8, 0.05, 1.65, 0xacbbcc);
          for (let l = 0; l < 9; l++)
            ring(
              s * 3.94,
              0.76,
              2 * i + 0.6 * sin(l * 5),
              0.079,
              0.32 + 0.43 * hash(l, i),
              0,
              0x4a9d77,
              5,
              1,
              0.31 * sin(l),
              0.19 * cos(l),
            );
        }
        box(s * 4.4, 0, i * 2, 0.22, 4.7, 0.18, 0xaabbd0);
        box(s * 4.4, 0, i * 2, 0.24, 1.03, 2, 0x415469);
        box(s * 2, 0.01, i * 2, 0.08, 0.02, 1.9, 0x63ffff);
        box(s * 3, 4.58, i * 2, 0.41, 0.13, 1.9, 0xafffff);
      }
    }
    for (let s of [-1, 1]) {
      box(s * 2, 0, -8, 2, 1.2, 1, 0x314651);
      box(s * 2, 1.2, -8, 1.7, 0.76, 0.14, 0x42dbdd);
    }
    for (let s of [-1, 1]) {
      for (let j = 0; j < 8; j++) {
        box(
          2 * s - 0.66 + j * 0.19,
          1.24,
          -7.914,
          0.097,
          0.08 + 0.47 * hash(j, s),
          0.025,
          0x174051,
        );
        box(
          2 * s - 0.66 + j * 0.19,
          1.21,
          -7.73,
          0.14,
          0.05,
          0.14,
          j % 2 ? 0xffb94a : 0x85e2ff,
        );
      }
      for (let i = 0; i < 20; i++) {
        const a = (PI * i) / 20,
          b = (PI * (i + 1)) / 20;
        ring(
          4.4 * cos(a),
          4.4 * sin(a),
          s * 9.8,
          0.19,
          4.4 * (sin(b) - sin(a)),
          0.19,
          i % 5 ? 0x344c6b : 0x88f8fa,
          7,
          1,
          4.4 * (cos(b) - cos(a)),
          0,
        );
      }
    }
    worldPiece(cabin);
    const stationSign = panel([
      "MERIDIAN  /  07",
      "ORBITAL EXCHANGE",
      "I   Open market",
      "O   Undock",
    ]);
    stationSign.scale.setScalar(0.29);
    stationSign.position.set(0, 3.65, -7.9);
    stationSign.name = "sign";
    cabin.add(stationSign);

    const view = new T.Mesh(globe, bodies[8].m.material);
    view.position.set(13, -18, -56);
    view.scale.setScalar(30);
    cabin.add(view);
  }
  cabin.getObjectByName("sign").material = panel([
    b.name.toUpperCase(),
    "ORBITAL EXCHANGE",
    "I   Open market",
    "O   Undock",
  ]).material;
  realm = "cabin";
  landing = b.id;
  localPlace = cabin;
  cabin.add(astro);
  keys = {};
  groundPilot.set(0, 0, 6);
  pitch = 0;
  yaw = 0;
}
// Coasting near a planet captures a circular parking orbit. Manual thrust
// releases it. Maintain the sightline only when looking at the planet.
const gravity = [
  4903, 42828, 22032, 324859, 126686534, 37931187, 5793939, 6836529, 398600,
];
function coast(dt) {
  if (ascend || cruise || velocityKM || tether > 8) return;
  const b = bodies[tether],
    d = pilot.clone().sub(b.at),
    r = d.length();
  if (r > 5 * b.r) return;
  const turn = Math.sqrt(gravity[tether] / (r * r * r)) * dt;
  d.applyAxisAngle(axisY, -turn);
  pilot.copy(b.at).add(d);
  if (destination === tether) yaw -= turn;
}
function bearings() {
  const markers = [];
  for (const b of bodies) {
    if (b.id === 10 || b.id === destination) continue;
    const d = b.at.clone().sub(pilot);
    const a = Math.atan2(-d.x, -d.z) - yaw;
    const side = Math.atan2(sin(a), cos(a));
    if (abs(side) > 0.65) markers.push({ side, name: b.name });
  }
  return [-1, 1]
    .map((s) =>
      markers
        .filter((m) => s * m.side > 0)
        .sort((a, b) => abs(a.side) - abs(b.side))
        .slice(0, 3)
        .map((m) => m.name)
        .join(" · "),
    )
    .join("    ◀    Look around    ▶    ");
}
