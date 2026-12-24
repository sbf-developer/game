// Mines use the existing interior scene. One tile per plan coordinate,
// with corner heights shared across junctions to make walkable ramps.
const oreBag = { Coal: 0, "Iron ore": 0, "Copper ore": 0, Gold: 0, Diamond: 0 };
const oreColors = [0x302935, 0xc45e38, 0x53b594, 0xffcb43, 0x9fe5ff];
const galleries = new Map();
let swingAt = -10;
function mineLevel(i, j) {
  return inside.levels?.get([i, j].join()) ?? 0;
}
function mineCorner(i, j) {
  let sum = 0,
    count = 0;
  for (let a of [i - 1, i])
    for (let b of [j - 1, j])
      if (inside.cells.has([a, b].join())) {
        sum += mineLevel(a, b);
        count++;
      }
  return sum / max(1, count);
}
function mineFloor(u, v) {
  const i = floor(u / 3 + 0.5),
    j = floor(v / 3 + 0.5),
    a = u / 3 + 0.5 - i,
    b = v / 3 + 0.5 - j;
  const L = mineCorner(i, j),
    R = mineCorner(i + 1, j + 1);
  return a + b <= 1
    ? L * (1 - a - b) + mineCorner(i + 1, j) * a + mineCorner(i, j + 1) * b
    : R * (a + b - 1) +
        mineCorner(i + 1, j) * (1 - b) +
        mineCorner(i, j + 1) * (1 - a);
}
function vein(i, j, depth) {
  const r = hash(floor(inside.x ?? x) + i * 17, floor(inside.z ?? z) + j * 31);
  // Most faces are barren. Valuable seams occur only in deep workings.
  if (depth >= 18 && r < 0.006) return 4;
  if (depth >= 9 && r >= 0.006 && r < 0.022) return 3;
  if (depth >= 3 && r >= 0.022 && r < 0.064) return 2;
  if (depth >= 1 && r >= 0.064 && r < 0.128) return 1;
  return r >= 0.128 && r < 0.208 ? 0 : -1;
}
function gradeTile(start, i, j) {
  const a = mineCorner(i, j),
    b = mineCorner(i + 1, j),
    c = mineCorner(i, j + 1),
    d = mineCorner(i + 1, j + 1);
  for (let n = start; n < pos.length; n += 3) {
    const u = pos[n] / 3 + 0.5 - i,
      v = pos[n + 2] / 3 + 0.5 - j;
    pos[n + 1] +=
      u + v <= 1
        ? a * (1 - u - v) + b * u + c * v
        : d * (u + v - 1) + b * (1 - v) + c * (1 - u);
  }
}
let pickEquipped = false;
function equipPick() {
  pickEquipped = true;
  excavation = null;
  tool = 0;
  say("Pickaxe · Click to strike · Number keys switch tools");
}
function workPick() {
  if (t - swingAt < 0.39) return;
  if (inside?.mine) return dig();
  if (inside?.cave || inside?.crypt) {
    swingAt = t;
    const id = [inside.name, Math.round(x), Math.round(z),
      Math.round(roomX / 3), Math.round(roomZ / 3)].join();
    // Side drifts start below their parent room and keep its return point.
    if(!galleries.has(id)){
      const a=returnLook[0],originX=x+cos(a)*roomX+sin(a)*roomZ,
        originZ=z-sin(a)*roomX+cos(a)*roomZ,heading=a+yaw;
      const root={mine:true,name:"Side gallery",cells:new Set(["0,0"]),mouths:[],
        x:originX+1.5*sin(heading),z:originZ+1.5*cos(heading),heading,
        y:min(y,ground(originX,originZ))-(inside.crypt?4.8:3.2),m:new T.Group(),
        portal:new T.Mesh(new T.PlaneGeometry(2.37,2.63),mouthMaterial),preview:new T.Mesh()};
      root.portal.position.set(0,1.29,.04);
      root.m.rotation.y=heading;root.m.position.set(root.x,root.y,root.z);
      galleries.set(id,root);
    }
    const parent={inside,roomX,roomZ,yaw,pitch,x,y,z,returnLook};
    inside=galleries.get(id);
    inside.entry=inside;
    inside.parentRoom=parent;
    roomX = roomZ = yaw = 0;
    pitch = -0.11;
    keys = {};
    rebuild();
    return;
  }
  if (
    inside ||
    realm !== "home" ||
    shelter ||
    mounted ||
    glide ||
    falling ||
    swim ||
    sailing ||
    climb ||
    heldProp ||
    carried ||
    design ||
    balloonRide ||
    abs(y - ground(x, z)) > 0.35
  )
    return say("Stand on dry ground outdoors");
  const u = x - 2.4 * sin(yaw), v = z - 2.4 * cos(yaw);
  const h = ground(u, v);
  if (h < 0.55 || h < y - 1.4) return say("Face reachable dry ground");
  const rock = h > y + 0.55 || h > 12;
  swingAt = t;
  strokeEffects.burst(u, h + 0.16, v, rock ? 0xb8a99a : 0x966948, 12, true);
  soundscape?.event(rock ? 940 : 230, 75, 0.21, 0.21, 0.13, 0, true);
  if (!excavation || hypot(u - excavation.u, v - excavation.v) > 1)
    excavation = {u, v, hits: 0};
  excavation.hits += rock ? 2 : 1;
  if (excavation.hits < 4)
    return say((rock ? "Rock" : "Soil") + " · " + excavation.hits + "/4 · Strike again");
  excavation = null;
  construct("mine");
}
function mineLabel() {
  return Object.entries(oreBag)
    .map(([name, n]) => name + " " + n)
    .join(" · ");
}
const rockPick = new T.Group();
ring(0, -0.35, 0, 0.026, 0.81, 0.024, 0x88532c, 9);
for (const s of [-1, 1]) {
  ring(0, 0.42, 0, 0.049, -0.06, 0.032, 0x8899a6, 8, 1, s * 0.18);
  ring(0.18 * s, 0.36, 0, 0.032, -0.082, 0.004, 0xbbcdd2, 8, 1, s * 0.13);
}
box(0, 0.38, 0, 0.11, 0.09, 0.09, 0xb0783b);
rockPick.add(mesh());
eye.add(rockPick);
room.add(eye);
let excavation = null;
function pickMotion() {
  rockPick.visible = !!inside?.mine || (!passageDeck && pickEquipped && (!inside || inside.cave || inside.crypt)
    && !sailing && !heldProp && !mounted && !swim && !glide && !climb && !helm.active);
  if (!rockPick.visible) return;
  const hand = third && hero.visible;
  const parent = hand ? limbs[3].children[0] : inside ? eye : cam;
  if (rockPick.parent !== parent) parent.add(rockPick);
  const f = min(1, (t - swingAt) / 0.39),
    s = f<.32 ? -.34*sin(f/.32*PI) : sin(PI*Math.pow((f-.32)/.68,.7));
  if (hand) {
    limbs[3].rotation.x = -0.75 - 1.5 * cos(f * PI) * s;
    rockPick.position.set(0, -0.29, 0);
    rockPick.rotation.set(-1.27 - 0.46 * s, 0, 0);
    return;
  }
  rockPick.position.set(0.36-.16*s, -0.31 + 0.075 * s, -0.69 - 0.12 * s);
  rockPick.rotation.set(-0.35 - 1.08 * s, 0, -0.39 + 0.38 * s);
}

// A shared render target projects the actual gallery behind the entrance beams.
// Pool targets by viewing distance. All entrances retain their own transform.
const mineView = new T.PerspectiveCamera();
const minePreview = new T.Scene();
const mineSun = new T.PointLight(0xffedc4,9,10);
mineSun.position.set(0,2,1.9);
minePreview.add(new T.HemisphereLight(0xdacada,0x966049,1.08),mineSun);
minePreview.background = new T.Color(0x2a211e);
const mineTarget = new T.WebGLRenderTarget(640,384);
const mouthMaterial = new T.ShaderMaterial({
  uniforms:{viewMap:{value:mineTarget.texture},screen:{value:new T.Vector2()}},
  vertexShader:`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D viewMap; uniform vec2 screen;
  void main(){
    gl_FragColor=texture2D(viewMap,gl_FragCoord.xy/screen);
    #include <colorspace_fragment>
  }`
});
const mineDay = new T.PointLight(0xffedc9,0,12);
mineDay.position.set(0,2.4,1.66);
room.add(mineDay);
function mouthFrame() {
  const oak=0x664029, iron=0x43434a;
  for(const s of [-1,1]) {
    box(s*1.28,-.85,0,.26,3.8,.33,oak);
    box(s*1.28,-.85,-.83,.24,3.72,1.54,0x615651);
    for(const h of [.19,1.92,2.45]) {
      box(s*1.28,h,.02,.28,.14,.37,iron);
      round(s*1.28,h+.07,.22,.038,.038,.034,0xc79954);
    }
    for(let i=0;i<5;i++)
      boulder(s*(1.63+.14*sin(i)),.31*i,-.61,.74-.064*i);
    ring(s*1.21,1.94,.11,.094,.69,.094,oak,7,1,-s*.59,0);
    ring(s*1.03,1.6,.24,.086,.25,.086,0xffcb58,8);
    ring(s*1.03,1.85,.24,.114,.11,.012,iron);
    ring(s*1.03,1.55,.24,.108,.05,.108,iron);
  }
  box(0,2.57,0,3.05,.29,.45,oak);
  box(0,2.83,-.81,3.12,.15,1.98,0x604839);
  box(0,-.55,-1.62,2.72,3.48,.21,0x61544e);
  box(0,-.17,.15,2.4,.19,.4,oak);
}
function registerMouth(o) {
  Object.assign(o,{i:0,j:0,a:0,b:1,u:0,v:1.5,turn:0,mouths:[o]});
  o.heading=yaw;
  o.m.rotation.y=yaw;
  o.m.position.set(o.x,o.y,o.z);
  const surface=new T.Mesh(new T.PlaneGeometry(2.37,2.63),mouthMaterial);
  surface.position.set(0,1.29,.04);
  o.m.add(surface);
  o.portal=surface;
  // Build once at creation. Reuse the last excavated geometry on later visits.
  const previous=inside;
  try {
    inside=o;
    buildGallery();
    o.preview=mesh(mat);
  } finally { inside=previous; }
}
const windowPool=[{target:mineTarget,material:mouthMaterial}];
function previewMines(){
  const visible=[];
  for(const o of builds){
    if(!o.portal)continue;
    o.portal.visible=false;
    const distance=cam.position.distanceTo(o.m.position);
    if(distance>34||!o.m.visible||o.m.worldToLocal(travelPoint.copy(cam.position)).z<=.01)continue;
    visible.push({o,distance});
  }
  visible.sort((a,b)=>a.distance-b.distance);
  for(let i=0;i<min(visible.length,qualityIndex+2);i++){
    if(!windowPool[i]){
      const target=new T.WebGLRenderTarget(384,216),material=mouthMaterial.clone();
      material.uniforms.viewMap.value=target.texture;
      windowPool.push({target,material});
    }
    previewGate(visible[i].o,windowPool[i]);
  }
}
function previewGate(o,slot){
  o.portal.visible=true;
  o.portal.material=slot.material;
  mineSun.position.set(o.u,2+o.y-(o.root||o).y,o.v);
  mineView.copy(cam,false);
  o.m.worldToLocal(mineView.position);
  mineView.position.applyAxisAngle(new Vec(0,1,0),o.turn);
  mineView.position.add(new Vec(o.u,o.y-(o.root||o).y,o.v));
  mineView.quaternion.premultiply((o.root||o).m.quaternion.clone().invert());
  mineSun.intensity=2.6+10*sunLevel.value;
  minePreview.add(o.preview);
  renderer.getDrawingBufferSize(slot.material.uniforms.screen.value);
  const target=renderer.getRenderTarget();
  try {
    renderer.setRenderTarget(slot.target);
    renderer.render(minePreview,mineView);
  } finally {
    renderer.setRenderTarget(target);
    minePreview.remove(o.preview);
  }
}
function exitMouth(o,walking) {
  const p=o.m.localToWorld(new Vec(0,0,1.24));
  x=p.x; z=p.z; y=ground(x,z);
  if(walking) yaw+=o.heading;
  travelX=travelZ=0;
}
function stepIntoMine(o,u,v) {
  if(!o.portal||mounted||swim||climb||glide||falling)return false;
  const p=o.m.worldToLocal(travelPoint.set(u,y,v));
  if(abs(p.x)>.87 || p.z<.24 || p.z>1.04 || abs(p.y)>1.65)return false;
  const direction=travelX*sin(o.heading)+travelZ*cos(o.heading);
  if(direction>=-.1)return false;
  const held=keys,view=yaw-(o.root||o).heading,tilt=pitch;
  enter(o);
  roomX=o.u+o.b*p.x-o.a*.71; roomZ=o.v-o.a*p.x-o.b*.71;
  yaw=view; pitch=tilt; keys=held;
  return true;
}

// Map the passage centreline into the terrain frame. Local +Z points outside.
function mineWorld(root,u,v){
  const c=cos(root.heading),s=sin(root.heading);
  return {x:root.x+c*u+s*(v-1.5),z:root.z-s*u+c*(v-1.5)};
}
function thresholdOf(root,i,j,a,b){
  return root.mouths?.find(m=>m.i===i&&m.j===j&&m.a===a&&m.b===b);
}
function surfaceBreak(i,j,a,b,level){
  const root=inside;
  if(!root.mouths)return false;
  const u=i*3+a*1.5,v=j*3+b*1.5,p=mineWorld(root,u,v);
  const surface=ground(p.x,p.z),delta=surface-root.y-level;
  if(root.cells.size===1&&pitch<=.32)return false;
  if(delta>.45 || (pitch<=.32&&delta>-.22))return false;
  const outside=mineWorld(root,u+a*1.24,v+b*1.24);
  if(surface<.3||ground(outside.x,outside.z)<.1||delta< -1.6){
    say("Water or cliff edge · Change grade");return true;
  }
  if(builds.some(o=>hypot(o.x-p.x,o.z-p.z)<2.05)||
     [...chunks.values()].some(c=>c.objects.some(o=>!o.gone&&o.r&&hypot(o.x-p.x,o.z-p.z)<o.r+1.04))){
    say("Blocked surface · Try a clearer spot");return true;
  }
  mouthFrame();
  const m=mesh(),turn=Math.atan2(a,b);
  scene.add(m);
  const gate={...p,y:surface+.03,i,j,a,b,u,v,turn,root,m,mine:true,door:true,
    name:"Mine · Passage "+(root.mouths.length+1),r:.72,region:province(p.x,p.z),
    heading:root.heading+turn,cells:root.cells,preview:root.preview};
  m.position.set(p.x,gate.y,p.z);m.rotation.y=gate.heading;
  gate.portal=root.portal.clone();m.add(gate.portal);
  fractureFace(i,j,a,b);
  root.mouths.push(gate);builds.push(gate);
  swingAt=t;bag.Stone++;foley.play("heavyWhoosh",{gain:.45});foley.play("stone",{gain:.9,delay:.2});
  rebuild();journal();say("Daylight · "+root.mouths.length+" entrances");
  return true;
}
function mineGate(u,v,walking=false){
  let nearest=Infinity,chosen;
  for(const g of inside.mouths||[]){
    const dx=u-g.u,dz=v-g.v;
    const dist=hypot(dx,dz);
    if(walking){
      if(abs(dx*g.b-dz*g.a)>.91||dist>1.16||dx*g.a+dz*g.b<-.56||
        (u-roomX)*g.a+(v-roomZ)*g.b<=0)continue;
    }else if(dist>2 && (dx*sin(yaw)+dz*cos(yaw))<dist*.28)continue;
    if(dist<nearest){chosen=g;nearest=dist;}
  }
  return chosen;
}
function passGate(g){
  const heading=yaw,tilt=pitch,held=keys;
  inside.entry=g;leave();yaw=heading-g.turn;pitch=tilt;keys=held;exitMouth(g,true);
}

// Rock chips live in gallery coordinates. Reuse a single instanced mesh per strike.
const chips=new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshStandardMaterial({color:0x9b816a}),18);
chips.frustumCulled=false;chips.visible=false;room.add(chips);
const chipPose=new T.Object3D();
let strike=null;
function fractureFace(i,j,a,b){
  strike={x:i*3+a*1.35,z:j*3+b*1.35,y:mineLevel(i,j),a,b,time:0,root:inside};
}
function chipFrame(dt){
  chips.visible=false;
  if(!strike)return;
  const s=strike;s.time+=dt;
  if(s.root!==inside||s.time>.87){strike=null;return;}
  const age=s.time;
  if(age<.12)return;
  chips.visible=true;
  const f=age-.12;
  for(let i=0;i<18;i++){
    const along=-f*(.65+hash(i,3)*2),side=(hash(i,7)-.5)*(.69+2*f);
    const h=max(.04,1.25+hash(i,5)*.49+f*(hash(i,1)*4-1)-9*f*f);
    chipPose.position.set(s.x+s.a*along+s.b*side,s.y+h,s.z+s.b*along-s.a*side);
    chipPose.rotation.set(f*8,i+f*7,f*3);
    const size=(.023+.065*hash(i,8))*min(1,(.75-f)*5);
    chipPose.scale.set(size,.55*size,size*1.22);chipPose.updateMatrix();
    chips.setMatrixAt(i,chipPose.matrix);
  }
  chips.instanceMatrix.needsUpdate=true;
}
