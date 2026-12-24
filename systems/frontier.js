// One volcanic chain in each distant 1152 m sector. The elevation function
// and animated crater use the same origin, including at negative coordinates.
function craterCenter(u, v) {
  return [
    448 + 1152 * Math.round((u - 448) / 1152),
    -192 + 1152 * Math.round((v + 192) / 1152),
  ];
}
function highlands(u, v, h, a, b) {
  const [cx, cz] = craterCenter(u, v);
  const d = hypot(u - cx, v - cz);
  if (d < 94) {
    const ridge = sin(11 * Math.atan2(v - cz, u - cx) + d * 0.08);
    const cone = 62 - 0.62 * d + ridge * 2.9 + noise(u, v, 6) * 3;
    return mix(
      d < 12 ? max(49.12, 40 + 1.23 * d) : cone,
      h,
      smooth(max(0, (d - 59) / 35)),
    );
  }
  if (h > 4) {
    const hills = noise(u + 52, v, 126);
    h +=
      smooth(min(1, (h - 4) / 9)) *
      ((hills - 0.5) * 8 + 2.6 * sin(u * 0.057 + v * 0.036));
  }
  // A shallower satellite lake and a winding channel to the main lake.
  const pool = hypot((a - 57) * 0.88, b + 8),
    stream = abs(b + 8 + 3 * sin(a * 0.17));
  const distance = min(pool - 16, a > 12 && a < 58 ? stream - 3.5 : Infinity);
  if (distance < 7)
    h = mix(min(h, max(-7, distance * 0.68)), h, smooth(max(0, distance / 7)));
  return h;
}
const caldera = new T.Group();
const magma = new T.Mesh(
  new T.CircleGeometry(7.65, 40),
  new T.ShaderMaterial({
    uniforms: { clock: time },
    side: T.DoubleSide,
    vertexShader:
      "varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 q;uniform float clock;void main(){
 float f=sin(q.x*1.6+clock*.4+sin(q.y))+cos(q.y*1.9-clock*.55)+.35*sin(q.x*5.+q.y*2.);
 vec3 lava=mix(vec3(.29,.034,.008),vec3(1.,.34,.018),smoothstep(.2,1.5,f));
 gl_FragColor=vec4(lava+vec3(.85,.51,.08)*(1.-smoothstep(.03,.19,abs(f))),1.);}`,
  }),
);
magma.rotation.x = -PI / 2;
caldera.add(magma);
const plume = new T.InstancedMesh(
  new T.IcosahedronGeometry(1, 1),
  new T.MeshLambertMaterial({
    color: 0x544943,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  }),
  24,
);
plume.frustumCulled = false;
caldera.add(plume);
scene.add(caldera);
const ashPivot = new T.Object3D();
function frontierFrame(local) {
  const [u, v] = craterCenter(x, z);
  caldera.visible = hypot(u - x, v - z) < 150;
  if (caldera.visible) {
    caldera.position.set(u, 49.2, v);
    for (let i = 0; i < 24; i++) {
      const f = (t * 0.078 + i / 24) % 1;
      ashPivot.position.set(
        f * 17 + 2 * sin(17 * f + i),
        f * 45,
        2.1 * cos(i * 16 + f * 10),
      );
      ashPivot.scale.setScalar((1.1 + f * 6) * min(1, 6 * (1 - f)));
      ashPivot.rotation.y = f * 3 + i;
      ashPivot.updateMatrix();
      plume.setMatrixAt(i, ashPivot.matrix);
    }
    plume.instanceMatrix.needsUpdate = true;
  }
  let at = 0;
  hearths.count = 24;
  for (const c of local)
    for (const o of c.objects)
      if (o.clan && !coldHearths.has(o.id) && at < hearths.count) {
        for (let j = 0; j < 3 && at < hearths.count; j++) {
          ashPivot.position.set(
            o.x + 0.18 * sin(j * 2.1),
            o.y + 0.37,
            o.z + 0.16 * cos(j * 2.1),
          );
          ashPivot.scale.set(0.18, 0.46 + 0.22 * sin(t * 9 + j * 12), 0.18);
          ashPivot.rotation.set(
            0.16 * sin(t * 5 + j),
            0,
            0.18 * cos(t * 6 + j),
          );
          ashPivot.updateMatrix();
          hearths.setMatrixAt(at++, ashPivot.matrix);
        }
      }
  hearths.count = at;
  hearths.instanceMatrix.needsUpdate = true;
}
const hearths = new T.InstancedMesh(
  new T.OctahedronGeometry(1),
  new T.MeshBasicMaterial({ color: 0xff9a28 }),
  24,
);
hearths.frustumCulled = false;
scene.add(hearths);
const coldHearths = new Set();
function toggleHearth(o) {
  if (coldHearths.has(o.id)) coldHearths.delete(o.id);
  else coldHearths.add(o.id);
  soundscape?.event(260, 72, 0.19, 0.41, 0, 0, true);
  say(o.name + (coldHearths.has(o.id) ? " · Fire out" : " · Fire lit"));
}
function tribalSite(X, Z, add) {
  // A camp in the way of the railway pitches a little further off.
  let u = X + 16, v = Z + 16;
  if (railReserve(u, v, 17)) {
    const free = [[9, 0], [9, 7], [9, -7], [-9, 0], [0, 9], [0, -9], [-9, 7], [-9, -7]].find(([a, b]) => {
      const h = ground(u + a, v + b);
      return h >= 1 && h <= 19 && !railReserve(u + a, v + b, 16) && [-1, 1].every(s => abs(ground(u + a + 4 * s, v + b - 3) - h) <= 1.35 && abs(ground(u + a + 2 * s, v + b + 2) - h) <= 1);
    });
    if (free) { u += free[0]; v += free[1]; }
  }
  const h = ground(u, v);
  if (h < 1 || h > 19) return false;
  const region = province(u, v);
  for (const s of [-1, 1]) {
    if (
      abs(ground(u + 4 * s, v - 3) - h) > 1.35 ||
      abs(ground(u + 2 * s, v + 2) - h) > 1
    )
      return false;
  }
  for (const s of [-1, 1]) {
    const w = u + s * 4;
    const r = s < 0 ? 2.85 : 2.24, hut = region === 3;
    const o = add(hut ? "Thatched roundhouse" : "Hide lodge", w, v - 3, r);
    o.lodge = true;
    o.region = region;
    o.deck = o.y + 0.06;
    for (let i = 0; i < 16; i++) {
      const a = i * tau / 16;
      o.deck = max(o.deck, ground(w + r * cos(a), o.z + r * sin(a)) + 0.04);
    }
    buildLodge(o, hut);
    const px = w - s * (r + 0.18),
      py = ground(px, v - 1);
    ring(px, py, v - 1, 0.095, 3.54, 0.047, 0x563925);
    ring(px, py + 3.51, v - 1, 0.133, 0.28, 0.01, 0xd4a35a);
    box(px, py + 3.15, v - 1, 1.23, 0.09, 0.11, 0x694632);
    box(px, py + 1.23, v - 1, 0.99, 1.92, 0.05, 0x913521);
    for (const face of [-1, 1])
      for (const a of [-1, 1])
        ring(
          px,
          py + 1.86,
          v - 1 + face * 0.05,
          0.044,
          0.54,
          0.044,
          0xf5c990,
          6,
          1,
          a * 0.32,
        );
    for (let i = 0; i < 3; i++)
      box(
        px + (i - 1) * 0.33,
        py + 1.05 - 0.26 * (i === 1),
        v - 1,
        0.29,
        0.45,
        0.05,
        0x913521,
      );
  }
  for (let i = 0; i < 10; i++)
    round(
      u + 0.71 * cos((i * tau) / 10),
      h + 0.06,
      v + 0.71 * sin((i * tau) / 10),
      0.19,
      0.17,
      0.19,
      0x524a43,
    );

  if (region === 2) {
    for (const s of [-1, 1])
      ring(u + 3 + s, h, v + 3, 0.055, 1.47, 0.05, 0x64472c);
    box(u + 3, h + 1.4, v + 3, 2.2, 0.08, 0.08, 0x684021);
    for (let i = 0; i < 5; i++)
      round(u + 2.25 + i * 0.36, h + 1.1, v + 3, 0.075, 0.29, 0.095, 0x98b5be);
  }
  add(
    ["Fern gatherers", "Ember clan", "Icewater fishers", "Amber caravan"][
      region
    ],
    u,
    v,
    0.85,
  );
  return true;
}

function rainGrove(u, v) {
  return v < -110 && province(u, v) === 0 && noise(u, v, 96) > 0.39;
}
function packCamel(u, h, v) {
  const coat = 0xc38c50;
  round(u, h + 1.31, v, 0.46, 0.5, 0.92, coat, 10);
  round(u, h + 1.71, v, 0.35, 0.47, 0.42, coat, 9);
  ring(u, h + 1.25, v - 0.61, 0.254, 1.03, 0.14, coat, 9, 1, 0, -0.52);
  round(u, h + 2.29, v - 1.21, 0.171, 0.172, 0.31, coat, 9);
  round(u, h + 2.24, v - 1.47, 0.135, 0.11, 0.15, 0x855631);
  for (const s of [-1, 1]) {
    round(u + s * 0.14, h + 2.34, v - 1.3, 0.032, 0.032, 0.03, 0x251d16);
    ring(u + s * 0.12, h + 2.4, v - 1.11, 0.053, 0.131, 0.012, coat);
    box(u + s * 0.455, h + 1.15, v, 0.21, 0.52, 0.67, 0x754533);
    box(u + s * 0.455, h + 1.52, v, 0.24, 0.055, 0.7, 0xf5c775);
    for (const k of [-1, 1]) {
      ring(u + s * 0.26, h, v + k * 0.59, 0.06, 1.38, 0.14, coat);
      round(u + s * 0.26, h + 0.05, v + k * 0.59, 0.1, 0.07, 0.15, 0x724627);
    }
  }
}
function campTask(o, c, dt) {
  const hearth = o.hearth;
  if (t >= (o.errandAt || 0)) {
    o.errandAt = t + 17 + Math.random() * 17;
    o.planDay = day;
    o.next = o.errandAt;
    o.destination = null;
    o.goalX = o.ox;
    o.goalZ = o.oz;
    o.plan = "At the fire";
    if (hours > 6 && hours < 18) {
      const a = hash(floor(o.ox) + day, floor(t / 17)) * tau;
      for (let d = 11; d >= 3; d -= 2) {
        const X = hearth.x + d * sin(a),
          Z = hearth.z + d * cos(a);
        if (ground(X, Z) > 0.55 && !animalWall(X, Z)) {
          o.goalX = X;
          o.goalZ = Z;
          o.plan = "Gathering";
          break;
        }
      }
      const target = c.objects.find(
        (p) => !p.gone && (p.name === "Berry bush" || p.name === "Wild iris"),
      );
      if (target) {
        o.goalX = target.x;
        o.goalZ = target.z + 0.8;
        o.plan = "Gathering";
      }
      if (o.region === 3) {
        o.goalX = hearth.x + 3;
        o.goalZ = hearth.z + 3.1;
        o.plan = "Packing caravan";
      }
      if (o.region === 2) {
        for (let r = 3; r <= 24; r += 2)
          for (let k = 0; k < 12; k++) {
            const a = (k * tau) / 12,
              u = hearth.x + r * sin(a),
              v = hearth.z + r * cos(a);
            if (
              ground(u, v) > 0.18 &&
              ground(u + 2 * sin(a), v + 2 * cos(a)) < 0
            ) {
              o.goalX = u;
              o.goalZ = v;
              o.plan = "Fishing";
              o.fishAngle = a;
              return false;
            }
          }
      }
    }
  }
  if (hypot(o.x - o.goalX, o.z - o.goalZ) > 0.32) return false;
  const fishing = o.plan === "Fishing";
  faceTraveller(
    o,
    fishing ? sin(o.fishAngle) : hearth.x - o.x,
    fishing ? cos(o.fishAngle) : hearth.z - o.z,
    dt,
  );
  o.body.rotation.x =
    o.plan === "At the fire"
      ? 0.03 * sin(t)
      : 0.23 + 0.14 * sin(t * 2 + o.phase);
  if (o.plan !== "At the fire" && o.supplied !== o.errandAt) {
    o.supplied = o.errandAt;
    const stock = administration(o.region).stock;
    stock[0] = min(30, stock[0] + 1);
  }
  return true;
}
