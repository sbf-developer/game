// Weather moves through regimes. Each one is a handful of numbers, and the sky, the
// air, the drops, the ground and the wind all ease from one set to the next.
const weather = { rain: 0, wet: 0, cabin: false, cover: 0, gloom: 0, pools: 0, thunder: 0, dust: 0, mist: 0, fog: 0, kind: "clear", sight: 300, gale: 3, strikes: [] };
const snowfall = { value: 0 }, coverSky = { value: 0 }, gloomSky = { value: 0 }, poolLevel = { value: 0 };
// x: fog per metre, y: clear radius round someone indoors, z: ground mist per metre, w: how fast mist thins with height
const airFog = new Float32Array(4), airWant = [0, 0, 0, .3];
const airTint = { value: new T.Vector3() }, boltGlow = { value: new T.Vector4(0, 0, -1, 0) };
{
  // Every lit surface shares one fog: distance, thick banks and a mist that lies low.
  const C = T.ShaderChunk;
  for (const s of Object.values(T.ShaderLib)) if (s.uniforms?.fogColor) s.uniforms.airFog = { value: airFog };
  C.fog_pars_vertex += "\n#if defined(USE_FOG) && defined(FOG_EXP2)\nvarying vec3 vAirAt;\n#endif\n";
  C.fog_vertex += "\n#if defined(USE_FOG) && defined(FOG_EXP2)\nvAirAt=cameraPosition+mvPosition.xyz*mat3(viewMatrix);\n#endif\n";
  C.fog_pars_fragment += "\n#if defined(USE_FOG) && defined(FOG_EXP2)\nvarying vec3 vAirAt;uniform vec4 airFog;\n" + airGLSL() + "\n#endif\n";
  C.fog_fragment = `#ifdef USE_FOG
#ifdef FOG_EXP2
 float fogFactor=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
 fogFactor=1.-(1.-fogFactor)*exp(-airDepth(vAirAt));
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor)+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.0045*fogFactor;
#else
 float fogFactor=smoothstep(fogNear,fogFar,vFogDepth);
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor);
#endif
#endif`;
}
function airGLSL() {
  return `float airDepth(vec3 at){
 if(airFog.x+airFog.z<.00002)return 0.;
 vec3 way=at-cameraPosition;float len=length(way),run=max(0.,len-airFog.y);
 float drift_=.78+.22*sin(at.x*.043+1.7*sin(at.z*.031))*sin(at.z*.052+at.y*.09);
 float tau=airFog.x*run*drift_;
 float a=exp(-clamp(cameraPosition.y*airFog.w,-1.,30.)),b=exp(-clamp(at.y*airFog.w,-1.,30.)),k=way.y*airFog.w;
 return tau+airFog.z*run*drift_*(abs(k)>.02?(a-b)/k:a);}`;
}
// The dome and the open sea are drawn by hand, so they take the same air by hand.
for (const m of [sky.material, sea.material]) {
  Object.assign(m.uniforms, { airFog: { value: airFog }, airTint, boltGlow, cover: coverSky, gloom: gloomSky });
  m.fragmentShader = "uniform vec4 airFog,boltGlow;uniform vec3 airTint;uniform float cover,gloom;\n" + (m === sea.material ? airGLSL() : "") + m.fragmentShader;
}
sky.material.uniforms.rain = coverSky;
sea.material.uniforms.snowAtSea = snowfall;
sky.material.fragmentShader = sky.material.fragmentShader
  .replace("c=mix(c,storm,rain*.94);", "storm*=mix(1.20,.46,gloom);c=mix(c,storm,rain*.96);")
  .replace(/}\s*$/, `
 gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.030,.043,.064)*(.7+.7*cloud),cover*.93*(1.-lightness));
 float up_=max(0.,d.y),near_=.35+.65*pow(max(0.,dot(normalize(d.xz+1e-4),normalize(boltGlow.xy+1e-4))),3.);
 gl_FragColor.rgb+=vec3(.62,.70,.95)*boltGlow.w*near_*(.35+.8*cloud);
 float veil=airFog.x*46./(up_+.03)+airFog.z*exp(-max(0.,cameraPosition.y)*airFog.w)/airFog.w/(up_+.012);
 gl_FragColor.rgb=mix(gl_FragColor.rgb,airTint*(1.+.10*up_),1.-exp(-veil))+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.0045;
}`);
sea.material.fragmentShader = sea.material.fragmentShader
  .replace("rain*.76", "cover*.76").replace("spark*1.65*(1.-rain)", "spark*1.65*(1.-cover)")
  .replace(/}\s*$/, `
 if(cameraPosition.y>=0.){gl_FragColor.rgb*=1.-.40*gloom;gl_FragColor.rgb+=vec3(.30,.34,.46)*boltGlow.w;gl_FragColor.rgb=mix(gl_FragColor.rgb,airTint,1.-exp(-airDepth(p)));}
}`);

leavesMaterial.uniforms.airFog = { value: airFog };
leavesMaterial.fragmentShader = "uniform vec4 airFog;\n" + leavesMaterial.fragmentShader.replaceAll("smoothstep(9.,92.,depth)*.45", "max(smoothstep(9.,92.,depth)*.45,1.-exp(-(airFog.x+airFog.z*.4)*max(0.,depth-airFog.y)))");

// ---- Falling drops, flakes and blown sand ----
// Ribbons that face the eye. They wrap round the traveller but fall in the world.
const DROPS = 3200, BOX = [22, 16, 22], dropRun = { value: new T.Vector3() }, fallWay = { value: new T.Vector3(0, -9, 0) }, dropLook = { value: new T.Vector4(.006, .3, 1, 0) }, dropTint = { value: new T.Color(0xb5dbf5) };
const droplets = new T.BufferGeometry();
{
  const seed = new Float32Array(DROPS * 12), side = new Float32Array(DROPS * 8), I = [];
  for (let i = 0; i < DROPS; i++) { for (let k = 0; k < 4; k++) { seed.set([hash(i, 118) * 22, hash(i, 119) * 16, hash(i, 120) * 22], (i * 4 + k) * 3); side.set([k & 1 ? 1 : -1, k >> 1], (i * 4 + k) * 2); } const a = i * 4; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  droplets.setAttribute("position", new T.BufferAttribute(seed, 3)); droplets.setAttribute("side", new T.BufferAttribute(side, 2)); droplets.setIndex(I);
}
const shower = new T.Mesh(droplets, new T.ShaderMaterial({
  uniforms: { fell: dropRun, way: fallWay, look: dropLook, tint: dropTint, clock: time, intensity: rainAmount, daylight: sunLevel, glow: boltGlow },
  transparent: true, depthWrite: false, side: T.DoubleSide,
  // look: half width, streak length, flake, opacity
  vertexShader: `attribute vec2 side;uniform vec3 fell,way;uniform vec4 look;uniform float clock,daylight;varying float alpha;varying vec2 q;varying float flake;
 void main(){vec3 box=vec3(22.,16.,22.);float k=fract(position.x*7.13+position.z*3.7);
 vec3 swirl=look.z*vec3(.34*sin(clock*1.3+position.z*2.),.10*sin(clock*1.9+position.x),.34*cos(clock*1.1+position.x*2.));
 vec3 rel=mod(position+fell+swirl-cameraPosition,box)-.5*box;
 vec3 dir=normalize(way),eye=normalize(rel+vec3(1e-4)),across=normalize(cross(dir,eye)+vec3(1e-5));
 float w=look.x*(.65+.7*k),len=mix(look.y*(.7+.6*k),w*2.,look.z);vec3 along=mix(dir,normalize(cross(across,eye)),look.z);
 float d=length(rel);w=max(w,d*.0009);
 rel+=across*side.x*w+along*(side.y-.5)*len;q=vec2(side.x,side.y*2.-1.);flake=look.z;
 alpha=look.w*(.30+.70*daylight)*smoothstep(.6,2.2,d)*(1.-smoothstep(7.6,10.8,d));
 gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+rel,1.);}`,
  fragmentShader: `uniform vec3 tint;uniform float daylight;uniform vec4 glow;varying float alpha,flake;varying vec2 q;
 void main(){float a=mix((1.-q.x*q.x)*smoothstep(1.,.2,abs(q.y)),smoothstep(1.,.35,length(q)),flake);gl_FragColor=vec4(tint*(.34+.66*daylight)+glow.w*.5,alpha*a);}`
}));
shower.frustumCulled = false; shower.raycast = () => {}; shower.renderOrder = 6; scene.add(shower);

// ---- Where drops land: a crown that jumps and a ring that spreads ----
const SPLASH = 220, splashes = (() => {
  const g = new T.InstancedBufferGeometry(), at = new T.InstancedBufferAttribute(new Float32Array(SPLASH * 4).fill(-99), 4), size = new T.InstancedBufferAttribute(new Float32Array(SPLASH), 1);
  // Two crossed uprights and one flat square.
  g.setAttribute("position", new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0, -1, 0, -1, 1, 0, -1, -1, 0, 1, 1, 0, 1], 3)); g.setAttribute("face", new T.Float32BufferAttribute([0, 0, 0, 0, 1, 1, 1, 1], 1)); g.setIndex([0, 1, 2, 1, 3, 2, 4, 6, 5, 5, 6, 7]);
  at.setUsage(T.DynamicDrawUsage); size.setUsage(T.DynamicDrawUsage); g.setAttribute("spot", at); g.setAttribute("big", size); g.instanceCount = SPLASH;
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { clock: time, daylight: sunLevel }, vertexShader: `attribute vec4 spot;attribute float face,big;uniform float clock;varying vec2 q;varying float a,f;
 void main(){a=(clock-spot.w)/(.16+big*1.5);f=face;q=face<.5?vec2(position.x,position.y):position.xz;if(a<0.||a>1.){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec3 c=spot.xyz,right=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));
 vec3 p=face<.5?c+right*position.x*big*(.35+.75*a)+vec3(0.,position.y*big*1.15*sin(3.14159*min(1.,a*1.15)),0.):c+vec3(position.x,.012,position.z)*vec3(big*(.4+2.2*a),1.,big*(.4+2.2*a));
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float daylight;varying vec2 q;varying float a,f;void main(){float v;if(f<.5){float rim=.30+.62*q.y;v=(1.-smoothstep(.05,.26,abs(abs(q.x)-rim)))*(1.-q.y*.6)*(.55+.45*sin(q.x*23.))*(1.-a);}
 else{float r=length(q);v=(1.-smoothstep(.02,.16,abs(r-.78)))*(1.-a)*.55;}if(v<.02)discard;gl_FragColor=vec4(vec3(.78,.86,.92)*(.25+.75*daylight),v*.55);}` }));
  m.frustumCulled = false; m.raycast = () => {}; m.renderOrder = 5; scene.add(m); let k = 0, owed = 0;
  return { m, frame(dt, rate, big) {
    m.visible = rate > .5 || t - (this.last ?? -9) < 1; if (!dt || rate < .5) return; this.last = t; owed = min(26, owed + rate * dt); if (owed < 1) return;
    for (; owed >= 1; owed--) { const a = Math.random() * tau, r = .7 + 8.5 * Math.sqrt(Math.random()), u = x + r * cos(a) - sin(yaw) * 3.2, v = z + r * sin(a) - cos(yaw) * 3.2, h = ground(u, v); if (abs(h - y) > 5) continue; if (terraces.some(p => p.near(u, v, -1.5))) continue; const i = k++ % SPLASH; at.setXYZW(i, u, max(0, h) + .005, v, t); size.setX(i, big * (.6 + .8 * Math.random()) * (h < 0 ? 1.3 : 1)); }
    at.needsUpdate = size.needsUpdate = true;
  } };
})();

// ---- Lightning ----
// A stroke branches down from the cloud, lights land and cloud for an instant, and is heard as late as it is far.
const lightning = (() => {
  const MAX = 900, g = new T.BufferGeometry(), pos_ = new T.BufferAttribute(new Float32Array(MAX * 9), 3), m = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(0xdfe6ff).multiplyScalar(5), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false, toneMapped: false }));
  g.setAttribute("position", pos_); m.frustumCulled = false; m.visible = false; m.raycast = () => {}; scene.add(m); let next = 6, strokes = [], shown = 0, power = 0;
  function draw(from, to, thick) {
    let n = 0; const side = new Vec(-(to.z - cam.position.z), 0, to.x - cam.position.x).normalize(), add = (a, b, w0, w1) => { if (n + 6 > MAX * 3) return; const v = [a.clone().addScaledVector(side, -w0), a.clone().addScaledVector(side, w0), b.clone().addScaledVector(side, -w1), b.clone().addScaledVector(side, w1)]; for (const i of [0, 1, 2, 1, 3, 2]) pos_.setXYZ(n++, v[i].x, v[i].y, v[i].z); };
    const run = (a, b, w, steps, wild, depth) => { let p = a.clone(); const L = a.distanceTo(b); for (let i = 1; i <= steps; i++) { const u = i / steps, q = a.clone().lerp(b, u); if (i < steps) { q.addScaledVector(side, (Math.random() - .5) * L * wild); q.y += (Math.random() - .5) * L * wild * .4; } add(p, q, w * (1 - .45 * (u - 1 / steps)), w * (1 - .45 * u)); if (depth && Math.random() < .3) { const e = q.clone().addScaledVector(side, (Math.random() - .5) * L * .5); e.y -= L * (.10 + .20 * Math.random()); run(q, e, w * .42, 6, .10, 0); } p = q; } };
    run(from, to, thick, 22, .055, 1); g.setDrawRange(0, n); pos_.needsUpdate = true;
  }
  function strike(d, a = Math.random() * tau) {
    const u = x + sin(a) * d, v = z + cos(a) * d, seen = min(d, 430), to = new Vec(x + sin(a) * seen, 0, z + cos(a) * seen); to.y = d < 430 ? max(0, ground(to.x, to.z)) : 0; const from = to.clone().add(new Vec((Math.random() - .5) * seen * .3, seen < 160 ? 120 : 175, (Math.random() - .5) * seen * .3));
    draw(from, to, .12 + seen * .0021); power = .30 + .85 / (1 + d / 260); m.userData.fade = Math.exp(-airFog[0] * seen * .55); strokes = [0]; for (let i = 0, n = 1 + floor(Math.random() * 3); i < n; i++) strokes.push(strokes.at(-1) + .06 + Math.random() * .16); shown = t;
    boltGlow.value.set(sin(a), cos(a), 0, 0); const s = { at: t, d, a, heard: t + d / 343, done: false }; weather.strikes.push(s); if (weather.strikes.length > 12) weather.strikes.shift();
    if (d < 260 && typeof blaze !== "undefined" && ground(u, v) > 0) { impacts.spark?.(new Vec(u, ground(u, v) + .2, v), new Vec(0, 1, 0), 24, 0xfff0d0, 9); blaze.puff(new Vec(u, ground(u, v) + .4, v), new Vec(0, 1.5, 0), { from: .6, to: 4, life: 3, alpha: .5, rise: .8, tint: 0xb9b4aa }); }
    return s;
  }
  function frame(dt) {
    for (const s of weather.strikes) if (!s.done && t >= s.heard) { s.done = true; soundscape?.thunder?.(s.d, sin(s.a - yaw + PI) * -.7); }
    if (dt && weather.thunder > .55 && t > next) { next = t + 4 + Math.random() * 13; strike(Math.random() < .22 ? 65 + Math.random() * 220 : 300 + Math.random() * 1900); }
    if (dt && weather.thunder <= .55) next = max(next, t + 2);
    let f = 0; const age = t - shown; if (age >= 0 && age < 1.2) for (const s of strokes) if (age >= s) f = max(f, Math.exp(-(age - s) * 9) * (s ? .75 : 1)); f *= power; if (f < .004) f = 0; boltGlow.value.w = f; m.visible = f > .03 && realm === "home" && !inside; m.material.opacity = min(1, f * 3.2) * (m.userData.fade ?? 1);
    return f;
  }
  return { strike, frame, mesh: m };
})();
weather.strike = lightning.strike;

// ---- The regimes ----
//            cloud      dark       rain      drop     fog/m       ground mist  wind       gusts     sand     thunder
const regimes = {
  clear:    { cover: 0,   gloom: 0,   rain: 0,   size: .4, fog: 0,     mist: 0,   wind: .42, gusty: .35, dust: 0, thunder: 0 },
  breezy:   { cover: .10, gloom: 0,   rain: 0,   size: .4, fog: 0,     mist: 0,   wind: 1.25, gusty: .95, dust: 0, thunder: 0 },
  overcast: { cover: .82, gloom: .12, rain: 0,   size: .4, fog: .0009, mist: .05, wind: .70, gusty: .45, dust: 0, thunder: 0 },
  drizzle:  { cover: .88, gloom: .22, rain: .30, size: .12, fog: .0060, mist: .22, wind: .45, gusty: .30, dust: 0, thunder: 0 },
  rain:     { cover: .96, gloom: .42, rain: .85, size: .50, fog: .0040, mist: .10, wind: 1.10, gusty: .50, dust: 0, thunder: 0 },
  downpour: { cover: 1,   gloom: .72, rain: 1,   size: 1,  fog: .0130, mist: .30, wind: 1.45, gusty: .55, dust: 0, thunder: .3 },
  storm:    { cover: 1,   gloom: 1,   rain: .95, size: .85, fog: .0075, mist: .10, wind: 2.15, gusty: 1,   dust: 0, thunder: 1 },
  mist:     { cover: .12, gloom: 0,   rain: 0,   size: .4, fog: .0010, mist: 1,   wind: .16, gusty: .15, dust: 0, thunder: 0 },
  fog:      { cover: .70, gloom: 0,   rain: 0,   size: .4, fog: .0560, mist: .50, wind: .14, gusty: .15, dust: 0, thunder: 0 },
  flurries: { cover: .74, gloom: .10, rain: .38, size: .4, fog: .0040, mist: 0,   wind: .55, gusty: .60, dust: 0, thunder: 0 },
  blizzard: { cover: 1,   gloom: .35, rain: 1,   size: .3, fog: .0420, mist: .20, wind: 2.45, gusty: .75, dust: 0, thunder: 0 },
  dust:     { cover: .45, gloom: .05, rain: 0,   size: .4, fog: .0260, mist: 0,   wind: 2.05, gusty: .90, dust: 1, thunder: 0 }
};
const air = { ...regimes.clear }, regionsOfAir = [];
const odds = [ // spring, summer, autumn, winter
  { clear: 3, breezy: 2.2, overcast: 1.6, drizzle: 1.2, rain: 1.2, downpour: .6, storm: .35, fog: .5 }, { clear: 4.6, breezy: 1.8, overcast: 1, drizzle: .5, rain: .7, downpour: .7, storm: .7, fog: .2 },
  { clear: 1.8, breezy: 2.6, overcast: 1.8, drizzle: 1.4, rain: 1.6, downpour: .7, storm: .5, fog: 1.1 }, { clear: 2, breezy: 1.6, overcast: 2, drizzle: .8, rain: 1.6, downpour: .7, storm: .25, fog: .7 }];
let regimeNow = "clear", regimeUntil = 70, prefWas = prefs.weather, hurry = 0;
function nextRegime() {
  const o = { ...odds[day % 4] }, early = hours > 3 && hours < 9; o.fog *= early ? 3 : .5; o[regimeNow] = 0; if (regimeNow === "storm") o.downpour = 0;
  let sum = Object.values(o).reduce((a, b) => a + b, 0) * Math.random(); for (const k in o) if ((sum -= o[k]) <= 0) { regimeNow = k; break; }
  regimeUntil = t + ({ downpour: 45, storm: 80, fog: 70 }[regimeNow] ?? 85) + Math.random() * 110;
}
// What this kind of weather becomes over a given piece of land.
function localRegime(kind, u, v, literal) {
  const cold = province(u, v) === 2 || ground(u, v) > 26 || day % 4 === 3 && province(u, v) !== 3;
  if (cold) return regimes[{ drizzle: "flurries", rain: literal ? "rain" : "flurries", downpour: "blizzard", storm: "blizzard" }[kind] || kind];
  if (province(u, v) === 3) return regimes[{ storm: "dust", downpour: "dust", rain: literal ? "rain" : "breezy", drizzle: literal ? "drizzle" : "clear", fog: literal ? "fog" : "clear" }[kind] || kind];
  return regimes[kind];
}
// Places may bend the weather: fn(u, v) returns null or { k: 0..1, any regime numbers }.
weather.region = fn => { regionsOfAir.push(fn); return fn; };
// Warm, wet forest: mist under the leaves and a hard shower every few minutes.
weather.tropic = k => { const w = (t % 210) / 210, s = smooth(max(0, min(1, min((w - .62) * 14, (.86 - w) * 14)))); return { k, cover: mix(.30, 1, s), gloom: .55 * s, rain: s, size: 1, fog: mix(.0045, .012, s), mist: mix(.85, .35, s), wind: mix(.25, .8, s), gusty: .3 }; };
weather.regimes = regimes; weather.air = air;
// Go to a regime now, or let it blend in.
weather.set = (kind, at_once = false) => { if (!regimes[kind]) return false; regimeNow = kind; regimeUntil = t + 160; if (at_once) { Object.assign(air, targetAir(x, z)); weather.wet = max(weather.wet, air.rain * (1 - snowfall.value)); weather.settled = true; } return true; };
function targetAir(u, v) {
  const choice = prefs.weather, literal = choice !== "natural" && regimes[choice], kind = literal ? choice : regimeNow, base = localRegime(kind, u, v, literal), w = { ...base };
  weather.kind = Object.keys(regimes).find(k => regimes[k] === base) || kind;
  if (!literal) { // Still, clear dawns breed mist in the low ground on most days.
    const dawn = smooth(max(0, min(1, min((hours - 3.6) / 1.6, (9.6 - hours) / 2.2)))) * (hash(day, 77) > .3 ? 1 : .15); w.mist = max(w.mist, .85 * dawn * max(0, 1 - w.wind / 1.3) * (1 - w.rain) * (1 - w.dust)); }
  if (!literal || choice !== "clear") for (const f of regionsOfAir) { const q = f(u, v); if (q?.k > 0) for (const k in w) if (q[k] !== undefined) w[k] = mix(w[k], q[k], min(1, q.k)); }
  return w;
}
// ---- Wind ----
// The same slow turning the leaves see in their shader; see windWay in scenery.js.
const windAngle = () => .447 + .9 * sin(t * .0071) + .5 * sin(t * .0163);
Object.defineProperty(weather, "angle", { get: windAngle });
weather.wind = (u, v, h, out = new Vec()) => {
  const a = windAngle(), c = cos(a), s = sin(a), front = sin(u * .132 + v * .065 - t * 1.29), rush = .45 + .55 * smooth(max(0, min(1, (front + .8) / 1.71))), g = ground(u, v), H = h ?? max(0, g) + 1.6, high = max(0, H - max(0, g));
  // A hill upwind takes the wind, a crest and open height give it back.
  const up = ground(u - c * 13, v - s * 13), lee = max(0, min(1, (max(0, up) - H) / 6)), k = mix(1, rush * 1.32, .35 + .5 * air.gusty) * (1 - .72 * lee) * min(1.55, .82 + .05 * high ** .8), p = min(22, 5.2 * max(.05, windPower.value) * k), veer = .22 * sin(t * .63 + u * .021 + v * .017) * (.4 + air.gusty);
  return out.set(p * cos(a + veer), .10 * p * sin(t * .9 + u * .05), p * sin(a + veer));
};
// ---- Temperature, in degrees ----
// Season and hour set it, cloud flattens day and night, height and land shift it.
weather.temperature = (u = x, v = z, h) => {
  const p = province(u, v), H = h ?? max(0, ground(u, v)), jungle_ = jungleness(u, v), C = air.cover, sunny = cos((hours - 14.5) / 24 * tau), season_ = [9, 19, 9, -3][day % 4];
  let T_ = season_ + 6 * sunny * (1 - .6 * C) - 2.5 * C * max(0, sunny) - 2 * air.rain - .30 * max(0, H - 8);
  if (p === 2) T_ = min(T_ - 17, -2.5 + 2 * sunny); if (p === 3) T_ += 13 + 4 * sunny * (1 - C) + (day % 4 === 3 ? 8 : 0);
  return mix(T_, 25 + 3 * sunny, jungle_);
};
weather.damp = 0; weather.ice = 0; weather.drying = 0;
// Rain fills the hollows. Sun, warmth and wind empty them; frost only locks them.
function standingWater(dt) {
  const T_ = weather.temperature(x, z), warm = max(0, min(1.6, (T_ + 1) / 20)), sun_ = sunLevel.value * (1 - .85 * weather.cover) * max(0, solar.value.y > 0 ? 1 : 0), raining = weather.rain > .12;
  weather.drying = raining ? 0 : warm * (.22 + .95 * sun_ + .22 * min(2, windPower.value));
  weather.pools = max(0, min(1, weather.pools + dt * (raining ? .003 + .021 * weather.rain ** 1.5 : -.0006 - .0050 * weather.drying)));
  weather.damp = max(weather.pools, min(1, max(0, weather.damp + dt * (raining ? .012 + .05 * weather.rain : -.0004 - .0026 * weather.drying))));
  weather.ice = max(0, min(1, weather.ice + dt * (T_ < -.5 ? .02 + .01 * min(6, -T_) : T_ > .5 ? -.02 - .01 * min(8, T_) : 0)));
}
const mistTint = new T.Color(), breath_ = new Vec(); let indoors = 0, roofRadius = 0, bore = 0, boreAt = -9, boreWant = 0, flakes = 0, dustAt = 0;
function weatherFrame(dt) {
  if (prefs.weather !== prefWas) { prefWas = prefs.weather; hurry = t + 9; }
  if (dt && t > regimeUntil) nextRegime();
  const want = targetAir(x, z), pace = t < hurry ? 3.2 : 1, ease = (k, tc) => { air[k] = mix(air[k], want[k], 1 - Math.exp(-dt * pace / tc)); };
  // Cloud gathers first, the wind gets up, and only then does it rain.
  if (!weather.settled) { ease("cover", 9); ease("gloom", 10); ease("wind", 7); ease("gusty", 9); const ready_ = smooth(max(0, min(1, (air.cover - .3) / .4))); want.rain *= ready_; ease("rain", want.rain > air.rain ? 9 : 6); ease("size", 7); ease("fog", 12); ease("mist", 14); ease("dust", 8); ease("thunder", 8); } else weather.settled = false;
  const height = max(0, min(1, (88 - max(0, y - ground(x, z))) / 36)), amount = air.rain < .004 ? 0 : air.rain * height;
  snowfall.value =
    ground(x, z) > 26 ||
    province(x, z) === 2 ||
    (day % 4 === 3 && province(x, z) !== 3)
      ? 1
      : 0;
  weather.rain = amount * (1 - snowfall.value);
  weather.wet = mix(weather.wet, min(1, weather.rain * 1.05), 1 - Math.exp(-dt * (weather.rain > weather.wet ? 0.28 * (.3 + .7 * weather.rain) : 0.028)));
  if (dt) standingWater(dt);
  weather.cover = air.cover * height; weather.gloom = air.gloom * height; weather.thunder = air.thunder * height * (1 - snowfall.value); weather.dust = air.dust; weather.mist = air.mist; weather.fog = air.fog;
  rainAmount.value = amount; dampGround.value = weather.wet; coverSky.value = weather.cover; gloomSky.value = weather.gloom; poolLevel.value = weather.pools;
  windPower.value = max(.06, min(3.1, air.wind * (1 + air.gusty * (.34 * sin(t * .23) + .26 * sin(t * .79 + .4 * sin(t * .56)) + .16 * sin(t * 1.9)))));
  const cabin =
    shipFloor(x, z) > 0 &&
    abs(deckPoint()[1] - 5.5) < 1.72 &&
    abs(deckPoint()[0]) < 1.68 &&
    y < 4;
  weather.cabin = cabin;
  // Under a roof the air near you is clear, and the weather starts beyond the walls.
  const hall_ = max(foundry.within, annex.within), roofed = hall_ > .5 || !!shelter || cabin || !!railway.aboard || !!(passageDeck && !passageDeck.top);
  roofRadius = mix(roofRadius, hall_ > .5 ? 30 : shelter ? 9 : roofed ? 7 : 0, dt ? 1 - Math.exp(-dt * 4) : 1); indoors = mix(indoors, roofed ? 1 : 0, 1 - Math.exp(-dt * 4)); weather.indoors = indoors;
  if (t - boreAt > .25 || t < boreAt) { boreAt = t; const q = railPath.near(x, z, breath2); const b = q && q.d < 7 && y < q.y + 6 && y > q.y - 2 && railPath.inBore(q.s); boreWant = b ? smooth(min(1, min(q.s - b[0], b[1] - q.s) / 14)) : 0; }
  bore = mix(bore, boreWant, 1 - Math.exp(-dt * 4));
  weather.wind(x, z, y + 1.6, breath_); weather.gale = mix(weather.gale, breath_.length() * (1 - .85 * indoors) * (1 - bore), 1 - Math.exp(-dt * 2.2));

  // ---- Drops ----
  flakes = mix(flakes, snowfall.value, 1 - Math.exp(-dt * 1.6)); const sand = air.dust * (1 - amount), D = max(amount, sand * .8), big = air.size;
  const down = mix(mix(4.2, 11.5, big), mix(1.3, 2.4, amount), flakes), blow = mix(mix(.75, .42, big), .95, flakes);
  const wx = breath_.x * mix(blow, 1.5, sand), wz = breath_.z * mix(blow, 1.5, sand), wy = -mix(down, .35, sand); fallWay.value.set(wx, wy, wz);
  dropRun.value.x = (dropRun.value.x + wx * dt) % 22; dropRun.value.y = (dropRun.value.y + wy * dt) % 16; dropRun.value.z = (dropRun.value.z + wz * dt) % 22;
  dropLook.value.set(mix(mix(.0024, .0068, big), .022 + .008 * air.wind * amount * .4, flakes), mix(mix(mix(.10, .66, big), .16, flakes), .9, sand), max(0, flakes - sand) * (1 - .45 * min(1, max(0, air.wind - 1))), mix(mix(.46, .60, big), .85, flakes) * min(1, D * 3) * (sand > .5 ? .7 : 1));
  dropTint.value.set(0xb9d6e8).lerp(mistTint.set(0xffffff), flakes).lerp(mistTint.set(0xd9b27c), sand);
  shower.visible = D > 0.01 && !shelter && !cabin && foundry.within < .5 && annex.within < .5 && bore < .5 && cam.position.y > 0;
  if (shower.visible) droplets.setDrawRange(0, 6 * floor(DROPS * [.34, .68, 1][qualityIndex] * min(1, flakes > .5 ? .30 + .7 * D : D * mix(1.25, .92, big))));
  splashes.frame(dt, shower.visible && !snowfall.value && qualityIndex ? weather.rain * mix(18, 230, big) * (qualityIndex === 2 ? 1 : .6) : 0, mix(.014, .052, big));
  if (dt && sand > .3 && t > dustAt && typeof blaze !== "undefined" && !roofed) { dustAt = t + .16; const a = Math.random() * tau, r = 5 + Math.random() * 16, u = x + r * cos(a) - breath_.x, v = z + r * sin(a) - breath_.z, h = ground(u, v); if (h > .3) blaze.puff(new Vec(u, h + .3, v), new Vec(breath_.x * .8, .2, breath_.z * .8), { from: .7, to: 4.5, life: 2.6, alpha: .20 * sand, rise: .12, drag: .4, tint: 0xcaa471, drift: .6 }); }
  const flash = lightning.frame(dt);

  // ---- Light and air ----
  const day_ = sunLevel.value, C = weather.cover; airWant[0] = air.fog * height * (1 - bore); airWant[1] = roofRadius; airWant[2] = air.mist * .062 * (1 - bore); airWant[3] = .27;
  if (cam.position.y < 0) { weather.sight = 40; return; }
  const dusk = 1 - smooth(min(1, abs(solar.value.y) * 2.65));
  const valley = max(0, 1 - max(0, y) / 42);
  scene.fog.density *= 1 + valley * (0.46 * dusk + 0.75 * amount) + 34 * air.fog * (1 - indoors) * height;
  scene.fog.color.lerp(mistTint.set(0xffbf93), dusk * day_ * 0.59 * (1 - .8 * C));
  scene.fog.color.lerp(mistTint.set(0xb3bfc6).lerp(greyTint.set(0x54636f), weather.gloom).multiplyScalar(0.10 + 0.90 * day_), C * 0.88);
  const thick = min(1, air.fog / .03); scene.fog.color.lerp(mistTint.set(0xc6ced1).lerp(greyTint.set(0x8795a3), amount * snowfall.value).multiplyScalar(.07 + .93 * day_), thick * .75 * (1 - air.dust));
  scene.fog.color.lerp(mistTint.set(0xcda878).multiplyScalar(.07 + .93 * day_), air.dust * .88); if (flash) scene.fog.color.lerp(mistTint.set(0xc8d2f4), min(.8, flash * .8));
  sun.intensity *= 1.24 - .52 * C - .58 * weather.gloom - .45 * thick * (1 - C * .5); sun.intensity = max(.10, sun.intensity);
  sun.color.set(0xffebcc).lerp(mistTint.set(0xff9254), dusk * 0.82 * (1 - .7 * C));
  sun.color.lerp(mistTint.set(0xc9d8ed), C * 0.8).lerp(mistTint.set(0xe8bd82), air.dust * .7);
  ambient.intensity *= 0.83 + 0.16 * C - .42 * weather.gloom + .10 * thick;
  if (flash) { const f = flash * (1 - .7 * indoors) * (1 - bore); ambient.intensity += 4.6 * f; sun.intensity += 3.4 * f; sun.color.lerp(mistTint.set(0xd6e0ff), min(1, f * 2)); }
  // How far a person can make out another person.
  const eye = cam.position.y, layer = airWant[2] * Math.exp(-max(0, eye - 1) * airWant[3]); weather.sight = max(12, min(300, 1 / Math.sqrt((scene.fog.density / 1.73) ** 2 + ((airWant[0] + layer * .8) / 3) ** 2) * (1 - .25 * amount)));
}
const breath2 = {}, greyTint = new T.Color();
// Rooms, other realms and deep water draw the same materials without the weather in them.
scene.onBeforeRender = () => { const on = realm === "home" && !inside && cam.position.y >= 0; for (let i = 0; i < 4; i++) airFog[i] = i === 3 ? airWant[3] : on ? airWant[i] : 0; airTint.value.set(scene.fog.color.r, scene.fog.color.g, scene.fog.color.b); if (!renderer.getRenderTarget()) { mistTint.copy(scene.fog.color).convertLinearToSRGB(); airTint.value.set(mistTint.r, mistTint.g, mistTint.b); } };
