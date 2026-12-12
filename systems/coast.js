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
function finishGround(geometry, count) {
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
  }
  soundings.needsUpdate = true;
}
