const T = THREE,
  { sin, cos, floor, abs, max, min, hypot, PI } = Math,
  tau = PI * 2;
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(69, 1, 0.08, 900),
  renderer = new T.WebGLRenderer({ antialias: true });
const canvas = renderer.domElement;
document.body.prepend(canvas);
scene.fog = new T.FogExp2(0xffe6c6, 0.0062);
const sun = new T.DirectionalLight(0xffebbd, 2.1);
sun.position.set(45, 55, -55);
scene.add(sun, new T.HemisphereLight(0xfffaff, 0x9392ba, 1.65));
const sky = new T.Mesh(
  new T.SphereGeometry(680, 32, 20),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);}`,
    fragmentShader: `varying vec3 v;
 void main(){vec3 d=normalize(v);float r=distance(d,normalize(vec3(.48,.295,-1.)));
 vec3 c=mix(vec3(1.,.90,.777),vec3(.195,.59,.78),smoothstep(-.02,.52,d.y));
 c+=vec3(.47,.27,.12)*exp(-4.3*r)+vec3(.7,.74,.56)*(1.-smoothstep(.043,.046,r));
 gl_FragColor=vec4(c,1.);}`,
  }),
);
scene.add(sky);
const time = { value: 0 };
const sea = new T.Mesh(
  new T.PlaneGeometry(1100, 1100),
  new T.ShaderMaterial({
    uniforms: { t: time },
    side: T.DoubleSide,
    vertexShader: `varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float t;varying vec3 p;
 void main(){vec3 d=normalize(p-cameraPosition);float l=distance(p,cameraPosition);
 float w=sin(p.z*6.+t*1.6+sin(p.x*2.+t))+sin(p.x*3.+p.z*11.-t);
 vec3 c=mix(vec3(.05,.52,.57),vec3(.32,.85,.77),clamp(-d.y+.06*w,0.,1.));
 c+=vec3(1.,.84,.56)*smoothstep(1.46,1.95,w)*(.22+exp(-10.*abs(d.x-.43)));
 gl_FragColor=vec4(mix(c,vec3(1.,.9,.78),smoothstep(35.,225.,l)),1.);}`,
  }),
);
sea.rotation.x = -PI / 2;
scene.add(sea);
function hash(x, z) {
  let h = (Math.imul(x, 374761393) + Math.imul(z, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const mix = (a, b, f) => a + (b - a) * f,
  smooth = (f) => f * f * (3 - 2 * f);
function noise(x, z, s) {
  x /= s;
  z /= s;
  let a = floor(x),
    b = floor(z),
    u = smooth(x - a),
    v = smooth(z - b);
  return mix(
    mix(hash(a, b), hash(a + 1, b), u),
    mix(hash(a, b + 1), hash(a + 1, b + 1), u),
    v,
  );
}
function height(x, z) {
  let coast =
    sin((z + 13) / 48) +
    0.48 * cos(x / 34 + z / 55) +
    0.65 * sin(x / 68) +
    noise(x, z, 24) * 0.8 -
    0.45;
  let peaks = max(0, noise(x + 92, z + 17, 86) - 0.48);
  return (
    39 *
      Math.exp(-((z + 112 + 15 * sin(x / 13)) ** 2) / 550) *
      (0.4 + noise(x, z, 16)) +
    coast * 7 +
    peaks * peaks * 240 +
    noise(x, z, 8) * 1.3 -
    0.6
  );
}
// Match the diagonal of each rendered terrain cell.
function ground(x, z) {
  let a = floor(x / 2) * 2,
    b = floor(z / 2) * 2,
    u = (x - a) / 2,
    v = (z - b) / 2;
  if (u + v > 1) {
    a += 2;
    b += 2;
    u = 1 - u;
    v = 1 - v;
    return (
      height(a, b) * (1 - u - v) + height(a - 2, b) * u + height(a, b - 2) * v
    );
  }
  return (
    height(a, b) * (1 - u - v) + height(a + 2, b) * u + height(a, b + 2) * v
  );
}
const mat = new T.MeshLambertMaterial({
  vertexColors: true,
  side: T.DoubleSide,
});
let pos = [],
  colors = [];
const tint = new T.Color();
function tri(a, b, c, col) {
  pos.push(...a, ...b, ...c);
  tint.set(col);
  for (let i = 0; i < 3; i++) colors.push(tint.r, tint.g, tint.b);
}
function mesh(material = mat) {
  let g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  pos = [];
  colors = [];
  return new T.Mesh(g, material);
}
function ring(x, y, z, r, h, s, col, n = 7, depth = 1, dx = 0, dz = 0) {
  function point(i, t) {
    let a = ((i + 0.5) * tau) / n,
      k = t ? s : r;
    return [
      x + dx * t + k * cos(a),
      y + t * h,
      z + dz * t + k * sin(a) * depth,
    ];
  }
  for (let i = 0; i < n; i++) {
    let a = point(i, 0),
      b = point(i + 1, 0),
      c = point(i, 1),
      d = point(i + 1, 1);
    if (r) tri(a, c, b, col);
    if (s) tri(c, d, b, col);
  }
}
function oval(x, y, z, r, h, d, col, n = 7) {
  ring(x, y - h, z, 0, h, r, col, n, d / r);
  ring(x, y, z, r, h, 0, col, n, d / r);
}
function box(x, y, z, w, h, d, c) {
  ring(x, y, z, w * 0.7071, h, w * 0.7071, c, 4, d / w);
  ring(x, y + h, z, w * 0.7071, 0, 0, c, 4, d / w);
}
// Distant cloud banks
for (let i = 0; i < 35; i++) {
  let a = i * 2.4,
    r = 370,
    y = 31 + 115 * hash(i, 8);
  for (let j = 0; j < 6; j++)
    oval(
      r * sin(a) + j * 12,
      y,
      r * cos(a),
      34,
      3 + hash(i, j) * 8,
      22,
      0xfff4df,
    );
}
const clouds = mesh(
  new T.MeshBasicMaterial({ vertexColors: true, fog: false }),
);
scene.add(clouds);
function pine(x, y, z, h, c) {
  ring(x, y - 0.4, z, 0.27, h * 0.8, 0.08, 0x684338);
  for (let j = 0; j < 3; j++)
    ring(
      x,
      y + h * (0.19 + j * 0.19),
      z,
      h * (0.26 - j * 0.037),
      h * 0.46,
      0,
      c + j * 0x081008,
      8,
    );
}
function maple(x, y, z, h, c) {
  ring(x, y - 0.45, z, 0.34, h * 0.78, 0.13, 0x583931);
  for (let i = 0; i < 5; i++) {
    let a = i * 2.4,
      u = sin(a) * h * 0.24,
      v = cos(a) * h * 0.24;
    ring(x, y + h * 0.32, z, 0.15, h * 0.32, 0.06, 0x664236, 5, 1, u, v);
    oval(
      x + u,
      y + h * (0.64 + i * 0.035),
      z + v,
      h * 0.32,
      h * 0.24,
      h * 0.32,
      c + i * 0x010503,
    );
  }
  oval(x, y + h * 0.91, z, h * 0.32, h * 0.25, h * 0.31, c + 0x071805);
}
function house(x, y, z) {
  box(x, y - 2, z, 4, 5, 4, 0xf5c78b);
  box(x, y + 2.8, z, 4.6, 0.24, 4.6, 0x643734);
  ring(x, y + 3, z, 3.4, 3.6, 0, 0x97433a, 4);
  box(x + 1, y + 3, z, 0.52, 2.4, 0.56, 0x695155);
  box(x, y - 0.8, z + 2.02, 1, 2.95, 0.09, 0x573339);
  for (let k of [-1, 1]) {
    box(x + k * 1.3, y + 1, z + 2.04, 0.7, 1, 0.08, 0x723e31);
    box(x + k * 1.3, y + 1.1, z + 2.1, 0.52, 0.76, 0.05, 0xffe596);
  }
}
const chunks = new Map(),
  size = 32;
function chunk(a, b) {
  let objects = [],
    seed = (hash(a, b) * 4294967296) >>> 0;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function add(name, x, z, r = 0, h = 0) {
    let y = ground(x, z);
    objects.push({
      name,
      x,
      y,
      z,
      r,
      h,
      id: a + "," + b + ":" + objects.length,
    });
  }
  let X = a * size,
    Z = b * size;
  for (let x = X; x < X + size; x += 2)
    for (let z = Z; z < Z + size; z += 2) {
      let A = [x, height(x, z), z],
        B = [x, height(x, z + 2), z + 2],
        C = [x + 2, height(x + 2, z), z],
        D = [x + 2, height(x + 2, z + 2), z + 2];
      let y = (B[1] + C[1]) / 2,
        f = noise(x + 500, z, 13) + rand() * 0.16;
      let c =
        y > 33
          ? 0xf9f4ed
          : y > 19 || abs(A[1] - D[1]) > 2
            ? 0x837d82
            : y < 0.85
              ? 0xeed298
              : f < 0.39
                ? 0x719f59
                : f < 0.65
                  ? 0x92b65a
                  : 0xb3c95e;
      tri(A, B, C, c);
      tri(B, D, C, c);
    }
  if ((a === 0 && b === -1) || rand() < 0.085) {
    for (let [u, v] of [
      [6, 17],
      [15, 9],
      [24, 18],
    ]) {
      let x = X + u,
        z = Z + v,
        y = ground(x, z);
      if (y > 1 && y < 17) {
        house(x, y, z);
        add("Hearth cottage", x, z, 2.35);
      }
    }
  }
  const full = objects.length > 0;
  for (let i = 0; i < 26; i++) {
    let x = X + rand() * 32,
      z = Z + rand() * 32,
      y = ground(x, z),
      h = 4 + rand() * 5;
    if (
      y < 0.65 ||
      hypot(x + 12, z - 10) < 4 ||
      objects.some((o) => hypot(o.x - x, o.z - z) < o.r + 2)
    )
      continue;
    let f = noise(x + 341, z, 60);
    if (i < 6 || y > 21) {
      let r = 0.3 + rand() * 1.25;
      oval(x, y, z, r, r * 0.91, r * 0.83, 0x86828b);
      add("Moonstone", x, z, r * 0.72);
    } else if (!full && rand() < 0.32 + noise(x, z, 35) * 0.65) {
      let fir = f < 0.48 || y > 12;
      if (fir) pine(x, y, z, h, 0x205851);
      else maple(x, y, z, h, f > 0.69 ? 0xe47832 : 0x589345);
      add(
        fir ? "Silver fir" : f > 0.69 ? "Amber maple" : "Green ash",
        x,
        z,
        0.35,
        h,
      );
    }
  }
  for (let i = 0; i < 380; i++) {
    let x = X + rand() * 32,
      z = Z + rand() * 32,
      y = ground(x, z);
    if (y < 0.92 || y > 19) continue;
    let h = 0.12 + rand() * 0.32;
    for (let j = -1; j <= 1; j++)
      tri(
        [x - 0.05, y - 0.06, z],
        [x + j * 0.16, y + h, z + 0.08],
        [x + 0.06, y - 0.06, z],
        j ? 0x88af39 : 0xd9da69,
      );
    if (i % 8 === 0) {
      let k = floor(rand() * 3);
      oval(
        x,
        y + h,
        z,
        0.105,
        0.1,
        0.105,
        [0xffd536, 0xb87aff, 0xfff9ec][k],
        4,
      );
      add(["Sunbell", "Wild iris", "Snowdrop"][k], x, z);
    }
  }
  const land = mesh();
  land.castShadow = land.receiveShadow = true;
  scene.add(land);
  let actors = [];
  function spawn(name, x, z) {
    let body = creature(name);
    scene.add(body);
    actors.push({
      name,
      x,
      z,
      y: ground(x, z),
      body,
      phase: rand() * tau,
      ox: x,
      oz: z,
    });
  }
  if (full) spawn("Wayfarer", objects[0].x, objects[0].z + 4);
  if (a === -1 && b === 0) spawn("Stag", -9, 3);
  for (let i = 0; i < 4; i++) {
    let x = X + rand() * 32,
      z = Z + rand() * 32;
    if (i === 0) spawn("Gull", x, z);
    else if (ground(x, z) > 1)
      spawn(
        i > 1
          ? "Butterfly"
          : noise(x + 341, z, 60) > 0.67
            ? "Tiger"
            : rand() < 0.5
              ? "Stag"
              : "Wolf",
        x,
        z,
      );
  }
  chunks.set(a + "," + b, { a, b, land, objects, actors });
}
const models = {};
function creature(name) {
  if (!models[name]) {
    if (name === "Wayfarer") {
      for (let j of [-1, 1]) {
        box(0.15 * j, 0, 0, 0.19, 0.8, 0.23, 0x393348);
        box(0.33 * j, 0.78, 0, 0.16, 0.65, 0.25, 0x285765);
      }
      ring(0, 0.55, 0, 0.43, 0.91, 0.26, 0x317987);
      oval(0, 1.66, 0, 0.255, 0.32, 0.25, 0xe19a63);
      ring(0, 1.81, 0, 0.44, 0.33, 0, 0x8c4631);
    } else if (name === "Gull" || name === "Butterfly") {
      let r = name === "Gull" ? 0.7 : 0.15;
      for (let j of [-1, 1])
        tri(
          [0, 0, -r * 0.36],
          [j * r, r * 0.43, 0],
          [0, 0, r * 0.36],
          r > 0.2 ? 0xfffafa : 0xff9f21,
        );
    } else {
      let stag = name === "Stag",
        c = stag ? 0xa35b2d : name === "Wolf" ? 0x615965 : 0xe28324,
        h = stag ? 1 : 0.63;
      oval(0, h, 0, 0.36, 0.41, 0.83, c);
      ring(0, h, 0.42, 0.24, stag ? 0.58 : 0.19, 0.19, c, 6, 1, 0, 0.23);
      oval(0, h * 1.53, 0.76, 0.23, 0.26, 0.34, c);
      oval(0, h * 1.48, 1, 0.12, 0.1, 0.11, 0x332732);
      for (let j of [-1, 1]) {
        for (let k of [-1, 1])
          ring(0.16 * j, 0, 0.43 * k, 0.052, h, 0.11, c, 5);
        ring(0.15 * j, h * 1.68, 0.7, 0.09, 0.19, 0, c);
        if (stag) {
          ring(
            0.1 * j,
            1.72,
            0.68,
            0.046,
            0.53,
            0.018,
            0xf4d39c,
            5,
            1,
            0.31 * j,
            -0.13,
          );
          ring(0.25 * j, 1.97, 0.62, 0.034, 0.29, 0, 0xf4d39c, 5);
        }
        if (name === "Tiger")
          for (let k = -2; k <= 2; k++)
            tri(
              [j * 0.12, 0.97, k * 0.17],
              [j * 0.38, 0.54, k * 0.17],
              [j * 0.12, 0.97, k * 0.17 + 0.1],
              0x292022,
            );
      }
    }
    models[name] = mesh();
  }
  return models[name].clone();
}
sun.castShadow = true;
scene.add(sun.target);
renderer.shadowMap.type = T.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
sun.shadow.mapSize.set(1536, 1536);
Object.assign(sun.shadow.camera, {
  left: -42,
  right: 42,
  top: 42,
  bottom: -42,
  near: 1,
  far: 170,
});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.normalBias = 0.09;
sun.shadow.bias = -0.00015;
function updateLight() {
  if (sun.target.position.distanceTo(cam.position) > 8 || !sun.shadow.map) {
    sun.target.position.copy(cam.position);
    sun.position.set(45, 55, -55).add(cam.position);
    renderer.shadowMap.needsUpdate = true;
  }
}
