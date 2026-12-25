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
  vendor.userData.job = "Dock worker";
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
    !balloonRide && !passageDeck &&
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
const balloonProfile = [
    [4.5, 0.72],
    [4.81, 0.94],
    [5.16, 1.31],
    [5.9, 2.1],
    [6.68, 2.88],
    [7.38, 3.37],
    [8.2, 3.67],
    [9.1, 3.8],
    [10, 3.68],
    [10.78, 3.41],
    [11.52, 2.9],
    [12.1, 2.07],
    [12.49, 1.12],
    [12.65, 0.04],
  ];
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
  // Lashing, brass corners, ballast bags and a separately animated burner.
  for (const side of [-1, 1])
    for (const end of [-1, 1]) {
      const u = side * 1.17,
        v = end * 0.94;
      ring(u, 0.11, v, 0.079, 0.88, 0.068, oakHull, 8);
      for (const l of [0.19, 0.76, 0.92])
        ring(u, l, v, 0.088, 0.05, 0.088, giltEdge, 8);
      round(u * 1.16, 0.52, v * 0.66, 0.17, 0.24, 0.14, 0xba9263, 9);
      ring(u * 1.16, 0.7, v * 0.66, 0.092, 0.16, 0.045, 0x6a462e);
      ring(u * 0.31, 3.83, v * 0.31, 0.044, 0.67, 0.044, giltEdge, 6);
    }
  ring(0, 3.82, 0, 0.54, 0.07, 0.55, giltEdge, 16);
  g.add(mesh());
  ring(0, 0, 0, 0.285, 0.72, 0.01, 0xffad29, 12);
  ring(0, 0, 0, 0.31, 0.33, 0.15, 0xffed95, 12);
  const flame = mesh(new T.MeshBasicMaterial({ vertexColors: true }));
  flame.position.y = 4;
  g.add(flame);
  const cloth = sewnEnvelope(color);
  g.add(cloth);
  const pilot = villager(2);
  pilot.userData.job = "Pilot";
  pilot.material = characterMaterial(animatedMaterial("Resting"));
  pilot.position.set(-0.58, 0.18, 0);
  pilot.rotation.set(0, 1.6, 0, "YXZ");
  g.add(pilot);
  g.position.set(u, max(0, ground(u, v)) + height, v);
  scene.add(g);
  airFleet.push({
    pilot,
    flame,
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
aerostat(218,-20,22,0x276455);
aerostat(350,39,12,0xa56629);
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
    b.seat = { a: 0.45, c: 0.1, up: 0, v: 0 };
    b.wait = max(b.wait, t + 4);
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
  if (gearKey(k)) return true;
  if (k === "Space" && !b.manual && !b.seat.up) b.seat.v = 5.9;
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
const basketSeat = new Vec();
function seatPassenger(b) {
  if (b !== balloonRide) return;
  const s = (b.seat ??= { a: 0.45, c: 0.1, up: 0, v: 0 });
  const seat = b.g.localToWorld(basketSeat.set(s.a, 0.18 + s.up, s.c));
  x = seat.x;
  y = seat.y;
  z = seat.z;
}
// Someone aboard walks the wicker floor, leans on the rim and may vault it.
function walkBasket(dt) {
  const b = balloonRide, s = (b.seat ??= { a: 0.45, c: 0.1, up: 0, v: 0 });
  const f = b.manual ? 0 : +!!keys.KeyW - !!keys.KeyS, r = b.manual ? 0 : +!!keys.KeyD - !!keys.KeyA;
  const pace = 2.1 / max(1, hypot(f, r));
  forwardPace = f * pace;
  sidePace = r * pace;
  const a = s.a + (r * cos(yaw) - f * sin(yaw)) * pace * dt, c = s.c - (f * cos(yaw) + r * sin(yaw)) * pace * dt;
  s.v -= 16 * dt;
  s.up = max(0, s.up + s.v * dt);
  if (!s.up) s.v = 0;
  const free = s.up > 0.86, clear = (u, v) => hypot(u + 0.55, v) > 0.42 || b.pilot.visible === false;
  if (free || abs(a) < 0.93) { if (clear(a, s.c)) s.a = a; }
  if (free || abs(c) < 0.7) { if (clear(s.a, c)) s.c = c; }
  if (abs(s.a) > 1.18 || abs(s.c) > 0.96) {
    balloonRide = null;
    b.wait = max(b.wait, t + 6);
    seatFrom(b, s);
    freeDrop(1.5, b.vy + s.v);
    driftX = b.vx + (r * cos(yaw) - f * sin(yaw)) * 2.4;
    driftZ = b.vz - (f * cos(yaw) + r * sin(yaw)) * 2.4;
    return;
  }
  // Up to the chest you stand in the basket; after that you float.
  if (b.g.position.y < -1.25 && ground(x, z) < -1.2) {
    balloonRide = null;
    b.manual = false;
    swim = true;
    vy = waterSpeed = 0;
    y = -1.05;
    return;
  }
  seatPassenger(b);
}
function seatFrom(b, s) {
  const p = b.g.localToWorld(basketSeat.set(s.a, 0.18 + s.up, s.c));
  x = p.x;
  y = p.y;
  z = p.z;
}
// Dropping over the rim puts you inside, with no key to press.
function catchBasket(oy) {
  if (mounted || carried || heldProp || balloonRide || wyrm.riding) return false;
  for (const b of airFleet) {
    if (hypot(b.g.position.x - x, b.g.position.z - z) > 2) continue;
    const q = relativePoint(b.g), above = q.y + (oy - y);
    if (abs(q.x) > 0.98 || abs(q.z) > 0.76 || q.y > 0.3 || above < 0.12) continue;
    glide = falling = false;
    vy = travelX = travelZ = 0;
    balloonRide = b;
    b.seat = { a: max(-0.9, min(0.9, q.x)), c: max(-0.68, min(0.68, q.z)), up: 0, v: 0 };
    b.wait = max(b.wait, t + 4);
    if (!b.damage) say("Sky ferry · E takes the burner");
    return true;
  }
  return false;
}
function fleetFrame(dt, local) {
  crewSail(dt);
  for (const b of airFleet) {
    const p = b.g.position;
    let dx = 0,
      dz = 0,
      lift = 0;
    if (b.damage) {
      b.flame.visible = false;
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
      if(b.phase&&!b.destination){
        b.legs??=2+floor(Math.random()*4);
        b.destination=skyLeg(p.x,p.z,44);
        b.cruise=51+Math.random()*37;
      }
      const du=(b.phase?b.destination.x:b.u)-p.x,
        dv=(b.phase?b.destination.z:b.v)-p.z;
      const distance = hypot(du, dv);
      if (distance < 1.6 && b.phase === 0) {
        dx=du;dz=dv;
        lift = -2;
        if (p.y <= max(0, ground(p.x, p.z)) + 0.1) {
          b.wait = t + 19+Math.random()*28; b.destination=null;b.legs=null;
          b.phase = 1;
          b.vy = 0;
          lift = 0;
        }
      } else {
        lift = max(-3, min(4, (b.cruise||57) + 4 * sin(t * 0.17) - p.y));
        if (p.y > 23) {
          dx = du * min(0.56, 4 / distance);
          dz = dv * min(0.56, 4 / distance);
        }
        if (b.phase && distance < 1.6 && p.y > 23) {b.destination=null;if(--b.legs<=0){b.phase=0;b.legs=null;}}
      }
    } else b.vx = b.vz = b.vy = 0;
    const flightWeight = min(1, max(0, (p.y - max(0, ground(p.x, p.z))) / 4));
    const drift = windPower.value * flightWeight*(b.manual?1:.53);
    const pressure = sin(t * 1.29 - p.x * 0.132 - p.z * 0.065);
    if (b.manual || b.phase !== 0) {
      dx += drift * (0.49 + 0.32 * pressure);
      dz += drift * (0.21 + 0.18 * sin(t * 1.8 + p.x * 0.15));
    }
    // Basket swings against changes in horizontal velocity.
    const tilt =
      flightWeight *
      max(-0.14, min(0.14, (dx - b.vx) * 0.021 + 0.025 * pressure));
    b.g.rotation.z = mix(b.g.rotation.z, tilt, 1 - Math.exp(-dt * 3.4));
    b.g.rotation.x = mix(
      b.g.rotation.x,
      flightWeight * max(-0.1, min(0.1, (b.vz - dz) * 0.017)),
      1 - Math.exp(-dt * 3.4),
    );
    b.flame.visible = true;
    b.flame.scale.y =
      (lift > 0 ? 1.42 : 0.45) + 0.11 * sin(t * 19) + 0.05 * sin(t * 35);
    b.pilot.rotation.z = -b.g.rotation.z * 0.76;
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
    if ((b.manual || (!lianzhou(u,v) && province(u,v)<=1)) && base < p.y + 0.24 && ceiling(u, v) <= p.y) {
      p.x = u;
      p.z = v;
    }
    p.y = min(
      140,
      max(
        b.manual || b.soak > 0 ? -0.55 : 0,
        ceiling(p.x, p.z),
        wharf(p.x, p.z),
        ground(p.x, p.z),
        p.y + dt * (b.vy - 0.7 * (b.soak || 0)),
      ),
    );
    // Dunk the basket and it takes on water; long enough and the burner drowns.
    const deepBelow = ground(p.x, p.z) < -0.6;
    if (deepBelow && p.y < 0.05 && !b.wetted) { b.wetted = true; if (b.vy < -0.6 || b.manual) impacts.splash(p.clone().setY(0), 2.4); }
    if (p.y > 0.3) b.wetted = false;
    b.soak = max(0, (b.soak || 0) + (deepBelow && p.y < -0.18 ? dt : -dt * (p.y > 0.4 ? 0.7 : 0.25)));
    if (b.soak && p.y > 0.3 && Math.random() < dt * 14) impacts.chip(new Vec(p.x + Math.random() * 2 - 1, p.y - 0.05, p.z + Math.random() * 1.6 - 0.8), new Vec(0, -1, 0), 1, 0xe6f8ff, { water: true, speed: 0.4, size: 0.02, life: 1.4 });
    if (b.soak > 5 && !b.damage) { say("The burner is drowned"); foley.play("hiss", { at: p, gain: 1 }); b.manual = false; b.damage = 0.95; b.vy = 0; b.drowned = true; }
    seatPassenger(b);
  }
}

// Twelve inflated gores. The inset seams, scallops and inlaid diamonds
// deform with the cloth, including during a forced landing.
function sewnEnvelope(color){
  const profile=balloonProfile;
  function point(j, i, offset = 0) {
    const [y, r] = profile[j],
      a = (i * tau) / 72;
    const radius = r * (1 - 0.042 * cos(12 * a)) + offset;
    return [sin(a) * radius, y, cos(a) * radius];
  }
  const cream = 0xffe6bc,
    blue = 0x143348;
  for (let j = 1; j < profile.length; j++)
    for (let i = 0; i < 72; i++) {
      const a = point(j - 1, i),
        b = point(j - 1, i + 1),
        c = point(j, i + 1),
        d = point(j, i);
      const panel = floor(i / 6),
        edge = j === 1 || j === 11;
      const base = edge
        ? giltEdge
        : j <= 3 || j >= 12
          ? blue
          : panel % 3 === 0
            ? cream
            : color;
      tri(a, b, c, base);
      tri(a, c, d, base);
      if (i % 6 === 0) {
        const e = point(j - 1, i + 0.105, 0.015),
          f = point(j, i + 0.105, 0.015);
        tri(a, e, f, giltEdge);
        tri(a, f, d, giltEdge);
      }
      if (i % 6 === 3 && j === 7) {
        for (const side of [-1, 1]) {
          const width = [0, 1.2, 2.35, 1.2, 0];
          for (let k = 5; k < 9; k++) {
            const left = point(k, i, 0.065),
              right = point(k, i + side * width[k - 5], 0.065);
            const next = point(k + 1, i + side * width[k - 4], 0.065),
              up = point(k + 1, i, 0.065);
            if (k !== 5) tri(left, right, next, giltEdge);
            if (k !== 8) tri(left, next, up, giltEdge);
          }
          const jewel = point(7, i + side * 1.16, 0.125);
          tri(point(6, i, 0.13), jewel, point(7, i, 0.15), blue);
          tri(point(7, i, 0.15), jewel, point(8, i, 0.13), blue);
        }
      }
    }
  return rigCanvas(mesh(), "silk");
}

// Inverse of the sewn envelope's meridian, in unscaled cloth coordinates.
let canopySeat=null;
function crownAt(u,v){
  const r=hypot(u,v)/(1-.042*cos(12*Math.atan2(u,v)));
  for(let i=balloonProfile.length-1;i>7;i--){
    const [h,a]=balloonProfile[i],[l,b]=balloonProfile[i-1];
    if(r<=b)return mix(h,l,max(0,(r-a)/(b-a)));
  }
  return -Infinity;
}
function catchCanvas(oy){
  if(mounted||heldProp||carried||wyrm.riding)return false;
  for(const b of airFleet){
    if(b.damage||b.g.position.distanceToSquared(new Vec(x,y,z))>240)continue;
    const p=relativePoint(b.g),top=crownAt(p.x,p.z);
    if(!Number.isFinite(top))continue;
    if(p.y<=top+.06&&p.y>top-.83&&oy>=y&&top>=10.8){
      touchdown(y);canopySeat={b,u:p.x,v:p.z};
      walkCanvas(0);return true;
    }
    const r=hypot(p.x,p.z);
    if(p.y>top||p.y>top-.35&&y>oy||p.y<4.5||p.y<9.1&&r>.95+(p.y-4.5)*.8)continue;
    const a=Math.atan2(p.x,p.z);
    const q=b.g.localToWorld(new Vec(4.14*sin(a),p.y,4.14*cos(a)));
    x=q.x;z=q.z;y=q.y;
    freeDrop(0,-1);
    driftX=b.vx+sin(a+b.g.rotation.y)*3;driftZ=b.vz+cos(a+b.g.rotation.y)*3;
    b.vx-=.45*sin(a+b.g.rotation.y);b.vz-=.45*cos(a+b.g.rotation.y);
    return true;
  }
  return false;
}
function releaseCanvas(jump){
  const {b}=canopySeat;canopySeat=null;
  freeDrop(0,b.vy+(jump?5:0));driftX=b.vx;driftZ=b.vz;
}
function walkCanvas(dt){
  const s=canopySeat,b=s.b,a=yaw-b.g.rotation.y;
  const f=+!!keys.KeyW-!!keys.KeyS,r=+!!keys.KeyD-!!keys.KeyA;
  forwardPace=f*2;sidePace=r*2;
  s.u+=dt*2*(r*cos(a)-f*sin(a));s.v-=dt*2*(r*sin(a)+f*cos(a));
  const top=crownAt(s.u,s.v);
  if(top<10.72||b.damage)return releaseCanvas(false);
  const p=b.g.localToWorld(new Vec(s.u,top-(b.cloth.load||0),s.v));
  x=p.x;y=p.y;z=p.z;
}
function fabricLoad(m,seat,dt){
  if(!seat&&!m.load)return;
  const p=m.geometry.attributes.position;
  m.restShape??=p.array.slice();
  if(seat)m.contact=seat;
  m.load=mix(m.load||0,seat?.19:0,1-Math.exp(-dt*12));
  if(!seat&&m.load<.002)m.load=0;
  const {u,v}=m.contact;
  for(let i=0;i<p.count;i++){
    const h=m.restShape[3*i+1];
    if(h<9)continue;
    const d=(p.getX(i)-u)**2+(p.getZ(i)-v)**2;
    p.setY(i,h-m.load*Math.exp(-d*.62));
  }
  p.needsUpdate=true;
}
function fabricFrame(dt){
  for(const b of airFleet)fabricLoad(b.cloth,canopySeat?.b===b?canopySeat:null,dt);
  for(const c of [zeppelin,skeldAir]){
    const seat=passageDeck?.top&&passageDeck.c===c?{u:passageDeck.a,v:passageDeck.b}:null;
    fabricLoad(c.skin,seat,dt);
  }
}
