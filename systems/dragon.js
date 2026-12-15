// One persistent sky encounter. The rider shares the glider's collision solver.
const wyrm = { riding: false, next: 28, phase: 0, legs: [], wings: [], tail: [] };
function hatchDragon() {
  const root = new T.Group(),
    jade = 0x185252,
    bronze = 0xd69448,
    scale = 0x29716b;
  round(0, 0, 0, 0.65, 0.6, 1.56, jade, 14);
  round(0, -0.17, -0.23, 0.56, 0.47, 1.28, 0xad814e, 12);
  for (let j = 0; j < 6; j++) {
    const z = -0.87 - j * 0.25,
      h = 0.16 + j * 0.12,
      r = 0.41 - j * 0.032;
    round(0, h, z, r, r, 0.46, scale, 10);
    ring(0, h + r * 0.8, z, 0.093, 0.23, 0.005, bronze, 7, 1, 0, 0.16);
  }
  round(0, 0.84, -2.43, 0.37, 0.31, 0.52, jade, 12);
  round(0, 0.77, -2.83, 0.288, 0.171, 0.39, scale, 10);
  for (const s of [-1, 1]) {
    ring(
      s * 0.225,
      0.97,
      -2.33,
      0.115,
      0.35,
      0.01,
      0xffdd97,
      8,
      1,
      s * 0.14,
      0.49,
    );
    round(s * 0.31, 0.91, -2.615, 0.066, 0.059, 0.084, 0xffcc44);
    root.add(mesh());
    for (const z of [-0.68, 0.74]) {
      round(s * 0.39, -0.32, z, 0.233, 0.31, 0.44, scale);
      ring(s * 0.42, -0.75, z + 0.4, 0.078, 0.42, 0.154, jade, 8, 1, 0, -0.44);
      for (let i = -1; i <= 1; i++)
        ring(
          s * 0.42 + i * 0.067,
          -0.89,
          z + 0.57,
          0.004,
          0.18,
          0.043,
          bronze,
          6,
          1,
          0,
          -0.14,
        );
      const leg=part(root,s*.39,-.32,z);
      leg.geometry.translate(-s*.39,.32,-z);
      wyrm.legs.push({leg,offset:s*z>0?0:PI});
    }
  }
  round(0, 0.49, 0, 0.51, 0.15, 0.46, 0x773620);
  // Overlapping gilded scales and a raised saddle rim.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const z = -1.05 + i * 0.27;
      round(
        s * (0.55 - 0.12 * z * z),
        0.17,
        z,
        0.105,
        0.17,
        0.23,
        i % 2 ? 0x327067 : 0x367f75,
        7,
      );
      ring(
        s * 0.38,
        0.41,
        z,
        0.074,
        0.14,
        0.006,
        bronze,
        6,
        1,
        s * 0.047,
        0.12,
      );
    }
    ring(
      s * 0.22,
      0.91,
      -2.61,
      0.043,
      0.15,
      0.025,
      bronze,
      6,
      1,
      s * 0.17,
      0.23,
    );
    round(s * 0.21, 0.827, -3, 0.044, 0.03, 0.067, 0x1d2121);
  }
  round(0, 0.57, 0.32, 0.41, 0.19, 0.09, 0x6a3726);
  root.add(mesh());
  for (const s of [-1, 1]) {
    const wrist = [s * 1.63, 0.37, -0.92],
      edge = [
        [0, 0, -0.47],
        [s * 3.13, 0.19, -1.23],
        [s * 4.32, 0.08, -0.22],
        [s * 3.3, 0, 0.39],
        [s * 2.83, -0.06, 1.12],
        [s * 1.94, 0.04, 1],
        [s * 1.54, 0.02, 1.61],
        [s * 0.89, 0.06, 1.39],
        [0, 0, 1.18],
      ];
    for (let i = 1; i < edge.length; i++) {
      tri(wrist, edge[i - 1], edge[i], i % 2 ? 0xa64a31 : 0x81342f);
      if (i % 2 === 0 || i === 1) {
        const [a, b, c] = edge[i];
        tri(wrist, [wrist[0], 0.46, -0.79], [a, b + 0.05, c], bronze);
      }
    }
    tri([0, 0, -0.47], wrist, [0, 0.17, -0.34], jade);
    const wingPart = part(root, s * 0.36, 0.19, -0.24);
    wyrm.wings.push(wingPart);
  }
  let joint = root;
  for (let i = 0; i < 7; i++) {
    const r = 0.33 - i * 0.042;
    round(0, 0, 0.2, r, r, 0.392, jade);
    ring(0, r * 0.78, 0.21, r * 0.46, r + 0.035, 0, bronze, 6, 1, 0, 0.15);
    joint = part(joint, 0, 0, i ? 0.405 : 1.04);
    wyrm.tail.push(joint);
  }
  scene.add(root);
  wyrm.model = root;
}
function dragonNear() {
  return (
    (glide ||
      (wyrm.grounded &&
        !mounted &&
        !swim &&
        !falling &&
        !climb &&
        !sailing &&
        !shelter)) &&
    !ascend &&
    wyrm.model?.visible &&
    wyrm.model.position.distanceTo(hero.position) < 5.4
  );
}
function rideDragon() {
  if (wyrm.riding) {
    wyrm.riding = false;
    wyrm.until = t + 20;
    return;
  }
  if (!dragonNear()) return;
  if (wyrm.grounded) {
    x = wyrm.model.position.x;
    z = wyrm.model.position.z;
    y = ground(x, z) + 0.95;
    yaw = wyrm.model.rotation.y;
    pitch = 0.12;
    wyrm.grounded = false;
    launch();
  }
  wyrm.riding = true;
  airspeed = max(12, airspeed);
  rollAngle = 0;
  soundscape?.event(145, 48, 0.25, 1.2, 0, 0, true);
}
function dragonFrame(dt) {
  if (!active) return;
  if (
    wyrm.riding &&
    !glide &&
    !swim &&
    !falling &&
    ground(x, z) > 0.1 &&
    abs(y - ground(x, z)) < 0.24
  ) {
    wyrm.grounded = true;
    wyrm.model.position.set(x, y + 0.9, z);
    wyrm.model.rotation.set(0, yaw, 0, "YXZ");
    wyrm.until = t + 120;
    wyrm.walking=true;wyrm.moving=false;travelX=travelZ=0;
    soundscape?.event(146, 41, 0.26, 0.45, 0, 0, true);
  }
  if (!glide || ascend) wyrm.riding = false;
  if (
    wyrm.grounded &&
    t > wyrm.until &&
    wyrm.model.position.distanceTo(hero.position) > 28
  ) {
    wyrm.grounded = false;
    wyrm.model.visible = false;
    wyrm.next = t + 180;
  }
  if (!wyrm.model?.visible) {
    if (t < wyrm.next || ascend || swim) return;
    if (!wyrm.model) hatchDragon();
    wyrm.model.visible = true;
    wyrm.model.position.y = 0;
    wyrm.cx = x - 25 * sin(yaw);
    wyrm.cz = z - 25 * cos(yaw);
    wyrm.angle = yaw;
    wyrm.until = t + 54;
  }
  const m = wyrm.model;
  wyrm.phase += dt * (wyrm.riding ? 3.7 + max(0, vertical) * 0.19 : 3.4);
  const beat = sin(wyrm.phase);
  const stroke = floor((wyrm.phase - PI * 0.5) / tau);
  if (wyrm.riding && stroke !== wyrm.stroke) {
    soundscape?.event(550, 85, 0.43, 0.69, 0, -0.43, true);
    soundscape?.event(460, 64, 0.37, 0.77, 0.053, 0.43, true);
    soundscape?.event(105, 40, 0.11, 0.44, 0.08);
  }
  wyrm.stroke = stroke;
  wyrm.fold = mix(wyrm.fold || 0, wyrm.grounded ? 1 : 0, 1 - Math.exp(-dt * 5));
  wyrm.wings.forEach((w, i) => {
    w.rotation.order = "YXZ";
    w.rotation.y = (i ? -1 : 1) * 1.24 * wyrm.fold;
  });
  wyrm.wings.forEach(
    (w, i) =>
      (w.rotation.z = (i ? 1 : -1) * mix(0.18 + 0.58 * beat, 0.35, wyrm.fold)),
  );
  wyrm.tail.forEach((j, i) => {
    j.rotation.y = 0.118 * sin(t * 2.3 - i * 0.53);
    j.rotation.x = 0.055 * cos(t * 2 - i * 0.6);
  });
  for(const {leg,offset} of wyrm.legs){
    const moving=wyrm.walking&&wyrm.moving;
    const phase=(wyrm.stride||0)+offset;
    leg.rotation.x=moving?.38*sin(phase):0;
    leg.position.y=-.32+(moving?.15*max(0,cos(phase)):0);
  }
  if(wyrm.walking){
    m.position.set(x,y+.9,z);m.rotation.set(0,yaw,0,"YXZ");
    hero.position.set(x,y+.74+.04*abs(sin(wyrm.stride||0)),z);
    hero.rotation.copy(m.rotation);wing.visible=false;
    for(const i of [0,2]){
      limbs[i].rotation.set(.86,0,i?.64:-.64);limbs[i].children[0].rotation.x=-1.24;
    }
  }
  if (wyrm.grounded) {
    m.position.y =
      ground(m.position.x, m.position.z) + 0.9 + 0.023 * sin(t * 2.6);
    return;
  }
  if (wyrm.riding) {
    m.position.set(x, y + 0.04 + 0.085 * beat, z);
    m.rotation.set(pitch * 0.64, yaw, bank * 0.72, "YXZ");
    wing.visible = false;
    hero.rotation.copy(m.rotation);
    hero.position.copy(m.position);
    hero.position.y -= 0.19;
    for (const i of [0, 2]) {
      const s = i ? 1 : -1;
      limbs[i].rotation.set(0.86, 0, s * 0.64);
      limbs[i].children[0].rotation.x = -1.24;
      limbs[i + 1].rotation.set(1.09, 0, s * 0.14);
    }
    wyrm.cx = x - 22 * cos(yaw);
    wyrm.cz = z + 22 * sin(yaw);
    wyrm.angle = yaw;
    wyrm.until = t + 20;
  } else {
    if (t > wyrm.until || ascend) {
      m.visible = false;
      wyrm.next = t + 140 + Math.random() * 200;
      return;
    }
    const a = (wyrm.angle += dt * 0.32),
      u = wyrm.cx + 22 * cos(a),
      v = wyrm.cz - 22 * sin(a);
    const h = max(ground(u, v) + 13, 29 + 6 * sin(a * 2));
    m.position.set(
      u,
      max(
        ground(u, v) + 6,
        m.position.y === 0 ? h : mix(m.position.y, h, 1 - Math.exp(-dt * 1.3)),
      ),
      v,
    );
    m.rotation.set(0.11 * cos(a * 2), a, 0.31, "YXZ");
  }
}
