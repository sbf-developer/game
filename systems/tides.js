// Concentrate vertices near the viewer while retaining the distant horizon.
const swellHeight = { value: 0.08 };
const swellGrid = new T.PlaneGeometry(2, 2, 128, 128);
const surfacePoints = swellGrid.attributes.position;
function seaCoordinate(n) {
  return n * (78 + 472 * n ** 4);
}
for (let i = 0; i < surfacePoints.count; i++)
  surfacePoints.setXY(
    i,
    seaCoordinate(surfacePoints.getX(i)),
    seaCoordinate(surfacePoints.getY(i)),
  );
sea.geometry.dispose();
sea.geometry = swellGrid;
// Every second point is plenty for waves eleven metres long on a small chip.
const seaFull = swellGrid.index, seaLight = (() => { const a = []; for (let j = 0; j < 128; j += 2) for (let i = 0; i < 128; i += 2) { const p = j * 129 + i, q = p + 258; a.push(p, q, p + 2, q, q + 2, p + 2); } return new T.BufferAttribute(new Uint16Array(a), 1); })();
sea.onBeforeRender = () => { const want = thrift.coarse > 1.6 ? seaLight : seaFull; if (swellGrid.index !== want) swellGrid.setIndex(want); };
sea.material.uniforms.amplitude = swellHeight;
sea.material.vertexShader = `
uniform float amplitude,t;
uniform sampler2D depthGrid;
varying float exposure;
varying vec3 p;
void main(){
 p=(modelMatrix*vec4(position,1.)).xyz;
 float a=.31*p.x+.47*p.z-t*1.63;
 float phaseB=.59*p.x-.29*p.z+t*1.97;
 vec2 b=mod(p.xz+vec2(256.,128.),384.)-192.;
 float lake=length(b*vec2(.88,1.));
 if(length(p.xz)>280.)lake=min(lake,length((b-vec2(57.,-8.))*vec2(.88,1.)));
 float river=abs(b.x-6.*sin((b.y+12.)*.11));
 if(b.y<0.&&b.y> -148.)lake=min(lake,river+10.);
 float depth=texture2D(depthGrid,(p.xz*.5+.5)/256.).r*15.9375-2.;
 float shore=mix(smoothstep(.45,4.,depth),1.,smoothstep(68.,100.,distance(cameraPosition.xz,p.xz)));
 exposure=shore*mix(.018,1.,smoothstep(21.,34.,lake));
 p.y+=exposure*amplitude*(.68*sin(a)+.32*sin(phaseB));
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
function waveExposure(u, v) {
  let [a, b] = basin(u, v);
  let lake = hypot(a * 0.88, b);
  if (hypot(u, v) > 280) lake = min(lake, hypot((a - 57) * 0.88, b + 8));
  if (b < 0 && b > -148)
    lake = min(lake, 10 + abs(a - 6 * sin((b + 12) * 0.11)));
  return (
    smooth(min(1, max(0, (-ground(u, v) - 0.45) / 3.55))) *
    mix(0.018, 1, smooth(min(1, max(0, (lake - 21) / 13))))
  );
}
function waterLevel(u, v) {
  return (
    waveExposure(u, v) *
    swellHeight.value *
    (0.68 * sin(0.31 * u + 0.47 * v - t * 1.63) +
      0.32 * sin(0.59 * u - 0.29 * v + t * 1.97))
  );
}
function sailDrive(a) {
  const wind = PI / 2 - weather.angle;
  return 0.82 + 0.21 * cos(a - wind) + 0.19 * rainAmount.value;
}
function floatHull(g) {
  const { x: u, z: v } = g.position;
  const a = 0.31 * u + 0.47 * v - t * 1.63,
    b = 0.59 * u - 0.29 * v + t * 1.97;
  const height = waveExposure(u, v) * swellHeight.value;
  const dx = height * (0.211 * cos(a) + 0.189 * cos(b)),
    dz = height * (0.32 * cos(a) - 0.093 * cos(b));
  const heading = g.rotation.y;
  g.rotation.set(
    -dx * sin(heading) - dz * cos(heading),
    heading,
    dx * cos(heading) - dz * sin(heading),
    "YXZ",
  );
  g.position.y = waterLevel(u, v);
}
function tideFrame(dt) {
  const amplitude = min(
    0.64,
    0.025 + 0.19 * windPower.value + 0.095 * rainAmount.value,
  );
  swellHeight.value = mix(
    swellHeight.value,
    amplitude,
    1 - Math.exp(-dt * 0.6),
  );
  floatHull(vessel);
  const rudder=helm.active?(+!!keys.KeyA-!!keys.KeyD):0;
  helm.wheel.rotation.z=mix(helm.wheel.rotation.z,rudder*1.56,1-Math.exp(-dt*5));
  // Long keels average the swell across several crests.
  const p = brig.position,
    dx = sin(brig.rotation.y) * 6,
    dz = cos(brig.rotation.y) * 6;
  p.y =
    0.12 *
    (waterLevel(p.x + dx, p.z + dz) +
      waterLevel(p.x - dx, p.z - dz) +
      waterLevel(p.x, p.z));
  for (const n of visitors) {
    if (!n.ready || n.air || n.stop) continue;
    floatHull(n.group);
    if (n.row) {
      if (!n.planed && craft.mat) planeDory(n);
      const moving = n.moored
        ? n.group === commanded && abs(skiffSpeed) > 0.4
        : true;
      const stroke = t * 3.1;
      n.group.children[0].rotation.x = moving ? 0.18 * sin(stroke) : 0;
      for (const oar of n.oars) {
        const s = Math.sign(oar.position.x);
        oar.rotation.set(
          0,
          s * 0.56 * sin(stroke),
          s * (-0.24 + 0.17 * cos(stroke)),
          "YXZ",
        );
        oar.visible = moving;
      }
      // Both hands stay on the looms through the whole stroke.
      const man = n.group.children[0];
      man.userData.pose = "sit";
      if (moving && n.oars.length === 2) {
        const hold = (man.userData.grip ??= {});
        man.updateWorldMatrix(true, false);
        for (const oar of n.oars) {
          const s = Math.sign(oar.position.x);
          oar.updateWorldMatrix(true, false);
          const p = man.worldToLocal(oar.localToWorld(new Vec(-0.44 * s, 0, 0)));
          hold[-p.x > 0 ? "L" : "R"] = [-p.x, p.y, -p.z];
        }
      } else man.userData.grip = null;
    }
  }
  if (sailing) y = commanded.position.y + 0.45;
}
// Low clinker hull with separate pivoting oars.
function addDory() {
  visitor(false);
  const n = visitors.at(-1),
    g = n.group;
  g.remove(g.children[1]);
  for (let i = 0; i < 4; i++)
    ring(
      0,
      -0.23 + 0.14 * i,
      0,
      0.49 + i * 0.066,
      0.14,
      0.56 + i * 0.066,
      i % 2 ? 0x784226 : 0x99582c,
      12,
      2.52,
    );
  box(0, 0.01, 0, 1.05, 0.08, 2.3, 0x513124);
  for (const v of [-0.87, 0.05, 0.92])
    box(0, 0.29, v, 1.23, 0.09, 0.3, 0xc48546);
  g.add(mesh());
  n.row = g.userData.row = true;
  n.oars = [];
  for (const s of [-1, 1]) {
    box(0.48 * s, 0, 0, 1.94, 0.07, 0.07, 0xd4a15b);
    box(1.42 * s, -0.056, 0, 0.52, 0.17, 0.086, 0x6d3924);
    n.oars.push(part(g, s * 0.68, 0.39, 0.2));
  }
  // Rowers sit with their back to the way they are going.
  g.children[0].position.set(0, -0.14, 0.62);
  g.children[0].rotation.y = 0;
}
// Clinker planking on bent ribs, once the modelling kit is ready.
function planeDory(n) {
  const { Kit, PLANK, TIMBER, METAL, ROPE } = craft, g = n.group, k = new Kit(), L = 2.25;
  const half = (z) => 0.74 * Math.pow(max(0, 1 - Math.abs(z / L) ** 2.4), 0.62) + 0.015, keel = (z) => -0.24 + 0.34 * Math.abs(z / L) ** 3, top = (z) => 0.40 + 0.20 * (z / L) ** 2;
  const skin = (s, inset) => (u, v) => { const z = (u * 2 - 1) * L, a = v * PI / 2, lap = 0.016 * ((v * 6) % 1); return [s * (half(z) * sin(a) ** 0.8 + (inset ? -0.022 : lap)), mix(keel(z), top(z), 1 - cos(a)) + (inset ? 0.02 : 0), z]; };
  for (const s of [-1, 1]) { k.grid(skin(s, 0), 34, 24, PLANK, (u, v) => (floor(v * 5.99) % 2 ? 0x8a5a34 : 0x7a4d2c), { flip: s > 0 }); k.grid(skin(s, 1), 30, 14, PLANK, 0xa9784a, { flip: s < 0 }); k.tube(Array.from({ length: 13 }, (_, i) => { const z = (i / 6 - 1) * L; return [s * (half(z) + 0.012), top(z) + 0.01, z]; }), 0.032, TIMBER, 0x5a3820, { n: 8, seg: 40 }); k.at(s * 0.72, 0.42, 0.2).lathe([[0.03, 0], [0.018, 0.05], [0.03, 0.09]], METAL, 0x6a5a3a, { n: 8 }).pop(); }
  for (let i = 0; i < 9; i++) { const z = (i / 8 - 0.5) * 3.5; k.tube(Array.from({ length: 9 }, (_, j) => { const v = j / 8 * 2 - 1, p = skin(Math.sign(v) || 1, 1)(z / L / 2 + 0.5, Math.abs(v)); return [p[0], p[1] + 0.012, p[2]]; }), 0.017, TIMBER, 0x8a6038, { n: 6, seg: 16 }); }
  for (const z of [-1.05, -0.12, 0.62, 1.5]) k.box(0, 0.24, z, half(z) * 1.86, 0.035, 0.24, PLANK, 0xb58250, { along: 0 }); k.grid((u, v) => { const z = (v * 2 - 1) * 1.8, f = max(0, min(1, (-0.02 - keel(z)) / (top(z) - keel(z)))), w = sin(Math.acos(1 - f)) ** 0.8 * half(z) * 0.95; return [(u - 0.5) * 2 * w, -0.02, z]; }, 8, 26, PLANK, 0x94683e, { turn: true, flip: true });
  k.tube([[0, top(-L), -L], [0, 0.1, -L * 1.0], [0, -0.2, -L * 0.82]], 0.035, TIMBER, 0x5a3820, { n: 7 }); k.at(0, -0.07, -1.45).ringAt(0, 0, 0, 0.17, 0.02, ROPE, 0xb39a68, { axis: "y", seg: 22 }).ringAt(0, 0.035, 0, 0.14, 0.02, ROPE, 0xb39a68, { axis: "y", seg: 20 }).pop();
  for (const o of g.children) if (o !== g.children[0] && !n.oars.includes(o)) o.visible = false;
  const hull = k.mesh();
  hull.position.y = 0.13;
  g.children[0].position.y = -0.01;
  g.add(hull);
  for (const oar of n.oars) { const s = Math.sign(oar.position.x), w = new Kit(); w.tube([[-0.50 * s, 0, 0], [-0.30 * s, 0, 0]], 0.019, TIMBER, 0x8a6038, { n: 8 }); w.tube([[-0.30 * s, 0, 0], [0.2 * s, 0, 0], [1.35 * s, 0, 0]], 0.027, TIMBER, 0xc49a62, { n: 9 }); w.box(1.62 * s, -0.01, 0, 0.62, 0.15, 0.022, TIMBER, 0xc49a62, { along: 0, bevel: 0.009 }); w.ringAt(0, 0, 0, 0.032, 0.011, ROPE, 0x6a4a30, { axis: "x", seg: 12 }); const m = w.mesh(); oar.geometry = m.geometry; oar.material = m.material; oar.position.y = 0.58; oar.castShadow = true; }
  n.planed = true;
}
addDory();
