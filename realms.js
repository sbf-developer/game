// Each province is about a minute across on foot. Blend at the borders.
const realms = [
  ["Alder Crown", "Heartlands", 0x943e31, 0x405e4e],
  ["Skeld", "High Alps", 0x284766, 0x667180],
  ["Isenreach", "Polar coast", 0x317d87, 0x9dbdc4],
  ["Saffron Court", "Sun dunes", 0xc16628, 0xca9862],
];
function province(u, v) {
  return ((floor((u + 144 + 24 * sin(v / 70)) / 288) % 4) + 4) % 4;
}
function terrainTint(col, u, v, w) {
  let k = province(u, v);
  if (!k || w < 0.3) return;
  let q = ((u + 144 + 24 * sin(v / 70)) / 288) % 1;
  q = q - floor(q);
  let strength = min(1, min(q, 1 - q) * 12, w);
  col.lerp(
    tint2.set(
      k === 2 ? 0xd4e6ec : k === 3 ? 0xeabc78 : w > 15 ? 0xf0f0ee : 0x738a7b,
    ),
    strength * (k === 1 ? 0.58 : 0.84),
  );
}
const tint2 = new T.Color();
function palm(u, w, v, h) {
  ring(u, w - 0.37, v, 0.24, h, 0.11, 0x85563b);
  for (let i = 0; i < 11; i++) {
    let a = i * 2.4,
      r = h * 0.34,
      l = [u, w + h - 0.38, v],
      b = [u + r * cos(a) * 0.56, w + h + 0.26, v + r * sin(a) * 0.56],
      c = [b[0] + sin(a) * 0.44, b[1] - 0.15, b[2] - cos(a) * 0.44];
    tri(l, b, c, 0x558147);
    tri(
      b,
      c,
      [u + r * cos(a), w + h - 1.08 + i * 0.054, v + r * sin(a)],
      0x709445,
    );
  }
}
function citadel(u, w, v, k) {
  let stone = k === 3 ? 0xd2ab79 : 0xb0a69b,
    cap = realms[k][2],
    roof = k === 3 ? 0xb67039 : 0x324359,
    slate = 0x5b575a;
  // Recessed gatehouse with a carpeted sightline into the keep.
  box(u, w - 4, v, 8, 4, 7, stone);
  box(u, w + 3.1, v, 8, 2.9, 7, stone);
  box(u, w, v - 3.36, 8, 3.2, 0.28, stone);
  box(u, w + 0.02, v + 0.54, 2, 0.04, 6.84, cap);
  box(u, w, v - 3.14, 1.8, 2.96, 0.12, cap);
  for (const s of [-1,1]) {
    box(u + s * 3.85, w, v, 0.3, 3.2, 7, stone);
    box(u + s * 2.5, w, v + 3.35, 3, 3.2, 0.3, stone);
    for (let j = -1; j <= 1; j++) {
      ring(u + s * 1.6, w, v + j * 2, 0.21, 3.12, 0.19, stone, 10);
      ring(u + s * 1.6, w + 2.7, v + j * 2, 0.27, 0.15, 0.27, 0xe7b556);
    }
    box(u + s * 0.92, w + 0.06, v + 0.54, 0.06, 0.02, 6.84, 0xe7b556);
  }
  box(u, w + 5.73, v, 8.35, 0.47, 7.36, slate);
  box(u, w + 5, v - 1, 4.8, 5.1, 4.7, stone);
  ring(u, w + 10, v - 1, 3.98, 3.54, 0, roof, 4);
  for (let s of [-1, 1]) {
    for (let j of [-1, 1]) {
      let a = u + s * 3.65,
        b = v + j * 3.12,
        h = j === 1 ? 8 : 10;
      ring(a, w - 4, b, 1.43, h + 4, 1.28, stone, 10);
      for (let i of [1, h - 1.1, h])
        ring(a, w + i, b, 1.5, 0.27, 1.5, slate, 10);
      for (let j = 0; j < 3; j++)
        ring(
          a,
          w + h + 0.21 + j * 0.92,
          b,
          1.89 - 0.5 * j,
          0.17,
          1.73 - 0.5 * j,
          slate,
          10,
        );
      ring(a, w + h + 3.46, b, 0.086, 1.21, 0.04, 0xc49955);
      round(a, w + h + 3.63, b, 0.16, 0.19, 0.16, 0xffbb4a);
      tri(
        [a, w + h + 4.61, b],
        [a + 1.32, w + h + 4.28, b + 0.22],
        [a, w + h + 3.98, b],
        cap,
      );
      ring(a, w + h + 0.22, b, 1.79, 3.28, 0, roof, 10);
      for (let i = 0; i < 8; i++) {
        let angle = (i * PI) / 4;
        box(
          a + 1.29 * sin(angle),
          w + h - 1.99,
          b + 1.29 * cos(angle),
          0.19,
          0.81,
          0.19,
          0x342f33,
        );
      }
    }
    box(u + 1.92 * s, w + 2.55, v + 3.56, 0.84, 3.45, 0.11, cap);
    box(u + 1.92 * s, w + 3.95, v + 3.63, 0.69, 0.14, 0.045, 0xffd180);
    box(u + 1.92 * s, w + 3.67, v + 3.63, 0.14, 0.69, 0.045, 0xffd180);
    if (s === 1)
      for (let i = -2; i <= 2; i++)
        box(u + i * 1.41, w + 6.17, v + 3.36, 0.74, 0.71, 0.63, stone);
  }
  for (let i = -1; i <= 1; i++)
    box(u + i * 1.37, w + 7, v + 1.36, 0.43, 1.78, 0.07, 0xffca70);
  box(u, w + 3.04, v + 3.57, 2.38, 0.22, 0.26, slate);
  for (let side of [-1, 1]) {
    for (let row = 0; row < 8; row++)
      box(
        u + side * 1.14,
        w - 0.65 + row * 0.48,
        v + 3.77,
        0.36,
        0.46,
        0.39,
        row % 2 ? stone : 0x786f6a,
      );
    for (let j = 0; j < 9; j++) {
      const a = (PI * j) / 18;
      box(
        u + side * 1.13 * cos(a),
        w + 2.94 + 1.05 * sin(a),
        v + 3.76,
        0.31,
        0.29,
        0.4,
        stone,
      );
    }
  }
  ring(u, w + 13, v - 1, 0.073, 2.52, 0.06, slate);
  tri(
    [u, w + 15.52, v - 1],
    [u + 2.08, w + 14.99, v - 1],
    [u, w + 14.47, v - 1],
    cap,
  );
}
function stall(u, w, v, k) {
  for (let s of [-1, 1])
    for (let j of [-1, 1])
      box(u + s * 1.34, w - 0.98, v + j * 0.92, 0.11, 3.34, 0.11, 0x674430);
  for (let i = 0; i < 8; i++)
    box(
      u - 1.4 + i * 0.4,
      w + 2.27,
      v,
      0.4,
      0.18,
      2.45,
      i % 2 ? realms[k][2] : 0xffdfae,
    );
  box(u, w - 0.51, v + 0.67, 2.68, 1.42, 0.83, 0x906039);
  for (let i = 0; i < 10; i++)
    round(
      u - 1.15 + 0.25 * i,
      w + 0.98,
      v + 0.69,
      0.125,
      0.129,
      0.125,
      i % 3 ? 0xb2472b : 0xf0bc45,
      5,
    );
}
const sunLevel = { value: 1 },
  solar = { value: new T.Vector3(0.48, 0.295, -1) },
  seasonTint = { value: 0 };
let hours = 9.5,
  day = 0;
const seasons = ["Spring", "Summer", "Autumn", "Winter"];
const ambient = scene.children.find((m) => m.isHemisphereLight);
for (let m of [sky.material, sea.material]) {
  Object.assign(m.uniforms, { lightness: sunLevel, solar });
  m.fragmentShader =
    "uniform float lightness;uniform vec3 solar;" + m.fragmentShader;
}
sky.material.fragmentShader = sky.material.fragmentShader
  .replace("vec3(.48,.295,-1.)", "solar")
  .replace(
    "gl_FragColor=vec4(c,1.);",
    `
 vec2 sp=d.xz/(d.y+1.02)*330.,cell=floor(sp);float pick=n(cell+.5),mag=n(cell*1.7+31.5);vec2 off=fract(sp)-.5-.3*vec2(mag-.5,pick*7.-6.8);
 float wide=max(.06,length(fwidth(sp))*.52),star=smoothstep(.985,.999,pick)*smoothstep(wide,0.,length(off))*(.25+1.5*mag*mag*mag)*smoothstep(.10,.46,d.y)*smoothstep(.42,.10,lightness);
 vec3 night=mix(vec3(.12,.21,.33),vec3(.02,.04,.12),smoothstep(.0,.58,d.y))+star*.86+vec3(.76,.87,.96)*(1.-smoothstep(.029,.033,length(d+normalize(solar))));
 c+=vec3(.28,.025,-.12)*exp(-4.*abs(d.y))*(1.-abs(2.*lightness-1.));
 gl_FragColor=vec4(mix(night,c,lightness),1.);`,
  );
sea.material.fragmentShader = sea.material.fragmentShader.replace(
  /}\s*$/,
  "gl_FragColor.rgb*=mix(vec3(.07,.14,.22),vec3(1.),cameraPosition.y<0.?1.:lightness);}",
);
const daylightColor = new T.Color(),
  nightFog = new T.Color(0x203752);
function cycle(dt) {
  hours += (dt / 25) * (prefs.clock / 100);
  if (hours >= 24) {
    day++;
    hours -= 24;
  }
  let angle = ((hours - 6) * tau) / 24,
    k = sin(angle),
    level = smooth(max(0, min(1, k * 2.8 + 0.43)));
  sunLevel.value = level;
  solar.value.set(0.82 * cos(angle), 0.73 * k, -0.8);
  sun.intensity = 0.70 + 1.40 * level;
  ambient.intensity = 1.55 + 0.10 * level;
  ambient.color.set(0x8597dc).lerp(daylightColor.set(0xfffaff), level);
  if (cam.position.y >= 0)
    scene.fog.color.copy(nightFog).lerp(daylightColor.set(0xb5d6e8), level);
  seasonTint.value = [0, 0.18, 0.72, 1][day % 4];
}
function rest(targetHour = 7) {
  energy = 100;
  if (hours >= targetHour) day++;
  hours = targetHour;
  cycle(0);
  say((targetHour === 7 ? "Morning · " : "Evening · ") + seasons[day % 4]);
}
const atlas = document.getElementById("atlas"),
  ctx = atlas.getContext("2d"),
  visited = new Set(),
  places = new Map();
let lastTile = "",
  mapScale = 1;
function survey() {
  let a = floor(x / 8),
    b = floor(z / 8),
    id = a + "," + b;
  if (lastTile === id) return;
  lastTile = id;
  for (let i = -6; i <= 6; i++)
    for (let j = -6; j <= 6; j++)
      if (i * i + j * j <= 36) visited.add(a + i + "," + (b + j));
  for (let c of chunks.values())
    for (let o of c.objects)
      if (o.door && hypot(x - o.x, z - o.z) < 46)
        places.set(o.id, { x: o.x, z: o.z, keep: o.keep, cave: o.cave });
}
function chart() {
  const s = 16 / mapScale,
    c = ctx;
  c.fillStyle = "#132b35";
  c.fillRect(0, 0, 780, 560);
  c.save();
  c.beginPath();
  c.rect(18, 65, 744, 438);
  c.clip();
  c.translate(390, 284);
  let a = floor(x / 8),
    b = floor(z / 8);
  for (let i = -24 * mapScale; i <= 24 * mapScale; i++)
    for (let j = -15 * mapScale; j <= 15 * mapScale; j++) {
      if (!visited.has(a + i + "," + (b + j))) continue;
      let u = (a + i) * 8,
        v = (b + j) * 8,
        w = height(u + 4, v + 4);
      c.fillStyle =
        w < 0
          ? w < -4
            ? "#245a74"
            : "#397c8a"
          : w < 1
            ? "#e4ce93"
            : w > 23
              ? "#f4eedc"
              : w > 14
                ? "#86796a"
                : ["#779868", "#6a8179", "#c9e2e8", "#dca769"][province(u, v)];
      c.fillRect(floor(((u - x) * s) / 8), floor(((v - z) * s) / 8), s, s);
    }
  function marker(o, symbol) {
    c.fillStyle = "#fff3c9";
    c.font = "bold 20px Georgia";
    c.textAlign = "center";
    c.fillText(symbol, ((o.x - x) * s) / 8, ((o.z - z) * s) / 8 + 5);
  }
  marker({x:208,z:-208},"Snowcrest");
  marker({x:16,z:-278},"Lianzhou");
  for (let o of places.values()) marker(o, o.keep ? "♜" : o.cave ? "◆" : "⌂");
  for (let o of builds) marker(o, o.mine ? "◆" : "⌂");
  if (campsite) marker(campsite, "▲");
  trackMark(c, s / 8, 358, 203);
  c.rotate(-yaw);
  c.fillStyle = "#ffae54";
  c.strokeStyle = "#212731";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(0, -14);
  c.lineTo(9, 10);
  c.lineTo(0, 5);
  c.lineTo(-9, 10);
  c.closePath();
  c.fill();
  c.stroke();
  c.restore();
  c.textAlign = "left";
  c.fillStyle = "#f9dfac";
  c.font = "26px Georgia";
  c.fillText(
    lianzhou(x,z)?"Lianzhou   /   Valley of Returning Rain":administration(province(x, z)).name + "   /   " + realms[province(x, z)][1],
    24,
    43,
  );
  c.font = "16px system-ui";
  c.fillText(
    "♜ Keep    ⌂ Settlement    ◆ Cave / mine      + / − Zoom     M Close",
    26,
    537,
  );
  if (followed) {
    c.fillStyle = "#ffcced";
    c.fillText(
      followed.name +
        " · " +
        (locateFriend(followed) ? "" : "Last seen · ") +
        Math.round(hypot(followed.x - x, followed.z - z)) +
        " m",
      26,
      489,
    );
  }
  c.textAlign = "right";
  c.fillText(
    "N ↑     " + Math.round(x) + " E   " + Math.round(-z) + " N",
    754,
    40,
  );
}
const regionColors = [0xffe6d9, 0xc3cbff, 0xa8efff, 0xffbb79];
const cloth = [],
  idleCloth = [];
function restingCloth(k) {
  if (!idleCloth[k]) {
    const m = characterMaterial(animatedMaterial("Resting"));
    m.color.set(regionColors[k]);
    idleCloth[k] = m;
  }
  return idleCloth[k];
}
function faceTraveller(o, dx, dz, dt) {
  const turn = PI + Math.atan2(dx, dz) - o.body.rotation.y;
  o.body.rotation.y +=
    Math.atan2(sin(turn), cos(turn)) * (1 - Math.exp(-dt * 8));
}
function regionalCloth(k, base) {
  if (!cloth[k]) {
    let m = base.clone();
    m.onBeforeCompile = base.onBeforeCompile;
    m.customProgramCacheKey = base.customProgramCacheKey;
    m.color.set(regionColors[k]);
    cloth[k] = m;
  }
  return cloth[k];
}
const builds = [],
  fires = [],
  transactions = new Set();
let inside = null,
  roomMesh,
  roomX = 0,
  roomZ = 0,
  returnLook;
const room = new T.Scene(),
  eye = new T.PerspectiveCamera(72, 1, 0.04, 100);
room.background = new T.Color(0x191521);
const torch = new T.PointLight(0xffbf73, 14, 14);
const roomSky = new T.HemisphereLight(0xfff0cf, 0xda9481, 1.03);
room.add(roomSky, torch);
function enter(o) {
  falling = false;
  inside = o.root||o;
  if(inside.mouths)inside.entry=o;
  returnLook = [yaw, pitch];
  roomX = 0;
  roomZ = o.mine ? 0 : o.keep ? 3.18 : 2.6;
  if (!o.keep) { yaw = 0; pitch = -0.11; }
  if(inside.mouths){roomX=o.u-o.a*1.5;roomZ=o.v-o.b*1.5;yaw=o.turn;}
  if (!o.keep) keys = {};
  near = null;
  found.add(o.name);
  journal();
  rebuild();
  say(o.name);
}
function leave() {
  if(inside?.parentRoom&&inside.entry===inside){
    inside.preview.geometry.dispose();inside.preview.geometry=roomMesh.geometry.clone();
    const parent=inside.parentRoom;
    ({inside,roomX,roomZ,yaw,pitch,x,y,z,returnLook}=parent);
    keys={};rebuild();return;
  }
  msg.textContent = "";
  const exited=inside;
  if (inside.portal) {
    inside.preview.geometry.dispose();
    inside.preview.geometry=roomMesh.geometry.clone();
  }
  scene.add(hero);
  inside = null;
  [yaw, pitch] = returnLook;
  if(exited.portal) exitMouth(exited.entry||exited,false);
  keys = {};
  near = null;
  vy = 0;
  room.remove(roomMesh);
  roomMesh.geometry.dispose();
  roomMesh = null;
}
function buildGallery() {
    const stone=0x5d5655,wood=0x663723;
    for (let key of inside.cells) {
      let [i, j] = key.split(",").map(Number),
        u = i * 3,
        v = j * 3;
      const start = pos.length;
      const left = [u - 1.5, 0, v - 1.5],
        right = [u + 1.5, 0, v + 1.5],
        far = [u + 1.5, 0, v - 1.5],
        close = [u - 1.5, 0, v + 1.5];
      tri(left, close, far, 0x765540);
      tri(far, close, right, 0x765540);
      box(u, 3, v, 3, 0.24, 3, stone);
      for (let [a, b] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        if (inside.cells.has([i + a, j + b].join())) continue;
        const gate=inside.parentRoom&&!i&&!j&&b===1?{u:0,v:1.5}:thresholdOf(inside,i,j,a,b);
        if(gate){
          for(const s of [-1,1]){
            box(gate.u+s*b*1.32,0,gate.v+s*a*1.32,a?.18:.36,3,b?.18:.36,wood);
            ring(gate.u+s*b*1.13-a*.2,1.8,gate.v+s*a*1.13-b*.2,.079,.26,.079,0xffc361,7);
          }
          box(gate.u,2.61,gate.v,a?.2:2.67,.39,b?.2:2.67,wood);
          continue;
        }
        box(
          u + 1.51 * a,
          0,
          v + 1.51 * b,
          a ? 0.12 : 3,
          3,
          b ? 0.12 : 3,
          stone,
        );
        const mineral = vein(i + a, j + b, -mineLevel(i, j));
        // Shared irregular edges form continuous layers instead of tiled masonry.
        const rock=(row,col)=>{
          const k=hash(i*37+a*11+row,j*47+b*17+col);
          const inset=1.19+.23*k;
          const across=col*.5-1.5;
          return [u+a*inset+b*across,row*.5+(row%6?.16*(k-.5):0),v+b*inset+a*across];
        };
        for(let row=0;row<6;row++) for(let col=0;col<6;col++) {
          const tone=[0x554b47,0x716356,0x685d55,0x817566][floor(hash(i+row*51+a,j+b)*4)];
          const A=rock(row,col), B=rock(row,col+1), C=rock(row+1,col), D=rock(row+1,col+1);
          tri(A,B,C,tone);
          tri(C,B,D,tone+0x040505);
        }
        if (mineral >= 0)
          for (let k = 0; k < 4; k++)
            round(
              u + 1.21 * a + sin(k * 4) * 0.35 * b,
              1.1 + k * 0.115,
              v + 1.21 * b + sin(k * 4) * 0.35 * a,
              0.086,
              0.071,
              0.09,
              oreColors[mineral],
              6,
            );
        for (let l = -1; l <= 1; l++)
          boulder(
            u + 1.56 * a + l * b,
            0.14 + hash(i + l, j) * 0.18,
            v + 1.56 * b + l * a,
            0.41 + hash(j, l) * 0.19,
          );
      }
      if (j % 2 === 0) {
        for (let s of [-1, 1]) box(u + 1.27 * s, 0, v, 0.2, 3, 0.21, wood);
        box(u, 2.7, v, 3, 0.28, 0.26, wood);
      }
      for (let k=0;k<8;k++) {
        const a = hash(i*7+k,j)*2.6-1.3, b = hash(j*5-k,i+4)*2.6-1.3;
        if (abs(a)>0.88 || abs(b)>1.03)
          round(u+a,0.038,v+b,0.12,0.08,0.09,0x645752,5);
      }
      gradeTile(start, i, j);
    }
}
function rebuild() {
  if (roomMesh) {
    room.remove(roomMesh);
    roomMesh.geometry.dispose();
  }
  if (inside.crypt) {
    vaultGallery();
    roomMesh = mesh(hallMaterial);
    room.add(roomMesh);
    return;
  }
  if (inside.cave) {
    crystalRoom();
    roomMesh = mesh();
    room.add(roomMesh);
    return;
  }
  const wood = 0x663723,
    gilt = 0xe7b556,
    stone = 0x656373;
  if (inside.mine) {
    buildGallery();
  } else {
    let palace = inside.keep,
      wall = palace ? stone : 0xc39168,
      banner = realms[inside.region][2];
    for (let j = 0; j < 20; j++)
      box(
        0,
        -0.17,
        -4.75 + j * 0.5,
        10,
        0.17,
        0.498,
        j % 2 ? 0x84563d : 0x916146,
      );
    box(0, 5, 0, 10, 0.3, 10, wood);
    box(0, 0.01, 0, 2.4, 0.02, 8, banner);
    for (let s of [-1, 1]) {
      if (palace && s === 1) {
        for (const side of [-1,1]) box(side * 3, 0, 5, 4, 5, 0.25, wall);
        box(0, 3, 5, 2, 2, 0.25, wall);
      } else box(0, 0, s * 5, 10, 5, 0.25, wall);
      if (palace) keepWing(s, wall, banner);
      else box(s * 5, 0, 0, 0.25, 5, 10, wall);
      box(s * 1.1, 0.033, 0, 0.056, 0.01, 8, gilt);
      for (let j = -1; j < 2; j++) {
        box(s * 4.77, 0, j * 3, 0.32, 5, 0.33, wood);
        box(0, 4.62, j * 3, 10, 0.36, 0.33, wood);
        if (!palace || j !== -1)
          box(s * 4.81, 1.55, j * 3 + 1.4, 0.19, 1.87, 1.1, 0xffce88);
      }
      box(s * 2.74, 1.95, -4.77, 1.22, 2.82, 0.14, banner);
      box(s * 2.74, 3.3, -4.68, 0.78, 0.11, 0.08, gilt);
      box(s * 2.74, 2.97, -4.68, 0.11, 0.78, 0.08, gilt);
      if (!palace) {
        box(s * 3.4, 0, -1.47, 1.55, 0.61, 3.6, wood);
        box(s * 3.4, 0.62, -1.47, 1.48, 0.21, 3.46, banner);
        box(s * 3.4, 0.84, -2.62, 1.25, 0.17, 0.75, 0xffe6be);
      }
    }
    if (palace) {
      royalHall(banner);
      for (let j=-3;j<=3;j++) {
        const z=j*0.94;
        for (const s of [-1,1]) for (const k of [-1,1])
          tri([s*0.38,0.045,z],[0,0.045,z+k*0.39],[s*0.13,0.045,z+k*0.13],gilt);
      }
      for (let side of [-1, 1]) {
        for (let j = 0; j < 3; j++)
          box(
            0,
            0.085 * j,
            -3.7 + j * 0.43,
            4.1 - 0.24 * j,
            0.095,
            2.13 - j * 0.35,
            0x776b68,
          );
        box(side * 0.76, 0.24, -3.67, 0.14, 1.12, 1.15, gilt);
        ring(side * 0.76, 1.36, -3.22, 0.13, 0.42, 0, gilt);
        for (let row = 0; row < 3; row++) {
          let u = side * 3.48,
            v = -3.6 + row * 2.85;
          ring(u, 0, v, 0.23, 1.59, 0.094, gilt);
          ring(u, 1.59, v, 0.12, 0.19, 0.31, gilt);
          ring(u, 1.76, v, 0.19, 0.06, 0.21, 0x432820);
        }
      }
      box(0, 1.1, -3.97, 1.14, 1.31, 0.114, banner);
      for (let j = -2; j <= 2; j++)
        ring(j * 0.29, 2.6, -4.21, 0.17, 0.42 - 0.09 * abs(j), 0, gilt, 4);
      box(0, 0, -3.7, 3.9, 0.26, 2.25, stone);
      box(0, 0.25, -4.21, 1.55, 2.4, 0.42, gilt);
      box(0, 0.28, -3.78, 1.34, 0.66, 0.92, banner);
    } else {
      box(0, 0, -4.24, 2.58, 2.45, 1.25, stone);
      box(0, 0.06, -3.58, 1.85, 1.56, 0.14, 0x271e27);
      for (let i = -2; i <= 2; i++)
        ring(i * 0.27, 0.13, -3.46, 0.21, 1.08 - abs(i) * 0.23, 0, 0xff8526);
    }
    if (!palace) box(0, 0, 4.8, 1.98, 3, 0.2, wood);
    if (palace) {
      box(0, -0.1, 5.5, 2.2, 0.1, 1.5, stone);
      for (let s of [-1, 1]) box(s * 1.04, 0, 4.65, 0.18, 3, 0.23, gilt);
    }
  }
  roomMesh = mesh(inside.keep ? hallMaterial : mat);
  // The plain shell stays as the camera's collider; the built hall hangs on it.
  if (inside.keep && craft.mat) { roomMesh.material = palaceShell; roomMesh.add(palace.build(inside.region)); }
  room.add(roomMesh);
}
const palaceShell = new T.MeshBasicMaterial({ visible: false, side: T.DoubleSide });
function dig() {
  if (inside?.mine) {
    let i = Math.round(roomX / 3),
      j = Math.round(roomZ / 3),
      a = -Math.round(sin(yaw)),
      b = -Math.round(cos(yaw));
    if (abs(sin(yaw)) > abs(cos(yaw))) b = 0;
    else a = 0;
    let key = [i + a, j + b].join();
    if (thresholdOf(inside,i,j,a,b)) return say("Entrance · Walk out to daylight");
    if (inside.cells.has(key)) return say("Walk forward to the next rock face");
    if(inside.parentRoom&&key==="0,1")return leave();
    if(inside.mouths?.some(g=>key===[g.i+g.a,g.j+g.b].join()))return say("Open ground beyond this doorway");
    const level =
      mineLevel(i, j) + (pitch > 0.32 ? 0.8 : pitch < -0.32 ? -0.8 : 0);
    if(surfaceBreak(i,j,a,b,level))return;
    for (const [di, dj] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const ni = i + a + di,
        nj = j + b + dj;
      if (
        inside.cells.has([ni, nj].join()) &&
        abs(mineLevel(ni, nj) - level) > 0.81
      )
        return say("Meet this passage at its own level");
    }
    inside.levels ??= new Map();
    inside.levels.set(key, level);
    const ore = Object.keys(oreBag)[vein(i + a, j + b, -mineLevel(i, j))];
    if (ore) oreBag[ore]++;
    swingAt = t;
    foley.play("stone", { gain: .5 });
    fractureFace(i,j,a,b);
    inside.cells.add(key);
    bag.Stone++;
    rebuild();
    say("+1 Stone" + (ore ? " · +1 " + ore : ""));
    return;
  }
  if (tool !== 1) return say("Equip the spade with 2 to dig");
  construct("mine");
}
function roomFrame(dt) {
  chipFrame(dt);
  const beforeX = roomX, beforeZ = roomZ;
  let f = +!!keys.KeyW - !!keys.KeyS,
    s = +!!keys.KeyD - !!keys.KeyA;
  const norm = hypot(f,s) || 1;
  f /= norm;
  s /= norm;
  let u = roomX + 3.4 * dt * (s * cos(yaw) - f * sin(yaw)),
    v = roomZ - 3.4 * dt * (f * cos(yaw) + s * sin(yaw));
  if (inside.crypt) {
    if (v < -25) return cryptExit();
    if (v > 4.1) return leave();
    if (abs(u) > 16.7) return cryptExit(inside.branches[u < 0 ? 0 : 1]);
    if (abs(u) < 1.17 || abs(roomZ + 9) < 1.17) roomX = u;
    if (abs(roomX) < 1.17 || abs(v + 9) < 1.17) roomZ = v;
  } else if (inside.mine) {
    if(inside.parentRoom&&abs(u)<.9&&v>.94&&roomZ<=.96&&v>roomZ){
      inside.entry=inside;return leave();
    }
    const gate=mineGate(u,v,true);
    if(gate)return passGate(gate);
    let open = true;
    for (let a of [-0.54, 0.54])
      for (let b of [-0.54, 0.54])
        if (
          !inside.cells.has(
            [Math.round((u + a) / 3), Math.round((v + b) / 3)].join(),
          )
        )
          open = false;
    if (open) {
      roomX = u;
      roomZ = v;
    }
  } else if (abs(u) < 0.96 && v >= 4.14) {
    const heading = yaw, tilt = pitch, held = keys;
    leave();
    keys = held;
    yaw = heading;
    pitch = tilt;
    return;
  } else if (roomWalkable(u, v)) {
    roomX = u;
    roomZ = v;
  }
  if(inside.mouths){
    const world=mineWorld(inside,roomX,roomZ);
    x=world.x;z=world.z;
    if(hypot(x-inside.entry.x,z-inside.entry.z)>20){
      stream(false);
      for(const c of chunks.values())c.land.visible=hypot(c.a*32+16-x,c.b*32+16-z)<147;
    }
  }
  const windowGate=mineGate(roomX,roomZ);
  if(windowGate)mineDay.position.set(windowGate.u,2.4+mineLevel(windowGate.i,windowGate.j),windowGate.v);
  mineDay.intensity=windowGate?2+16*sunLevel.value:0;
  torch.intensity=inside.mine?6.5+.23*sin(t*9):14;
  torch.color.set(inside.cave ? 0x65eaff : 0xffbf73);

  const level = inside.mine ? mineFloor(roomX, roomZ) : 0;
  torch.position.set(roomX, 2.28 + level, roomZ);
  eye.fov = 69;
  eye.aspect = cam.aspect;
  eye.updateProjectionMatrix();
  eye.position.set(roomX, 1.58 + level, roomZ);
  eye.rotation.set(pitch, yaw, 0, "YXZ");
  north.textContent =
    inside.keep && abs(roomX) > 5
      ? roomX < 0
        ? "Royal chamber"
        : "Council room"
      : inside.name;
  if(inside.mouths){
    const p=mineWorld(inside,roomX,roomZ);
    north.textContent="Mine · "+Math.round(p.x)+" E / "+Math.round(-p.z)+" N · "+inside.mouths.length+" openings";
  }
  hint.textContent =
    (inside.mine ? "E Exit  ·  " : roomZ > 3 ? "Walk out  ·  " : "") +
    (inside.cave
      ? "F Inspect relic"
      : inside.mine
        ? "R / Click · Dig " +
          (pitch > 0.32 ? "up" : pitch < -0.32 ? "down" : "ahead") +
          " · " +
          (inside.mouths?((p)=>max(0,ground(p.x,p.z)-inside.y-level).toFixed(1)+" m below terrain")(mineWorld(inside,roomX,roomZ)):(-level).toFixed(1)+" m below entry")
        : "T Rest until morning");
  if (t > until) msg.textContent = "";
  if (inside.keep && abs(roomX) > 5)
    hint.textContent =
      (roomX > 5 ? "Y · War council   " : "") +
      (abs(roomX) > 6.7 && abs(roomZ + 1.23) < 1.3
        ? "Space · Leap through window"
        : "");
  if (inside.crypt)
    hint.textContent =
      abs(roomZ + 9) < 2.4
        ? "West · " +
          inside.branches[0].name +
          " / North · " +
          inside.outlet.name +
          " / East · " +
          inside.branches[1].name
        : "North · " + inside.outlet.name + " · E Return";
  interiorView(dt, level, hypot(roomX-beforeX, roomZ-beforeZ));
  pickMotion();
  renderInterior();
}
function construct(kind) {
  if (kind === "fire" && fires.length >= 8)
    return say("Wait for a fire to burn out");
  let mine = kind === "mine",
    hut = kind === "hut",
    cost = hut ? 3 : mine ? 0 : 1;
  let u = x - (hut ? 4 : 2.4) * sin(yaw),
    v = z - (hut ? 4 : 2.4) * cos(yaw),
    w = ground(u, v);
  if (bag.Timber < cost)
    return say("Need " + cost + " timber · Chop a tree with 4");
  if (
    w < 0.55 ||
    abs(w - y) > (mine ? 5 : 1.65) ||
    builds.some((o) => hypot(o.x - u, o.z - v) < o.r + (hut ? 3 : 1))
  )
    return say("Find clear, level ground");
  for (let c of chunks.values())
    if (
      c.objects.some(
        (o) => !o.gone && o.r && hypot(o.x - u, o.z - v) < o.r + (hut ? 3 : 1),
      )
    )
      return say("Find a clearing");
  if (!mine && builds.filter(o=>!o.mine).length >= 64) return say("Building limit reached");
  if (hut) drawHouse(u, deck(u, v), v, "Trail lodge", province(u, v));
  else if (mine) {
    mouthFrame();
  } else {
    for (let i = 0; i < 10; i++)
      round(
        u + 0.69 * cos(i * 0.628),
        w + 0.08,
        v + 0.69 * sin(i * 0.628),
        0.18,
        0.19,
        0.17,
        0x706967,
        5,
      );
    for (let i of [-1, 1])
      box(u, w + 0.12, v + 0.21 * i, 1.13, 0.22, 0.18, 0x513220);
  }
  let m = mesh();
  m.castShadow = true;
  scene.add(m);
  let o = {
    x: u,
    y: mine ? w+.03 : w,
    z: v,
    r: hut ? 2.74 : 0.72,
    name: hut ? "Trail lodge" : mine ? "Mine" : "Firepit",
    mine,
    door: hut || mine,
    open: hut,
    deck: deck(u, v),
    region: province(u, v),
    cells: mine ? new Set(["0,0"]) : null,
    m,
  };
  if(mine) registerMouth(o);
  builds.push(o);
  bag.Timber -= cost;
  journal();
  renderer.shadowMap.needsUpdate = true;
  if (mine && pickEquipped) {
    bag.Stone += w > y + 0.55 || w > 12 ? 3 : 1;
    say("Mine opened · Approach and press E to enter");
  } else if (mine) enter(o);
  else if (hut) say("Lodge built · E opens the door");
  else ignite(o);
}
const flameMaterial = new T.MeshBasicMaterial({
  vertexColors: true,
  side: T.DoubleSide,
});
for (let i = 0; i < 7; i++)
  ring(
    0.21 * sin(i * 2.4),
    0.15,
    0.21 * cos(i * 2.4),
    0.18,
    0.77 + hash(i, 8) * 0.72,
    0,
    i % 2 ? 0xff651e : 0xffbd36,
    6,
    1,
    0.13 * sin(i),
    0.06,
  );
ring(0, 0.15, 0, 0.29, 0.87, 0, 0xffed86);
const flame = mesh(flameMaterial),
  smoke = new T.Mesh(
    new T.IcosahedronGeometry(0.27, 0),
    new T.MeshBasicMaterial({
      color: 0x857b72,
      transparent: true,
      opacity: 0.31,
      depthWrite: false,
    }),
  );
const glow = new T.PointLight(0xff8a35, 0, 12);
scene.add(glow);
function ignite(o, depth = 0) {
  if (fires.length >= 8 || o.gone || fires.some((f) => f.o === o)) return;
  let m = flame.clone(),
    clouds = Array.from({ length: 5 }, () => smoke.clone());
  scene.add(m, ...clouds); m.visible = false;
  for (const c of clouds) c.visible = false;
  fires.push({ o, m, clouds, age: 0, depth, life: o.h ? 14 : 48 });
}
function kindle() {
  const tinder = blaze.reach();
  if (tinder) return blaze.light(tinder, "Set alight");
  if (near?.clan) return toggleHearth(near);
  let site = builds.find((o) => !o.door && hypot(o.x - x, o.z - z) < 3.25);
  if (site) {
    let f = fires.find((f) => f.o === site);
    if (f) f.age = f.life;
    else ignite(site);
  } else if (near?.h && !near.gone) ignite(near);
  else construct("fire");
}
function burn(dt) {
  let nearest = 25;
  glow.intensity = 0;
  for (let f of [...fires]) {
    let { o, m, clouds, life } = f;
    f.age += dt;
    if (f.age >= life || o.gone) {
      scene.remove(m, ...clouds);
      fires.splice(fires.indexOf(f), 1);
      if (o.h && !o.gone) {
        harvested.add(o.id);
        erase(o);
        let loaded = chunks
          .get(o.id.split(":")[0])
          ?.objects.find((n) => n.id === o.id);
        if (loaded && loaded !== o) erase(loaded);
        if (climb === o) climb = null;
      }
      continue;
    }
    let scale = (o.h ? 1.95 : 1) * min(1, f.age * 2, life - f.age);
    blaze.flamesAt({ x: o.x, y: o.y, z: o.z, r: o.h ? min(1.5, 0.35 + o.h * 0.13) : 0.36, h: o.h ? o.h * 0.8 : 0.5 }, min(1, scale / 1.6), dt, f.draw ??= { owed: 0, smoke: 0 });
    m.position.set(o.x, o.y + 0.06, o.z);
    m.rotation.y = t * 3;
    m.scale.set(scale, scale * (0.95 + 0.13 * sin(13 * t)), scale);
    let dist = hypot(o.x - x, o.z - z);
    if (dist < nearest) {
      nearest = dist;
      glow.position.copy(m.position);
      glow.position.y += 1;
      glow.intensity = scale * (12 + sin(18 * t) * 2);
    }
    clouds.forEach((p, i) => {
      let l = (f.age * 0.33 + i * 0.2) % 1;
      p.position.set(
        o.x + l * l * 1.6 + 0.17 * sin(i + t),
        o.y + scale * (1.1 + 3 * l),
        o.z + 0.2 * sin(t + l),
      );
      p.scale.setScalar(scale * (0.46 + l) * min(1, (1 - l) * 5));
    });
    if (!f.spread && o.h && f.age > 5+weather.wet*3 && f.depth < 2) {
      f.spread = true;
      for (let c of chunks.values())
        for (let n of c.objects) {
          let d = hypot(n.x - o.x, n.z - o.z);
          if (
            n !== o &&
            n.h &&
            !n.gone &&
            d < 5 &&
            abs(n.y - o.y) < 2 &&
            province(n.x, n.z) !== 2 &&
            hash(floor(n.x), floor(n.z)) < (.46+.065*windPower.value*((n.x-o.x)*cos(weather.angle)+(n.z-o.z)*sin(weather.angle)))*(1-.91*weather.wet)
          )
            ignite(n, f.depth + 1);
        }
    }
  }
}
function talk(o) {
  if (o.hostile > t) return say("They refuse to speak.");
  if(o.guild)return kingdoms.talk(o);
  if(o.cafe)return civic.talk(o);
  if(o.lotus)return lotusCity.talk(o);
  const relation = remember(o);
  if (bag.Herbs && !transactions.has(o.id) && !(o.offer > t)) {
    o.offer = t + 7;
    o.wait = t + 7;
    return dialogue.speak(o,"Trade one herb for two timber?",{note:"Press E again to trade"});
  }
  let k = o.region ?? province(o.x, o.z);
  o.wait = t + 6;
  if (!transactions.has(o.id)) {
    if (bag.Herbs) {
      bag.Herbs--;
      bag.Timber += 2;
      transactions.add(o.id);
      journal();
      return dialogue.speak(o,"Here’s your timber. Thank you for the herb.",{note:"−1 herb · +2 timber"});
    }
    if (Math.random() < 0.35) {
      bag.Provisions++;
      transactions.add(o.id);
      journal();
      return dialogue.speak(o,"Here, take some bread for the road.",{note:"+1 provisions"});
    }
  }
  if (relation.trust >= 3)
    return dialogue.speak(o, relation.partner ? "I missed you, my love."
      : relation.pledge ? "Our house stands with you."
      : "Good to see you again, friend.");
  const told = banter.tell(o); if (told) return dialogue.speak(o,told);
  if (greetings[o.role]) return dialogue.speak(o,greetings[o.role]);
  const lines = [
    "Bring a flower and I’ll trade for timber.",
    "Sleep at the inn to see the season turn.",
    "There’s a skiff west of town. Swim alongside to board.",
    "Welcome to " + realms[k][0] + ". Look for our banners.",
  ];
  const i = floor(Math.random()*lines.length);
  dialogue.speak(o,lines[i],{note:i===2 ? "45 W, 24 N · B to board" : ""});
}
let sailing = false,
  boatHeading = 0;
ring(0, -0.26, 0, 0.54, 0.67, 0.95, 0x71412b, 10, 2.1);
ring(0, 0.41, 0, 0.95, 0.02, 0, 0xad7742, 10, 2.1);
ring(0, 0.42, -0.57, 0.063, 3.8, 0.044, 0x553320);
for (let s of [-1, 1]) {
  tri(
    [0, 4.18, -0.59],
    [s * 1.46, 1.29, -0.45],
    [0, 1.3, -0.89],
    s === 1 ? 0xffe6b5 : 0xb54b31,
  );
  tri(
    [0, 4.18, -0.59],
    [s * 1.46, 1.29, -0.45],
    [s * 1.25, 1.28, -0.43],
    0xcf9d54,
  );
}
for (let i = 0; i < 16; i++) {
  const a = (tau * i) / 16,
    b = (tau * (i + 1)) / 16;
  ring(
    0.93 * cos(a),
    0.44,
    1.95 * sin(a),
    0.043,
    0.012,
    0.043,
    0xe4b365,
    6,
    1,
    0.93 * (cos(b) - cos(a)),
    1.95 * (sin(b) - sin(a)),
  );
}
for (let s of [-1, 1]) box(s * 0.51, 0.43, 0.32, 0.11, 0.08, 2.1, 0x59311f);
tri([0, 4.2, -0.57], [0, 3.98, -0.57], [0.86, 4.13, -0.45], 0x992d21);
for (let i = -6; i <= 6; i++) {
  const v = i * 0.265;
  box(
    0,
    0.419,
    v,
    1.76 * Math.sqrt(1 - (v / 1.94) ** 2),
    0.024,
    0.254,
    i % 2 ? 0xa26b44 : 0x965c38,
  );
}
for (const s of [-1, 1]) {
  ring(
    s * 0.78,
    0.44,
    0.47,
    0.019,
    3.54,
    0.014,
    0x523321,
    6,
    1,
    -s * 0.78,
    -1.03,
  );
  box(s * 0.81, 0.44, 0.06, 0.073, 0.135, 1.54, 0x493226);
  box(s * 0.81, 0.574, 0.06, 0.078, 0.025, 1.54, 0xd1a561);
}
box(0, 0.45, 1.1, 1.33, 0.16, 0.29, 0x603926);
const vessel = rigCanvas(mesh(), "skiff");
// A permanent mooring west of the Dawnstar. Other skiffs belong to the
// existing traffic simulation. A borrowed hull stays where it was left.
vessel.userData.allegiance = 0;
vessel.position.set(-45, 0, -24);
scene.add(vessel);
let commanded = null,
  skiffSpeed = 0;
function nearbySkiff() {
  if (!swim || y < -1.85 || sailing) return null;
  let best = 3.15,
    choice = null;
  function consider(hull) {
    const d = hypot(x - hull.position.x, z - hull.position.z);
    if (d < best) {
      best = d;
      choice = hull;
    }
  }
  consider(vessel);
  for (const trip of visitors)
    if (!trip.air && trip.ready && trip.group.visible) consider(trip.group);
  return choice;
}
function board() {
  if (sailing) {
    for (const angle of [PI / 2, -PI / 2, PI, 0]) {
      const u = x + 2.35 * sin(boatHeading + angle),
        v = z + 2.35 * cos(boatHeading + angle);
      if (
        ground(u, v) > -1.08 ||
        shipWall(u, v) ||
        hullBlocked(null, u, v, 0, true)
      )
        continue;
      x = u;
      z = v;
      y = -1.05;
      swim = true;
      sailing = false;

      commanded = null;
      vy = travelX = travelZ = waterSpeed = 0;
      return;
    }
    return say("Move into open water to disembark");
  }
  const boat = nearbySkiff();
  if (!boat) return say("Swim alongside a skiff to board");
  takeSkiff(boat);
}
function takeSkiff(boat) {
  const crew = visitors.find((n) => n.group === boat);
  if (crew) {
    crew.moored = true;
    if (crew.stop) boat.children[0].material = crew.stop.idle;
    crew.stop = null;
    const rider = boat.children[0];
    rider.position.set(0.32, 0.43, 0.98);
  }
  commanded = boat;
  skiffSpeed = 0;
  boatHeading = yaw = boat.rotation.y;
  x = boat.position.x;
  z = boat.position.z;
  y = 0.45;
  vy = travelX = travelZ = waterSpeed = 0;
  sailing = true;
  swim = false;
  pitch = -0.29;
}
// Standing in a small boat. The oars are a choice, not a condition of being there.
let skiffRide = null;
function standInSkiff(boat, a = 0, b = 0.55) {
  skiffRide = { g: boat, a, b, up: 0, v: 0 };
  sailing = swim = falling = glide = false;
  commanded = null;
  vy = travelX = travelZ = waterSpeed = 0;
  placeInSkiff();
}
const skiffSpot = new T.Vector3();
function placeInSkiff() {
  const s = skiffRide, p = s.g.localToWorld(skiffSpot.set(s.a, 0.42 + s.up, s.b));
  x = p.x;
  y = p.y;
  z = p.z;
}
function walkSkiff(dt) {
  const s = skiffRide, g = s.g;
  if (!g.visible || g.position.y < -1.2) {
    skiffRide = null;
    swim = true;
    y = -1.05;
    return;
  }
  const turned = g.rotation.y - (s.r ?? g.rotation.y);
  s.r = g.rotation.y;
  if (abs(turned) < 0.3) yaw += turned;
  const f = +!!keys.KeyW - !!keys.KeyS, r = +!!keys.KeyD - !!keys.KeyA, pace = 1.9 / max(1, hypot(f, r)), h = yaw - g.rotation.y;
  forwardPace = f * pace;
  sidePace = r * pace;
  const a = s.a + (r * cos(h) - f * sin(h)) * pace * dt, b = s.b - (f * cos(h) + r * sin(h)) * pace * dt;
  s.v -= 16 * dt;
  s.up = max(0, s.up + s.v * dt);
  if (!s.up) s.v = 0;
  const mast = hypot(a, b + 0.62) < 0.24, rim = hypot(a / 0.72, b / 1.95);
  if (!mast && (rim < 1 || s.up > 0.3)) { s.a = a; s.b = b; }
  placeInSkiff();
  if (hypot(s.a / 0.95, s.b / 2.25) > 1) {
    const out = skiffRide;
    skiffRide = null;
    vy = max(1.5, out.v);
    travelX = -sin(yaw) * f * 3 + cos(yaw) * r * 3;
    travelZ = -cos(yaw) * f * 3 - sin(yaw) * r * 3;
    if (ground(x, z) < -1) freeDrop(1.5, vy);
  }
}
function skiffKey(k) {
  if (!skiffRide) return false;
  if (gearKey(k)) return true;
  if (k === "Space") { if (!skiffRide.up) skiffRide.v = 5.4; return true; }
  if (k === "KeyE") {
    const g = skiffRide.g;
    skiffRide = null;
    takeSkiff(g);
    say("Oars out · E stand up again");
    return true;
  }
  if (k === "KeyB") { skiffRide.a = 1.6; skiffRide.up = 0.4; return true; }
  return !["KeyV", "Escape", "KeyJ", "KeyX"].includes(k);
}
function sail(dt) {
  let turn = dt * 1.55 * (+!!keys.KeyA - !!keys.KeyD);
  boatHeading += turn;
  yaw += turn;
  const target = keys.KeyS
    ? -4
    : keys.KeyW
      ? commanded.userData.row
        ? 4.6 + 0.7 * sin(t * 3.1)
        : 11 * sailDrive(boatHeading)
      : 0;
  skiffSpeed = mix(
    skiffSpeed,
    target,
    1 - Math.exp(-dt * (target ? 1.4 : 0.82)),
  );
  const speed = skiffSpeed * dt;
  let u = x - speed * sin(boatHeading),
    v = z - speed * cos(boatHeading);
  if (ground(u, v) < -0.86 && !hullBlocked(commanded, u, v, boatHeading)) {
    x = u;
    z = v;
  } else {
    skiffSpeed = 0;
    boatHeading -= turn;
    yaw -= turn;
  }
  let bob = sin(t * 1.77) * 0.062;
  commanded.position.set(x, bob, z);
  commanded.rotation.set(
    0.025 * sin(t * 1.77),
    boatHeading,
    0.04 * cos(t * 1.5) + 0.011 * skiffSpeed * (+!!keys.KeyD - !!keys.KeyA),
    "YXZ",
  );
  y = 0.45 + bob;
}
const visitors = [];
function visitor(air) {
  let group = new T.Group(),
    rider = villager(air ? 1 + visitors.length % 4 : 1);
  rider.userData.job = air ? "Courier" : "Sailor";
  let craft = air ? wing.clone() : vessel.clone();
  if (!air) craft.position.set(0, 0, 0);
  craft.visible = true;
  group.add(rider, craft);
  rider.material = characterMaterial(animatedMaterial("Resting"));
  rider.position.y = air ? 0 : 0.42;
  rider.rotation.y = PI;
  scene.add(group);
  visitors.push({ group, air, angle: Math.random() * tau });
}
visitor(true);
visitor(false);
visitor(false);
function traffic(dt) {
  if (commanded !== vessel) {
    vessel.position.y = 0.058 * sin(t * 1.77);
    vessel.rotation.z = 0.034 * cos(t * 1.5);
  }
  for (const sailor of crew) recoverPassenger(sailor);
  for (let npc of visitors) {
    if (npc.crashing) {
      visitorFall(npc, dt);
      continue;
    }
    recoverPassenger(npc.group.children[0]);
    let { air, group: g } = npc;
    if (npc.moored) {
      if (g !== commanded) g.position.y = 0.054 * sin(t * 1.67 + npc.angle);
      continue;
    }
    if (npc.stop) {
      passengerStop(npc, g.children[0], dt);
      if (!npc.stop) npc.angle += PI;
      continue;
    }
    if (!npc.ready && npc.delay > t) continue;
    if (!npc.ready || hypot(g.position.x - x, g.position.z - z) > 87) {
      npc.delay = t + 1;
      npc.ready = false;
      g.visible = false;
      for (let j = 0; j < 3; j++) {
        let a = Math.random() * tau,
          u = x + 54 * sin(a),
          v = z + 54 * cos(a);
        if (air || (ground(u, v) < -2 && !hullBlocked(g, u, v, a))) {
          g.position.set(u, air ? max(ground(u, v), 0) + 16 : 0, v);
          npc.loyalty = province(u,v);
          g.userData.allegiance = g.children[0].userData.allegiance = npc.loyalty;
          g.children[0].material = restingCloth(npc.loyalty);
          npc.ready = true;
          npc.angle = a;
          npc.phase = a;
          npc.landAt = 0;
          npc.lift = 0;
          g.visible = true;
          break;
        }
      }
      if (!npc.ready) continue;
    }
    if (!air) {
      if (npc.pauseUntil > t) continue;
      if (!npc.decideAt || npc.decideAt < t) {
        npc.decideAt = t + 12 + Math.random() * 17;
        npc.angle += Math.random() * 1.7 - 0.85;
        if (Math.random() < 0.35) npc.pauseUntil = t + 5 + Math.random() * 9;
      }
    }
    let a = npc.angle,
      l =
        dt *
        (air
          ? npc.landAt && t > npc.landAt
            ? 2.8
            : 7
          : npc.row
            ? 1.85 + 0.5 * sin(t * 3.1)
            : 2.6 * sailDrive(a)),
      u = g.position.x - sin(a) * l,
      v = g.position.z - cos(a) * l,
      w = ground(u, v);
    if (
      !air &&
      (hullBlocked(g, u, v, a) ||
        (!sailing && y > -2.35 && y < 0.49 && hypot(u - x, v - z) < 2.42))
    ) {
      npc.angle += dt * 2.3;
      continue;
    }
    if (!air && w > -0.38) {
      g.rotation.y = a;
      if (!npc.row && t > (npc.returnAt || 0) && findLanding(npc)) continue;
      npc.angle += dt * 2;
      continue;
    }
    if (air) {
      pilotMotion(npc, dt, u, v);
      continue;
    }
    g.position.set(u, sin(t * 2 + a) * 0.07, v);
    g.rotation.y = npc.angle;
    g.children[1].rotation.z = 0.053 * sin(t * 1.7 + a);
  }
}
