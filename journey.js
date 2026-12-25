// Character pieces use the same material as the landscape and pack into one mesh per joint.
function outfit(style, player = false) {
  const wool = [0x243b51, 0x366257, 0x653a4a, 0x614d8a, 0x8e452c][style],
    trim = 0xe1b36a,
    skin = complexions[style],
    hair = [0x432722, 0x291e1e, 0x733d25, 0x21161c, 0x50342b][style],
    hide = 0x533023;
  // Taper waist and flare the coat at the hips.
  ring(0, 0.68, 0, 0.273, 0.28, 0.185, wool, 12, 0.73);
  ring(0, 0.96, 0, 0.185, 0.35, 0.269, wool, 12, 0.73);
  ring(0, 1.31, 0, 0.269, 0.09, 0.124, wool, 12, 0.73);
  ring(0, 0.68, 0, 0.277, 0.033, 0.269, trim, 12, 0.74);
  ring(0, 0.924, 0, 0.206, 0.078, 0.2, hide, 12, 0.81);
  box(0, 0.934, -0.164, 0.097, 0.058, 0.018, trim);
  ring(0, 1.345, 0, 0.085, 0.18, 0.074, skin, 10);
  portrait(style, skin, hair);
  // Raised collar, double-breasted clasps and a gusseted belt pouch.
  ring(0, 1.338, 0, 0.204, 0.082, 0.143, style % 2 ? hide : wool, 16, 0.91);
  ring(0, 1.394, 0, 0.154, 0.008, 0.152, trim, 16, 0.91);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++)
      round(
        side * 0.061,
        1.04 + 0.069 * i,
        -0.146 - i * 0.011,
        0.014,
        0.014,
        0.011,
        trim,
        7,
      );
    if (!player) ring(side * 0.302, 0.96, 0, 0.086, 0.026, 0.084, trim, 10);
  }
  box(0.187, 0.81, -0.105, 0.139, 0.151, 0.117, hide);
  box(0.187, 0.887, -0.17, 0.146, 0.069, 0.021, 0x925434);
  round(0.187, 0.895, -0.189, 0.019, 0.019, 0.012, trim);

  // Embroidered shoulder yoke, inset collar and silver throat clasp.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const radius = 0.116 - i * 0.009;
      ring(
        0.26 * s,
        1.22 + i * 0.035,
        0,
        radius,
        0.038,
        radius - 0.006,
        i === 0 ? trim : wool,
        14,
        1.22,
        -0.019 * s,
        0,
      );
    }
    ring(
      0.19 * s,
      1.315,
      -0.116,
      0.016,
      0.076,
      0.011,
      trim,
      8,
      1,
      -0.114 * s,
      0.026,
    );
  }
  ring(0, 1.395, 0, 0.148, 0.019, 0.083, wool, 18, 0.9);
  round(0, 1.335, -0.196, 0.036, 0.045, 0.02, trim, 12);
  round(0, 1.335, -0.211, 0.023, 0.032, 0.011, 0x268e8b, 12);
  if (style === 1) {
    round(0, 1.693, 0.024, 0.153, 0.102, 0.164, wool, 16);
    ring(0, 1.63, 0.024, 0.165, 0.038, 0.167, hide, 18);
    ring(0, 1.655, 0.024, 0.169, 0.007, 0.17, trim, 18);
  }
  if (!player) {
    for (const side of [-1, 1]) {
      for (let j = 0; j < 4; j++)
        round(
          side * (0.266 + j * 0.022),
          0.755,
          -0.029,
          0.014,
          0.051 - j * 0.004,
          0.021,
          skin,
          7,
        );
      ring(0.302 * side, 0.924, 0, 0.087, 0.015, 0.087, trim, 10);
      ring(0.114 * side, 0.288, 0, 0.1, 0.036, 0.1, hide, 12);
    }
    if (style === 4 || style === 2) {
      for (let j = 0; j < 3; j++)
        ring(
          0,
          1.32 + 0.031 * j,
          0,
          0.216 - 0.019 * j,
          0.038,
          0.203 - 0.019 * j,
          style === 2 ? 0x8e6040 : 0x33515a,
          14,
          0.91,
        );
      round(-0.115, 1.35, -0.163, 0.041, 0.045, 0.02, trim, 10);
    }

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
    if (style === 2 || style === 3) {
      ring(0, 0.248, 0, 0.323, 0.59, 0.228, wool, 20, 0.78);
      ring(0, 0.254, 0, 0.329, 0.024, 0.323, trim, 20, 0.78);
    }
    return;
  }
  // Folded hood, storm mantle, clasps, scabbard and an embroidered split cape.
  // Sample the embroidery continuously across a curved, pleated cloak.
  const mantleStart = pos.length;
  const mantleUV = [];
  function fold(i, j) {
    const u = i / 24,
      r = j / 9,
      a = (u - 0.5) * 2.46;
    mantleUV.push(0.004 + 0.492 * u, 0.996 - 0.492 * r, -1);
    return [
      sin(a) * (0.26 + 0.192 * r),
      1.344 - r * (0.892 + 0.054 * cos(a * 3)),
      0.038 + 0.203 * cos(a) + r * (0.205 + 0.032 * cos(i * 1.57)),
    ];
  }
  for (let i = 0; i < 24; i++)
    for (let j = 0; j < 9; j++) {
      tri(fold(i, j), fold(i, j + 1), fold(i + 1, j), 0x105766);
      tri(fold(i + 1, j), fold(i, j + 1), fold(i + 1, j + 1), 0x105766);
    }
  headPatch.mantle = { mantleStart, mantleUV };
  ring(0, 1.24, 0, 0.319, 0.153, 0.144, 0x923f29, 12, 0.83);
  ring(0, 1.24, 0, 0.321, 0.016, 0.313, trim, 12, 0.83);
  round(0, 1.351, 0.095, 0.213, 0.073, 0.186, 0xaf5233);
  // Hood gathered behind the neck, leaving the face exposed.
  for (let i = 0; i < 4; i++)
    round(
      0,
      1.26 + i * 0.041,
      0.18,
      0.256 - i * 0.022,
      0.088,
      0.153,
      0x183744 + i * 0x030605,
      12,
    );
  for (let j = 0; j < 12; j++) {
    const a = (tau * j) / 12;
    round(
      0.075 * cos(a),
      1.311 + 0.075 * sin(a),
      0.311,
      0.013,
      0.013,
      0.015,
      trim,
      6,
    );
  }
  round(0, 1.311, 0.312, 0.061, 0.061, 0.027, trim);
  round(0, 1.311, 0.338, 0.036, 0.036, 0.016, 0x1eafa8);
  for (let i = 0; i < 5; i++)
    round(-0.228, 0.88 + i * 0.073, 0.087, 0.078, 0.041, 0.09, hide);
}
function rangerLimb(side, arm) {
  const hide = 0x523025,
    trim = 0xd6ac60;
  if (arm) {
    ring(0, -0.335, 0, 0.076, 0.336, 0.092, 0x243b51, 12);
    round(0, -0.332, 0, 0.077, 0.081, 0.079, 0x243b51, 10);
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
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8;
      round(
        0.119 * cos(a),
        -0.081,
        0.119 * sin(a),
        0.012,
        0.013,
        0.012,
        trim,
        6,
      );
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
    people[style] = soften(mesh(animatedMaterial("Wayfarer")));
    people[style].userData.feminine = !!(portraitTiles[style] % 2);
    people[style].rotation.y = PI;
    people[style].scale.set(
      style % 2 ? 0.79 : 0.85,
      0.96 + 0.019 * style,
      0.89,
    );
    figures.enlist(people[style], style);
  }
  return people[style].clone();
}
let bank = 0,
  bankRate = 0,
  turnRate = 0,
  vertical = 0;
function steer(dt) {
  let turns = +!!keys.KeyA - !!keys.KeyD;
  if (!wyrm.riding && keys.ShiftLeft && turns) {
    rollAngle += turns * dt * 4.6;
    turns = 0;
  } else
    rollAngle = Math.atan2(sin(rollAngle), cos(rollAngle)) * Math.exp(-dt * 5);
  // Critically damped roll: no step in angular velocity when a key changes.
  for (let left = dt; left > 1e-5; left -= 0.009) {
    const h = min(left, 0.009);
    bankRate += ((max(-1, min(1, turns * 0.72 + mouseBank)) - bank) * 110 - bankRate * 21) * h;
    bank += bankRate * h;
  }
  mouseBank *= Math.exp(-dt * 5);
  turnRate = mix(turnRate, turns, 1 - Math.exp(-dt * 9));
  yaw += turnRate * dt * (wyrm.riding ? 1.45 : 2.26);
  let up = keys.Space,
    down = keys.KeyC || keys.ControlLeft;
  let target = keys.KeyS ? 3 : keys.ShiftLeft ? 32 : keys.KeyW ? 23 : 13;
  airspeed = mix(
    airspeed,
    target * (wyrm.riding ? 1.32 : 1) + max(0, -sin(pitch)) * 7,
    1 - Math.exp(-dt * 3.2),
  );
  let speed = airspeed;
  flight = max(0, flight - dt);
  let rate = down ? -24 : up ? 17 : flight > 0 ? 10 : sin(pitch) * speed;
  if (windLift > 0) {
    windLift = max(0, windLift - dt);
    if (down) windLift = 0;
    else rate += 24 * smooth(min(1, windLift));
  }
  vertical = mix(vertical, rate, 1 - Math.exp(-dt * (wyrm.riding ? 3 : 9)));
  speed *= cos(pitch);
  x -= sin(yaw) * speed * dt;
  z -= cos(yaw) * speed * dt;
  y = min(360, y + vertical * dt);
  const bed = ground(x, z);
  if (bed < -1.05 && y < 0.48) {
    if (down || (!up && sin(pitch) < -0.48)) {
      glide = false;
      swim = true;
      y = max(bed, -2.16);
      vy = vertical = bank = 0;
      pitch = Math.asin(sin(pitch));
    } else {
      y = 0.44 + 0.033 * sin(t * 8);
      vertical = max(0, vertical);
    }
    return;
  }
  let floorY = max(-1, bed);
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
  say("Meal eaten · " + Math.round(energy) + " HP");
}
function metabolism(dt) {
  let run =
    keys.ShiftLeft &&
    (keys.KeyW || keys.KeyA || keys.KeyD || keys.KeyS) &&
    !swim &&
    !glide &&
    !sailing;
  if (t > safeAfter) energy = min(100, energy + dt * (run ? 1 : 4));
  document.getElementById("healthLabel").textContent =
    Math.ceil(energy) + " HP";
  stamina.value = energy;
  ration.textContent = "Food " + bag.Provisions;
}
const resilience = {
  Wayfarer: 4,
  Stag: 3,
  Wolf: 3,
  Tiger: 5, Bear: 8, "Snow tiger": 6, Lion: 6, Tapir: 5, Gazelle: 2, Monkey: 1, Macaw: 1, Crocodile: 8,
  Gull: 1,
  "Reef fish": 1,
};
const remains = new Map();
function wound(o, damage) {
  if (!o || o.gone || o.down) return;
  if(o.name==="Wayfarer"){company.alarm(o,o.home||o.pub);o.recoilUntil=t+.32;o.pushAngle=Math.atan2(o.x-x,o.z-z);}
  const tie = ties.get(o.id);
  if (tie) {
    tie.trust = -2;
    tie.pledge = tie.partner = false;
  }
  const total =
    resilience[o.name] ??
    (raptors.includes(o.name)
      ? 1
      : pelagic.includes(o.name)
        ? 9
        : o.name === "Horse"
          ? 6
          : 3);
  o.hp = (o.hp ?? total) - damage;
  if (o.name === "Wayfarer" && typeof banner !== "undefined") banner.wronged(o, o.hp <= 0);
  if (o.hp > 0) {
    if (["Wayfarer", "Tiger", "Wolf","Bear","Snow tiger","Lion","Crocodile"].includes(o.name)) o.hostile = t + 12;
    else o.flee = t + 2.7;
    o.escape = Math.atan2(o.x - x, o.z - z);
    say(o.name + " · " + o.hp + " / " + total + " health");
    return;
  }
  if (tie) {
    tie.lost = true;
    if (followed === tie) followed = null;
  }
  o.down = true;
  if (typeof squad !== "undefined") squad.lost(o);
  kingdoms.death(o);civic.death(o);
  if (figures.loaded) {
    if (figures.bodies.has(o.body)) { combat.fall(o); foley.play("scream", { at: o.body.position, gain: 0.5, rate: o.body.userData.feminine ? 1.25 : 0.85 }); }
    else ragdoll.collapse(o);
  }
  if (!o.body.userData.sea && (!figures.loaded || o.name !== "Horse")) o.body.material = figures.loaded && o.pose ? o.coat : mat;
  found.add(o.name);
  let p = o.body.position;
  remains.set(o.id, { x: p.x, y: p.y, z: p.z, at: t });
  say(o.name + " · Approach and press E to gather");
}
function wildlifeState(o, dt) {
  let record = remains.get(o.id);
  if (record) {
    o.down = true;
    if (o.body.userData.sea) { sealife.frame(o, dt); return true; }
    if (!o.body.userData.sea && (!figures.loaded || o.name !== "Horse")) o.body.material = figures.loaded && o.pose ? o.coat : mat;
    const limp = o.body.userData.limp;
    if (limp) {
      // The joints carry the body now. Gather from where it came to rest.
      o.body.position.set(record.x, record.y, record.z);
      o.body.rotation.x = o.body.rotation.z = 0;
      o.x = limp.p[0].x; o.z = limp.p[0].z; o.y = limp.p[0].y - 0.12;
      return true;
    }
    if (figures.loaded && !figures.bodies.has(o.body) && ragdoll.settleBeast(o, dt)) return true;
    let age = t - record.at;
    o.x = record.x;
    o.z = record.z;
    let floorY =
      record.y < -0.3 ? ground(o.x, o.z) : max(-0.12, ground(o.x, o.z));
    o.y = max(floorY, record.y - age * age * 6);
    const person = figures.bodies.has(o.body), lie = min(1, age * 2.35);
    o.body.position.set(o.x, o.y + (person ? 0.14 : 0.12) * lie, o.z);
    if (person) o.body.rotation.x = -lie * PI / 2 * 0.98;
    else o.body.rotation.z = (lie * PI) / 2;
    return true;
  }
  if (o.flee > t && o.pose) { gaits.flee(o, dt); o.ox = o.x; o.oz = o.z; return true; }
  if (o.flee > t) {
    let dx = sin(o.escape) * dt * 3.1,
      dz = cos(o.escape) * dt * 3.1;
    if (
      ground(o.x + dx, o.z + dz) < 0.32 ||
      (o.name !== "Wayfarer" && (!groundTravel.clear(o,o.x+dx,o.z+dz,groundTravel.profile(o.name))||!animalPass(o.name,o.x+dx,o.z+dz,o.x,o.z))) ||
      obstructed(o.x + dx, o.z + dz, o.y + 0.5)
    )
      o.escape += PI * 0.65;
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

function forearm(side) {
  const hide = 0x523025,
    trim = 0xd6ac60;
  ring(0, -0.52, 0, 0.059, 0.19, 0.075, 0x243b51, 12);
  ring(0, -0.586, 0, 0.069, 0.221, 0.08, hide, 9);
  for (let y of [-0.57, -0.415]) ring(0, y, 0, 0.081, 0.021, 0.081, trim, 9);
  round(0, -0.624, -0.018, 0.054, 0.072, 0.064, hide, 12);
  ring(0, -0.599, 0, 0.068, 0.024, 0.075, trim, 12);
  for (let i = 0; i < 4; i++) {
    const v = -0.064 + i * 0.028;
    round(0.019 * side, -0.676, v, 0.033, 0.046, 0.017, 0x985e3c, 8);
    round(-0.008 * side, -0.694, v, 0.034, 0.023, 0.016, hide, 8);
  }
  round(-0.046 * side, -0.636, -0.068, 0.027, 0.049, 0.028, 0xa36c49, 9);
  for (let i = 0; i < 3; i++)
    ring(0, -0.55 + i * 0.042, 0, 0.082, 0.011, 0.078, 0x996543, 12);
}
