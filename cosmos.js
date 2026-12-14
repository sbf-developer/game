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
// Keep the ranger's skin, embroidered mantle and joint geometry across realms.
astro.scale.copy(hero.scale);
const orbitTorso = hero.children[0].clone();
const suitArms = [limbs[1].clone(), limbs[3].clone()];
astro.add(orbitTorso, limbs[0].clone(), limbs[2].clone(), ...suitArms);
const astralKit = new T.Group();
orbitTorso.add(astralKit);
const starBrass = 0xe6b763,
  nightSteel = 0x20364a;
round(0, 1.52, -0.151, 0.154, 0.139, 0.108, nightSteel, 14);
for (const s of [-1, 1]) {
  round(s * 0.074, 1.588, -0.21, 0.084, 0.057, 0.044, starBrass, 12);
  round(s * 0.074, 1.59, -0.222, 0.068, 0.043, 0.041, 0x39ccd1, 12);
  for (let i = 0; i < 3; i++)
    box(s * 0.054, 1.49 - i * 0.027, -0.25, 0.069, 0.009, 0.012, starBrass);
  const a = s * 0.224;
  ring(a, 0.74, 0.312, 0.127, 0.53, 0.105, nightSteel, 12);
  for (let i = 0; i < 4; i++)
    ring(a, 0.74 + 0.16 * i, 0.312, 0.136, 0.038, 0.129, starBrass, 12);
  round(a, 1.275, 0.312, 0.105, 0.147, 0.105, starBrass, 12);
  ring(a, 0.68, 0.312, 0.121, 0.09, 0.082, 0x35d5e0, 12);
  for (let i = 0; i < 4; i++) {
    const u = a + s * 0.079 * i;
    tri(
      [a, 1.23 - i * 0.08, 0.31],
      [u + s * 0.29, 1.55 - i * 0.116, 0.32],
      [u + s * 0.09, 1.06 - i * 0.065, 0.29],
      i % 2 ? 0x259c9d : starBrass,
    );
  }
}
round(0, 1.079, 0.383, 0.172, 0.182, 0.061, starBrass, 10);
round(0, 1.079, 0.421, 0.123, 0.135, 0.06, 0x30bec8, 10);
part(astralKit, 0, 0, 0);
let thrustBlend = 0,
  spaceLean = 0;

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
  flare.position.set(s * 0.224, 0.7, 0.312);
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
// Render the distant dust lane behind the stars without a texture download.
const dustLane = new T.Mesh(
  new T.SphereGeometry(8800, 32, 20),
  new T.ShaderMaterial({
    depthWrite: false,
    side: T.BackSide,
    uniforms: { grain: { value: grain } },
    vertexShader:
      "varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:
      field +
      `
 varying vec3 dir;
 void main(){
 vec3 d=normalize(dir);
 vec2 p=vec2(d.x+.67*d.z,d.y-.37*d.x+.21*d.z)*5.;
 float mist=fb(p*2.2);
 float glow=exp(-abs(p.y+.75*mist-.36)*1.42);
 vec3 dust=mix(vec3(.051,.29,.45),vec3(.39,.17,.48),mist);
 gl_FragColor=vec4(vec3(.009,.019,.064)+dust*glow*mist*fb(6.*p)*1.62,1.);
 }`,
  }),
);
dustLane.renderOrder = -10;
cosmos.add(dustLane);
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
      "varying vec3 v;varying vec3 norm,eyeRay;void main(){eyeRay=-(modelViewMatrix*vec4(position,1.)).xyz;v=position;norm=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:
      field +
      `
 uniform vec3 shade;uniform float kind,clock; varying vec3 v,norm,eyeRay;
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
 float rim=pow(1.-clamp(dot(N,normalize(eyeRay)),0.,1.),3.);
 float day=smoothstep(-.35,.78,dot(d,normalize(vec3(-.72,.42,.59))));
 c*=.14+.93*day;
 if(kind==8.||kind==1.)c+=vec3(.28,.62,.97)*rim*(.36+day);
 if(kind==8.){
 float cloud=fb(p*11.+clock*.02);
 c=mix(c,vec3(.84,.9,.98)*(.2+.8*day),smoothstep(.55,.73,cloud)*.48);
 c=mix(c,vec3(.27,.58,.86),rim*.54);
 c+=vec3(1.,.59,.18)*smoothstep(.82,.99,n(p*63.))*(1.-day)*smoothstep(.58,.65,fb(p*.47)+.18*fb(p*2.));
 }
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
function spaceKey(k) {
  if (k === "Escape") return pause();
  if (k === "KeyZ") return eat();
  if (tower) {
    if (k === "KeyE") towerAction();
    return;
  }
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
let velocityKM = 0,
  throttle = 0;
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
    throttle = d.length() ? mix(throttle, 1, 1 - Math.exp(-dt * 8)) : 0;
    velocityKM = d.length()
      ? throttle *
        min(120000000, max(12, closest * (keys.ShiftLeft ? 1.85 : 0.22)))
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
  astralKit.visible = flying || realm === "space" || realm === "surface";
  clothSpeed.value = mix(
    clothSpeed.value,
    flying ? 0.78 : 0.12,
    1 - Math.exp(-dt * 5),
  );
  for (let m of gear) if (m?.parent === astro) m.visible = false;
  awayEquipment();
  const moving = flying || keys.KeyW || keys.KeyS || keys.KeyD || keys.KeyA;
  astro.children[1].rotation.x = flying ? 0.27 : moving ? 0.44 * sin(t * 9) : 0;
  astro.children[2].rotation.x = flying ? 0.12 : -astro.children[1].rotation.x;
  for (let i = 0; i < 2; i++) {
    const arm = suitArms[i],
      side = i ? 1 : -1;
    arm.children[0].rotation.x = flying ? 0.36 : 0.52;
    astro.children[1 + i].children[0].rotation.x = flying ? -0.55 : 0.0;
    arm.rotation.z =
      side *
      (0.14 + (flying ? 0.28 + 0.35 * thrustBlend : 0) + 0.025 * sin(t * 3));
    arm.rotation.x = flying
      ? -0.22 - 0.37 * thrustBlend
      : -astro.children[1 + i].rotation.x * 0.82;
  }
  for (let m of jets) {
    m.visible = flying;
    m.scale.y = 0.22 + thrustBlend * 0.88 + 0.115 * sin(32 * t);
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
// Local drifting crystals form a second depth layer in front of the remote sky.
const skyIce = new T.InstancedMesh(
  new T.IcosahedronGeometry(1, 0),
  new T.MeshPhongMaterial({ color: 0x7094ae, flatShading: true }),
  96,
);
const icePivot = new T.Object3D(),
  iceOffset = new Vec(),
  icePrevious = new Vec();
skyIce.frustumCulled = false;
cosmos.add(skyIce);
function orbitalDepth(dt) {
  const shift = pilot.clone().sub(icePrevious);
  icePrevious.copy(pilot);
  iceOffset.addScaledVector(shift.normalize(), dt * thrustBlend * 26);
  for (let i = 0; i < skyIce.count; i++) {
    const wrap = (v) => v - 132 * floor((v + 66) / 132);
    const p = icePivot.position;
    p.set(
      wrap(hash(i, 71) * 132 - iceOffset.x),
      wrap(hash(i, 19) * 132 - iceOffset.y),
      wrap(hash(i, 31) * 132 - iceOffset.z),
    );
    const edge = max(abs(p.x), abs(p.y), abs(p.z));
    const r =
      (0.018 + 0.25 * hash(i, 8) ** 4) *
      min(1, (66 - edge) * 0.15, max(0, (p.length() - 6) / 5));
    icePivot.scale.set(r, r * 0.61, r * 1.52);
    icePivot.rotation.set(i + t * 0.24, i * 0.27, t * 0.11);
    icePivot.updateMatrix();
    skyIce.setMatrixAt(i, icePivot.matrix);
  }
  skyIce.instanceMatrix.needsUpdate = true;
}
function spaceFrame(dt) {
  if (realm !== "city" || tower) belt.hidden = true;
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
  lens.rotation.set(pitch, yaw, ascend ? bank * 0.35 : 0, "YXZ");
  if (ascend) lens.quaternion.premultiply(passage.frame);
  const response = 1 - Math.exp(-dt * 5.5);
  thrustBlend = mix(thrustBlend, velocityKM || ascend ? 1 : 0, response);
  spaceLean = mix(spaceLean, (+!!keys.KeyA - !!keys.KeyD) * 0.42, response);
  astro.position
    .set(
      -1.32 + spaceLean * 0.28,
      -1.66 + 0.043 * sin(t * 2.15),
      -4.4 - 0.37 * thrustBlend,
    )
    .applyQuaternion(lens.quaternion);
  astro.quaternion.copy(lens.quaternion);
  astro.rotateZ(spaceLean);
  astro.rotateX(-0.17 - 0.62 * thrustBlend);
  astronaut(dt, true);
  orbitalDepth(dt);
  for (let b of bodies) {
    let direction = b.at.clone().sub(pilot),
      distance = direction.length();
    // Compress depth only for rendering. Preserve each apparent angular radius.
    // Keep the near limb behind the chase rig, preserving angular size.
    let range = orbitalRange(distance, b.r);
    b.m.position.copy(direction.normalize()).multiplyScalar(range);
    b.m.scale.setScalar((range * b.r) / distance);
    b.m.visible = distance / b.r < 4500;
    if (b.id === 9 || b.type === "portal") {
      b.m.lookAt(lens.position);
      b.m.rotateZ(t * 0.34);
    } else b.m.rotation.y = t * (b.id === 8 ? 0.0007 : 0.012);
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
          : "";
  nav.textContent = "";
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
  if (ascend) flightHUD();
  renderer.render(cosmos, lens);
}

function orbitalRange(distance, radius) {
  const gap = Math.max(0.001, 1 - radius / distance);
  return Math.max(90 + 240 * Math.log10(1 + distance / radius), 10 / gap);
}
