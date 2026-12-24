let mounted = null,
  parked = null,
  gait = 0,
  rollAngle = 0;
const horseParts = new Map();
function horse(coat) {
  if (horseParts.has(coat)) return horseParts.get(coat).clone();
  const group = new T.Group(),
    mane = coat === 0xf3e7d0 ? 0xbab1a1 : 0x2d211f,
    strap = 0x472a1f;
  // Forward is local +Z, with independent upper leg pivots.
  round(0, 1.31, 0, 0.427, 0.46, 1.06, coat, 12);
  round(0, 1.36, -0.59, 0.424, 0.486, 0.532, coat, 11);
  round(0, 1.35, 0.61, 0.397, 0.482, 0.48, coat, 10);
  const neckStart=pos.length;
  ring(0, 1.33, 0.62, 0.357, 0.87, 0.19, coat, 12, 1.2, 0, 0.43);
  for (let j = 0; j < 9; j++)
    round(0, 1.61 + j * 0.082, 0.436 + j * 0.058, 0.114, 0.157, 0.109, mane);
  round(0, 2.142, 1.128, 0.221, 0.275, 0.293, coat, 12);
  ring(0, 1.788, 1.553, 0.144, 0.388, 0.206, coat, 10, 1, 0, -0.36);
  round(0, 1.808, 1.533, 0.166, 0.137, 0.166, mane);
  ring(0, 1.807, 1.54, 0.168, 0.046, 0.169, strap, 10, 1, 0, -0.045);
  for (let s of [-1, 1]) {
    ring(
      s * 0.126,
      2.277,
      1.023,
      0.081,
      0.282,
      0.008,
      coat,
      6,
      0.83,
      s * 0.049,
      -0.061,
    );
    round(s * 0.183, 2.157, 1.271, 0.042, 0.044, 0.048, 0x211c1c);
    oval(s * 0.105, 1.845, 1.654, 0.041, 0.025, 0.029, 0x1d1414);
    ring(
      s * 0.211,
      1.92,
      1.43,
      0.019,
      0.42,
      0.019,
      strap,
      5,
      1,
      -s * 0.071,
      -0.41,
    );
    ring(s * 0.19, 1.72, 0.1, 0.014, 0.194, 0.014, strap, 4, 1, 0, 1.33);
    round(s*.129,2.38,1.052,.041,.092,.032,0x966153,9);
    round(s*.189,2.166,1.304,.014,.014,.014,0xf5ebca,7);
    for(let i=0;i<10;i++){
      const a=i/10;
      ring(s*.083,1.49+a*.079,.43+a*.056,.015,.176,.041,mane+i*0x010101,7,1,-s*.079,.039);
    }
  }
  // Separate neck pivot keeps the saddle and leg anchors still while grazing.
  const neckPos=pos.splice(neckStart),neckColor=colors.splice(neckStart);
  for(const s of [-1,1]){
    box(s * 0.414, 1.23, 0, 0.065, 0.388, 0.744, 0x245365);
    box(s * 0.417, 1.24, 0, 0.071, 0.036, 0.744, 0xe3b865);
  }
  round(0, 1.702, 0, 0.49, 0.136, 0.572, strap);
  round(0, 1.784, -0.31, 0.329, 0.133, 0.154, 0x805740);
  for (let s of [-1, 1]) {
    for (let i = 0; i < 7; i++)
      round(
        s * 0.457,
        1.325,
        -0.282 + i * 0.092,
        0.015,
        0.017,
        0.017,
        0xebb969,
        6,
      );
    ring(
      s * 0.451,
      1.09,
      0.135,
      0.017,
      0.603,
      0.024,
      strap,
      7,
      1,
      -s * 0.107,
      -0.097,
    );
    box(s * 0.452, 1.063, 0.132, 0.093, 0.041, 0.197, 0xc3ac78);
    for(const z of [-.21,.21])ring(s*.455,1.215,z,.014,.42,.014,0xb08a58,7);
    round(s*.45,1.43,0,.026,.067,.067,0xc7994e,12);
    round(s*.47,1.43,0,.016,.042,.042,0x174653,10);
  }
  const torso=soften(part(group,0,0,0));
  pos=neckPos;colors=neckColor;
  const neck=soften(part(torso,0,1.37,.59));
  neck.geometry.translate(0,-1.37,-.59);
  ring(0, -1.02, -0.424, 0.082, 0.64, 0.141, mane, 8, 1, 0, 0.18);
  ring(0, -0.39, -0.248, 0.142, 0.4, 0.085, mane, 8, 1, 0, 0.25);
  for(let i=-4;i<=4;i++)
    ring(i*.022,-1.11+.045*cos(i),-.46+.034*sin(i),.009,.76,.045,mane,7,1,-i*.013,.23);
  soften(part(group, 0, 1.578, -0.966));
  for (let side of [-1, 1])
    for (let end of [-1, 1]) {
      round(0, -0.163, 0, 0.158, 0.39, 0.2, coat);
      ring(
        0,
        -0.736,
        -0.053 * end,
        0.077,
        0.583,
        0.125,
        coat,
        7,
        1,
        0,
        0.057 * end,
      );
      let limb = part(group, 0.226 * side, 1.29, 0.666 * end);
      ring(0, -0.424, 0.03, 0.067, 0.446, 0.08, coat);
      ring(0, -0.53, 0.042, 0.096, 0.128, 0.081, 0xe4d6c3);
      round(0, -0.536, 0.069, 0.104, 0.079, 0.139, 0x322827);
      part(limb, 0, -0.71, -0.05 * end);
    }
  horseParts.set(coat, group);
  if (fauna.loaded) fauna.fitHorse(coat, group);
  return group.clone();
}
function canter(m, phase, weight) {
  m.children[1].rotation.z = 0.15 * sin(t * 2.7);
  for (let i = 0; i < 4; i++) {
    let leg = m.children[2 + i],
      a = phase + (i === 0 || i === 3 ? 0 : PI) + (i % 2) * 0.34;
    leg.rotation.x = sin(a) * 0.438 * weight;
    leg.children[0].rotation.x = max(0, cos(a)) * 0.69 * weight;
  }
  m.children[0].position.y = 0.06 * weight * abs(sin(phase));
}
// Gameplay hearing is independent of audio volume. Store the source at the
// instant of the report so a moving player cannot steer a frightened horse.
function meadowReport(u,h,v,radius){
  function hear(o){
    if(!o||o.down||o.gone||o===mounted||!["Horse","Stag","Dune oryx","Alpine ibex"].includes(o.name))return;
    const distance=hypot(o.x-u,o.z-v,o.y+1.35-h);
    if(distance>=radius)return;
    const intensity=1-distance/radius;
    const delay=.09+distance/340+.13*abs(sin(o.phase));
    const heading=Math.atan2(o.x-u,o.z-v);
    if(o.name==="Horse"){
      o.listenUntil=t+1.3;
      o.soundBearing=heading+PI;
      if(intensity<.26||o.startled>t)return;
      o.boltAt=t+delay;
      o.startled=o.boltAt+1.1+intensity*1.35;
      o.escape=heading;
      o.detour=0;
    }else if(intensity>.31&&!(o.flee>t)){
      o.escape=heading;
      o.flee=t+1.1+intensity*1.9;
    }
  }
  for(const c of chunks.values()){
    if(hypot(c.a*32+16-u,c.b*32+16-v)>radius+23)continue;
    for(const o of c.actors)if(o!==parked)hear(o);
  }
  hear(parked);
}
function horseClear(o,u,v){
  const h=ground(u,v);
  return h>.32&&abs(h-o.y)<.56&&animalPass("Horse",u,v,o.x,o.z)&&
    groundTravel.clear(o,u,v,groundTravel.horse);
}
function graze(o,dt){
  const body=o.body,head=body.children[0].children[0];
  const alarm=o.startled>t,listen=o.listenUntil>t;
  const phase=t*.3+o.phase;
  const moving=alarm?t>=(o.boltAt||0):!listen&&o!==parked&&hypot(o.x-x,o.z-z)>3.4&&sin(phase)>.16;
  const dx=o.ox+2.6*sin(phase)-o.x,dz=o.oz+2.6*cos(phase)-o.z;
  let bearing=alarm?(o.escape??Math.atan2(o.x-x,o.z-z)):Math.atan2(dx,dz);
  let speed=moving?(alarm?min(6.6,6*(o.startled-t)):min(1.35,hypot(dx,dz))):0;
  if(speed>.08){
    if(o.detour>t)bearing=o.bypass;
    else if(!horseClear(o,o.x+sin(bearing)*.8,o.z+cos(bearing)*.8)){
      const turn=[.72,-.72,1.35,-1.35,2,-2,PI].find(a=>
        horseClear(o,o.x+sin(bearing+a)*.8,o.z+cos(bearing+a)*.8));
      if(turn===undefined)speed=0;
      else{o.bypass=bearing+=turn;o.detour=t+.54;}
    }
    const a=bearing-body.rotation.y,turn=Math.atan2(sin(a),cos(a)),limit=dt*(alarm?5.8:2.4);
    body.rotation.y+=max(-limit,min(limit,turn));
    speed*=max(0,cos(turn));
  }
  const pace=o.pace||0,step=dt*(speed<pace ? 10 : alarm ? 7 : 2);
  o.pace=pace+max(-step,min(step,speed-pace));
  const dist=o.pace*dt,angle=body.rotation.y;
  const u=o.x+dist*sin(angle),v=o.z+dist*cos(angle);
  if(dist&&horseClear(o,u,v)){
    o.x=u;o.z=v;o.y=ground(u,v);
    o.stride=(o.stride||0)+dist*mix(4.4,2.4,min(1,o.pace/5));
    if(alarm){o.ox=u;o.oz=v;}
    meadowTouch(o,.67);
  }else o.pace=0;
  const weight=min(1,o.pace*.55);
  body.position.set(o.x,o.y,o.z);
  canter(body,o.stride||0,weight);
  const tilt=alarm ? -.14 : listen ? -.06 : (.76+.63*sin(t*.97+o.phase))*(1-weight);
  const look=listen?o.soundBearing-angle:0;
  const k=1-Math.exp(-dt*6);
  head.rotation.x=mix(head.rotation.x,tilt+.046*weight*sin(o.stride||0),k);
  head.rotation.y=mix(head.rotation.y,listen ? .37*sin(look) : .065*sin(t*.85+o.phase),k);
  body.children[0].position.y+=.009*sin(t*2.7+o.phase);
  terrainStance(body,.66,.23,dt);
}
function saddle(o) {
  if (glide || swim || carried || sailing || climb) return;
  if (hypot(o.x - x, o.z - z) > 3.8) return say("Move closer to mount");
  if (parked && parked !== o) {
    if (![...chunks.values()].some((c) => c.actors.includes(parked)))
      scene.remove(parked.body);
    parked = null;
  }
  parked = null;
  horseSpeed =
    saddlePitch =
    saddleLean =
    horseTuck =
    horseSeat =
    rideWeight =
      0;
  travelX = travelZ = 0;
  o.pace=0;o.listenUntil=o.startled=0;
  o.body.children[0].children[0].rotation.set(0,0,0);
  mounted = o;
  tool = 0;
  x = o.x;
  z = o.z;
  y = ground(x, z);
  vy = 0;
  say("WASD Ride · Shift Gallop · E Dismount");
}
function dismount() {
  if (!mounted || vy !== 0) return;
  travelX = travelZ = forwardPace = sidePace = 0;
  parked = mounted;
  parked.body.rotation.set(0, yaw + PI, 0);
  mounted = null;

  parked.x = x;
  parked.z = z;
  parked.y = ground(x, z);
  parked.body.position.set(x, parked.y, z);
  canter(parked.body, 0, 0);
  terrainStance(parked.body, 0.66, 0.23, 1);
  for (let side of [1, -1]) {
    let u = x + side * cos(yaw),
      v = z - side * sin(yaw);
    if (ground(u, v) > 0.1) {
      x = u;
      z = v;
      y = ground(u, v);
      break;
    }
  }
  vy = 0;
}
function rideFrame(dt) {
  if (parked) {
    parked.body.visible = hypot(x - parked.x, z - parked.z) < 100;
    if (parked.down) wildlifeState(parked, dt);
    else if (parked.startled > t||parked.listenUntil>t||parked.pace>0) graze(parked, dt);
    else if (parked.flinch) {
      parked.body.rotation.z = 0;
      parked.flinch = 0;
      terrainStance(parked.body, 0.66, 0.23, dt);
    }
  }
  if (!mounted) return;
  const speed = hypot(travelX, travelZ);
  const pivot = abs(+!!keys.KeyA - !!keys.KeyD) * (1 - min(1, speed / 3));
  const gallop = smooth(min(1, max(0, (speed - 6) / 9)));
  const airborne = vy !== 0;
  const follow = 1 - Math.exp(-dt * 10);
  rideWeight = mix(rideWeight, min(1, speed * 0.17 + 0.28 * pivot), follow);
  if (!airborne)
    gait +=
      dt *
      min(13, speed * (1.6 - 0.81 * gallop) + 4 * pivot) *
      (horseSpeed < 0 ? -1 : 1);
  horseTuck = mix(horseTuck, airborne ? 1 : 0, follow);
  const bounce = mix(abs(sin(gait)), 0.5 - 0.5 * cos(gait), gallop);
  horseSeat =
    (0.048 + 0.073 * gallop) * rideWeight * bounce * (1 - horseTuck) -
    landingDip * 0.48;
  const m = mounted.body;
  m.visible = true;
  m.rotation.set(-saddlePitch, yaw + PI, -saddleLean, "YXZ");
  m.position.set(x, y, z);
  canter(m, gait, rideWeight);
  m.children[0].children[0].rotation.x=.057*rideWeight*sin(gait)-.11*horseTuck;
  m.children[0].position.y = horseSeat;
  m.children[0].rotation.x = 0.036 * rideWeight * cos(gait) * (1 - horseTuck);
  m.children[1].rotation.z += saddleLean * 0.8;
  for (let i = 0; i < 4; i++) {
    const leg = m.children[2 + i],
      front = i % 2,
      side = i < 2 ? -1 : 1;
    const phase = gait + (front ? 0 : PI) + side * 0.37;
    const reach = 1 - side * saddleLean;
    leg.rotation.x = mix(
      mix(leg.rotation.x, 0.71 * sin(phase), gallop) * reach,
      front ? -0.86 : 0.58,
      horseTuck,
    );
    const knee = leg.children[0];
    knee.rotation.x = mix(
      mix(knee.rotation.x, max(0, cos(phase)) * 1.07, gallop),
      front ? 1.36 : 0.73,
      horseTuck,
    );
  }
  if (!airborne) terrainStance(m, 0.66, 0.23, 1);
}
let horseSpeed = 0,
  saddlePitch = 0,
  saddleLean = 0,
  horseTuck = 0,
  horseSeat = 0;
function horseDrive(forward, turn, dt) {
  const airborne = vy !== 0;
  const quick = min(1, abs(horseSpeed) / 17);
  const bend = -turn * (2.35 - quick * 1.12) * (airborne ? 0.16 : 1);
  yaw += dt * bend;
  const slope =
    (ground(x - sin(yaw), z - cos(yaw)) - ground(x + sin(yaw), z + cos(yaw))) *
    0.5;
  const targetPitch = airborne ? vy * 0.046 : Math.atan(slope);
  saddlePitch = mix(
    saddlePitch,
    max(-0.49, min(0.49, targetPitch)),
    1 - Math.exp(-dt * 8),
  );
  saddleLean = mix(saddleLean, bend * quick * 0.21, 1 - Math.exp(-dt * 6));
  if (!airborne) {
    const effort = max(0, slope * forward) * 1.6 + abs(slope) * 0.34;
    const top = forward < 0 ? 3.2 : keys.ShiftLeft && energy >= 12 ? 17 : 7.6;
    const desired = (forward * top * (1 - 0.26 * abs(turn))) / (1 + effort);
    const step = dt * (abs(desired) < abs(horseSpeed) ? 13 : 8.6);
    horseSpeed += max(-step, min(step, desired - horseSpeed));
  }
  return horseSpeed;
}
