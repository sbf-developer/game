let campsite = null;
function canvasTent(u, h, v, color) {
  const peak = [u, h + 2.86, v];
  for (let i = 0; i < 12; i++) {
    if (i === 2 || i === 3) continue;
    const edge = (j) => [
      u + 2 * cos((j * PI) / 6),
      h - 0.34,
      v + 2 * sin((j * PI) / 6),
    ];
    const rim = (j) => [
      u + 1.66 * cos((j * PI) / 6),
      h + 1.68,
      v + 1.66 * sin((j * PI) / 6),
    ];
    const shade = i % 2 ? color : 0xb68b53;
    tri(edge(i), rim(i), edge(i + 1), shade);
    tri(edge(i + 1), rim(i), rim(i + 1), shade);
    tri(rim(i), peak, rim(i + 1), shade);
  }
  for (const s of [-1, 1])
    ring(
      u + s,
      h - 0.25,
      v + 1.73,
      0.049,
      1.94,
      0.032,
      0x694022,
      7,
      1,
      -0.17 * s,
      -0.29,
    );
  box(u, h + 0.015, v, 1.9, 0.034, 2.45, 0x892f2a);
  box(u, h + 0.06, v - 0.85, 1.37, 0.17, 0.48, 0xbfae87);
}
function pitchCamp() {
  if (
    sailing ||
    glide ||
    swim ||
    mounted ||
    falling ||
    climb ||
    helm.active ||
    (!campsite && abs(y - ground(x, z)) > 0.18)
  )
    return;
  if (campsite) {
    if (hypot(x - campsite.x, z - campsite.z) > 4)
      return say("Pack your tent first · M Map");
    remove(campsite.m);
    campsite = null;
    shelter = null;
    return say("Tent packed");
  }
  const u = x - 2.95 * sin(yaw),
    v = z - 2.95 * cos(yaw),
    h = ground(u, v);
  if (
    shelter ||
    h < 0.6 ||
    abs(h - y) > 0.45 ||
    neighbourhood.some((c) =>
      c.objects.some(
        (o) => o.r && !o.gone && hypot(o.x - u, o.z - v) < 2.2 + o.r,
      ),
    )
  )
    return say("Face a nearby clearing");
  for (let i = 0; i < 12; i++)
    if (
      abs(ground(u + 2 * cos((i * PI) / 6), v + 2 * sin((i * PI) / 6)) - h) >
      0.38
    )
      return say("Find flatter ground");
  canvasTent(0, 0, 0, 0x49736c);
  const m = mesh();
  m.position.set(u, h, v);
  m.rotation.y = yaw;
  m.castShadow = true;
  scene.add(m);
  campsite = { x: u, z: v, deck: h, m, name: "Trail tent" };
  say("Walk in · T Dawn · Y Dusk · U Pack");
}
function tentWall(u, v) {
  if (!campsite || y > campsite.deck + 2.9) return false;
  const a = u - campsite.x,
    b = v - campsite.z;
  const heading = campsite.m.rotation.y;
  const front = b * cos(heading) + a * sin(heading),
    side = a * cos(heading) - b * sin(heading);
  return abs(hypot(a, b) - 1.83) < 0.23 && !(front > 0 && abs(side) < 0.77);
}
function campFrame() {
  if (!campsite) return;
  const d = hypot(x - campsite.x, z - campsite.z);
  if (d < 1.6 && y < campsite.deck + 2.7) shelter = campsite;
}

function lodgeWall(o, u, v) {
  const a = u - o.x, b = v - o.z;
  return abs(hypot(a,b) - o.r) < 0.24 && !(b > 0 && abs(a) < 0.73);
}
function buildLodge(o, hut) {
  const {x:u, z:v, deck:h, r, region} = o;
  const trim = [0x44705a,0x923623,0x477099,0x274771][region];
  const wood = 0x684128, straw = 0xd7ae64;
  ring(u,h-1.6,v,r,1.58,r,0x906044,16);
  ring(u,h-0.02,v,r,0.02,0,0xb88358,16);
  const point = (i,y,d=r) => [u+d*sin(i*PI/8),h+y,v+d*cos(i*PI/8)];
  for (let i=0; i<16; i++) {
    const strip = (lo,hi,color) => {
      tri(point(i,lo),point(i+1,lo),point(i,hi),color);
      tri(point(i,hi),point(i+1,lo),point(i+1,hi),color);
    };
    if (i && i<15) {
      strip(-0.15,0.37,trim);
      strip(0.37,1.82,hut ? 0xb66942 : i%2 ? 0xe7d2ab : 0xbca279);
      strip(1.82,2.1,trim);
      tri(point(i,1.82),point(i+1,1.82),point(i+0.5,2.09,r*cos(PI/16)+0.01),straw);
    }
    const [a,b,c] = point(i,0);
    if (i) ring(a,b,c,0.065,2.24,0.055,wood,7);
    tri(point(i,2.1,r+0.31),point(i+1,2.1,r+0.31),[u,h+3.83,v],
      hut ? i%2 ? straw : 0xc49953 : i%2 ? trim : 0xd4b674);
    if (hut) for (let j=0;j<5;j++) {
      const [x,y,z] = point(i+j/5,2.02+0.07*sin(i+j),r+0.24);
      ring(x,y,z,0.1,0.51,0.048,j%2 ? straw : 0xad7b39,5,1,(u-x)*0.22,(v-z)*0.22);
    }
  }
  ring(u,h+3.7,v,0.13,0.42,0.06,wood);
  box(u,h+0.01,v,1.9,0.03,2.3,trim);
  for (const s of [-1,1]) {
    box(u+s*0.81,h+0.043,v,0.055,0.01,2.26,straw);
    ring(u+s*1.14,h,v-1.1,0.15,0.32,0.27,0x844732);
    ring(u+s*1.14,h+0.32,v-1.1,0.27,0.16,0.12,0xc57750);
  }
  box(u,h+0.04,v-1.2,1.58,0.14,0.62,0xe2be91);
}
