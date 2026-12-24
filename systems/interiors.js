// Sample the camera boom independently of the player's collision radius.
function cameraBlocked(local, u, h, v) {
  if (railway.aboard) return railway.camera(u,h,v);
  if (railway.camera(u,h,v)) return true;
  if (passageDeck) return linerCamera(u,h,v);
  if (shipWall(u,v)) return true;
  if (shipFloor(x,z) > 0 && y < 4 && h > 4 && abs(deckPoint(u,v)[1]-5.5)<1.8)
    return true;
  if (campsite && (tentWall(u,v) || (shelter === campsite &&
      h > campsite.deck + 2.64 - hypot(u-campsite.x,v-campsite.z)*0.63))) return true;
  for (const c of local) for (const o of c.objects) {
    if (o.gone || abs(o.x-u)>9 || abs(o.z-v)>9) continue;
    if(forts.contains(o,u,h,v,.17))return true;
    if (o.lodge) {
      const d = hypot(u-o.x,v-o.z);
      if (h < o.deck+3.9 && (lodgeWall(o,u,v) ||
          (d < o.r+0.3 && h > o.deck+3.6-1.72*d/(o.r+0.31)))) return true;
    } else if (o.open) {
      if (h < roof(o,u,v) && (blocked(u,v,o) ||
          h > o.deck + (o.hall?.eaves ?? 2.42) - 0.18)) return true;
    } else if (o.keep && h < roof(o,u,v)) return true;
    else if (o.h && h < o.y+o.h && hypot(u-o.x,v-o.z)<o.r+0.14) return true;
  }
  return false;
}

const court = new T.Group(), fireRack = new T.Group();
room.add(court,fireRack);
const courtLight = new T.PointLight(0xff9a47, 2, 6);
room.add(courtLight);
// Daylight through the side windows of a keep, following the sun outside.
const hallSun = new T.DirectionalLight(0xfff0d2, 0), hallFill = new T.PointLight(0xffb063, 0, 11, 1.5);
hallSun.position.set(6, 5, 2); room.add(hallSun, hallFill);
const courtRay = new T.Raycaster(), backward = new T.Vector3();
let roomBeat = 0, crackleAt = 0, decoratedRoom;
function decorateRoom() {
  decoratedRoom = inside;
  court.visible = !!inside.keep;
  courtLight.visible = fireRack.visible = !!(inside.keep || inside.crypt);
  if (inside.keep) {
    if (!court.children.length) {
      for(const i of [1,2]){
        const child=villager(i);child.userData.heir=i;child.position.set(i===1?-3.2:3.2,.01,-.45);court.add(child);
      }
      for (const s of [-1,0,1]) {
        const person = villager(s ? 2 : 1);
        person.position.set(s*1.77,s ? 0.01 : 0.27,s ? -2.03 : -2.98);
        person.name = s ? "Royal guard" : "Queen";person.userData.monarch=!s;if(s)person.userData.guard=true;
        if (s && !figures.loaded) {
          ring(0,1.6,0,0.174,0.14,0.12,0x354158,10);
          ring(0,1.74,0,0.12,0.1,0.02,0xc79946,10);
          ring(0,1.57,0,0.184,0.04,0.184,0xe3b865,10);
          for (const side of [-1,1])
            round(side*0.26,1.26,0,0.151,0.12,0.18,0x5e7184,8);
          person.add(mesh());
        }
        if (!s && !figures.loaded) {
          ring(0,1.66,0,0.175,0.09,0.19,0xf5c34a,12);
          for (let i=0;i<8;i++)
            ring(0.16*sin(i*PI/4),1.74,0.16*cos(i*PI/4),0.052,0.13,0,0xffd473,5);
          person.add(mesh());
        }
        court.add(person);
      }
    }
    for (const p of court.children) p.material = restingCloth(inside.region);
  }
  if (!fireRack.visible) return;
  let count = 0;
  function light(u,h,v) {
    if (!fireRack.children[count]) {
      const f = flame.clone();
      fireRack.add(f);
    }
    fireRack.children[count++].position.set(u,h,v);
  }
  if (inside.keep) {
    for (const s of [-1,1]) for (let j=0;j<3;j++) light(s*3.48,1.50,-3.6+j*2.85);
  } else {
    for (let i=0;i<10;i++) if (i!==4) light((i%2?1:-1)*1.42,1.58,3-i*3);
    for (const s of [-1,1]) for (let j=0;j<5;j++) light(s*(3.5+j*3),1.55,-7.72);
  }
  fireRack.children.forEach((f,i)=>f.visible=i<count);
}
function interiorView(dt, level, distance) {
  if (decoratedRoom !== inside) decorateRoom();
  if (hero.parent !== room) {
    room.add(hero);
    for (const item of gear) if (item) item.visible = false;
  }
  hero.position.set(roomX,level+0.035,roomZ);
  hero.rotation.set(0,yaw,0);
  hero.visible = third;
  wing.visible = false;
  const old = roomBeat;
  roomBeat += distance*4.4;
  if (floor(old/PI)!==floor(roomBeat/PI)) {
    const stone = inside.crypt || inside.mine || inside.cave;
    soundscape?.event(stone ? 840 : 330,90,0.12,0.12,0,0,true);
    soundscape?.event(163,52,0.08,0.14,0.025);
    if (stone) soundscape?.event(530,115,0.034,0.22,0.125,0,true);
  }
  const stride = min(1,distance/max(0.001,dt*3))*sin(roomBeat);
  hero.children[0].rotation.set(0,0.07*stride,0);
  hero.children[0].position.y = 0.007*sin(2*t)+abs(stride)*0.032;
  limbs.forEach((m,i)=>{
    const step = (i<2?1:-1)*stride;
    m.rotation.set((i%2 ? -0.32 : 0.51)*step,0,0);
    m.children[0].rotation.x = i%2 ? -0.19 : -max(0,step)*0.44;
  });
  if (third) {
    eye.getWorldDirection(backward).negate();
    backward.y += 0.075;
    backward.normalize();
    courtRay.set(eye.position,backward);
    courtRay.far = closeView ? 1.54 : min(zoom,3.8);
    roomMesh.updateMatrixWorld();
    const hit = courtRay.intersectObject(roomMesh,false)[0];
    const d = hit ? max(0,hit.distance-0.21) : courtRay.far;
    eye.position.addScaledVector(backward,d);
    hero.visible = d>0.42;
    if (inside.portal && abs(eye.position.x)<1.4 && eye.position.z>1.3 && roomZ<1.3)
      eye.position.z=1.3;
    if (inside.keep && eye.position.z>4.5) eye.position.z = 4.5;
  }
  if(court.visible)for(const p of court.children){
    if(p.userData.monarch)p.name=states[inside.region].ruler;
    if(p.userData.heir)p.name=states[inside.region].line[p.userData.heir].name;
  }
  if (court.visible) for (const p of court.children)
    p.rotation.y = PI+Math.atan2(roomX-p.position.x,roomZ-p.position.z)*0.48;
  if (fireRack.visible) {
    let nearest = Infinity;
    fireRack.children.forEach((f,i)=>{
      if (!f.visible) return;
      const a = i*5+t*11, d = hypot(f.position.x-roomX,f.position.z-roomZ);
      f.scale.set(0.62,0.62+0.05*sin(a),0.62);
      if (d<nearest) {
        nearest = d;
        courtLight.position.copy(f.position);
        courtLight.position.y += 0.42;
      }
    });
    courtLight.intensity = 3+0.35*sin(t*16)+0.19*sin(t*31);
    if (t>crackleAt && nearest<5) {
      crackleAt = t+0.09+Math.random()*0.32;
      soundscape?.event(1800+Math.random()*1200,290,0.042/(1+nearest),0.08,0,0,true);
    }
  }
  const hall = !!inside.keep; hallSun.intensity = hall ? .55 * sunLevel.value : 0; hallFill.intensity = hall ? 9 + .5 * sin(t * 13) : 0; hallFill.position.set(0, 3.9, -1.1); if (hall) torch.intensity = 2.2; roomSky.intensity = hall ? .20 + .22 * sunLevel.value : 1.03; roomMesh.traverse(m => { if (m.material?.envMapIntensity !== undefined && hall) m.material.envMapIntensity = min(m.material.envMapIntensity, .22); });
  figures.frame(dt, eye);
  if (inside.keep && courtSpeaker()) hint.textContent = "E Talk · " + courtSpeaker().name + " · Esc Leave";
  if (inside.crypt || inside.cave) hint.textContent += " · R Equip pickaxe";
}


// Draw the outside through the open south doorway, then depth-test the hall separately.
const gateView = new T.PerspectiveCamera();
function renderInterior() {
  if (inside.portal) {
    const g=mineGate(roomX,roomZ);
    if (!g) return renderer.render(room,eye);
    gateView.copy(eye,false);
    gateView.far=cam.far;
    gateView.updateProjectionMatrix();
    const dx=eye.position.x-g.u,dz=eye.position.z-g.v;
    gateView.position.set(dx*g.b-dz*g.a,eye.position.y+inside.y-g.y,max(.18,dx*g.a+dz*g.b));
    g.m.localToWorld(gateView.position);
    gateView.quaternion.premultiply(inside.m.quaternion);
    const bg=room.background,auto=renderer.autoClear;
    g.m.visible=false;
    try {
      renderer.render(scene,gateView);
      renderer.autoClear=false;
      renderer.clearDepth();
      room.background=null;
      renderer.render(room,eye);
    } finally {
      g.m.visible=true;
      room.background=bg;
      renderer.autoClear=auto;
    }
    return;
  }
  if (!inside.keep || !Number.isFinite(inside.x) || cos(yaw)>0.64)
    return renderer.render(room,eye);
  gateView.copy(eye,false);
  gateView.far = cam.far;
  gateView.updateProjectionMatrix();
  gateView.position.set(inside.x+eye.position.x,inside.y+eye.position.y,
    inside.z+threshold(inside)+0.32);
  const background = room.background, clear = renderer.autoClear;
  try {
    renderer.render(scene,gateView);
    renderer.autoClear = false;
    renderer.clearDepth();
    room.background = null;
    renderer.render(room,eye);
  } finally {
    room.background = background;
    renderer.autoClear = clear;
  }
}

function courtSpeaker() {
  let nearest, range = 2.45;
  for (const p of court.children) {
    const dx=p.position.x-roomX, dz=p.position.z-roomZ;
    const d=hypot(dx,dz);
    if (d<range && -(dx*sin(yaw)+dz*cos(yaw))>d*0.36) {
      nearest=p;
      range=d;
    }
  }
  return nearest;
}
function speakAtCourt() {
  const body=courtSpeaker();
  if (!body) return false;
  const region=inside.region, role=body.userData.monarch?states[region].ruler:body.name;
  dialogue.speak({body,role,region,label:role+" · "+realms[region][0],x:body.position.x,z:body.position.z},
    body.userData.monarch ? (conflict(region)?.cause || "My heir is "+states[region].line[1].name+". Our granaries hold "+states[region].stock[0]+" provisions.")
      : body.userData.heir ? "I am "+(body.userData.heir===1?"first":"second")+" in line to the throne. Our house serves "+states[region].population+" people."
      : "The council meets in the east wing. Follow the carpet.");
  return true;
}
