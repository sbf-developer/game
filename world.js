const T = THREE,
  { sin, cos, floor, abs, max, min, hypot, PI } = Math,
  tau = PI * 2;
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(69, 1, 0.08, 900),
  renderer = new T.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
// Reading compile logs makes the page wait for the driver. Tests switch this on.
renderer.debug.checkShaderErrors = false;
renderer.toneMapping=T.ACESFilmicToneMapping;
// Every lit surface pays for every lamp the renderer knows of, near or far, lit or
// not, and a change in their number rebuilds every shader. So lamps keep their own
// brightness and place, and the few that matter most here are lent four real lights.
const lamps = (() => {
  const all = [], POOL = 4, Point = T.PointLight, pool = Array.from({ length: POOL }, () => new Point(0xffffff, 0, 10)), held = Array(POOL).fill(null), at = new T.Vector3(), here = new T.Vector3();
  T.PointLight = class extends Point { constructor(...a) { super(...a); all.push(this); } };
  pool.forEach(l => scene.add(l));
  function shown(l) { let o = l; for (; o.parent; o = o.parent) if (!o.visible) return o.parent === scene || o === scene ? 0 : lost(o); return o === scene ? (l.visible ? 1 : 0) : -1; }
  function lost(o) { while (o.parent) o = o.parent; return o === scene ? 0 : -1; }
  function frame() {
    cam.getWorldPosition(here); const want = [];
    for (const l of all) {
      const s = shown(l); l.layers.set(s < 0 ? 0 : 31); if (s < 1 || l.intensity <= .01) continue;
      l.getWorldPosition(at); const d = Math.max(0, at.distanceTo(here) - (l.distance || 12) * .6); if (d > 70) continue;
      want.push([l.intensity * (held.includes(l) ? 1.35 : 1) / (1 + d * d * .06), l]);
    }
    want.sort((a, b) => b[0] - a[0]); const keep = want.slice(0, POOL).map(w => w[1]);
    for (let i = 0; i < POOL; i++) if (held[i] && !keep.includes(held[i])) held[i] = null;
    for (const l of keep) if (!held.includes(l)) held[held.indexOf(null)] = l;
    pool.forEach((p, i) => { const l = held[i]; if (!l) { p.intensity = 0; return; } l.getWorldPosition(p.position); p.color.copy(l.color); p.intensity = l.intensity; p.distance = l.distance; p.decay = l.decay; });
  }
  return { frame, all, pool, held };
})();
const canvas = renderer.domElement;
document.body.prepend(canvas);
scene.fog = new T.FogExp2(0xffe6c6, 0.0062);
const sun = new T.DirectionalLight(0xffebbd, 2.1);
sun.position.set(45, 55, -55);
scene.add(sun, new T.HemisphereLight(0xfffaff, 0x9392ba, 1.65));
const sky = new T.Mesh(
  new T.SphereGeometry(680, 32, 20),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);}`,
    fragmentShader: `varying vec3 v;
 void main(){vec3 d=normalize(v);float r=distance(d,normalize(vec3(.48,.295,-1.)));
 vec3 c=mix(vec3(.71,.84,.91),vec3(.195,.59,.78),smoothstep(-.02,.52,d.y));
 c+=vec3(.47,.27,.12)*exp(-4.3*r)+vec3(.7,.74,.56)*(1.-smoothstep(.043,.046,r));
 gl_FragColor=vec4(c,1.);}`,
  }),
);
scene.add(sky);
const time = { value: 0 };
const sea = new T.Mesh(
  new T.PlaneGeometry(1100, 1100),
  new T.ShaderMaterial({
    uniforms: { t: time },
    side: T.DoubleSide,
    vertexShader: `varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float t;varying vec3 p;
 void main(){vec3 d=normalize(p-cameraPosition);float l=distance(p,cameraPosition);
 float w=sin(p.z*6.+t*1.6+sin(p.x*2.+t))+sin(p.x*3.+p.z*11.-t);
 vec3 c=mix(vec3(.05,.52,.57),vec3(.32,.85,.77),clamp(-d.y+.06*w,0.,1.));
 c+=vec3(1.,.84,.56)*smoothstep(1.46,1.95,w)*(.22+exp(-10.*abs(d.x-.43)));
 gl_FragColor=vec4(mix(c,vec3(1.,.9,.78),smoothstep(35.,225.,l)),1.);}`,
  }),
);
sea.rotation.x = -PI / 2;
scene.add(sea);
function hash(x, z) {
  let h = (Math.imul(x, 374761393) + Math.imul(z, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const mix = (a, b, f) => a + (b - a) * f,
  smooth = (f) => f * f * (3 - 2 * f);
function noise(x, z, s) {
  x /= s;
  z /= s;
  let a = floor(x),
    b = floor(z),
    u = smooth(x - a),
    v = smooth(z - b);
  return mix(
    mix(hash(a, b), hash(a + 1, b), u),
    mix(hash(a, b + 1), hash(a + 1, b + 1), u),
    v,
  );
}
// Cache exact grid samples in a fixed-size rolling window.
const gridX = new Float64Array(65536).fill(NaN),
  gridZ = new Float64Array(65536),
  gridY = new Float64Array(65536);
// The foundry stands on a made terrace inside the eastern loop of the railway, downwind of
// every town, so its smoke blows out over the lake.
const foundryPlot = { x: 376, z: 89, h: 11.4, a: 21, b: 14, near(u, v, r = 0) { return Math.abs(u - this.x) < this.a + r && Math.abs(v - this.z) < this.b + r; } };
// Made ground for buildings and fields: level inside a by b, eased into the land around it.
const plotOf = (x, z, h, a, b) => ({ x, z, h, a, b, near: foundryPlot.near });
const hotelPlot = plotOf(162.5, -20, 3.2, 18.5, 14), farmPlot = plotOf(110, 190, 6.5, 17, 15), museumPlot = plotOf(166, 130, 8.4, 22, 14), millPlot = plotOf(-54, 40, 3.4, 8, 8), gardenPlot = plotOf(122, -18, 3, 21, 14), towerPlot = plotOf(279, 38, 9.1, 11, 10), terraces = [foundryPlot, hotelPlot, farmPlot, museumPlot, millPlot, gardenPlot, towerPlot];
// The bathing beach below the hotel: a dry berm, a gentle foreshore and a long shallow.
const beachPlot = { x: 163, z: -52, a: 17, b: 16, near: foundryPlot.near, profile: (v) => { const s = -36 - v; return s < 15 ? mix(1.7, 0.5, Math.max(-0.4, s / 15)) : s < 22 ? mix(0.5, -0.62, (s - 15) / 7) : mix(-0.62, -2.6, (s - 22) / 12); } };
function beachGrade(u, v, h) {
  const edge = Math.max(Math.abs(u - beachPlot.x) - beachPlot.a, Math.abs(v - beachPlot.z) - beachPlot.b);
  if (edge >= 10) return h;
  const sand = Math.max(-3.4, beachPlot.profile(v)) + 0.05 * Math.sin(u * 0.9 + 0.6 * Math.sin(v * 0.4));
  return mix(sand, h, smooth(Math.max(0, edge / 10)));
}
// A warm hollow on the southern shore where the forest never loses its leaves.
// A brook drops off a low bluff into a pool, and a creek carries it west to the sea.
const junglePlot = { x: 120, z: 345, r: 82, pool: { x: 130, z: 337, a: 11, b: 8 } };
function jungleness(u, v) {
  const d = Math.hypot(u - junglePlot.x, v - junglePlot.z);
  if (d > 92) return 0;
  return 1 - smooth(Math.min(1, Math.max(0, (d + 14 * (noise(u + 77, v, 19) - 0.5) - 56) / 26)));
}
const creekLine = (u) => 341 + 8 * Math.sin((124 - u) / 19) - (124 - u) * 0.1;
function jungleGrade(u, v, h) {
  const d = Math.hypot(u - junglePlot.x, v - junglePlot.z), ease = (e) => smooth(Math.min(1, Math.max(0, e)));
  if (d < 100) {
    const p = junglePlot.pool, a = u - p.x, b = v - p.z;
    let j = 1.9 + 2.4 * noise(u + 31, v, 29) + 0.9 * noise(u + 9, v, 11) + 0.7 * ease((d - 20) / 40);
    const bluff = ease((-b - 7.6) / 3) * (1 - ease((Math.abs(a) - 15) / 13)) * (1 - ease((-b - 27) / 20));
    j += 6.6 * bluff;
    j -= 0.75 * bluff * (1 - ease((Math.abs(a - 1.6 * Math.sin((b + 10) / 6)) - 0.7) / 1.9));
    j = mix(-2.1, j, ease((Math.hypot(a / p.a, b / p.b) - 0.5) / 0.62));
    h = mix(j, h, ease((d - 60) / 36));
  }
  if (u > -34 && u < 126 && v > 300 && v < 372) {
    const w = Math.abs(v - creekLine(u));
    if (w < 12) h = Math.min(h, mix(-0.62, Math.max(h, 0.5), ease((w - 1.3) / 5.5)));
  }
  return h;
}
function railReserve(u, v, wide = 9) {
  if (terraces.some((p) => p.near(u, v, 1.2)) || beachPlot.near(u, v, 1.2)) return true;
  if(u>=206&&u<=248&&v>=0&&v<=5)return true;
  const q = railPath.near(u, v, railSpot);
  if (!q || railPath.inBore(q.s)) return false;
  return q.d <= (railPath.stops.some((a) => abs(a - q.s) < 29) ? 16 : wide);
}
const railSpot = {}, railShelf = {};
// Open ground where armies can meet: a stretch of dunes by the western toll
// road, and a sea meadow below the Alder capital. Gently rolling, never flat.
const plains = [
  { name: "Saffron Flats", x: -300, z: 72, w: 62, d: 50, h: 8.6 },
  { name: "Long Meadow", x: 172, z: 172, w: 46, d: 38, h: 7.2 },
];
function plainEdge(u, v, o) {
  const a = Math.abs(u - o.x) - o.w + 12, b = Math.abs(v - o.z) - o.d + 12;
  return Math.hypot(Math.max(0, a), Math.max(0, b)) + Math.min(0, Math.max(a, b)) - 12;
}
// Levelled last of all, so no bank, valley or meadow runs through a floor.
function terraced(u, v, h) {
  h = beachGrade(u, v, h);
  for (const p of terraces) {
    const edge = Math.max(Math.abs(u - p.x) - p.a, Math.abs(v - p.z) - p.b);
    if (edge < 10) h = mix(p.h, h, smooth(Math.max(0, edge / 10)));
  }
  return h;
}
function plainGrade(u, v, h) {
  // The building plot was levelled before the masons came.
  const pad = Math.hypot(u + 4, v - 64);
  if (pad < 21) h = mix(16.7, h, smooth(Math.max(0, (pad - 10.5) / 10.5)));
  for (const o of plains) {
    const e = plainEdge(u, v, o);
    if (e > 30) continue;
    const roll = o.h + 0.9 * Math.sin(u / 21 + 1) + 0.7 * Math.cos(v / 17) + 0.25 * noise(u, v, 8);
    return mix(roll, h, smooth(Math.min(1, Math.max(0, e / 30))));
  }
  return h;
}
// Bridge ends and building plots stay clear of trees, houses and boulders.
const plots = [[-4, 64, 9], [-98, 65, 4], [-64, 99, 4], [33, -89, 5], [5, -61, 5], [-7, -55, 4], [-7, -27, 4], [88, -36, 4], [64, -12, 4],
  [-92, 71, 4], [-87, 76, 4], [-81, 82, 4], [-75, 88, 4], [-70, 93, 4], [27, -83, 4], [19, -75, 5], [11, -67, 4],
  [-7, -48, 3], [-7, -41, 4], [-7, -34, 3], [82, -30, 4], [76, -24, 4], [70, -18, 4]];
const onPlain = (u, v, wide = 2) => plains.some((o) => plainEdge(u, v, o) < wide) || plots.some((p) => Math.hypot(u - p[0], v - p[1]) < p[2] + wide * 0.5);
// Cut, fill or leave the land alone: a tunnel keeps its mountain, a viaduct its valley.
function railGrade(u, v, h) {
  const q = railPath.near(u, v, railShelf);
  if (!q) return h;
  const stop = min(...railPath.stops.map((a) => abs(a - q.s)));
  if (q.s < 374 && u < 392) {
    const edge = min(abs(v - 16) - 6, max(abs(v - 16) - 16, stop - 26));
    return mix(q.y, h, smooth(min(1, max(0, edge / 8, (2 - v) / 6))));
  }
  const bore = railPath.inBore(q.s), span = railPath.onSpan(q.s);
  if (bore && q.s > bore[0] + 1 && q.s < bore[1] - 1) return h;
  if (span && q.s > span[0] + 3 && q.s < span[1] - 3) return q.d < 8 ? min(h, q.y - 3) : h;
  const edge = min(q.d - 5.8, max(q.d - 16, stop - 26)), wide = 3.5 + min(15, abs(h - q.y) * 0.7);
  return mix(q.y, h, smooth(min(1, max(0, edge / wide))));
}
// While someone is inside a tunnel, the floor beneath them is the track bed.
let boreOpen = false;
const boreSpot = {};
function boreFloor(u, v) {
  const q = railPath.near(u, v, boreSpot);
  return q && q.d < 5.3 && railPath.inBore(q.s) ? q.y : null;
}
// Soil cuts share the two-metre lattice used for walking, rendering and Rapier.
const soilCuts=new Map();
function tillSoil(u,v,sign){
  const a=floor(u/2)*2,b=floor(v/2)*2;
  for(let i=a;i<=a+2;i+=2)for(let j=b;j<=b+2;j+=2){
    const key=i+","+j,depth=(soilCuts.get(key)||0)+sign*.18*max(0,1-hypot(u-i,v-j)/2.5);
    if(depth<.00001)soilCuts.delete(key);else soilCuts.set(key,depth);
    gridX[((i>>1)&255)+(((j>>1)&255)<<8)]=NaN;
  }
  for(const c of chunks.values()){
    if(abs(c.a*size+16-u)>21||abs(c.b*size+16-v)>21)continue;
    const g=c.land.geometry,p=g.attributes.position,count=6*(size/2)**2;
    for(let i=0;i<count;i++){
      const X=p.getX(i),Z=p.getZ(i);
      if(abs(X-u)<=2&&abs(Z-v)<=2)p.setY(i,height(X,Z));
    }
    finishGround(g,count);
    p.needsUpdate=g.attributes.normal.needsUpdate=true;
    dynamics.invalidate(c);
  }
  for(const o of holes)o.m.position.y=ground(o.u,o.v)-o.base;
  renderer.shadowMap.needsUpdate=true;
}
function height(x, z) {
  const slot = ((x >> 1) & 255) + (((z >> 1) & 255) << 8);
  if (gridX[slot] === x && gridZ[slot] === z) return gridY[slot];
  gridX[slot] = x;
  gridZ[slot] = z;
  const h=terraced(x,z,civic.level(x,z,valleyLevel(x,z,railGrade(x,z,jungleGrade(x,z,plainGrade(x,z,passHeight(x,z,sculpt(x,z,sampleHeight(x,z)))))))));
  const base=typeof kingdoms==="undefined"?h:forts.grade(x,z,kingdoms.level(x,z,h));
  return gridY[slot]=soilCuts.size?base-min(.24,soilCuts.get(x+","+z)||0):base;
}
function sampleHeight(x, z) {
  let coast =
    sin((z + 13) / 48) +
    0.48 * cos(x / 34 + z / 55) +
    0.65 * sin(x / 68) +
    noise(x, z, 24) * 0.8 -
    0.45;
  let peaks = max(0, noise(x + 92, z + 17, 86) - 0.48);
  return (
    39 *
      Math.exp(-((z + 112 + 15 * sin(x / 13)) ** 2) / 550) *
      (0.4 + noise(x, z, 16)) +
    coast * 7 +
    (province(x, z) === 1
      ? max(
          0,
          1 -
            abs(((((x + 24 * sin(z / 70) + 288) % 1152) + 1152) % 1152) - 576) /
              144,
        ) *
        noise(x, z, 41) *
        38
      : 0) +
    peaks * peaks * 240 +
    noise(x, z, 8) * 1.3 -
    0.6
  );
}
// Match the diagonal of each rendered terrain cell.
let scarDrop = null; // set by scars.js while a blast bowl lies open
function ground(x, z) {
  const h = groundRaw(x, z); return scarDrop ? h + scarDrop(x, z) : h;
}
function groundRaw(x, z) {
  if (boreOpen) { const f = boreFloor(x, z); if (f !== null) return f; }
  let a = floor(x / 2) * 2,
    b = floor(z / 2) * 2,
    u = (x - a) / 2,
    v = (z - b) / 2;
  if (u + v > 1) {
    a += 2;
    b += 2;
    u = 1 - u;
    v = 1 - v;
    return (
      height(a, b) * (1 - u - v) + height(a - 2, b) * u + height(a, b - 2) * v
    );
  }
  return (
    height(a, b) * (1 - u - v) + height(a + 2, b) * u + height(a, b + 2) * v
  );
}
const mat = new T.MeshLambertMaterial({
  vertexColors: true,
  side: T.DoubleSide,
});
let pos = [],
  colors = [];
const tint = new T.Color();
function tri(a, b, c, col) {
  pos.push(...a, ...b, ...c);
  tint.set(col);
  for (let i = 0; i < 3; i++) colors.push(tint.r, tint.g, tint.b);
}
function mesh(material = mat) {
  let g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  if (headPatch) material = dress(g, material);
  pos = [];
  colors = [];
  return new T.Mesh(g, material);
}
function ring(x, y, z, r, h, s, col, n = 7, depth = 1, dx = 0, dz = 0) {
  function point(i, t) {
    let a = ((i + 0.5) * tau) / n,
      k = t ? s : r;
    return [
      x + dx * t + k * cos(a),
      y + t * h,
      z + dz * t + k * sin(a) * depth,
    ];
  }
  for (let i = 0; i < n; i++) {
    let a = point(i, 0),
      b = point(i + 1, 0),
      c = point(i, 1),
      d = point(i + 1, 1);
    if (r) tri(a, c, b, col);
    if (s) tri(c, d, b, col);
  }
}
function oval(x, y, z, r, h, d, col, n = 7) {
  ring(x, y - h, z, 0, h, r, col, n, d / r);
  ring(x, y, z, r, h, 0, col, n, d / r);
}
function box(x, y, z, w, h, d, c) {
  ring(x, y, z, w * 0.7071, h, w * 0.7071, c, 4, d / w);
  ring(x, y + h, z, w * 0.7071, 0, 0, c, 4, d / w);
}
const chunks = new Map(),
  size = 32;
function chunk(a, b) {
  const open = boreOpen; boreOpen = false; const c = buildChunk(a, b); boreOpen = open; return c;
}
function buildChunk(a, b) {
  let objects = [],
    seed = (hash(a, b) * 4294967296) >>> 0;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function add(name, x, z, r = 0, h = 0) {
    let y = ground(x, z);
    objects.push({
      name,
      x,
      y,
      z,
      r,
      h,
      id: a + "," + b + ":" + objects.length,
    });
    return objects.at(-1);
  }
  let X = a * size,
    Z = b * size;
  for (let x = X; x < X + size; x += 2)
    for (let z = Z; z < Z + size; z += 2) {
      let A = [x, height(x, z), z],
        B = [x, height(x, z + 2), z + 2],
        C = [x + 2, height(x + 2, z), z],
        D = [x + 2, height(x + 2, z + 2), z + 2];
      rand();
      for (let v of [A, B, C, B, D, C]) {
        let [u, w, l] = v;
        let f = noise(u + 500, l, 13),
          rough = noise(u, l, 4);
        let col = tint
          .set(0x537947)
          .lerp(new T.Color(0xb9bf61), min(1, f * 0.93 + rough * 0.25));
        if (w < 1.6) col.lerp(new T.Color(0xe4cc9d), min(1, (1.6 - w) * 0.85));
        if (w > 12)
          col.lerp(new T.Color(0x756f70), min(1, (w - 12 + rough * 4) / 8));
        if (w > 25)
          col.lerp(new T.Color(0xe8ecf1), min(1, (w - 25 + rough * 6) / 9));
        terrainTint(col, u, l, w);
        const wood = jungleness(u, l);
        if (wood > 0) col.lerp(new T.Color(0x3d3a1c), wood * 0.9 * min(1, max(0, w + 0.3)));
        pos.push(...v);
        colors.push(col.r, col.g, col.b);
      }
    }
  const terrainVertices = pos.length / 3;
  let actors = [];
  if(alpineChunk(X,Z,add)){
    const land=mesh([landscape,finish.architecture]),end=land.geometry.attributes.position.count;
    land.geometry.addGroup(0,terrainVertices,0);
    land.geometry.addGroup(terrainVertices,end-terrainVertices,1);
    finishGround(land.geometry,terrainVertices);windWeights(land,objects);
    for(const obj of objects)obj.land=land;
    land.castShadow=land.receiveShadow=true;scene.add(land);
    if(X===192&&Z===-352){
      spawn("Wayfarer",206,-346,2);
      Object.assign(actors.at(-1),{role:"Innkeeper",region:1,pub:objects.find(o=>o.hall)});
    }
    chunks.set(a+","+b,{a,b,land,objects,actors,meadow:[],detailStart:end});
    return;
  }
  if (typeof jungle !== "undefined" && jungle.site(X, Z)) {
    jungle.build(X, Z, add);
    const land = mesh(landscape);
    finishGround(land.geometry, terrainVertices); windWeights(land, objects);
    for (const obj of objects) { obj.land = land; if (harvested.has(obj.id)) erase(obj); }
    land.castShadow = land.receiveShadow = true; scene.add(land);
    const c = { a, b, land, objects, actors, meadow: [], detailStart: terrainVertices };
    jungle.populate(X, Z, spawn, actors, objects, c);
    chunks.set(a + "," + b, c);
    return;
  }
  const quarter=kingdoms.site(X+16,Z+16);
  if(quarter){
    const buildings=kingdoms.build(quarter,add);
    const land=mesh([landscape,finish.architecture]),end=land.geometry.attributes.position.count;
    land.geometry.addGroup(0,terrainVertices,0);
    land.geometry.addGroup(terrainVertices,end-terrainVertices,1);
    finishGround(land.geometry,terrainVertices);windWeights(land,objects);
    for(const obj of objects){obj.land=land;if(harvested.has(obj.id))erase(obj);}
    land.castShadow=land.receiveShadow=true;scene.add(land);
    kingdoms.populate(quarter,buildings,spawn,actors);
    chunks.set(a+","+b,{a,b,land,objects,actors,meadow:[],detailStart:end});
    return;
  }
  if(civic.site(X+16,Z+16)){
    const o=civic.build(a,b,add);
    const land=mesh([landscape,finish.architecture,civic.glass]),end=land.geometry.attributes.position.count;
    land.geometry.addGroup(0,terrainVertices,0);
    land.geometry.addGroup(terrainVertices,(o?.glassStart??end)-terrainVertices,1);
    if(o)land.geometry.addGroup(o.glassStart,end-o.glassStart,2);
    finishGround(land.geometry,terrainVertices);windWeights(land,objects);
    for(const obj of objects)obj.land=land;
    land.castShadow=land.receiveShadow=true;scene.add(land);
    civic.populate(o,spawn,actors);
    chunks.set(a+","+b,{a,b,land,objects,actors,meadow:[],detailStart:end});
    return;
  }
  if(lianzhou(X,Z)){
    const hall=lotusCity.district(a,b,add);
    const land=mesh([landscape,lotusCity.material()]);
    land.geometry.addGroup(0,terrainVertices,0);
    land.geometry.addGroup(terrainVertices,land.geometry.attributes.position.count-terrainVertices,1);
    finishGround(land.geometry,terrainVertices);
    windWeights(land,objects);
    for(const o of objects)o.land=land;
    land.castShadow=land.receiveShadow=true;
    scene.add(land);
    lotusCity.populate(hall,spawn,actors);
    chunks.set(a+","+b,{a,b,land,objects,actors,meadow:[],detailStart:land.geometry.attributes.position.count});
    return;
  }
  const ward=forts.district(X+16,Z+16);
  const estates=(a===1&&b===-3)||(a===9&&b===-1);
  const planned=ward||estates;
  let capital=ward ? b===-1 : !estates&&hash(a+137,b)<.042;
  let k = province(X + 16, Z + 16);
  const rural = !planned && !capital && hash(a + 194, b - 70) < 0.076;
  if (planned || capital || rand() < 0.085 || rural) {
    let sites = capital
      ? [
          [16, 15, 1],
          [6, 17],
          [25, 18],
          [6, 26],
          [24, 26],
        ]
      : [
          [6, 17],
          [15, 9],
          [24, 18],
        ];
    if (capital) {
      sites.push([5, 6], [14, 5], [24, 6]);
    } else if (rural)
      sites = [
        [6, 12],
        [24, 11],
      ];
    if(ward)sites=a===0&&b===-1?
      [[16,15,1],[8,17,0,"Hearth inn"],[26,18,0,"Star archive"],[24,6,0,"Dawn cathedral"],[8,25,0,"Guild armoury"]]:
      a===0?[[9,11,0,"Royal library"],[22,10,0,"Cloth market"],[27,10,0,"Weaver’s cottage"],[8,19,0,"Crown stables"],[26,19,0,"Guild residence"]]:
      [[16,15,1],[8,9,0,"Royal library"],[25,10,0,"Hill monastery"],[7,22,0,"Crown stables"],[25,23,0,"Guild armoury"]];
    if(estates)sites=a===1?[[7,9,0,"Farmstead"],[24,8,0,"Granary"]]:[[22,7,0,"Farmstead"],[23,23,0,"Granary"]];
    for (let [u, v, keep,plannedName] of sites) {
      let x = X + u,
        z = Z + v,
        y = ground(x, z);
      if (
        (!planned && railReserve(x, z, 14)) || (!planned && onPlain(x, z, 9)) || y < 0.84 ||
        y > 23 ||
        abs(ground(x, z + 3) - y) > 2.5 ||
        abs(ground(x - 2, z) - ground(x + 2, z)) > 2.65
      )
        continue;
      let name = keep
        ? realms[k][0] + " Keep"
        : u === 25 || u === 15
          ? "Star archive"
          : u === 6
            ? "Hearth inn"
            : u === 24
              ? "Guild hall"
              : "Weaver’s cottage";
      if (u === 6 && v === 26) name = "Crown stables";
      if (!capital && u === 6)
        name = ["Sun chapel", "Royal library", "Cloth market", "Crown stables"][
          Math.floor(hash(a + 55, b) * 4)
        ];
      if (u === 24) name = "Guild armoury";
      if (rural) name = u === 6 ? "Farmstead" : "Granary";
      if (capital && v <= 6)
        name =
          u === 5 ? "Cloth market" : u === 14 ? "Royal library" : "Sun chapel";
      if (name === "Sun chapel")
        name = capital
          ? "Dawn cathedral"
          : hash(x, z) < 0.51
            ? "Hill monastery"
            : name;
      if(plannedName)name=plannedName;
      if (!keep && !planned && hallPlan(name)) {
        const h = hallPlan(name);
        if (hallDeck(x, z, h) - footing(x, z, h.width, -h.back, 5) > 4.2) name = "Weaver’s cottage";
      }
      if (!keep && !planned && !hallPlan(name) && deck(x, z) - footing(x, z, 2.2, -2.2, 3.6) > 3.4) continue;
      const hall = hallPlan(name),
        floorY = hall ? hallDeck(x, z, hall) : deck(x, z);
      const masonryStart = pos.length;
      if (keep) citadel(x, y, z, k);
      else if (hall) buildHall(x, floorY, z, hall);
      else drawHouse(x, floorY, z, name, k);
      add(name, x, z, keep ? 5.15 : 2.74);
      Object.assign(objects.at(-1), {
        door: true,
        masonry: [masonryStart, pos.length],
        keep,
        region: k,
        open: !keep,
        hall,
        deck: floorY,
      });
    }
    if (!planned && capital && objects.length && !railReserve(X+16,Z+25) && ground(X + 16, Z + 25) > 0) {
      stall(X + 16, ground(X + 16, Z + 25), Z + 25, k);
      add("Market", X + 16, Z + 25, 1.52);
    }
  }
  if(ward){forts.build(add,X+16,Z+16);townSquare(add,X,Z,k);}
  if(estates)outerFarm(add,X,Z,k);
  if (rural && !(b===0&&a>=0&&a<=12)) orchard(X, Z, objects, add, k);
  if(a===2&&b===0){
    orchard(68,-19,objects,add,k);
    const h=deck(91,5);
    drawHouse(91,h,5,"Farmstead",k);
    Object.assign(add("Farmstead",91,5,2.74),{open:true,door:true,region:k,deck:h});
  }
  const clan =
    !(b===0&&a>=0&&a<=12) && !objects.length && hash(a + 197, b + 315) < 0.109 && tribalSite(X, Z, add);
  if (clan) objects.at(-1).clan = true;
  const full = objects.length > 0;
  let [du, dv] = basin(X + 7, Z + 16);
  if (!planned && du === 7 && dv === 16) {
    let u = X + 7,
      v = Z + 16,
      w = ground(u, v);
    grotto(u, w, v);
    add("Tide grotto", u, v, 1.96);
    Object.assign(objects.at(-1), { door: true, cave: true });
  }
  for (let i = 0; !planned && i < 26; i++) {
    let x = X + rand() * 32,
      z = Z + rand() * 32,
      y = ground(x, z),
      h = 4 + rand() * 5;
    if (
      railReserve(x,z) || onPlain(x, z) || y < 0.65 ||
      hypot(x + 12, z - 10) < 4 ||
      (abs(x-10)<7 && abs(z-43.5)<18) ||
      objects.some((o) =>
        o.hall
          ? abs(o.x - x) < o.hall.width + 1 &&
            z > o.z - o.hall.back - 1 &&
            z < o.z + 4
          : hypot(o.x - x, o.z - z) < o.r + 2,
      )
    )
      continue;
    let f = noise(x + 341, z, 60);
    if (i < 6 || y > 21) {
      let r = 0.3 + rand() * 1.25;
      boulder(x, y, z, r);
      add("Moonstone", x, z, r * 1.08);
    } else if (!full && rand() < 0.32 + noise(x, z, 35) * 0.65) {
      let fir = !rainGrove(x, z) && (f < 0.48 || y > 12);
      let begin = pos.length;
      if (k === 3) palm(x, y, z, h);
      else if (fir || k === 1 || k === 2)
        pine(
          x,
          y,
          z,
          h,
          [0x205851, 0x355d42, 0x1b4c42][
            floor(hash(floor(x * 7), floor(z * 3)) * 3)
          ],
        );
      else if (rainGrove(x, z)) {
        h *= 1.34;
        maple(x, y, z, h, 0x256040);
        for (let l = 0; l < 4; l++) {
          const a = l * 2.4 + h;
          ring(
            x + cos(a) * h * 0.18,
            y + h * 0.32,
            z + sin(a) * h * 0.18,
            0.023,
            h * 0.36,
            0.042,
            0x426634,
            4,
            1,
            0.16 * sin(a),
            0.18 * cos(a),
          );
        }
      } else maple(x, y, z, h, f > 0.69 ? 0xe47832 : 0x589345);
      add(
        k === 3
          ? "Date palm"
          : fir || k === 1 || k === 2
            ? "Silver fir"
            : !rainGrove(x, z) && f > 0.69
              ? "Amber maple"
              : "Green ash",
        x,
        z,
        0.35,
        h,
      );
      Object.assign(objects.at(-1), { begin, end: pos.length });
    }
  }
  if (!full && k !== 2) {
    for (let i = 0; i < 2; i++) {
      let u = X + 7 + i * 14,
        v = Z + 10 + i * 8,
        w = ground(u, v);
      if (
        railReserve(u,v) || w < 0.9 ||
        w > 16 ||
        objects.some((o) => hypot(u - o.x, v - o.z) < 2.5)
      )
        continue;
      let begin = pos.length;
      round(u, w + 0.33, v, 0.62, 0.48, 0.54, 0x426842);
      for (let j = 0; j < 12; j++)
        oval(
          u + 0.49 * cos(j * 2.4),
          w + 0.44 + 0.15 * sin(j * 1.1),
          v + 0.45 * sin(j * 2.4),
          0.065,
          0.069,
          0.065,
          0xcd3432,
          5,
        );
      add("Berry bush", u, v);
      Object.assign(objects.at(-1), { begin, end: pos.length });
    }
  }
  if (!planned && !(b===0&&a>=0&&a<=12) && (capital || (a === -1 && b === 0) || hash(a + 59, b - 26) < 0.04))
    addSpire(X, Z, objects, add);
  const detailStart = pos.length / 3;
  const meadow = [];
  for (let i = 0; !planned && i < 380; i++) {
    let x = X + rand() * 32,
      z = Z + rand() * 32,
      y = ground(x, z);
    if (
      full &&
      objects.some((o) => o.door && hypot(x - o.x, z - o.z) < o.r + 0.4)
    )
      continue;
    if (railReserve(x,z) || onPlain(x, z)) continue;
    if (((k === 3 || k === 2) && i % 12 !== 0) || y < 0.92 || y > 19) continue;
    let h = 0.17 + rand() * 0.32;
    meadow.push(x, y, z);
    if (i % 8 === 0) {
      let k = floor(rand() * 3),
        begin = pos.length;
      ring(x, y - 0.05, z, 0.012, h + 0.06, 0.009, 0x55722a, 3);
      for (let j = 0; j < 6; j++) {
        let a = (j * tau) / 6;
        tri(
          [x, y + h, z],
          [x + 0.123 * cos(a), y + h + 0.055, z + 0.123 * sin(a)],
          [x + 0.123 * cos(a + 0.89), y + h + 0.062, z + 0.123 * sin(a + 0.89)],
          [0xffb52b, 0xbe87ff, 0xfffcf4][k],
        );
      }
      oval(x, y + h + 0.038, z, 0.048, 0.045, 0.048, 0xffcf3c, 4);
      add(["Sunbell", "Wild iris", "Snowdrop"][k], x, z);
      Object.assign(objects.at(-1), { begin, end: pos.length });
    }
  }
  const land = mesh(planned?[landscape,finish.architecture]:landscape);
  if(planned){
    land.geometry.addGroup(0,terrainVertices,0);
    land.geometry.addGroup(terrainVertices,land.geometry.attributes.position.count-terrainVertices,1);
  }
  finishGround(land.geometry, terrainVertices);
  windWeights(land, objects);
  for (let o of objects) {
    o.land = land;
    if (harvested.has(o.id)) erase(o);
  }
  land.castShadow = land.receiveShadow = true;
  scene.add(land);

  function spawn(name, x, z, style) {
    if(ground(x,z)>habitatLimit(name)||name==="Butterfly"&&province(x,z)===2)return;
    let body =
      name === "Horse"
        ? horse(
            a === -1 && b === 0
              ? 0xf3e7d0
              : [0x935237, 0x523731, 0xe8ddc8][floor(hash(a, b) * 3)],
          )
        : name === "Wayfarer"
          ? villager(style || 1 + floor(hash(floor(x * 2), floor(z)) * 4))
          : creature(name);
    if (["Horse", "Stag", "Wolf", "Tiger","Bear","Snow tiger", "Lion", "Tapir", "Gazelle", ...uplandGame].includes(name)) {
      const overlaps = () => !groundTravel.spawnClear(name,x,z,objects);
      if (overlaps()) {
        const u = x,
          v = z;
        for (let i = 0; i < 48; i++) {
          const radius = 0.65 + i * 0.2;
          x = u + sin(i * 2.4) * radius;
          z = v + cos(i * 2.4) * radius;
          if (!overlaps() && ground(x, z) > 0.5) break;
        }
        if (overlaps() || ground(x, z) < 0.5) return;
      }
    }
    const spawnY=ground(x,z);
    body.position.set(x,spawnY,z);
    scene.add(body);
    actors.push({
      id: a + "," + b + ":animal" + actors.length,
      name,
      x,
      z,
      y: spawnY,
      body,
      phase: rand() * tau,
      ox: x,
      oz: z,
    });
  }
  if (full)
    for (let o of objects
      .filter((o) => o.door && !o.cave)
      .sort((p, q) => Number(sacred(q.name)) - Number(sacred(p.name)))
      .slice(0, capital ? 4 : 2)) {
      spawn(
        "Wayfarer",
        o.x + 1,
        o.z + o.r + 1.6,
        o.keep ? 3 : actors.length === 1 ? 2 : undefined,
      );
      let npc = actors.at(-1);
      npc.region = k;
      if (o.open) npc.home = o;
      npc.body.scale.multiplyScalar(0.91 + 0.14 * hash(o.x, o.z));
      npc.body.material = regionalCloth(k, npc.body.material);
      dressResident(
        npc,
        sacred(o.name)
          ? "Monk"
          : rural||estates
            ? "Farmer"
            : o.keep
              ? "Princess"
              : ["Wizard", "Dwarf", "Beggar"][floor(hash(o.x + 83, o.z) * 3)],
      );
    }
  if (rural && actors.length === 2) {
    // Both residents of a farm share an evening meeting point.
    actors[0].kin = actors[1];
    actors[1].kin = actors[0];
    actors[0].familyHome = actors[1].familyHome = actors[0].home;
  }
  if (capital && objects.some((o) => o.keep)) {
    for (let i = -1; i <= 1; i++) {
      const u = X + 16 + i * 1.35,
        v = Z + 22.4;
      if (
        ground(u, v) < 0.2 ||
        objects.some((o) => o.r && hypot(o.x - u, o.z - v) < o.r + 0.3)
      )
        continue;
      spawn("Wayfarer", u, v);
      const guard = actors.at(-1);
      guard.region = k;
      guard.watch = i + 1;
      const relative = actors.find(
        (p) => p.role && p.role !== "Knight" && p.home && !p.kin,
      );
      if (relative) {
        guard.home = relative.home;
        guard.kin = relative;
        relative.kin = guard;
        guard.familyHome = relative.familyHome = relative.home;
      }
      guard.home ??= objects.find((p) => p.open && !p.hall);
      guard.body.material = regionalCloth(k, guard.body.material);
      dressResident(guard, "Knight");
    }
  }
  if (clan) {
    for (const sign of [-1, 1]) {
      spawn("Wayfarer", X + 16 + 2 * sign, Z + 18, sign < 0 ? 4 : 2);
      const o = actors.at(-1);
      o.region = k;
      o.hearth = objects.find((p) => p.clan);
      o.body.material = regionalCloth(k, o.body.material);
      dressResident(o, "Clansfolk");
      if (k === 2) {
        if (!costumes.has("Fishing rod")) {
          ring(0, 0, 0, 0.027, 0.92, 0.012, 0x905835, 5, 1, 0, -1.92);
          ring(0, 0.92, -1.92, 0.005, -2.36, 0.005, 0xb5c9d4, 4);
          costumes.set("Fishing rod", mesh());
        }
        o.rod = costumes.get("Fishing rod").clone();
        o.rod.position.set(0.32, 0.89, -0.09);
        o.rod.visible = false;
        o.body.add(o.rod);
      }
    }
  }
  // Herds and lions keep to the heart of the dry country, away from its green borders.
  const drylands = k === 3 && province(X - 24, Z + 16) === 3 && province(X + 56, Z + 16) === 3;
  if(a===-1&&b===1)spawn("Bear",-17,39);
  if (a === -1 && b === 0) spawn("Stag", -9, 3);
  for (let i = 0; !ward && i < 4; i++) {
    let x = X + rand() * 32,
      z = Z + rand() * 32;
    if (i === 0)
      spawn(a === -1 && b === 0 ? "Gull" : skySpecies(k, x, z), x, z);
    else if (ground(x, z) > 1)
      spawn(
        i > 1
          ? "Butterfly"
          : // Each kind keeps to its own country: tigers to the jungle, snow tigers to the ice.
          k === 2 && (ground(x,z)>23 ? hash(a+17,b)<.5 : hash(a+17,b)<.12) ? "Snow tiger"
          : ground(x,z)>23 ? "Alpine ibex"
          : k === 3
            ? drylands && hash(a+61,b-7)<.30 ? "Lion" : "Dune oryx"
            : k === 1 && ground(x, z) > 7
              ? "Alpine ibex"
              : k === 2
                ? "Wolf"
                : hash(a+14,b)<.18?"Bear": noise(x + 341, z, 60) > 0.67
                  ? "Stag"
                  : rand() < 0.5
                    ? "Stag"
                    : "Wolf",
        x,
        z,
      );
  }
  if (drylands && !objects.some((o) => o.door) && hash(a + 23, b + 41) < 0.34)
    for (let i = 0; i < 5; i++) {
      const u = X + 14 + 5 * cos(i * 1.9), v = Z + 14 + 5 * sin(i * 1.9);
      if (ground(u, v) > 1) spawn("Gazelle", u, v);
    }
  const offshore = ground(X + 16, Z + 16),
    sighting = hash(a + 655, b + 95);
  if (offshore < -16 && sighting < 0.67) {
    spawn(pelagic[floor((3 * sighting) / 0.67)], X + 16, Z + 16);
  }
  if (offshore < -5 && sighting > 0.72 && sighting < 0.9)
    for (let i = 0; i < 3; i++) spawn("Dolphin", X + 12 + i * 2.6, Z + 14 + (i % 2) * 3);
  if (ground(X + 16, Z + 16) < -2) spawn("Reef fish", X + 16, Z + 16);
  for (let i = 0; i < 7; i++) {
    let u = X + hash(a * 13 + i, b) * 32,
      v = Z + hash(b * 23 + i, a) * 32;
    if (ground(u, v) < -2.2) spawn(oceanLife[i % 4], u, v);
  }
  if (!planned && du === 7 && dv === 16) {
    spawn("Manta ray", 6 + X, Z + 6);
    spawn("Sea turtle", X + 3, Z + 4);
    spawn("Sunfin shoal", X + 9, Z + 3);
  }
  if (a === -1 && b === 0) spawn("Horse", -13, 6.8);
  else if (
    hash(a - 77, b) < 0.31 &&
    ground(X + 11, Z + 19) > 1.4 &&
    !objects.some((o) => o.r && hypot(o.x - X - 11, o.z - Z - 19) < o.r + 2)
  )
    spawn("Horse", X + 11, Z + 19);
  for (const o of objects)
    if (o.name === "Crown stables" && ground(o.x - 2.6, o.z + 3) > 1)
      spawn("Horse", o.x - 2.6, o.z + 3);
  for (const inn of objects)
    if (inn.hall?.bar) {
      for (const [dx, dz, role] of [
        [0, -4.46, "Innkeeper"],
        [-1.42, 0.4, "Bard"],
        [1.47, 0.36, "Traveller"],
        [2.62, -2.62, "Brewer"],
      ]) {
        spawn("Wayfarer", inn.x + dx, inn.z + dz, (actors.length % 4) + 1);
        const o = actors.at(-1);
        o.region = k;
        o.role = role;
        o.pub = inn;
        o.y = inn.deck;
        o.body.position.set(o.x, o.y, o.z);
      }
    }
  for (const shop of objects)
    if (["Guild armoury", "Cloth market"].includes(shop.name))
      staffShop(shop, objects, actors, spawn, k);
  if (clan && k === 3 && ground(X + 20, Z + 19) > 0.5)
    spawn("Pack camel", X + 20, Z + 19);
  if (k === 2 && offshore < -1.5 && offshore > -15 && sighting < 0.48)
    spawn("Frost seal", X + 16, Z + 16);
  for (const o of objects) if (o.hall) dressing.dress(o, land);
  chunks.set(a + "," + b, { a, b, land, objects, actors, meadow, detailStart });
}
const models = {};
function creature(name) {
  if (typeof jungle !== "undefined" && jungle.has(name)) return jungle.specimen(name);
  if (typeof sealife !== "undefined" && sealife.has(name)) return sealife.specimen(name);
  if (!models[name]) {
    if (name === "Wayfarer") outfit(2);
    else if (name === "Pack camel") packCamel(0, 0, 0);
    else if (name === "Frost seal") sealModel();
    else if (pelagic.includes(name)) marineGiant(name);
    else if (raptors.includes(name)) raptorMesh(name);
    else if (oceanLife.includes(name)) marine(name);
    else makeAnimal(name);
    models[name] = soften(mesh(animatedMaterial(name)));
    models[name].castShadow = false;
    if (fauna.loaded) fauna.fitWild(name, models[name]);
  }
  const specimen = models[name].clone();
  if (name === "Blue whale") specimen.scale.setScalar(3.35);
  if (name === "Alpine ibex") specimen.scale.set(1.05, 0.78, 0.85);
  return specimen;
}
sun.castShadow = true;
scene.add(sun.target);
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
sun.shadow.mapSize.set(1536, 1536);
Object.assign(sun.shadow.camera, {
  left: -42,
  right: 42,
  top: 42,
  bottom: -42,
  near: 1,
  far: 170,
});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.normalBias = 0.09;
sun.shadow.bias = -0.00015;
const shadowRay = new T.Vector3();
function updateLight() {
  if (
    sun.target.position.distanceTo(cam.position) > (glide || falling || wyrm.riding ? 19 : 8) ||
    !sun.shadow.map ||
    sun.userData.tick !== floor(hours * 6)
  ) {
    sun.target.position.copy(cam.position);
    grounding.snap(sun.target.position, shadowRay.set(solar.value.x, max(0.28, abs(solar.value.y)), solar.value.z).normalize());
    sun.userData.tick = floor(hours * 6);
    sun.position
      .set(solar.value.x, max(0.28, abs(solar.value.y)), solar.value.z)
      .normalize()
      .multiplyScalar(86)
      .add(sun.target.position);
    renderer.shadowMap.needsUpdate = true;
  }
}

// North of Skeld, braided ridges surround a graded high valley.
function passHeight(x,z,h){
  if(z> -143||z< -498||x<35||x>410)return h;
  const u=x-208,d=-208-z;
  const fade=smooth(min(1,(x-35)/75,(410-x)/92,(-143-z)/49,(498+z)/100));
  const q=min(128,max(0,d)),rim=abs(u)-34;
  const crag=abs(noise(x+11,z,26)-.52);
  const crest=abs(abs(u+14*sin(z/27))-75-26*sin((x-z)/43));
  const saddle=1-.69*Math.exp(-(((z+277+18*sin(x/19))/23)**2));
  const mountain=27+49*noise(x,z,82)+saddle*(50+crag*52)*Math.exp(-crest*crest/680)+crag*17;
  const run=36+q*.34+min(1,q/12,(128-q)/12)*
    (1.14*sin(q/10+u/15)+.48*cos(u/6-q/6)+.14*sin(u*.8+q/2));
  const edge=smooth(min(1,max(0,rim/34,(-d-25)/38,(d-12-128)/42)));
  return mix(h,mix(run,mountain,edge),fade);
}
function alpineChunk(X,Z,add){
  const u=X+16,v=Z+16;
  if(u<160||u>256||v< -352||v> -192)return false;
  if(u===208&&v===-336){
    const hall=hallPlan("Hearth inn"),z=-343,h=hallDeck(u,z,hall);
    const start=pos.length;
    buildHall(u,h,z,hall);
    const timber=0x613826;
    // Snow cornice, gable truss and a gallery above the inn entrance.
    for(const s of [-1,1]){
      const ridge=[u,h+6.94,z+2.6],edge=[u+4.62*s,h+4.46,z+2.6];
      tri(ridge,edge,[edge[0],edge[1],z-5.8],0xf3faff);
      tri(ridge,[u,h+6.94,z-5.8],[edge[0],edge[1],z-5.8],0xe8f0ff);
      ring(edge[0],edge[1],edge[2],.13,2.48,.13,timber,7,1,-4.62*s);
      for(const j of [1.32,3.98])box(u+s*j,h,z+2.24,.17,4.52,.19,timber);
      for(const j of [1.95,3.34]){
        box(u+s*j,h+2.81,z+2.241,1.04,1.25,.1,timber);
        for(const side of [-1,1])box(u+s*j+.23*side,h+2.92,z+2.31,.37,1,.05,0xffc566);
      }
      box(u+s*2.7,h+2.52,z+2.61,3.15,.13,.86,timber);
      for(let j=0;j<10;j++)box(u+s*(1.22+j*.32),h+2.59,z+2.97,.055,.67,.06,timber);
      box(u+s*2.7,h+3.26,z+2.97,3.13,.09,.09,timber);
      for(let j=0;j<4;j++)box(u+s*j,h+4.47,z+2.23,.12,2.16-j*.51,.13,timber);
    }
    box(u,h+4.39,z+2.26,8.94,.18,.18,timber);
    box(u+3,h+5,z-3,.68,2.47,.72,0x73544a);
    box(u+3,h+7.47,z-3,.87,.17,.89,0xe9f0ff);
    for(const s of [-1,1]){
      const a=u+4.9*s;
      box(a,h,z-1.6,1.3,5.1,7.3,timber);
      box(a,h+5.1,z-1.6,1.62,.24,7.7,0xf2f6ff);
      for(const b of [1,3.3]){
        box(a,h+b,z+2.07,.83,1.13,.09,0xffd385);
        box(a,h+b,z+2.14,.075,1.15,.06,timber);
        box(a,h+b+.57,z+2.14,.84,.065,.06,timber);
      }
      add("Chalet wing",a,z+1,.75).wallHeight=5.45;
      for(let j=1;j<=6;j++)add("Chalet wing",a,z+1-j,.78).wallHeight=5.45;
      for(let i=0;i<5;i++){
        const X=u+s*(1.9+i*.29);
        ring(X,h,z+2.53,.063,1.87,.09,i%2?0xa33722:0x19617b,6,1,s*.21);
      }
    }
    Object.assign(add("Snowcrest Hotel",u,z,2.74),{hall,open:true,door:true,region:1,deck:h,masonry:[start,pos.length]});
  }
  for(let i=0;i<12;i++){
    const a=X+hash(X+i,Z)*31,b=Z+hash(Z-i,X+99)*31;
    if(abs(a-208)<29)continue;
    const h=ground(a,b),size=3+hash(a,b)*6;
    pine(a,h,b,size,0x184847);
    for(let j=0;j<3;j++)ring(a,h+size*(.35+.19*j),b,size*(.136-.033*j),size*.27,.02,0xdbeaf5,8);
    add("Fir",a,b,.34,size);
  }
  return true;
}
