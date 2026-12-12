// Fixed seed sites. Geometry is batched with the tile and uses no world RNG.
function addSpire(X, Z, objects, add) {
  for (let j = 0; j < 20; j++) {
    const u = X + (j ? 4 + 24 * hash(X + j, Z) : 23),
      v = Z + (j ? 4 + 24 * hash(Z - j, X) : 13),
      h = ground(u, v);
    if (
      h < 1.6 ||
      objects.some((o) => o.r && hypot(o.x - u, o.z - v) < o.r + 2.7)
    )
      continue;
    if (
      [0, 1, 2, 3].some(
        (i) =>
          abs(
            ground(u + 1.4 * cos((i * PI) / 2), v + 1.4 * sin((i * PI) / 2)) -
              h,
          ) > 0.53,
      )
    )
      continue;
    add("Wind spire", u, v, 0.66);
    const basalt = 0x344256,
      brass = 0xf1ba57,
      gem = 0x4bd4ce;
    ring(u, h - 0.74, v, 1.27, 0.85, 1.09, basalt, 12);
    for (let i = 0; i < 3; i++) {
      const r = 1.09 - i * 0.19;
      ring(u, h + 0.11 + i * 0.131, v, r, 0.106, r - 0.051, 0x939198, 12);
      ring(u, h + 0.216 + i * 0.131, v, r - 0.051, 0.025, r - 0.051, brass, 12);
    }
    ring(u, h + 0.5, v, 0.49, 0.59, 0.286, basalt, 8);
    ring(u, h + 1.09, v, 0.36, 0.13, 0.45, brass, 8);
    ring(u, h + 1.35, v, 0, 0.8, 0.33, gem, 6);
    ring(u, h + 2.15, v, 0.33, 0.79, 0, 0x95f6e1, 6);
    for (let side of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const a = 0.27 + j * 0.117,
          b = 0.57 + j * 0.16;
        ring(
          u + side * a,
          h + 0.49 + j * 0.118,
          v,
          0.145,
          1.19 + j * 0.24,
          0.039,
          j % 2 ? 0x58788b : basalt,
          7,
          1.4,
          side * (b - a),
          0,
        );
        ring(
          u + side * b,
          h + 1.68 + j * 0.358,
          v,
          0.063,
          0.34,
          0,
          brass,
          6,
          1,
          -side * 0.065,
          0,
        );
      }
    }
    return;
  }
}
let windLift = 0;
function rideWind() {
  launch();
  windLift = 2.6;
  pitch = 0.21;
  vertical = 15;
}
const spirePoints = new T.BufferGeometry(),
  spireBuffer = new Float32Array(96 * 3);
spirePoints.setAttribute("position", new T.BufferAttribute(spireBuffer, 3));
const spireDust = new T.Points(
  spirePoints,
  new T.PointsMaterial({
    color: 0xbffff7,
    size: 0.052,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  }),
);
spireDust.frustumCulled = false;
scene.add(spireDust);
function windFrame(local) {
  let closest,
    range = 43;
  for (const c of local)
    for (const o of c.objects)
      if (o.name === "Wind spire") {
        const d = hypot(o.x - x, o.z - z);
        if (d < range) {
          closest = o;
          range = d;
        }
      }
  spireDust.visible = !!closest;
  if (!closest) return;
  spireDust.position.set(closest.x, closest.y, closest.z);
  for (let i = 0; i < 96; i++) {
    const f = (i * 0.618 + t * 0.24) % 1,
      a = i * 17 + t * 1.72 + f * 4,
      r = 0.51 + 0.59 * sin(f * PI);
    spireBuffer[i * 3] = r * cos(a);
    spireBuffer[i * 3 + 1] = 0.42 + f * 4.6;
    spireBuffer[i * 3 + 2] = r * sin(a);
  }
  spirePoints.attributes.position.needsUpdate = true;
}
