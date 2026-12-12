// Initial conditions at J2000. JPL approximate elements, table 1.
// Columns: semimajor axis (AU), eccentricity, inclination, mean longitude,
// longitude of perihelion and ascending node (degrees).
const AU = 149597870.7,
  deg = PI / 180,
  Vec = T.Vector3;
const initialVelocity = new Map();
function heliocentric(a, e, i, l, p, n) {
  let mean = (l - p) * deg,
    E = mean;
  for (let j = 0; j < 7; j++) E -= (E - e * sin(E) - mean) / (1 - e * cos(E));
  let v = new Vec(a * (cos(E) - e), 0, a * Math.sqrt(1 - e * e) * sin(E));
  const rotate = (vector) =>
    vector
      .applyAxisAngle(new Vec(0, 1, 0), (n - p) * deg)
      .applyAxisAngle(new Vec(1, 0, 0), -i * deg)
      .applyAxisAngle(new Vec(0, 1, 0), -n * deg)
      .multiplyScalar(AU);
  const position = rotate(v);
  // Differentiate the ellipse using Kepler’s equation dE/dt = n/(1-e cos E).
  const rate = Math.sqrt(132712440018 / (a * AU) ** 3) / (1 - e * cos(E));
  initialVelocity.set(
    position,
    rotate(
      new Vec(-a * sin(E), 0, a * Math.sqrt(1 - e * e) * cos(E)),
    ).multiplyScalar(rate),
  );
  return position;
}
const earthPos = heliocentric(
  1.00000261,
  0.01671123,
  -0.00001531,
  100.46457,
  102.93768,
  0,
);
const bodies = [
  [
    "Moon",
    1737,
    0xb8b7b4,
    earthPos
      .clone()
      .add(new Vec(-0.76, 0.09, -0.64).normalize().multiplyScalar(384400)),
  ],
  [
    "Mars",
    3390,
    0xbf5735,
    heliocentric(1.52371, 0.093394, 1.84969, -4.55343, -23.94363, 49.55954),
  ],
  [
    "Mercury",
    2440,
    0x948b82,
    heliocentric(0.387099, 0.205636, 7.00498, 252.25032, 77.4578, 48.33077),
  ],
  [
    "Venus",
    6052,
    0xe5bc77,
    heliocentric(0.723336, 0.006777, 3.394676, 181.9791, 131.60247, 76.67984),
  ],
  [
    "Jupiter",
    69911,
    0xd4ae90,
    heliocentric(5.202887, 0.048386, 1.304397, 34.39644, 14.72848, 100.47391),
  ],
  [
    "Saturn",
    58232,
    0xd9bf90,
    heliocentric(9.536676, 0.053862, 2.48599, 49.95424, 92.59888, 113.66242),
  ],
  [
    "Uranus",
    25362,
    0x86dadd,
    heliocentric(19.18916, 0.047257, 0.77264, 313.2381, 170.95428, 74.01693),
  ],
  [
    "Neptune",
    24622,
    0x426dcf,
    heliocentric(30.06992, 0.00859, 1.77004, -55.12003, 44.96476, 131.78423),
  ],
  ["Earth", 6371, 0x357aca, earthPos],
  [
    "Lumen Gate",
    1200,
    0x63ffe1,
    earthPos.clone().add(new Vec(870000, 310000, -1100000)),
  ],
  ["Sun", 696340, 0xffcf78, new Vec()],
].map(([name, r, color, at], id) => ({ name, r, color, at, id }));
let realm = "home",
  destination = 0,
  cruise = false,
  spaceView = true,
  landing = -1;
const cosmos = new T.Scene(),
  lens = new T.PerspectiveCamera(64, 1, 0.05, 16000);
const pilot = new Vec(),
  groundPilot = new Vec(),
  homeLook = {};
const astro = new T.Group(),
  jets = [];
const ivorySuit = 0xd6e0e5,
  carbon = 0x202c42;
round(0, 1.58, 0, 0.248, 0.273, 0.245, ivorySuit, 14);
round(0, 1.58, -0.114, 0.219, 0.184, 0.198, 0x202f4a, 16);
ring(0, 1.296, 0, 0.224, 0.066, 0.217, 0xe98849, 12);
ring(0, 0.761, 0, 0.236, 0.53, 0.296, ivorySuit, 12, 0.78);
box(0, 0.784, 0.231, 0.46, 0.526, 0.206, carbon);
box(0, 0.873, 0.35, 0.321, 0.341, 0.07, 0xa2b4c6);
box(0, 1.09, 0.393, 0.25, 0.041, 0.016, 0x6efbff);
for (let s of [-1, 1]) {
  ring(s * 0.224, 0.72, 0.242, 0.085, 0.561, 0.087, ivorySuit);
  ring(s * 0.224, 0.705, 0.242, 0.095, 0.102, 0.087, carbon);
  ring(
    0.302 * s,
    0.776,
    0,
    0.099,
    0.46,
    0.112,
    ivorySuit,
    9,
    1,
    0.018 * s,
    0.02,
  );
  round(0.319 * s, 1.231, 0, 0.126, 0.112, 0.129, 0xe88e44);
  round(0.311 * s, 0.736, 0, 0.096, 0.116, 0.094, carbon);
}
part(astro, 0, 0, 0);
for (let s of [-1, 1]) {
  ring(0, -0.685, 0, 0.102, 0.716, 0.12, ivorySuit, 10);
  ring(0, -0.465, 0, 0.119, 0.122, 0.114, carbon);
  round(0, -0.704, -0.025, 0.112, 0.104, 0.172, carbon);
  part(astro, s * 0.134, 0.79, 0);
}
for (let s of [-1, 1]) {
  ring(0, -0.56, 0, 0, 0.56, 0.07, 0x6cffff);
  let flare = mesh(
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.83,
    }),
  );
  astro.add(flare);
  flare.position.set(s * 0.224, 0.7, 0.242);
  jets.push(flare);
}
function starfield() {
  const g = new T.BufferGeometry(),
    pts = [],
    rgb = [];
  for (let j = 0; j < 4700; j++) {
    let a = hash(j, 3) * tau,
      b = hash(j, 4) * 2 - 1,
      w = Math.sqrt(1 - b * b),
      k = hash(j, 42) ** 4 * 0.93 + 0.09;
    pts.push(8200 * w * cos(a), 8200 * b, 8200 * w * sin(a));
    rgb.push(k * 0.82, k * 0.89, k);
  }
  g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  return new T.Points(
    g,
    new T.PointsMaterial({
      vertexColors: true,
      sizeAttenuation: false,
      size: 1.55,
      fog: false,
    }),
  );
}
cosmos.background = new T.Color(0x020513);
cosmos.add(starfield(), new T.HemisphereLight(0xfffaff, 0x738fc4, 1.4));
const sideLight = new T.DirectionalLight(0xffecc8, 2.3);
sideLight.position.set(-4, 3, 2);
cosmos.add(sideLight);
const globe = new T.SphereGeometry(1, 64, 40);
function planetMaterial(b) {
  return new T.ShaderMaterial({
    uniforms: {
      grain: { value: grain },
      shade: { value: new T.Color(b.color) },
      kind: { value: b.id },
      clock: time,
    },
    vertexShader:
      "varying vec3 v;varying vec3 norm;void main(){v=position;norm=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:
      field +
      `
 uniform vec3 shade;uniform float kind,clock; varying vec3 v,norm;
 void main(){
 vec3 d=normalize(v),N=normalize(norm);
 vec2 p=vec2(atan(d.x,d.z),asin(d.y))*13.;
 float grainy=fb(p)+.21*fb(6.*p);
 vec3 c=pow(shade,vec3(.4545))*(.49+.78*grainy);
 if(kind==8.){
 float coast=fb(p*.47)+.18*fb(p*2.);
 c=mix(vec3(.045,.23,.47),mix(vec3(.16,.42,.29),vec3(.73,.59,.32),smoothstep(.6,.81,coast)),smoothstep(.58,.61,coast));
 c=mix(c,vec3(.94,.97,1.),smoothstep(.53,.73,fb(p*vec2(1.,2.)+clock*.012))*.86+smoothstep(.91,1.,abs(d.y))*.62);
 }else if(kind>=4.&&kind<=7.||kind==3.){
 float bands=fb(vec2(.15,d.y*39.+grainy*1.04))+.12*sin(144.*d.y+grainy*5.);
 c=pow(shade,vec3(.4545))*(.63+.62*bands);
 if(kind==4.)c=mix(c,vec3(.76,.38,.23),1.-smoothstep(.6,1.,length((d.xy-vec2(.26,-.24))*vec2(5.,11.))));
 }else if(kind==1.)c=mix(c,vec3(.98,.89,.82),smoothstep(.92,.995,abs(d.y)));
 else if(kind==0.||kind==2.)c*=.6+.62*fb(p*.38);
 float rim=pow(1.-clamp(N.z,0.,1.),3.);
 float day=smoothstep(-.19,.9,dot(N,normalize(vec3(-.72,.42,.59))));
 c*=.14+.93*day;
 if(kind==8.||kind==1.)c+=vec3(.28,.62,.97)*rim*(.36+day);
 if(kind==10.)c=vec3(1.,.61+.56*grainy,.18+.59*grainy);
 gl_FragColor=vec4(c,1.);` +
      "}",
  });
}
function gateway() {
  const gate = new T.Group();
  for (let j = 0; j < 5; j++) {
    let m = new T.Mesh(
      new T.TorusGeometry(
        1 + j * 0.042,
        j === 0 ? 0.033 : 0.009,
        8,
        90,
        j ? 5.5 : tau,
      ),
      new T.MeshBasicMaterial({ color: j % 2 ? 0xa9fff4 : 0x45cadf }),
    );
    m.rotation.z = j * 1.32;
    gate.add(m);
  }
  gate.add(
    new T.Mesh(
      new T.CircleGeometry(1, 70),
      new T.ShaderMaterial({
        side: T.DoubleSide,
        transparent: true,
        uniforms: { clock: time },
        vertexShader:
          "varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader:
          "uniform float clock;varying vec2 p;void main(){float r=length(p);float a=atan(p.y,p.x);float glow=pow(r,3.)*(.65+.35*sin(21.*r+5.*a-clock*3.));gl_FragColor=vec4(mix(vec3(.12,.06,.36),vec3(.24,1.,.91),glow),.55+.45*r);}",
      }),
    ),
  );
  return gate;
}
for (let b of bodies) {
  b.m = b.id === 9 ? gateway() : new T.Mesh(globe, planetMaterial(b));
  if (b.id === 5) {
    for (let [a, z] of [
      [1.29, 1.58],
      [1.61, 1.94],
      [2, 2.2],
    ]) {
      let band = new T.Mesh(
        new T.RingGeometry(a, z, 96),
        new T.MeshBasicMaterial({
          color: 0xf9dfb8,
          transparent: true,
          opacity: a === 2 ? 0.37 : 0.76,
          side: T.DoubleSide,
        }),
      );
      band.rotation.set(1.22, 0.32, -0.24);
      b.m.add(band);
    }
  }
  cosmos.add(b.m);
}
const localSky = new T.Scene();
function selectWorld(i) {
  destination = i;
  cruise = false;
  faceCourse();
}
function faceCourse() {
  let d = bodies[destination].at.clone().sub(pilot).normalize();
  yaw = Math.atan2(-d.x, -d.z);
  pitch = Math.asin(d.y);
}
function leaveEarth() {
  if (!glide || y < 145) return say("Glide above 145 m to reach orbit");
  Object.assign(homeLook, { yaw, pitch, third });
  pilot.copy(earthPos).add(new Vec(0, 3500, 13700));
  realm = "space";
  spaceView = true;
  cosmos.add(astro);
  keys = {};
  guide.hidden = book.hidden = true;
  supply.hidden = true;
  tether = 8;
  rollAngle = 0;
  selectWorld(8);
  say("Look around · Aim at a name and hold Shift + W");
}
function returnEarth() {
  beacon.hidden = true;
  realm = "home";
  keys = {};
  yaw = homeLook.yaw;
  pitch = -0.29;
  third = homeLook.third;
  glide = true;
  vertical = -5;
  flight = 0;
  bank = 0;
  supply.hidden = false;
  say("Evermere · C to descend");
}
function spaceKey(k) {
  if (k === "Escape") return pause();
  if (k === "KeyZ") return eat();
  if (k === "KeyV") spaceView = !spaceView;
  if (/^Digit[1-9]$/.test(k) && owned[Number(k.slice(-1)) - 1]) {
    tool = Number(k.slice(-1)) - 1;
    say(tools[tool]);
    return;
  }
  if (realm !== "space") {
    if (k === "KeyO") orbitAgain();
    if (k === "KeyE" && realm === "city") cityTalk();
    if (k === "KeyE" && realm === "syntax") editLab();
    return;
  }

  if (k === "KeyF" && (cruise || aimCourse() > 0.994)) {
    cruise = !cruise;
    if (cruise) faceCourse();
  }
  if (k === "KeyE") {
    if (aimCourse() > 0.88) attemptLanding();
    else say("Face the destination to enter");
  }
}
function approachRadius(b) {
  return b.r * (b.id === 9 ? 4 : 3.26);
}
function attemptLanding() {
  let b = bodies[destination];
  if (pilot.distanceTo(b.at) > approachRadius(b) * 1.32)
    return say("Aim and hold Shift + W to approach");
  cruise = false;
  tether = b.id;
  if (b.id === 8) return beginDescent();
  if (b.id >= 4 && b.id <= 7) return say("Giant planet · Orbit only");
  if (b.id === 9) return enterCity();
  if (b.type === "portal") return enterSyntax();
  if (b.type) return boardCraft(b);
  visitSurface(b);
}
function orbitAgain() {
  if (realm === "syntax") spaceView = homeLook.beforeLab;
  realm = "space";
  cosmos.add(astro);
  cruise = false;
  keys = {};
  if (landing >= 0) destination = landing;
  faceCourse();
}
let velocityKM = 0;
function advanceSpace(dt) {
  let b = bodies[destination],
    delta = b.at.clone().sub(pilot),
    dist = delta.length(),
    gap = dist - approachRadius(b);
  let closest = Infinity;
  for (let body of bodies)
    closest = min(closest, pilot.distanceTo(body.at) - body.r);
  if (cruise) tether = b.id;
  else if (Object.values(keys).some(Boolean) && !ascend)
    tether = pilot.distanceTo(b.at) < approachRadius(b) * 2 ? b.id : 8;
  if (cruise) {
    faceCourse();
    // Logarithmic acceleration, then slow the final approach to orbital scale.
    let speed = min(
        180000000,
        max(b.type && b.type !== "portal" ? 1 : 1100, gap * 1.27),
      ),
      step = min(max(0, gap), dt * speed);
    pilot.addScaledVector(delta.normalize(), step);
    velocityKM = speed;
    if (gap - step < min(1, b.r * 0.1)) {
      cruise = false;
      velocityKM = 0;
      say(b.name + " · Arrival");
    }
  } else {
    if (
      keys.ShiftLeft &&
      keys.KeyW &&
      dist < approachRadius(b) * 1.02 &&
      aimCourse() > 0.998
    ) {
      velocityKM = 0;
      return;
    }
    let d = new Vec(
      +!!keys.KeyD - !!keys.KeyA,
      0,
      +!!keys.KeyS - !!keys.KeyW,
    ).applyEuler(new T.Euler(pitch, yaw, 0, "YXZ"));
    d.y += +!!keys.Space - !!keys.KeyC;
    velocityKM = d.length()
      ? min(120000000, max(12, closest * (keys.ShiftLeft ? 1.85 : 0.22)))
      : 0;
    pilot.addScaledVector(d.normalize(), velocityKM * dt);
  }
  for (let body of bodies) {
    let offset = pilot.clone().sub(body.at),
      r = offset.length();
    if (r < body.r * 1.1)
      pilot.copy(body.at).addScaledVector(offset.normalize(), body.r * 1.1);
  }
}
function astronaut(dt, flying) {
  astro.visible = spaceView;
  for (let m of gear) if (m?.parent === astro) m.visible = false;
  awayEquipment();
  const moving = flying || keys.KeyW || keys.KeyS || keys.KeyD || keys.KeyA;
  astro.children[1].rotation.x = flying ? 0.27 : moving ? 0.44 * sin(t * 9) : 0;
  astro.children[2].rotation.x = flying ? 0.12 : -astro.children[1].rotation.x;
  for (let m of jets) {
    m.visible = flying;
    m.scale.y = 0.74 + 0.25 * sin(32 * t);
  }
}
function fmtKM(k) {
  return Math.round(k).toLocaleString("en-US") + " km";
}
// Render the cruise trails as a single camera-relative draw call.
const trailPoints = new T.BufferAttribute(new Float32Array(144 * 6), 3);
const trails = new T.LineSegments(
  new T.BufferGeometry().setAttribute("position", trailPoints),
  new T.LineBasicMaterial({
    color: 0x96ddff,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
  }),
);
trails.frustumCulled = false;
cosmos.add(trails);
function showCruise() {
  trails.visible = cruise;
  if (!cruise) return;
  trails.quaternion.copy(lens.quaternion);
  for (let i = 0; i < 144; i++) {
    const a = hash(i, 6) * tau,
      r = 4 + hash(i, 9) * 18,
      z = -3 - ((hash(i, 2) * 52 + t * 29) % 52);
    trailPoints.setXYZ(i * 2, r * cos(a), r * sin(a), z);
    trailPoints.setXYZ(i * 2 + 1, r * cos(a), r * sin(a), z - 1.6);
  }
  trailPoints.needsUpdate = true;
}
function spaceFrame(dt) {
  belt.hidden = true;
  lens.aspect = cam.aspect;
  lens.updateProjectionMatrix();
  if (t > until) msg.textContent = "";
  beacon.hidden = true;
  if (realm !== "space") return destinationFrame(dt);
  const alignment = ascend ? 1 : aimCourse();
  if (keys.KeyS || keys.KeyA || keys.KeyD) cruise = false;
  if (
    !ascend &&
    alignment > 0.998 &&
    keys.KeyW &&
    keys.ShiftLeft &&
    pilot.distanceTo(bodies[destination].at) >
      approachRadius(bodies[destination]) * 1.02
  )
    cruise = true;
  if (!ascend) advanceSpace(dt);
  coast(dt);
  lens.position.set(0, 0, 0);
  lens.rotation.set(pitch, yaw, 0, "YXZ");
  astro.position.set(-1.32, -1.66, -4.4).applyQuaternion(lens.quaternion);
  astro.quaternion.copy(lens.quaternion);
  astro.rotateX(velocityKM ? -0.66 : -0.17);
  astronaut(dt, true);
  for (let b of bodies) {
    let direction = b.at.clone().sub(pilot),
      distance = direction.length();
    // Compress depth only for rendering. Preserve each apparent angular radius.
    let range = 90 + 240 * Math.log10(1 + distance / b.r);
    b.m.position.copy(direction.normalize()).multiplyScalar(range);
    b.m.scale.setScalar((range * b.r) / distance);
    b.m.visible = distance / b.r < 4500;
    if (b.id === 9 || b.type === "portal") {
      b.m.lookAt(lens.position);
      b.m.rotateZ(t * 0.34);
    } else b.m.rotation.y = t * 0.012;
  }
  let b = bodies[destination],
    dist = pilot.distanceTo(b.at),
    ready = dist < approachRadius(b) * 1.32;
  north.textContent =
    "SOL  /  " +
    b.name +
    "   ·   " +
    fmtKM(dist) +
    "   ·   " +
    fmtKM(velocityKM) +
    "/s";
  hint.textContent = ascend
    ? "Breaking through the atmosphere"
    : cruise
      ? "Cruising · S Brake"
      : ready
        ? destination >= 4 && destination <= 7
          ? "Orbital view"
          : (b.type || destination === 9 ? "E Enter " : "E Land on ") + b.name
        : alignment > 0.998
          ? "Shift + W · Cruise to " + b.name
          : "Turn toward a marker · Shift + W to cruise";
  nav.textContent = cruise
    ? "S Brake   ·   Mouse Steer   ·   V View"
    : bearings();
  showCruise();
  lens.updateMatrixWorld();
  drawNames();
  const target = b.m.position.clone().project(lens);
  beacon.hidden =
    ready ||
    target.z > 1 ||
    target.z < -1 ||
    abs(target.x) > 0.95 ||
    abs(target.y) > 0.94;
  beacon.style.left = 50 + 50 * target.x + "%";
  beacon.style.top = 50 - 50 * target.y + "%";
  renderer.render(cosmos, lens);
}
