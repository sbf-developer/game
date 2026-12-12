// Character pieces use the same material as the landscape and pack into one mesh per joint.
function outfit(style, player = false) {
  const wool = [0x243b51, 0x366257, 0x653a4a, 0x614d8a, 0x8e452c][style],
    trim = 0xe1b36a,
    skin = [0xc8825b, 0x945433, 0xeab387, 0x754437, 0xb9714d][style],
    hair = [0x432722, 0x291e1e, 0x733d25, 0x241e20, 0xc0ad8e][style],
    hide = 0x533023;
  // Taper waist and flare the coat at the hips.
  ring(0, 0.68, 0, 0.273, 0.28, 0.185, wool, 12, 0.73);
  ring(0, 0.96, 0, 0.185, 0.35, 0.269, wool, 12, 0.73);
  ring(0, 1.31, 0, 0.269, 0.09, 0.124, wool, 12, 0.73);
  ring(0, 0.68, 0, 0.277, 0.033, 0.269, trim, 12, 0.74);
  ring(0, 0.924, 0, 0.206, 0.078, 0.2, hide, 12, 0.81);
  box(0, 0.934, -0.164, 0.097, 0.058, 0.018, trim);
  ring(0, 1.345, 0, 0.091, 0.18, 0.082, skin, 10);
  round(0, 1.599, -0.02, 0.148, 0.198, 0.157, skin, 12);
  round(0, 1.685, 0.018, 0.167, 0.147, 0.175, hair, 12);
  for (let s of [-1, 1]) {
    round(0.055 * s, 1.6, -0.161, 0.031, 0.015, 0.013, 0xffeee0, 8);
    round(0.058 * s, 1.603, -0.176, 0.006, 0.006, 0.004, 0xfff5dc, 5);
    round(0.078 * s, 1.553, -0.129, 0.042, 0.026, 0.018, skin, 8);
    round(0.151 * s, 1.583, 0, 0.025, 0.048, 0.03, skin);
    round(0.056 * s, 1.601, -0.165, 0.019, 0.012, 0.011, 0x251d1b, 6);
    box(0.056 * s, 1.632, -0.16, 0.053, 0.012, 0.012, hair);
    round(0.151 * s, 1.62, 0.038, 0.029, 0.103, 0.071, hair);
    ring(
      0.19 * s,
      0.79,
      -0.077,
      0.025,
      0.53,
      0.025,
      hide,
      6,
      1,
      -0.38 * s,
      -0.067,
    );
  }
  oval(0, 1.554, -0.177, 0.023, 0.039, 0.024, skin);
  box(0, 1.508, -0.159, 0.062, 0.007, 0.012, 0x87432d);
  if (style === 4 || style === 1)
    round(0, 1.456, -0.068, 0.122, 0.116, 0.111, hair);
  if (style === 2 || style === 3)
    round(0, 1.493, 0.126, 0.159, 0.217, 0.092, hair);
  if (style === 3 || style === 1) {
    ring(0, 1.734, 0, 0.29, 0.052, 0.164, wool, 12);
    ring(0, 1.783, 0, 0.17, 0.131, 0.126, wool, 12);
    ring(0, 1.784, 0, 0.178, 0.028, 0.164, trim, 12);
  }
  if (!player) {
    for (let s of [-1, 1]) {
      ring(s * 0.114, 0.07, 0, 0.071, 0.74, 0.094, 0x39313a);
      round(s * 0.114, 0.078, -0.041, 0.079, 0.077, 0.139, hide);
      ring(s * 0.302, 0.848, 0, 0.066, 0.466, 0.086, wool, 8, 1, -0.031 * s, 0);
      round(s * 0.301, 0.813, 0, 0.069, 0.095, 0.073, skin);
    }
    for (let s of [-1, 1]) {
      ring(0.294 * s, 0.879, 0, 0.077, 0.113, 0.091, hide, 8);
      ring(0.114 * s, 0.052, 0, 0.086, 0.284, 0.096, hide, 8);
      round(0.256 * s, 1.294, 0, 0.102, 0.094, 0.123, wool);
    }
    return;
  }
  // Folded hood, storm mantle, clasps, scabbard and an embroidered split cape.
  const cape = 0x106063;
  for (let j = 0; j < 12; j++) {
    let point = (i, r) => {
      let a = (i / 12 - 0.5) * 2.77;
      return [
        sin(a) * (0.255 + 0.205 * r),
        1.35 - r * (0.93 + 0.065 * cos(a * 3) + 0.038 * cos(i * PI)),
        0.041 + 0.205 * cos(a) + r * (0.217 + 0.035 * cos(i * PI)),
      ];
    };
    for (let [a, b, color] of [
      [0, 0.94, j % 2 ? cape : 0x155455],
      [0.94, 0.97, trim],
      [0.97, 1, cape],
    ]) {
      let p = point(j, a),
        q = point(j + 1, a),
        u = point(j, b),
        v = point(j + 1, b);
      tri(p, q, u, color);
      tri(q, u, v, color);
    }
  }
  for (let side of [-1, 1]) {
    for (let l of [0, 0.084, 0.168]) {
      tri(
        [0, 1.179 - l, 0.469],
        [side * (0.124 - l * 0.25), 1.05 - l, 0.469],
        [0, 1.106 - l, 0.469],
        trim,
      );
    }
  }
  ring(0, 1.24, 0, 0.362, 0.165, 0.191, 0x923f29, 12, 0.83);
  ring(0, 1.24, 0, 0.365, 0.023, 0.341, trim, 12, 0.83);
  round(0, 1.384, 0.088, 0.224, 0.098, 0.199, 0xaf5233);
  round(0, 1.686, 0.066, 0.191, 0.179, 0.182, 0x183744, 12);
  ring(0, 1.404, 0.095, 0.203, 0.258, 0.19, 0x183744, 12, 0.81);
  ring(0, 1.65, 0.084, 0.198, 0.155, 0.066, 0x203c50, 12, 0.9, 0, 0.136);
  round(0, 1.792, 0.221, 0.062, 0.047, 0.061, 0x183744);
  ring(0, 1.617, 0.097, 0.205, 0.026, 0.199, 0x73432a, 12, 0.86);
  ring(0, 1.41, 0.095, 0.209, 0.029, 0.208, trim, 12, 0.83);
  round(0, 1.311, 0.312, 0.061, 0.061, 0.027, trim);
  round(0, 1.311, 0.338, 0.036, 0.036, 0.016, 0x1eafa8);
  for (let i = 0; i < 5; i++)
    round(-0.228, 0.88 + i * 0.073, 0.087, 0.078, 0.041, 0.09, hide);
}
function rangerLimb(side, arm) {
  const hide = 0x523025,
    trim = 0xd6ac60;
  if (arm) {
    ring(0, -0.52, 0, 0.059, 0.521, 0.092, 0x243b51, 9);
    ring(0, -0.586, 0, 0.069, 0.221, 0.08, hide, 9);
    for (let y of [-0.57, -0.415]) ring(0, y, 0, 0.081, 0.021, 0.081, trim, 9);
    round(0, -0.619, -0.019, 0.067, 0.098, 0.076, hide);
    for (let j = 0; j < 3; j++) {
      let r = 0.128 - j * 0.009;
      ring(
        0,
        -0.112 + j * 0.052,
        0,
        r,
        0.067,
        r * 0.93,
        j === 1 ? 0x926344 : 0x704128,
        10,
      );
      ring(0, -0.112 + j * 0.052, 0, r + 0.002, 0.011, r + 0.002, trim, 10);
    }
    round(0, 0.035, 0, 0.107, 0.081, 0.108, 0x785038);
  } else {
    ring(0, -0.41, 0, 0.082, 0.41, 0.098, 0x302937, 9);
    round(0, -0.38, 0, 0.084, 0.093, 0.083, 0x302937);
  }
}
function boot() {
  const hide = 0x523025;
  ring(0, -0.738, 0, 0.068, 0.36, 0.081, 0x302937, 9);
  ring(0, -0.772, 0, 0.071, 0.386, 0.088, hide, 10);
  for (let y of [-0.704, -0.449])
    ring(0, y, 0, 0.094, 0.035, 0.092, 0x855333, 9);
  round(0, -0.763, -0.036, 0.084, 0.072, 0.149, hide);
  box(0, -0.833, -0.045, 0.154, 0.034, 0.227, 0x2d2325);
}
const people = [];
function villager(style) {
  if (!people[style]) {
    outfit(style);
    people[style] = mesh(animatedMaterial("Wayfarer"));
    people[style].rotation.y = PI;
  }
  return people[style].clone();
}
let bank = 0,
  vertical = 0;
function steer(dt) {
  let turns = +!!keys.KeyA - !!keys.KeyD;
  if (keys.ShiftLeft && turns) {
    rollAngle += turns * dt * 4.6;
    turns = 0;
  } else
    rollAngle = Math.atan2(sin(rollAngle), cos(rollAngle)) * Math.exp(-dt * 5);
  bank = mix(bank, turns * 0.68, dt * 5);
  yaw += turns * dt * 2.26;
  let up = keys.Space,
    down = keys.KeyC || keys.ControlLeft;
  let speed = keys.KeyS ? 5 : keys.ShiftLeft ? 24 : keys.KeyW ? 18 : 12;
  flight = max(0, flight - dt);
  let rate = down ? -17 : up ? 15 : flight > 0 ? 10 : sin(pitch) * 14;
  vertical = mix(vertical, rate, min(1, dt * 6));
  speed *= cos(pitch);
  x -= sin(yaw) * speed * dt;
  z -= cos(yaw) * speed * dt;
  y = min(360, y + vertical * dt);
  let floorY = max(-1, ground(x, z));
  if (y <= floorY) {
    if (flight > 0 && !down) y = floorY + 0.03;
    else {
      pitch = Math.asin(sin(pitch));
      glide = false;
      y = floorY;
      vertical = 0;
      bank = 0;
    }
  }
}
// Soft cloud banks that can be crossed, with no external textures.
const mist = new T.Group();
scene.add(mist);
const veil = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: { opacity: { value: 1 } },
  vertexShader:
    "varying vec2 q;void main(){q=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader:
    "varying vec2 q;uniform float opacity;void main(){float v=1.-smoothstep(.03,.5,length(q)*(.93+.12*sin(23.*q.x+q.y*7.)+.08*cos(31.*q.y)));gl_FragColor=vec4(mix(vec3(.74,.82,.9),vec3(1.,.98,.93),q.y+.5),v*v*opacity);}",
});
const cloudPlane = new T.PlaneGeometry(1, 1);
for (let i = 0; i < 96; i++) {
  let m = new T.Mesh(cloudPlane, veil);
  m.scale.set(48 + hash(i, 8) * 36, 20 + hash(i, 7) * 22, 1);
  mist.add(m);
}
function cloudsNear() {
  mist.visible = y > 21;
  if (!mist.visible) return;
  let density = 0;
  veil.uniforms.opacity.value =
    min(1, (y - 21) * 0.05) * (0.09 + 0.45 * sunLevel.value);
  mist.children.forEach((m, i) => {
    let u = hash(i, 1) * 200,
      v = hash(i, 2) * 200,
      w = 48 + hash(i, 3) * 43;
    u += Math.round((x - u) / 200) * 200;
    v += Math.round((z - v) / 200) * 200;
    m.position.set(u, w, v);
    m.quaternion.copy(cam.quaternion);
    density = max(density, 1 - hypot((u - x) / 24, (w - y) / 10, (v - z) / 18));
  });
  scene.fog.density += density * 0.006;
}
let energy = 100;
function eat() {
  if (!bag.Provisions)
    return say("No food · Gather berries or collect provisions");
  if (energy > 99) return say("Already full");
  bag.Provisions--;
  energy = min(100, energy + 42);
  journal();
  say("Meal eaten · " + Math.round(energy) + "% energy");
}
function metabolism(dt) {
  let run =
    keys.ShiftLeft &&
    (keys.KeyW || keys.KeyA || keys.KeyD || keys.KeyS) &&
    !swim &&
    !glide &&
    !sailing;
  energy = max(0, energy - dt * (run ? 1.08 : 0.026));
  stamina.value = energy;
  ration.textContent =
    "Food " + bag.Provisions + " · Z" + (energy < 12 ? " · Eat to sprint" : "");
}
const resilience = { Stag: 3, Wolf: 3, Tiger: 5, Gull: 1, "Reef fish": 1 };
const remains = new Map();
function wound(o, damage) {
  if (!o || o.gone || o.down) return;
  o.hp = (o.hp ?? resilience[o.name]) - damage;
  if (o.hp > 0) {
    o.flee = t + 2.7;
    o.escape = Math.atan2(o.x - x, o.z - z);
    say(o.name + " · " + o.hp + " / " + resilience[o.name] + " health");
    return;
  }
  o.down = true;
  o.body.material = mat;
  found.add(o.name);
  let p = o.body.position;
  remains.set(o.id, { x: p.x, y: p.y, z: p.z, at: t });
  say(o.name + " · Approach and press E to gather");
}
function wildlifeState(o, dt) {
  let record = remains.get(o.id);
  if (record) {
    o.down = true;
    o.body.material = mat;
    let age = t - record.at;
    o.x = record.x;
    o.z = record.z;
    let floorY = max(-0.12, ground(o.x, o.z));
    o.y = max(floorY, record.y - age * age * 6);
    o.body.position.set(o.x, o.y + 0.12, o.z);
    o.body.rotation.z = (min(1, age * 2.35) * PI) / 2;
    return true;
  }
  if (o.flee > t) {
    let dx = sin(o.escape) * dt * 3.1,
      dz = cos(o.escape) * dt * 3.1;
    if (ground(o.x + dx, o.z + dz) < 0.32) o.escape += PI * 0.65;
    else {
      o.x += dx;
      o.z += dz;
    }
    o.y = ground(o.x, o.z);
    o.body.rotation.y = o.escape;
    o.body.position.set(o.x, o.y + 0.055 * abs(sin(t * 11)), o.z);
    o.ox = o.x - 2 * sin(t * 0.21 + o.phase);
    o.oz = o.z - 2 * cos(t * 0.21 + o.phase);
    return true;
  }
  return false;
}
