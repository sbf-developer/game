const surfaceCache = new Map(),
  lunarStars = starfield();
let localPlace = null;
function relief(u, v, id) {
  const blend = smooth(min(1, max(0, (hypot(u, v) - 7) / 14)));
  return mix(rawRelief(0, 0, id), rawRelief(u, v, id), blend);
}
function rawRelief(u, v, id) {
  let rolling =
    noise(u + id * 81, v, 48) * 13 +
    noise(u, v, 10) * 1.6 +
    noise(u, v, 3) * 0.25;
  if (id === 1)
    return (
      rolling + 11 * smooth(min(1, max(0, (noise(u - 41, v, 57) - 0.41) * 12)))
    );
  if (id === 3) return rolling + noise(u + 5, v, 91) * 18;
  let a = Math.round(u / 34),
    b = Math.round(v / 34);
  let r =
    hypot(u - 34 * a - hash(a, b) * 6, v - 34 * b - hash(b, a) * 6) /
    (4 + hash(a + 11, b) * 8);
  return (
    rolling * 0.63 +
    Math.exp(-((r - 1) ** 2) * 42) * 1.35 -
    2.85 * max(0, 1 - r * r)
  );
}
function surfaceTiles(force = false) {
  let a = floor(groundPilot.x / 36),
    b = floor(groundPilot.z / 36);
  let pending = [];
  for (let [key, m] of surfaceCache)
    if (abs(m.userData.a - a) > 3 || abs(m.userData.b - b) > 3) {
      localSky.remove(m);
      m.geometry.dispose();
      surfaceCache.delete(key);
    }
  for (let i = a - 3; i <= a + 3; i++)
    for (let j = b - 3; j <= b + 3; j++)
      if (!surfaceCache.has(i + "," + j)) pending.push([i, j]);
  pending.sort((u, v) => hypot(u[0] - a, u[1] - b) - hypot(v[0] - a, v[1] - b));
  for (let [i, j] of pending.slice(0, force ? 49 : 3)) {
    let shade = [0x868686, 0xb05d39, 0x776b64, 0xa67636][landing];
    let point = (u, v) => [u, relief(u, v, landing), v];
    for (let u = i * 36; u < (i + 1) * 36; u += 2)
      for (let v = j * 36; v < (j + 1) * 36; v += 2) {
        let color = shade + floor(noise(u, v, 7) * 26) * 0x010101;
        let A = point(u, v),
          B = point(u, v + 2),
          C = point(u + 2, v),
          D = point(u + 2, v + 2);
        tri(A, B, C, color);
        tri(B, D, C, color);
      }
    for (let k = 0; k < 32; k++) {
      let u = i * 36 + hash(i + k, j) * 36,
        v = j * 36 + hash(j - k, i) * 36;
      if (hypot(u, v) < 7) continue;
      let r = 0.17 + hash(k, j) * 0.74;
      round(
        u,
        relief(u, v, landing) - 0.05,
        v,
        r,
        r * 0.75,
        r * 0.8,
        shade - 0x211c16,
        6,
      );
    }
    let m = mesh(landscape);
    windWeights(m, []);
    m.userData = { a: i, b: j };
    localSky.add(m);
    surfaceCache.set(i + "," + j, m);
  }
}
function visitSurface(b) {
  for (let m of surfaceCache.values()) {
    localSky.remove(m);
    m.geometry.dispose();
  }
  surfaceCache.clear();
  localSky.clear();
  landing = b.id;
  realm = "surface";
  localPlace = localSky;
  keys = {};
  pitch = -0.19;
  yaw = 0;
  groundPilot.set(0, relief(0, 0, landing), 0);
  const bg = [0x02030a, 0xe7a172, 0x070817, 0xe6b55f][landing];
  localSky.background = new T.Color(bg);
  localSky.fog = new T.Fog(bg, 34, 104);
  let key = new T.DirectionalLight(0xffefd7, 2.4);
  key.position.set(-11, 6, 4);
  localSky.add(astro, key, new T.HemisphereLight(0xfaf3ea, 0x8e899b, 1.26));
  if (landing === 0 || landing === 2) localSky.add(lunarStars);
  surfaceTiles(true);
}
const eden = new T.Scene(),
  skyline = [],
  cars = [],
  citizens = [],
  groves = [];
let cityReady = false;
const glass = new T.ShaderMaterial({
  side: T.DoubleSide,
  vertexShader: `varying vec3 p;varying vec3 n;void main(){p=(modelMatrix*vec4(position,1.)).xyz;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader: `varying vec3 p; varying vec3 n;
 void main(){
 vec3 N=normalize(n),eye=normalize(p-cameraPosition),r=reflect(eye,N);
 vec2 grid=vec2((p.x+p.z)*.73,p.y*.335);
 vec2 f=fract(grid);
 float light=fract(sin(dot(floor(grid),vec2(12.9898,78.233)))*43758.5453);
 float tower=fract(sin(floor(r.x*12.+r.z*19.))*131.87);
 float sky=smoothstep(.04,.44,r.y+.065*tower);
 vec3 c=mix(vec3(.047,.16,.22),vec3(.47,.78,.85),sky);
 c+=vec3(.09,.1,.11)*sin(r.z*13.+r.x*9.+.8);
 c+=vec3(.22,.23,.21)*pow(max(0.,dot(r,normalize(vec3(.46,.79,-.54)))),22.);
 c+=vec3(.58,.42,.18)*step(.935,light)*.75;
 if(f.x<.037||f.y<.041)c*=.46;
 if(f.y>.94)c=mix(c,vec3(.6,.81,.82),.43);
 gl_FragColor=vec4(mix(c,vec3(.79,.91,.94),smoothstep(60.,118.,distance(p,cameraPosition))),1.);
 }`,
});
function worldPiece(target, material = mat) {
  let m = mesh(material);
  target.add(m);
  return m;
}
function futureCitizen(i) {
  let uniform = [0xebeff1, 0x3a5164, 0x294351, 0xdee5c1][i % 4],
    skin = [0xac6646, 0xe2a271, 0x774632][i % 3];
  for (let s of [-1, 1]) {
    ring(s * 0.114, 0.048, 0, 0.066, 0.79, 0.101, 0x273342);
    round(s * 0.114, 0.067, -0.047, 0.082, 0.068, 0.142, 0xfcf7ed);
    ring(s * 0.29, 0.812, 0, 0.064, 0.49, 0.091, uniform, 8, 1, -0.03 * s, 0);
    round(s * 0.29, 0.766, 0, 0.057, 0.086, 0.061, skin);
    ring(s * 0.29, 0.872, 0, 0.071, 0.047, 0.07, 0x42d6e0);
  }
  ring(0, 0.731, 0, 0.241, 0.598, 0.279, uniform, 10, 0.64);
  ring(0, 1.31, 0, 0.286, 0.09, 0.122, 0x253c52, 10, 0.69);
  ring(0, 1.35, 0, 0.086, 0.14, 0.074, skin, 10);
  portrait(i % 5, skin, i % 2 ? 0x332427 : 0x9f7953);
  if (i % 3 === 0) {
    round(0, 1.568, -0.092, 0.15, 0.043, 0.074, 0x203648, 10);
    box(0, 1.572, -0.17, 0.145, 0.007, 0.012, 0x6ffbff);
  }
  ring(0, 0.92, 0, 0.262, 0.064, 0.264, 0x294351, 10, 0.65);
  box(0.14, 1.18, -0.16, 0.093, 0.037, 0.021, 0x54f6ee);
  return soften(worldPiece(eden, animatedMaterial("Wayfarer")));
}
function greenTower(u, v, r, h, id) {
  let n = id % 3 === 0 ? 18 : 8;
  let white = 0xe6eeee,
    ledge = 0xc9dcd4;
  const shell = [];
  skyline.push({ u, v, r, h, shell });
  for (let i = 0; i < 3; i++) {
    let bottom = [0, 0.4, 0.73][i] * h,
      top = [0.4, 0.73, 1][i] * h,
      base = r * (1 - i * 0.104);
    ring(u, bottom, v, base, top - bottom, base * 0.943, 0xffffff, n);
  }
  shell.push(worldPiece(eden, glass));
  for (let i = 0; i < 3; i++) {
    let a = [0, 0.4, 0.73][i] * h,
      b = [0.4, 0.73, 1][i] * h,
      base = r * (1 - i * 0.104);
    for (let j = 0; j < n; j++) {
      let ang = (tau * (j + 0.5)) / n;
      let x1 = base * cos(ang),
        z1 = base * sin(ang);
      ring(
        u + x1,
        a,
        v + z1,
        0.18,
        b - a,
        0.16,
        white,
        5,
        1,
        -x1 * 0.057,
        -z1 * 0.057,
      );
    }
    for (let j of [a, b - 0.42]) {
      ring(u, j, v, base + 0.43, 0.5, base + 0.43, ledge, n);
      ring(u, j + 0.5, v, base + 0.43, 0.05, 0, white, n);
    }
    for (let j = 0; j < 12; j++) {
      let ang = (j * tau) / 12;
      round(
        u + base * cos(ang),
        b + 0.4,
        v + base * sin(ang),
        1.25,
        1.06,
        1.26,
        j % 2 ? 0x49845a : 0x669b4f,
        6,
      );
    }
  }
  if (id % 4 === 0) ring(u, h, v, 0.29, 10, 0.05, white);
  shell.push(worldPiece(eden));
}
function makeCity() {
  cityReady = true;
  eden.background = new T.Color(0xc5e7ee);
  eden.fog = new T.Fog(0xc5e7ee, 60, 115);
  const key = new T.DirectionalLight(0xffefd1, 2.35);
  key.position.set(-40, 62, -17);
  eden.add(key, new T.HemisphereLight(0xedfeff, 0xa1adba, 1.73));
  let dome = new T.Mesh(
    new T.SphereGeometry(640, 28, 18),
    sky.material.clone(),
  );
  dome.material.uniforms.lightness.value = 1;
  dome.material.uniforms.solar.value.set(-0.42, 0.51, -1);
  eden.add(dome);
  eden.userData.dome = dome;
  for (let i = -5; i <= 5; i++)
    for (let j = -5; j <= 5; j++) {
      if (!i || !j || i * i + j * j > 33) continue;
      let u = i * 24,
        v = j * 24,
        h = 26 + hash(i, j) * 86,
        r = 6 + hash(j, i) * 3.2;
      greenTower(u, v, r, h, abs(i * 21 + j));
    }
  const ivory = 0xe4ebe7,
    alloy = 0x78949a;
  box(0, -0.5, 0, 380, 0.48, 380, 0xa8bec0);
  for (let i = -30; i <= 30; i++) {
    box(0, -0.027, 4 * i, 28, 0.03, 3.966, i % 2 ? 0xd4e0df : 0xd9e3e1);
    for (let s of [-1, 1]) {
      box(5.1 * s, 0.003, i * 4, 0.08, 0.008, 3.94, alloy);
      box(10.3 * s, 0.01, i * 4, 4, 0.015, 4, 0x3daeb4);
      box(8.25 * s, 0, i * 4, 0.2, 0.17, 4, ivory);
      box(12.37 * s, 0, i * 4, 0.22, 0.17, 4, ivory);
      if (i % 3 === 0) {
        ring(6.6 * s, 0.02, 4 * i, 1.22, 0.55, 1.22, ivory, 12);
        ring(6.6 * s, 0.57, 4 * i, 1.22, 0.02, 0, 0x588044, 12);
      }
    }
  }
  for (let j of [-3, -2, 2, 3]) {
    let v = j * 24;
    box(0, 17, v, 38, 1.12, 4, ivory);
    for (let s of [-1, 1]) {
      box(0, 18.16, v + s * 1.88, 38, 0.96, 0.15, 0x599ba2);
      for (let i = -11; i <= 11; i++)
        round(i * 1.53, 18.5, v + s * 2, 0.98, 0.69, 0.74, 0x549358, 6);
    }
  }
  // Twin sweeping arches above the central public garden.
  for (let v of [-25, 31]) {
    for (let j = 0; j < 44; j++) {
      let a = (j * PI) / 44,
        b = ((j + 1) * PI) / 44,
        dx = 13 * (cos(b) - cos(a)),
        dy = 22 * (sin(b) - sin(a));
      ring(13 * cos(a), 22 * sin(a), v, 0.64, dy, 0.64, ivory, 8, 1, dx, 0);
    }
  }
  worldPiece(eden);
  for (let i = -9; i <= 9; i++)
    for (let s of [-1, 1]) {
      let u = s * 6.6,
        v = i * 12;
      maple(u, 0.59, v, 4.4 + hash(i, s) * 2.1, i % 4 ? 0x449357 : 0xce7796);
      let m = worldPiece(eden);
      groves.push({ u, v, m, cuts: 0 });
    }
  for (let i = 0; i < 20; i++) {
    let c = [0xe8ecf1, 0x234356, 0xbb6043, 0x85e2d4][i % 4];
    round(0, 0, 0, 1.91, 0.37, 0.82, c, 10);
    round(-0.1, 0.251, 0, 1.18, 0.44, 0.69, 0x214655, 10);
    for (let s of [-1, 1]) box(0, -0.12, s * 0.78, 2.47, 0.064, 0.09, 0x63ffff);
    box(1.69, 0.035, 0, 0.11, 0.08, 0.87, 0xffddb5);
    for (let s of [-1, 1]) {
      box(-1.54, 0.02, s * 0.35, 0.27, 0.15, 0.41, 0xfe6445);
      round(-1.56, -0.11, s * 0.42, 0.36, 0.078, 0.164, 0x6ce9ff, 7);
      ring(-1.12, 0.06, s * 0.52, 0.056, 0.34, 0.041, c, 6, 1, -0.38, s * 0.28);
    }
    cars.push(soften(worldPiece(eden)));
  }
  for (let i = 0; i < 18; i++) citizens.push(futureCitizen(i));
  const gate = gateway();
  gate.position.set(0, 3, -47);
  gate.scale.setScalar(3);
  eden.add(gate);
  eden.userData.center = eden.children.filter(
    (m) => m.isMesh && m !== dome && !cars.includes(m) && !citizens.includes(m),
  );
}
function enterCity() {
  if (!cityReady) makeCity();
  realm = "city";
  landing = 9;
  localPlace = eden;
  eden.add(astro);
  keys = {};
  yaw = 0;
  pitch = 0.1;
  groundPilot.set(0, 0, 14);
  streamDistricts(true);
  say("Lumen · Sky gardens district");
}
function cityTalk() {
  let npc = citizens.find((m) => m.position.distanceTo(groundPilot) < 3.5);
  if (npc)
    say(
      [
        "The gate is under the northern arch.",
        "The upper gardens are above the traffic lanes.",
        "I came here from the Saffron Court.",
      ][citizens.indexOf(npc) % 3],
    );
  else if (groundPilot.distanceTo(new Vec(0, 3, -47)) < 6) orbitAgain();
  else say("Approach a resident or the north gate");
}
function cityAxe() {
  let tree = groves.find(
    (o) => !o.gone && hypot(o.u - groundPilot.x, o.v - groundPilot.z) < 3.35,
  );
  if (!tree) return say("Move closer to a planter");
  if (++tree.cuts < 3) return say("Chopping · " + tree.cuts + "/3");
  tree.gone = true;
  eden.remove(tree.m);
  bag.Timber += 3;
  say("Garden timber · +3");
}
function urbanMotion() {
  eden.userData.dome.position.copy(groundPilot);
  for (let m of eden.userData.center)
    m.visible = hypot(groundPilot.x, groundPilot.z) < 270;
  let cx = Math.round(groundPilot.x / 24) * 24,
    cz = Math.round(groundPilot.z / 24) * 24;

  const ward = 4 + zone(groundPilot.x, groundPilot.z);
  const blockade = conflict(ward);
  cars.forEach((m, i) => {
    m.visible = !blockade || i % 3 === 0;
    let s = i % 2 ? 1 : -1;
    m.position.set(
      cx + s * (((i * 41 + t * (13 + (i % 6))) % 204) - 102),
      7 + (i % 4) * 2 + sin(t + i) * 0.37,
      cz + 12 + 24 * ((i % 5) - 2),
    );
    m.rotation.y = s > 0 ? 0 : PI;
  });
  citizens.forEach((m, i) => {
    let s = i % 2 ? 1 : -1;
    m.position.set(
      (abs(cx) < 12 && abs(cz) < 100 ? 0 : cx + 12) +
        s * (1.9 + 1.6 * sin(i * 3.1 + t * 0.13)),
      0.04,
      cz + s * (((i * 13 + t * (0.81 + (i % 3) * 0.26)) % 95) - 47),
    );
    m.rotation.y = s > 0 ? PI : 0;
    m.position.y += 0.028 * abs(sin(t * 6.8 + i));
  });
}
let travelPace = 0;
function destinationFrame(dt) {
  const city = realm === "city",
    p = groundPilot;
  if (city) {
    streetDoors();
    if (tower) return lobbyFrame(dt);
  }
  let speed = (keys.ShiftLeft ? 19 : 5.7) * dt,
    f = +!!keys.KeyW - !!keys.KeyS,
    s = +!!keys.KeyD - !!keys.KeyA;
  travelPace = f || s ? mix(travelPace, 1, 1 - Math.exp(-dt * 13)) : 0;
  speed *= travelPace / max(1, hypot(f, s));
  let u = p.x + speed * (s * cos(yaw) - f * sin(yaw)),
    v = p.z - speed * (f * cos(yaw) + s * sin(yaw));
  const labWorld = realm === "syntax",
    deck = realm === "cabin",
    flat = city || labWorld || deck;
  if (city || labWorld) streamDistricts();
  if (deck) {
    u = max(-3.9, min(3.9, u));
    v = max(-7, min(10, v));
  }
  const entry = city && towerAt(u, v);
  if (
    entry &&
    p.y < 0.6 &&
    abs(u - entry.u) < 1.14 &&
    v - entry.v > 0 &&
    v < p.z
  ) {
    enterTower(entry);
    return lobbyFrame(0);
  }
  if (!city || p.y >= (towerAt(u, v)?.h || 0) - 0.01) {
    p.x = u;
    p.z = v;
  }
  if (city) urbanMotion();
  else if (!flat) surfaceTiles();
  let base = city
    ? towerAt(p.x, p.z)?.h || 0
    : flat
      ? 0
      : relief(p.x, p.z, landing);
  let rise = keys.Space ? 10 : keys.KeyC ? -14 : -2.3;
  p.y = max(base, min(deck ? 2.45 : city ? 135 : 80, p.y + dt * rise));
  astro.position.copy(p);
  astro.rotation.set(0, yaw, 0);
  astronaut(dt, p.y > base + 0.25);
  lens.rotation.set(pitch, yaw, 0, "YXZ");
  lens.position.copy(p);
  lens.position.y += 1.62;
  if (spaceView) {
    lens.translateZ(4.85);
    lens.position.y = max(
      lens.position.y + 0.27,
      flat
        ? base + 0.35
        : relief(lens.position.x, lens.position.z, landing) + 1.2,
    );
  }
  north.textContent = city
    ? administration(4 + zone(p.x, p.z)).name +
      "   ◇   " +
      ["Sky Gardens", "Amber Quays", "Violet Heights", "Fern District"][
        zone(p.x, p.z)
      ]
    : labWorld
      ? "SYNTAX   ◇   " + lessons[closestLab()?.k ?? 0](0)[0]
      : deck
        ? bodies[landing].name
        : bodies[landing].name + "   ◇   Surface expedition";
  nav.textContent = "";
  hint.textContent = city
    ? citizens.some((m) => m.position.distanceTo(p) < 3.5)
      ? "E Speak · I Trade"
      : ""
    : labWorld
      ? "E Change value"
      : deck
        ? "I Trade · O Undock"
        : "O Orbit";
  renderer.render(localPlace, lens);
}
