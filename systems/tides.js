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
  const wind = t * 0.028 + 0.5 * sin(t * 0.067);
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
  g.children[0].position.set(0, -0.14, 0.55);
}
addDory();
