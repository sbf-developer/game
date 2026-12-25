// Fixed-size trail. Terrain queries and GPU uploads happen only on foot contact.
const tracks = (() => {
  const capacity = 64,
    marks = new T.InstancedBufferAttribute(new Float32Array(capacity * 2), 2);
  const plane = new T.PlaneGeometry(1, 1);
  plane.setAttribute("mark", marks);
  const trail = new T.InstancedMesh(
    plane,
    new T.ShaderMaterial({
      uniforms: { clock: time },
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      vertexShader: `
 uniform float clock;attribute vec2 mark;varying float strength;varying vec2 coord;
 void main(){
 coord=uv-.5;
 strength=1.-smoothstep(.42,1.,(clock-mark.x)/mark.y);
 gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
 }`,
      fragmentShader: `
 varying float strength;varying vec2 coord;
 void main(){
 float toe=length((coord-vec2(0.,.137))*vec2(1.,1.24))-.326;
 float heel=length((coord+vec2(0.,.245))*vec2(1.,1.66))-.25;
 float edge=min(toe,heel);
 float arch=length((coord+vec2(.02,.076))*vec2(1.38,1.6))-.216;
 edge=min(edge,arch);
 float rim=smoothstep(-.05,.01,edge)*(1.-smoothstep(.01,.08,edge));
 float groove=step(.51,fract(coord.y*13.+abs(coord.x)*1.8));
 float a=(1.-smoothstep(-.05,.04,edge))*(.32+.17*groove);
 gl_FragColor=vec4(mix(vec3(.09,.083,.086),vec3(.92,.86,.75),rim),(.14*rim+a)*strength);
 }`,
    }),
    capacity,
  );
  trail.count = 0;
  trail.frustumCulled = false;
  scene.add(trail);
  let index = 0,
    expires = -1;
  const normal = new Vec(),
    axis = new Vec(0, 0, 1),
    pose = new T.Object3D();
  function print(u, v, angle, life) {
    if (scars.takes(u, v)) return; // the ground itself holds that print
    const h = ground(u, v);
    if (h < 0.08 || abs(h - y) > 0.4 || benchTop(u, v) > h || wharf(u, v) > h)
      return;
    const dx = ground(u + 0.14, v) - ground(u - 0.14, v),
      dz = ground(u, v + 0.14) - ground(u, v - 0.14);
    pose.position.set(u, h + 0.016, v);
    pose.quaternion.setFromUnitVectors(
      axis,
      normal.set(-dx, 0.28, -dz).normalize(),
    );
    pose.rotateZ(angle);
    pose.scale.set(0.205, 0.336, 1);
    pose.updateMatrix();
    trail.setMatrixAt(index, pose.matrix);
    marks.setXY(index, t, life);
    trail.instanceMatrix.needsUpdate = marks.needsUpdate = true;
    index = (index + 1) % capacity;
    trail.count = min(capacity, trail.count + 1);
    expires = max(expires, t + life);
  }
  return {
    print,
    trail,
    frame() {
      trail.visible = t < expires && qualityIndex > 0;
    },
  };
})();
