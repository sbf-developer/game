let mounted = null,
  parked = null,
  priorView = false,
  gait = 0,
  rollAngle = 0;
const horseParts = new Map();
function horse(coat) {
  if (horseParts.has(coat)) return horseParts.get(coat).clone();
  const group = new T.Group(),
    mane = coat === 0xf3e7d0 ? 0xbab1a1 : 0x2d211f,
    strap = 0x472a1f;
  // Forward is local +Z, with independent upper leg pivots.
  round(0, 1.31, 0, 0.427, 0.46, 1.06, coat, 12);
  round(0, 1.36, -0.59, 0.424, 0.486, 0.532, coat, 11);
  round(0, 1.35, 0.61, 0.397, 0.482, 0.48, coat, 10);
  ring(0, 1.33, 0.62, 0.357, 0.87, 0.19, coat, 12, 1.2, 0, 0.43);
  for (let j = 0; j < 9; j++)
    round(0, 1.61 + j * 0.082, 0.436 + j * 0.058, 0.114, 0.157, 0.109, mane);
  round(0, 2.142, 1.128, 0.221, 0.275, 0.293, coat, 12);
  ring(0, 1.788, 1.553, 0.144, 0.388, 0.206, coat, 10, 1, 0, -0.36);
  round(0, 1.808, 1.533, 0.166, 0.137, 0.166, mane);
  ring(0, 1.807, 1.54, 0.168, 0.046, 0.169, strap, 10, 1, 0, -0.045);
  for (let s of [-1, 1]) {
    ring(
      s * 0.126,
      2.277,
      1.023,
      0.081,
      0.282,
      0.008,
      coat,
      6,
      0.83,
      s * 0.049,
      -0.061,
    );
    round(s * 0.183, 2.157, 1.271, 0.042, 0.044, 0.048, 0x211c1c);
    oval(s * 0.105, 1.845, 1.654, 0.041, 0.025, 0.029, 0x1d1414);
    ring(
      s * 0.211,
      1.92,
      1.43,
      0.019,
      0.42,
      0.019,
      strap,
      5,
      1,
      -s * 0.071,
      -0.41,
    );
    ring(s * 0.19, 1.72, 0.1, 0.014, 0.194, 0.014, strap, 4, 1, 0, 1.33);
    box(s * 0.414, 1.23, 0, 0.065, 0.388, 0.744, 0x245365);
    box(s * 0.417, 1.24, 0, 0.071, 0.036, 0.744, 0xe3b865);
  }
  round(0, 1.702, 0, 0.49, 0.136, 0.572, strap);
  round(0, 1.784, -0.31, 0.329, 0.133, 0.154, 0x805740);
  for (let s of [-1, 1]) {
    for (let i = 0; i < 7; i++)
      round(
        s * 0.457,
        1.325,
        -0.282 + i * 0.092,
        0.015,
        0.017,
        0.017,
        0xebb969,
        6,
      );
    ring(
      s * 0.451,
      1.09,
      0.135,
      0.017,
      0.603,
      0.024,
      strap,
      7,
      1,
      -s * 0.107,
      -0.097,
    );
    box(s * 0.452, 1.063, 0.132, 0.093, 0.041, 0.197, 0xc3ac78);
    round(s * 0.189, 2.166, 1.304, 0.014, 0.014, 0.014, 0xf5ebca, 7);
  }
  soften(part(group, 0, 0, 0));
  ring(0, -1.02, -0.424, 0.082, 0.64, 0.141, mane, 8, 1, 0, 0.18);
  ring(0, -0.39, -0.248, 0.142, 0.4, 0.085, mane, 8, 1, 0, 0.25);
  part(group, 0, 1.578, -0.966);
  for (let side of [-1, 1])
    for (let end of [-1, 1]) {
      round(0, -0.163, 0, 0.158, 0.39, 0.2, coat);
      ring(
        0,
        -0.736,
        -0.053 * end,
        0.077,
        0.583,
        0.125,
        coat,
        7,
        1,
        0,
        0.057 * end,
      );
      let limb = part(group, 0.226 * side, 1.29, 0.666 * end);
      ring(0, -0.424, 0.03, 0.067, 0.446, 0.08, coat);
      ring(0, -0.53, 0.042, 0.096, 0.128, 0.081, 0xe4d6c3);
      round(0, -0.536, 0.069, 0.104, 0.079, 0.139, 0x322827);
      part(limb, 0, -0.71, -0.05 * end);
    }
  horseParts.set(coat, group);
  return group.clone();
}
function canter(m, phase, weight) {
  m.children[1].rotation.z = 0.15 * sin(t * 2.7);
  for (let i = 0; i < 4; i++) {
    let leg = m.children[2 + i],
      a = phase + (i === 0 || i === 3 ? 0 : PI) + (i % 2) * 0.34;
    leg.rotation.x = sin(a) * 0.438 * weight;
    leg.children[0].rotation.x = max(0, cos(a)) * 0.69 * weight;
  }
  m.children[0].position.y = 0.06 * weight * abs(sin(phase));
}
function graze(o, dt) {
  let a = t * 0.3 + o.phase;
  if (!o.placed) {
    o.placed = true;
    o.body.position.set(o.x, o.y, o.z);
  }
  let d = hypot(o.x - x, o.z - z);
  const startled = o.startled > t;
  let moving = startled || (d > 3.4 && sin(a) > 0.16);
  if (startled) a = Math.atan2(o.x - x, o.z - z);
  if (moving) {
    let u = o.ox + 2.6 * sin(a),
      v = o.oz + 2.6 * cos(a),
      g = ground(u, v);
    const nx = mix(o.x, u, min(1, dt)),
      nz = mix(o.z, v, min(1, dt));
    if (g > 0.5 && !animalWall(nx, nz, 0.39)) {
      o.x = nx;
      o.z = nz;
      o.y = ground(o.x, o.z);
      o.body.rotation.y = Math.atan2(u - o.x, v - o.z);
    } else {
      moving = false;
      if (!(o.turnAfter > t)) {
        o.phase += PI * 0.73;
        o.turnAfter = t + 4;
      }
    }
  }
  o.body.position.set(o.x, o.y, o.z);
  canter(o.body, t * 4, moving ? 0.54 : 0);
  terrainStance(o.body, 0.66, 0.23, dt);
}
function saddle(o) {
  if (glide || swim || carried || sailing || climb) return;
  if (hypot(o.x - x, o.z - z) > 3.8) return say("Move closer to mount");
  if (parked && parked !== o) {
    if (![...chunks.values()].some((c) => c.actors.includes(parked)))
      scene.remove(parked.body);
    parked = null;
  }
  parked = null;
  horseSpeed =
    saddlePitch =
    saddleLean =
    horseTuck =
    horseSeat =
    rideWeight =
      0;
  travelX = travelZ = 0;
  mounted = o;
  priorView = third;
  third = true;
  tool = 0;
  x = o.x;
  z = o.z;
  y = ground(x, z);
  vy = 0;
  say("WASD Ride · Shift Gallop · E Dismount");
}
function dismount() {
  if (!mounted || vy !== 0) return;
  travelX = travelZ = forwardPace = sidePace = 0;
  parked = mounted;
  parked.body.rotation.set(0, yaw + PI, 0);
  mounted = null;
  third = priorView;
  parked.x = x;
  parked.z = z;
  parked.y = ground(x, z);
  parked.body.position.set(x, parked.y, z);
  canter(parked.body, 0, 0);
  terrainStance(parked.body, 0.66, 0.23, 1);
  for (let side of [1, -1]) {
    let u = x + side * cos(yaw),
      v = z - side * sin(yaw);
    if (ground(u, v) > 0.1) {
      x = u;
      z = v;
      y = ground(u, v);
      break;
    }
  }
  vy = 0;
}
function rideFrame(dt) {
  if (parked) {
    parked.body.visible = hypot(x - parked.x, z - parked.z) < 100;
    if (parked.down) wildlifeState(parked, dt);
    else if (parked.startled > t) graze(parked, dt);
    else if (parked.flinch) {
      parked.body.rotation.z = 0;
      parked.flinch = 0;
      terrainStance(parked.body, 0.66, 0.23, dt);
    }
  }
  if (!mounted) return;
  const speed = hypot(travelX, travelZ);
  const pivot = abs(+!!keys.KeyA - !!keys.KeyD) * (1 - min(1, speed / 3));
  const gallop = smooth(min(1, max(0, (speed - 6) / 9)));
  const airborne = vy !== 0;
  const follow = 1 - Math.exp(-dt * 10);
  rideWeight = mix(rideWeight, min(1, speed * 0.17 + 0.28 * pivot), follow);
  if (!airborne)
    gait +=
      dt *
      min(13, speed * (1.6 - 0.81 * gallop) + 4 * pivot) *
      (horseSpeed < 0 ? -1 : 1);
  horseTuck = mix(horseTuck, airborne ? 1 : 0, follow);
  const bounce = mix(abs(sin(gait)), 0.5 - 0.5 * cos(gait), gallop);
  horseSeat =
    (0.048 + 0.073 * gallop) * rideWeight * bounce * (1 - horseTuck) -
    landingDip * 0.48;
  const m = mounted.body;
  m.visible = true;
  m.rotation.set(-saddlePitch, yaw + PI, -saddleLean, "YXZ");
  m.position.set(x, y, z);
  canter(m, gait, rideWeight);
  m.children[0].position.y = horseSeat;
  m.children[0].rotation.x = 0.036 * rideWeight * cos(gait) * (1 - horseTuck);
  m.children[1].rotation.z += saddleLean * 0.8;
  for (let i = 0; i < 4; i++) {
    const leg = m.children[2 + i],
      front = i % 2,
      side = i < 2 ? -1 : 1;
    const phase = gait + (front ? 0 : PI) + side * 0.37;
    const reach = 1 - side * saddleLean;
    leg.rotation.x = mix(
      mix(leg.rotation.x, 0.71 * sin(phase), gallop) * reach,
      front ? -0.86 : 0.58,
      horseTuck,
    );
    const knee = leg.children[0];
    knee.rotation.x = mix(
      mix(knee.rotation.x, max(0, cos(phase)) * 1.07, gallop),
      front ? 1.36 : 0.73,
      horseTuck,
    );
  }
  if (!airborne) terrainStance(m, 0.66, 0.23, 1);
}
let horseSpeed = 0,
  saddlePitch = 0,
  saddleLean = 0,
  horseTuck = 0,
  horseSeat = 0;
function horseDrive(forward, turn, dt) {
  const airborne = vy !== 0;
  const quick = min(1, abs(horseSpeed) / 17);
  const bend = -turn * (2.35 - quick * 1.12) * (airborne ? 0.16 : 1);
  yaw += dt * bend;
  const slope =
    (ground(x - sin(yaw), z - cos(yaw)) - ground(x + sin(yaw), z + cos(yaw))) *
    0.5;
  const targetPitch = airborne ? vy * 0.046 : Math.atan(slope);
  saddlePitch = mix(
    saddlePitch,
    max(-0.49, min(0.49, targetPitch)),
    1 - Math.exp(-dt * 8),
  );
  saddleLean = mix(saddleLean, bend * quick * 0.21, 1 - Math.exp(-dt * 6));
  if (!airborne) {
    const effort = max(0, slope * forward) * 1.6 + abs(slope) * 0.34;
    const top = forward < 0 ? 3.2 : keys.ShiftLeft && energy >= 12 ? 17 : 7.6;
    const desired = (forward * top * (1 - 0.26 * abs(turn))) / (1 + effort);
    const step = dt * (abs(desired) < abs(horseSpeed) ? 13 : 8.6);
    horseSpeed += max(-step, min(step, desired - horseSpeed));
  }
  return horseSpeed;
}
