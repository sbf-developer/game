// One draw call for soft ground contact, including on the economy preset.
const footprint = new T.InstancedMesh(
  new T.PlaneGeometry(1, 1),
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    vertexShader:
      "varying vec2 uv0; void main(){ uv0=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }",
    fragmentShader:
      "varying vec2 uv0; void main(){float a=1.-smoothstep(.06,.5,length(uv0-.5)); gl_FragColor=vec4(.035,.045,.075,.39*a*a);}",
  }),
  60,
);
footprint.frustumCulled = false;
const stamp = new T.Object3D();
function contacts(local) {
  let count = 0;
  function add(u, v, r, len, angle) {
    if (count >= 60 || hypot(u - x, v - z) > 31) return;
    const h = ground(u, v);
    if (h < 0.08) return;
    const dx = (ground(u + 0.28, v) - ground(u - 0.28, v)) / 0.56,
      dz = (ground(u, v + 0.28) - ground(u, v - 0.28)) / 0.56;
    stamp.position.set(u, h + 0.047, v);
    stamp.quaternion.setFromUnitVectors(
      new Vec(0, 0, 1),
      new Vec(-dx, 1, -dz).normalize(),
    );
    stamp.rotateZ(-angle);
    stamp.scale.set(r, len, 1);
    stamp.updateMatrix();
    footprint.setMatrixAt(count++, stamp.matrix);
  }
  if (third && !glide && !climb && !swim && !sailing && y < ground(x, z) + 0.4)
    add(x, z, mounted ? 1.7 : 1.04, mounted ? 3 : 1.16, yaw);
  for (let c of local)
    for (let o of c.actors) {
      if (
        !o.body.visible ||
        o === mounted ||
        !["Horse", "Wolf", "Stag", "Tiger", "Wayfarer"].includes(o.name)
      )
        continue;
      const m = o.body;
      add(
        m.position.x,
        m.position.z,
        1.3,
        o.name === "Wayfarer" ? 1.1 : o.name === "Horse" ? 3.25 : 2.41,
        m.rotation.y,
      );
    }
  footprint.count = count;
  footprint.instanceMatrix.needsUpdate = true;
}
scene.add(footprint);
// Limit cape displacement to the loose cloth below the shoulder seam.
const mantle = (hero.children[0].material = mat.clone());
mantle.onBeforeCompile = (s) => {
  s.uniforms.clock = time;
  s.vertexShader =
    "uniform float clock;\n" +
    s.vertexShader.replace(
      "#include <begin_vertex>",
      `
 #include <begin_vertex>
 float cloth=smoothstep(.22,.38,position.z)*(1.-smoothstep(.46,1.31,position.y));
 transformed.z+=cloth*(.065+.056*sin(clock*4.2+position.x*5.+position.y*4.));
 transformed.x+=cloth*.045*sin(clock*3.+position.y*4.);`,
    );
};
function awayEquipment() {
  const m = gear[tool];
  if (!m || !owned[tool] || !spaceView || realm === "space") return;
  astro.add(m);
  m.visible = true;
  m.position.set(0.35, 0.76, -0.22);
  m.rotation.set(-1.22, 0, -0.12);
  m.scale.setScalar(0.85);
}
