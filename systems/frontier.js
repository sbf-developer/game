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
      if (o.clan && at < hearths.count) {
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
function tribalSite(X, Z, add) {
  const u = X + 16,
    v = Z + 16,
    h = ground(u, v);
  if (h < 1 || h > 19) return false;
  for (const s of [-1, 1]) {
    if (
      abs(ground(u + 4 * s, v - 3) - h) > 1.35 ||
      abs(ground(u + 2 * s, v + 2) - h) > 1
    )
      return false;
  }
  for (const s of [-1, 1]) {
    const w = u + s * 4;
    canvasTent(w, ground(w, v - 3), v - 3, 0x854031);
    add("Hide lodge", w, v - 3, 2);
    const px = w - s * 1.64,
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
  add("Ember clan", u, v, 0.85);
  return true;
}
