// Fixed berths on the western channel. The pier deck meets the tide at its outer end.
const piers = [
  [-18, -20, -6],
  [-10, -26, -13],
];
function wharf(u, v) {
  for (const [row, end, shore] of piers)
    if (abs(v - row) < 1.32 && u >= end && u < shore) return 0.64;
  return -Infinity;
}
const dockHands = [];
for (const [row, end, shore] of piers) {
  for (let u = end; u < shore; u++) {
    box(u + 0.5, 0.43, row, 0.972, 0.21, 2.64, 0xa36c44);
    if ((u - end) % 4 === 0)
      for (const s of [-1, 1]) {
        ring(u + 0.15, -6, row + s * 1.18, 0.16, 7.04, 0.13, oakHull);
        ring(u + 0.15, 0.85, row + s * 1.18, 0.15, 0.07, 0.15, giltEdge);
      }
  }
  for (const s of [-1, 1]) {
    ring(end + 0.15, 1, row + s * 1.18, 0.076, 1.52, 0.07, oakHull);
    box(end + 0.15, 2.46, row + s * 1.18, 0.32, 0.4, 0.32, 0xffcb69);
    box(end + 0.15, 2.86, row + s * 1.18, 0.42, 0.09, 0.42, gunwale);
  }
  for (let i = 0; i < 3; i++) {
    const u = shore - 2 - i * 0.78;
    ring(u, 0.64, row + 0.8, 0.31, 0.76, 0.32, oakHull, 12);
    for (const h of [0.73, 1.24])
      ring(u, h, row + 0.8, 0.333, 0.07, 0.333, gunwale, 12);
  }
  scene.add(mesh());
  const vendor = villager(row === -18 ? 3 : 2);
  vendor.material = characterMaterial(animatedMaterial("Resting"));
  vendor.position.set(end + 2, 0.64, row - 0.78);
  scene.add(vendor);
  dockHands.push(vendor);
  for (const side of [-1, 1])
    ring(end + 2 + side * 1.29, 0.64, row - 0.92, 0.072, 2.4, 0.07, oakHull);
  for (let i = 0; i < 9; i++)
    box(
      end + 0.64 + i * 0.34,
      3,
      row - 0.59,
      0.34,
      0.12,
      1.56,
      i % 2 ? 0x156469 : 0xf1c583,
    );
  scene.add(mesh());
}
function dockMarket() {
  return (
    !swim &&
    !balloonRide &&
    abs(y - 0.64) < 0.7 &&
    piers.some(([row, end]) => hypot(x - end - 2, z - row + 0.78) < 2.1)
  );
}
const captain = { wait: 22, speed: 0, leg: 0 };
function crewSail(dt) {
  const c = captain,
    p = brig.position;
  if (helm.active) {
    c.wait = t + 16;
    c.speed = 0;
    return;
  }
  if (!crew.some((o) => o.visible && !(o.userData.stunned > t)) || t < c.wait)
    return;
  const [u, v] = [
    [-36, -52],
    [-57, -39],
    [-45, -23],
    [-30, -20],
  ][c.leg];
  if (hypot(p.x - u, p.z - v) < 3) {
    c.leg = (c.leg + (Math.random() < 0.22 ? 3 : 1)) % 4;
    c.wait = t + 9 + Math.random() * 18;
    c.speed = 0;
    return;
  }
  const angle = Math.atan2(p.x - u, p.z - v) - brig.rotation.y;
  const turn = Math.atan2(sin(angle), cos(angle));
  const delta = max(-0.44 * dt, min(0.44 * dt, turn)),
    r = brig.rotation.y + delta;
  c.speed = mix(
    c.speed,
    max(0, cos(turn)) * 3.4 * sailDrive(r),
    1 - Math.exp(-dt),
  );
  const a = p.x - sin(r) * dt * c.speed,
    b = p.z - cos(r) * dt * c.speed;
  if (!brigClear(a, b, r)) {
    c.speed = 0;
    c.wait = t + 4;
    c.leg = (c.leg + 1) % 4;
    return;
  }
  const aboard =
    !glide &&
    !falling &&
    !swim &&
    !balloonRide &&
    shipFloor(x, z) > 0 &&
    y >= 1.53 &&
    y < 7.1;
  const [dx, dz] = deckPoint();
  p.x = a;
  p.z = b;
  brig.rotation.y = r;
  if (aboard) {
    onBrig(dx, dz, y);
    yaw += delta;
  }
}
const airFleet = [];
let balloonRide = null;
function aerostat(u, v, height, color) {
  const g = new T.Group();
  box(0, 0, 0, 2.5, 0.18, 2, oakHull);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const tone = i === 6 ? giltEdge : i % 2 ? 0xa35b30 : 0x874624;
      box(1.2 * s, 0.18 + i * 0.105, 0, 0.1, 0.1, 2, tone);
      box(0, 0.18 + i * 0.105, 0.96 * s, 2.4, 0.1, 0.1, tone);
    }
    for (const side of [-1, 1])
      ring(
        s * 1.18,
        0.88,
        side * 0.95,
        0.031,
        4.76,
        0.04,
        oakHull,
        6,
        1,
        s * 0.49,
        side * 0.72,
      );
  }
  ring(0, 3.8, 0, 0.52, 0.24, 0.63, gunwale, 16);
  ring(0, 4, 0, 0.33, 0.81, 0.04, 0xffb335);
  g.add(mesh());
  const profile = [
    [4.5, 0.72],
    [5, 1.24],
    [6.8, 2.99],
    [8.6, 3.73],
    [10, 3.67],
    [11.3, 3.09],
    [12.35, 1.66],
    [12.62, 0.02],
  ];
  for (let j = 1; j < profile.length; j++)
    for (let i = 0; i < 24; i++) {
      const point = (k, n) => [
        profile[k][1] * sin((n * tau) / 24),
        profile[k][0],
        profile[k][1] * cos((n * tau) / 24),
      ];
      const tone =
        j === 1 || j === 6 ? giltEdge : i % 3 === 0 ? 0xffe6bc : color;
      const a = point(j - 1, i),
        b = point(j - 1, i + 1),
        c = point(j, i + 1),
        d = point(j, i);
      tri(a, b, c, tone);
      tri(a, c, d, tone);
    }
  const cloth = mesh();
  g.add(cloth);
  const pilot = villager(2);
  pilot.material = characterMaterial(animatedMaterial("Resting"));
  pilot.position.set(-0.58, 0.18, 0);
  pilot.rotation.y = 1.6;
  g.add(pilot);
  g.position.set(u, max(0, ground(u, v)) + height, v);
  scene.add(g);
  airFleet.push({
    pilot,
    cloth,
    g,
    u,
    v,
    manual: false,
    vx: 0,
    vz: 0,
    vy: 0,
    wait: height ? 0 : 45,
    phase: 1,
  });
}
aerostat(-8, 7, 0, 0xa52832);
aerostat(-40, 12, 32, 0x236377);
function basketNear() {
  if (
    mounted ||
    swim ||
    sailing ||
    helm.active ||
    climb ||
    wyrm.riding ||
    carried ||
    shelter ||
    ascend
  )
    return;
  return airFleet.find((b) => b.g.position.distanceTo(hero.position) < 3.15);
}
function basketKey(k) {
  if (!balloonRide) {
    if (k !== "KeyE") return false;
    const b = basketNear();
    if (!b) return false;
    wristLine.release();
    glide = falling = false;
    vy = travelX = travelZ = forwardPace = sidePace = 0;
    balloonRide = b;
    b.wait = t + 4;
    return true;
  }
  const b = balloonRide,
    p = b.g.position;
  if (k === "KeyE") {
    if (b.damage) {
      say("Envelope torn · Grounding");
      return true;
    }
    b.manual = !b.manual;
    b.wait = 0;
    b.phase = hypot(p.x - b.u, p.z - b.v) < 2 ? 1 : 0;
  }
  if (k === "KeyX" || k === "KeyG") {
    balloonRide = null;
    b.manual = false;
    b.wait = t + 8;
    x = p.x + 1.66;
    z = p.z;
    y = p.y + 0.96;
    freeDrop(0, b.vy);
    driftX = b.vx;
    driftZ = b.vz;
    if (k === "KeyG") launch();
  }
  return !["KeyV", "Escape", "KeyJ"].includes(k);
}
function fleetFrame(dt, local) {
  crewSail(dt);
  for (const b of airFleet) {
    const p = b.g.position;
    let dx = 0,
      dz = 0,
      lift = 0;
    if (b.damage) {
      deflate(
        b,
        dt,
        max(
          0,
          ground(p.x, p.z),
          wharf(p.x, p.z),
          ...local.flatMap((c) =>
            c.objects.filter((o) => o.door).map((o) => roof(o, p.x, p.z)),
          ),
        ),
      );
      continue;
    }
    if (b.manual) {
      const f = +!!keys.KeyW - !!keys.KeyS,
        s = +!!keys.KeyD - !!keys.KeyA;
      dx = 6 * (s * cos(yaw) - f * sin(yaw));
      dz = -6 * (f * cos(yaw) + s * sin(yaw));
      lift = 5 * (+!!keys.Space - !!keys.KeyC);
    } else if (t > b.wait) {
      const a = (b.phase * PI) / 2;
      const du = b.u + (b.phase ? 32 * cos(a) - 22 : 0) - p.x,
        dv = b.v + (b.phase ? 31 * sin(a) : 0) - p.z;
      const distance = hypot(du, dv);
      if (distance < 1.6 && b.phase === 0) {
        lift = -2;
        if (p.y <= max(0, ground(p.x, p.z)) + 0.1) {
          b.wait = t + 34;
          b.phase = 1;
          b.vy = 0;
          lift = 0;
        }
      } else {
        lift = max(-3, min(4, 36 + 4 * sin(t * 0.17) - p.y));
        if (p.y > 23) {
          dx = du * min(0.56, 4 / distance);
          dz = dv * min(0.56, 4 / distance);
        }
        if (distance < 1.6 && p.y > 23) b.phase = (b.phase + 1) % 4;
      }
    } else b.vx = b.vz = b.vy = 0;
    const k = 1 - Math.exp(-2 * dt);
    b.vx = mix(b.vx, dx, k);
    b.vz = mix(b.vz, dz, k);
    b.vy = mix(b.vy, lift, k);
    const u = p.x + dt * b.vx,
      v = p.z + dt * b.vz;
    const base = max(0, ground(u, v), wharf(u, v));
    const ceiling = (a, d) =>
      local.reduce(
        (top, c) =>
          c.objects.reduce((m, o) => (o.door ? max(m, roof(o, a, d)) : m), top),
        -Infinity,
      );
    if (base < p.y + 0.24 && ceiling(u, v) <= p.y) {
      p.x = u;
      p.z = v;
    }
    p.y = min(
      140,
      max(
        0,
        ceiling(p.x, p.z),
        wharf(p.x, p.z),
        ground(p.x, p.z),
        p.y + dt * b.vy,
      ),
    );
    if (balloonRide === b) {
      x = p.x + 0.51;
      z = p.z;
      y = p.y + 0.18;
    }
  }
}
