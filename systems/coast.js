// Reuse the terrain grid. Wrapped texels are only read within 106 m of
// the camera, well inside the 512 m period. Normals use the same height cache on both sides of each tile.
const soundings = new T.DataTexture(
  new Uint8Array(256 * 256),
  256,
  256,
  T.RedFormat,
);
soundings.wrapS = soundings.wrapT = T.RepeatWrapping;
soundings.needsUpdate = true;
sea.material.uniforms.depthGrid = { value: soundings };
// How readily water stands here: in dips, not on sand or ballast.
function hollowOf(u, v) {
  const h = height(u, v), dip = (height(u - 2, v) + height(u + 2, v) + height(u, v - 2) + height(u, v + 2)) / 4 - h;
  let k = max(-.22, min(.30, dip * 1.5));
  if (province(u, v) === 3 || h < 1.2) k -= .34;
  if (railReserve(u, v, 4.6)) k -= .30;
  if (jungleness(u, v) > .4) k += .05;
  return k;
}
let streetWater = [];
function finishGround(geometry, count) {
  if (streetWater.length) { geometry.userData.streets = streetWater; streetWater = []; }
  const wells = new Float32Array(geometry.attributes.position.count), known = new Map();
  const { position: p, normal: n } = geometry.attributes;
  const face = new T.Vector3();
  for (let i = 0; i < count; i++) {
    const u = p.getX(i),
      v = p.getZ(i);
    const key = ((u >> 1) & 255) + 256 * ((v >> 1) & 255);
    soundings.image.data[key] = Math.round(
      max(0, min(255, 32 - p.getY(i) * 16)),
    );
    face
      .set(
        height(u - 2, v) - height(u + 2, v),
        4,
        height(u, v - 2) - height(u, v + 2),
      )
      .normalize();
    n.setXYZ(i, face.x, face.y, face.z);
    const spot = u + "," + v; let well = known.get(spot); if (well === undefined) known.set(spot, well = hollowOf(u, v)); wells[i] = well;
  }
  geometry.setAttribute("hollow", new T.BufferAttribute(wells, 1));
  soundings.needsUpdate = true;
}
