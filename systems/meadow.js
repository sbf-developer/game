// One reusable patch per player, snapped to four-metre cells. Ground
// sampling only runs on cell changes, and the outer ring fades to zero.
function makeMeadow() {
  const geometry = new T.InstancedBufferGeometry();
  const positions = [];
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4,
      r = 0.52 * Math.sqrt(hash(i, 61)),
      u = cos(a) * r,
      v = sin(a) * r,
      h = 0.09 + 0.18 * hash(i, 94);
    const dx = 0.012 * cos(a + 0.7),
      dz = 0.012 * sin(a + 0.7);
    const midX = u + v * 0.061,
      midZ = v - u * 0.061;
    positions.push(
      u - dx,
      -0.052,
      v - dz,
      u + dx,
      -0.052,
      v + dz,
      midX - dx * 0.63,
      h * 0.54,
      midZ - dz * 0.63,
      u + dx,
      -0.052,
      v + dz,
      midX + dx * 0.63,
      h * 0.54,
      midZ + dz * 0.63,
      midX - dx * 0.63,
      h * 0.54,
      midZ - dz * 0.63,
      midX - dx * 0.63,
      h * 0.54,
      midZ - dz * 0.63,
      midX + dx * 0.63,
      h * 0.54,
      midZ + dz * 0.63,
      u + v * 0.19,
      h,
      v - u * 0.19,
    );
  }
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  const anchors = new T.InstancedBufferAttribute(
    new Float32Array(26 * 26 * 3 * 4),
    4,
  );
  geometry.setAttribute("root", anchors);
  const m = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: {
        walker: gust,
        daylight: sunLevel,
        clock: time,
        rain: rainAmount,
        season: seasonTint,
        windPower,
      },
      vertexShader:
        windField +
        `
 uniform vec4 walker;uniform float clock,rain,daylight,season;
 uniform float windPower; attribute vec4 root;
 varying vec3 dye;
 void main(){
 vec3 p=root.xyz+position;
 float tip=max(0.,position.y);
 float fade=1.-smoothstep(6.,10.,distance(root.xyz,cameraPosition));
 vec2 delta=p.xz-walker.xz;
 float bend=(1.-smoothstep(.15,.83,length(delta)))*(1.-smoothstep(1.75,2.4,abs(p.y-walker.y)));
 float sway=sin(p.x*.87+p.z*.51+clock*2.4)+.32*sin(clock*4.4+p.x*3.);
 p.xz+=tip*(windWay(clock)*.246*sway*(.22+.46*windPower)+woodlandWind(root.xyz,clock)*(1.+windPower)+delta*bend*2.);
 p.y=root.y+min(0.,position.y)+tip*(.58+.59*root.w)*fade*(1.-.75*bend);
 vec3 leaf=mix(vec3(.215,.33,.109),vec3(.62,.648,.24),root.w);
 leaf=mix(leaf,vec3(.72,.55,.27),smoothstep(.33,.75,season)*.61);
 leaf=mix(leaf,vec3(.91,.94,.98),smoothstep(.8,1.,season)*.67);
 dye=leaf*(.55+tip*3.12+.09*sin(root.x*3.+root.z))*(.22+.78*daylight)*(1.-rain*.33);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
      fragmentShader: `varying vec3 dye;void main(){gl_FragColor=vec4(dye,1.);}`,
    }),
  );
  m.frustumCulled = false;
  scene.add(m);
  let oldX, oldZ;
  return function meadowFrame() {
    if (typeof sward !== "undefined") { m.visible = false; return sward.frame(); }
    m.visible =
      prefs.grass && qualityIndex > 0 && !swim && !shelter && y < 22 && y - ground(x, z) < 8;
    if (!m.visible) return;
    const a = Math.round(x / 4) * 4,
      b = Math.round(z / 4) * 4;
    if (a === oldX && b === oldZ) return;
    oldX = a;
    oldZ = b;
    let count = 0;
    for (let i = a - 13; i < a + 13; i++)
      for (let j = b - 13; j < b + 13; j++) {
        if (kingdoms.site(i,j)||civic.site(i,j)||lianzhou(i,j)||railReserve(i,j)||province(i, j) >= 2) continue;
        const density = noise(i, j, 3);
        for (let k = 0; k < 3; k++) {
          const seed = hash(i + 37 * k, j);
          if (seed > density + 0.16) continue;
          const u = i + hash(i, j + 21 * k),
            v = j + hash(j, i - 31 * k),
            h = ground(u, v);
          if (
            h < 1.46 ||
            h > 15.5 ||
            abs(h - ground(u + 0.39, v + 0.28)) > 0.19
          )
            continue;
          anchors.setXYZW(count++, u, h, v, seed);
        }
      }
    geometry.instanceCount = count;
    anchors.needsUpdate = true;
  };
}
const meadowFrame = makeMeadow();
