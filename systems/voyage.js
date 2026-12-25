// Ship-local coordinates are also used by deck collision and the helm.
const brig = new T.Group(),
  helm = { active: false, speed: 0 },
  crew = [];
const oakHull = 0x603825,
  gunwale = 0x283746,
  giltEdge = 0xe6b666;
function squareSail(z, base, width, height) {
  const point = (u, v) => [
    u * width * (1 - 0.12 * v),
    base + height * v - 0.34 * (1 - u * u),
    z - 0.9 * sin(PI * v) * (1.23 - u * u),
  ];
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 7; j++) {
      const u = i / 8 - 1,
        v = j / 7,
        a = point(u, v),
        b = point(u + 0.125, v),
        c = point(u, v + 1 / 7),
        d = point(u + 0.125, v + 1 / 7);
      const color =
        i === 0 || i === 15 || j === 0 ? 0x8e3031 : i % 2 ? 0xffefc6 : 0xead6ac;
      tri(a, b, c, color);
      tri(c, b, d, color);
    }
  box(0, base + height, z, width * 1.93, 0.11, 0.14, oakHull);
}
function buildBrig() {
  for (let [h, r, s, dh, color] of [
    [-1.6, 1.64, 3.04, 2.7, oakHull],
    [1.1, 3.04, 3.19, 0.47, gunwale],
    [1.57, 3.19, 3.22, 0.13, giltEdge],
    [1.7, 3.22, 0, 0.01, oakHull],
  ])
    ring(0, h, 0, r, dh, s, color, 32, 2.86);
  for (let j = -16; j <= 16; j++) {
    const v = j * 0.5,
      w = 3.12 * Math.sqrt(1 - (v / 9) ** 2);
    box(0, 1.69, v, w * 2, 0.09, 0.495, j % 2 ? 0xb67c48 : 0xa36c40);
    for (let side of [-1, 1]) {
      const u = side * w;
      if (abs(j) > 2) {
        box(u, 1.74, v, 0.1, 0.76, 0.1, gunwale);
        box(u, 2.45, v, 0.15, 0.096, 0.61, oakHull);
      }
      if (j % 3 === 0) box(u * 0.99, 1.13, v, 0.14, 0.29, 0.29, 0xffcb69);
    }
  }
  for (const v of [-3.6, 1.5]) {
    const h = v < 0 ? 10 : 13;
    ring(0, 1.78, v, 0.18, h, 0.081, oakHull, 12);
    squareSail(v - 0.23, 4.87, 4.48, 3.64);
    squareSail(v - 0.23, 9.1, 3.13, h - 8.33);
    for (let s of [-1, 1])
      ring(
        s * 2.88,
        1.77,
        v,
        0.025,
        h - 0.9,
        0.024,
        gunwale,
        4,
        1,
        -s * 2.88,
        0,
      );
    tri(
      [0, h + 1.78, v],
      [0, h + 0.89, v],
      [0.55, h + 1.19, v + 2.55],
      0xbf3430,
    );
  }
  // Foremast ladder and lookout platform.
  for (let j = 0; j < 13; j++)
    box(0, 2 + j * 0.345, -3.28, 0.68, 0.069, 0.112, giltEdge);
  ring(0, 6.42, -3.6, 1.05, 0.17, 0, oakHull, 16);
  for (let s of [-1, 1]) {
    // Continuous sill and lintel, with open panes between the mullions.
    for (const [h, height] of [
      [1.78, 0.96],
      [3.57, 0.54],
    ]) {
      box(s * 1.71, h, 5.51, 0.13, height, 3.28, oakHull);
    }
    for (let i = 0; i <= 4; i++) {
      const v = 3.96 + i * 0.79;
      box(s * 1.72, 2.65, v, 0.16, 0.99, 0.13, gunwale);
      if (i < 4) box(s * 1.72, 2.69, v + 0.395, 0.06, 0.93, 0.039, giltEdge);
    }
    for (const h of [2.66, 3.12, 3.57, 3.94])
      box(s * 1.735, h, 5.51, 0.17, 0.052, 3.32, giltEdge);
    for (const v of [3.95, 7.09]) {
      box(s * 1.72, 1.76, v, 0.22, 2.4, 0.22, gunwale);
      for (const h of [2.47, 3.65, 4.01])
        box(s * 1.72, h, v, 0.245, 0.085, 0.245, giltEdge);
    }
    // Stern lanterns and compass rose.
    ring(s * 1.55, 3.02, 7.39, 0.17, 0.39, 0.17, 0xffbc53, 8);
    ring(s * 1.55, 3.41, 7.39, 0.23, 0.22, 0.046, gunwale, 8);
    ring(s * 1.55, 2.91, 7.39, 0.11, 0.11, 0.22, giltEdge, 8);
    box(s * 1.55, 3.59, 7.25, 0.092, 0.084, 0.43, giltEdge);
    for (const v of [-3.6, 1.5]) {
      // Shrouds spread outward from the masthead to the chain plates.
      for (const dz of [-1.12, 1.12])
        ring(
          s * 2.85,
          1.81,
          v + dz,
          0.023,
          7.1,
          0.017,
          gunwale,
          5,
          1,
          -s * 2.85,
          -dz,
        );
      for (let j = 1; j <= 10; j++) {
        const f = j / 13;
        box(
          s * 2.85 * (1 - f),
          1.81 + 7.1 * f,
          v,
          0.041,
          0.046,
          2.26 * (1 - f),
          oakHull,
        );
      }
    }
    box(s * 1.08, 1.78, 3.94, 1.25, 2.33, 0.115, gunwale);
    box(s * 1.22, 1.78, 5.69, 0.75, 0.49, 2.26, 0x354858);
    box(s * 1.22, 2.27, 6.43, 0.68, 0.152, 0.59, 0xffedc4);
    box(s * 0.81, 2.76, 3.8, 0.18, 0.36, 0.19, 0xffcc69);
  }
  box(0, 1.78, 7.11, 3.47, 0.94, 0.14, gunwale);
  box(0, 3.57, 7.11, 3.47, 0.56, 0.14, gunwale);
  for (let i = -3; i <= 3; i++)
    box(0.55 * i, 2.69, 7.11, 0.102, 0.94, 0.16, oakHull);
  for (const height of [2.66, 3.11, 3.57, 4.02])
    box(0, height, 7.11, 3.55, 0.059, 0.19, giltEdge);
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4;
    tri(
      [0.22 * sin(a), 3.81 + 0.22 * cos(a), 7.24],
      [0.084 * sin(a - 0.39), 3.81 + 0.084 * cos(a - 0.39), 7.24],
      [0.084 * sin(a + 0.39), 3.81 + 0.084 * cos(a + 0.39), 7.24],
      giltEdge,
    );
  }
  round(0, 3.81, 7.25, 0.09, 0.09, 0.045, 0x33b6bc, 8);
  box(0, 4.09, 5.5, 3.8, 0.18, 3.56, gunwale);
  box(0, 4.22, 5.5, 3.89, 0.1, 3.61, giltEdge);
  box(0, 1.78, 2.86, 0.24, 1.07, 0.26, oakHull);
  brig.add(rigCanvas(mesh(), "brig"));
  for (let j = 0; j < 12; j++) {
    const a = (tau * j) / 12,
      b = a + tau / 12;
    ring(
      0,
      2.87,
      2.87,
      0.024,
      0.62 * cos(a),
      0.024,
      giltEdge,
      6,
      1,
      0.62 * sin(a),
      0,
    );
    ring(
      0.47 * sin(a),
      2.87 + 0.47 * cos(a),
      2.87,
      0.055,
      0.47 * (cos(b) - cos(a)),
      0.055,
      oakHull,
      7,
      1,
      0.47 * (sin(b) - sin(a)),
      0,
    );
  }
  brig.userData.allegiance = 0;
  helm.wheel=mesh();
  helm.wheel.geometry.translate(0,-2.87,-2.87);
  helm.wheel.position.set(0,2.87,2.87);
  brig.add(helm.wheel);
  for (let i = 0; i < 2; i++) {
    const sailor = villager(i + 1);
    sailor.userData.job = "Sailor";
    sailor.material = characterMaterial(animatedMaterial("Resting"));
    sailor.position.set(i ? 1.86 : -1.73, 1.78, i ? -2.68 : 0.88);
    sailor.userData.allegiance = brig.userData.allegiance;
    crew.push(sailor);
    brig.add(sailor);
  }
  brig.position.set(-36, 0, -32);
  scene.add(brig);
}
buildBrig();
function deckPoint(u = x, v = z) {
  const a = u - brig.position.x,
    b = v - brig.position.z,
    r = brig.rotation.y;
  return [a * cos(r) - b * sin(r), b * cos(r) + a * sin(r)];
}
function onBrig(u, v, h) {
  const r = brig.rotation.y;
  x = brig.position.x + u * cos(r) + v * sin(r);
  z = brig.position.z + v * cos(r) - u * sin(r);
  y = h;
}
function shipFloor(u, v) {
  if (abs(u - brig.position.x) > 10 || abs(v - brig.position.z) > 10)
    return -Infinity;
  const [a, b] = deckPoint(u, v);
  if (abs(a) < 1.9 && abs(b - 5.5) < 1.78 && y >= 4.03) return 4.32;
  if (hypot(a, b + 3.6) < 1 && y >= 6.33) return 6.59;
  return abs(b) < 8.26 && (a / 3.12) ** 2 + (b / 9) ** 2 <= 1
    ? 1.78
    : -Infinity;
}
function shipWall(u, v) {
  if(battery.wall(u,v))return true;
  if (y > 4.06 || hypot(u - brig.position.x, v - brig.position.z) > 10)
    return false;
  const [a, b] = deckPoint(u, v);
  if (y < 1.53) return y > -3 && shipFloor(u, v) > 0;
  return (
    hypot(a, b + 3.6) < 0.34 ||
    hypot(a, b - 1.5) < 0.34 ||
    (abs(a) < 1.87 &&
      ((abs(b - 3.94) < 0.19 && abs(a) > 0.34) ||
        abs(b - 7.11) < 0.23 ||
        (abs(a) > 1.48 && abs(b - 5.5) < 1.68)))
  );
}
function deckAction(run) {
  const gun=battery.action(run);if(gun)return gun;
  if (helm.active && helm.ship) {
    if (run) { helm.active = false; helm.ship = null; }
    return "W/S Sail · A/D Steer · E Release helm";
  }
  const warship = !helm.active && escortHelm();
  if (warship) {
    if (run) {
      helm.active = true; helm.ship = warship; helm.speed = 0; yaw = warship.g.rotation.y; pitch = -0.11;
      foley.play("creak", { gain: 0.5 }); say(realms[warship.id][0] + " warship · You have the helm");
    }
    return "E Take helm";
  }
  if (hypot(x - brig.position.x, z - brig.position.z) > 11) return "";
  const [a, b] = deckPoint();
  if (helm.active) {
    if (run) {
      helm.active = false;

    }
    return "E Release helm";
  }
  if (swim && abs(b) < 6.85 && abs(a) < 4.8 && y > -2.35) {
    if (run) {
      onBrig((Math.sign(a)||1)*1.31, max(-5.3,min(3.21,b)), 1.78);
      swim = false;
      vy = 0;
    }
    return "E Board the Dawnstar";
  }
  if (abs(y - 1.78) > 0.44 || glide || falling) return "";
  if (hypot(a, b - 2.86) < 1.31) {
    if (run) {
      helm.active = true;
      yaw = brig.rotation.y;
      pitch = -0.11;
      helm.speed = 0;
    }
    return "E Take helm";
  }
  if (hypot(a, b + 3.6) < 1.54) {
    if (run) {
      climb = {
        x: brig.position.x - 3.6 * sin(brig.rotation.y),
        z: brig.position.z - 3.6 * cos(brig.rotation.y),
        y: 1.78,
        h: 4.11,
        mast: true,
      };
      orbit = brig.rotation.y;
    }
    return "E Climb to lookout";
  }
  if (crew.some((m) => hypot(a - m.position.x, b - m.position.z) < 1.54)) {
    if (run) {
      const body=crew.find(m=>hypot(a-m.position.x,b-m.position.z)<1.54);
      dialogue.speak({body,role:"Sailor",label:"Dawnstar · Sailor",region:brig.userData.allegiance,
        x:body.position.x,z:body.position.z},"Take a look at what we brought back from port.");
      packKey("KeyI");
    }
    return "E Trade with crew · "+realms[brig.userData.allegiance][0];
  }
  if (b > 4.5 && b < 7 && abs(a) < 1.55) {
    if (run) rest();
    return "E Rest in cabin";
  }
  return "";
}
function steerBrig(dt) {
  if (helm.ship) return steerEscort(dt);
  const change = dt * 0.59 * (+!!keys.KeyA - !!keys.KeyD),
    r = brig.rotation.y + change;
  helm.speed = mix(
    helm.speed,
    keys.KeyW ? 9 * sailDrive(r) * (brig.userData.dismasted ? 0.3 : 1) : keys.KeyS ? -4 : 0,
    1 - Math.exp(-dt * 1.65),
  );
  const u = brig.position.x - sin(r) * helm.speed * dt,
    v = brig.position.z - cos(r) * helm.speed * dt;
  if (!brigClear(u, v, r)) {
    helm.speed = 0;
    return;
  }
  brig.position.set(u, 0, v);
  brig.rotation.y = r;
  yaw += change;
  onBrig(0, 3.47, 1.78);
}

// Alder Crown market coach.
function makeCoach() {
  const cart = new T.Group(),
    draft = horse(0x935237),
    wheels = [];
  function panel(u,h,v,w,height,d,color){
    box(u,h-height/2,v,w,height,d,color);
  }
  for (let i = 0; i < 8; i++)
    box(0, 0.64, i * 0.26 - 1, 1.48, 0.13, 0.255, 0x875238);
  for (let s of [-1, 1]) {
    // Recessed lacquer panels, open front step and a curved coach roof.
    for(const [mid,len] of [[-.35,1.4],[.96,.18]]){
      panel(.68*s,1,mid,.096,.68,len,0x183738);
      for(const h of [.73,1.29])panel(.738*s,h,mid,.026,.037,len,giltEdge);
      if(len>1){
        panel(.733*s,1,mid,.024,.42,1.22,0x305956);
        round(.757*s,1,mid,.025,.14,.12,giltEdge);
        round(.782*s,1,mid,.015,.083,.072,0x183738);
      }
    }
    panel(.81*s,.42,.04,.39,.066,.32,oakHull);
    panel(.68*s,.55,.04,.05,.24,.3,gunwale);
    panel(.56*s,1.04,1.84,.069,.077,2.28,oakHull);
    panel(0,.94,s*.98,1.42,.51,.11,oakHull);
    for(const j of [-.96,-.3,.32,.94]){
      panel(.67*s,1.45,j,.075,1.64,.075,oakHull);
      for(const h of [1.32,2.14])panel(.67*s,h,j,.099,.085,.099,giltEdge);
    }
    panel(.69*s,2.21,0,.115,.15,2.26,0x59232a);
    panel(.756*s,2.15,0,.025,.03,2.26,giltEdge);
    // Caged amber coach lamps.
    panel(.675*s,1.68,1.06,.12,.19,.12,0xffcb76);
    for(const h of [1.56,1.8])panel(.675*s,h,1.06,.165,.055,.165,gunwale);
    ring(.675*s,1.82,1.06,.106,.08,.028,giltEdge,8);
  }
  for(let i=-6;i<=6;i++){
    const u=i*.126;
    panel(u,2.39-.225*u*u,0,.13,.084,2.32,abs(i)===6?0x51202b:0x852d38);
    for(const s of [-1,1])panel(u,2.39-.225*u*u,s*1.164,.13,.036,.023,giltEdge);
  }
  cart.add(mesh());
  const driver = villager(3);
  driver.userData.job = "Driver";
  driver.material = characterMaterial(animatedMaterial("Resting"));
  driver.position.set(0, 0.71, 0.55);
  driver.rotation.y = 0;
  driver.scale.setScalar(0.87);
  cart.add(driver);
  // Build once in the wheel plane. A vertical cylinder sheared sideways
  // degenerates into a flat strip at the top and bottom of the rim.
  function band(inner,outer,width,color){
    for(let i=0;i<36;i++){
      const section=a=>[[-width,inner],[-width,outer],[width,outer],[width,inner]]
        .map(([u,r])=>[u,r*sin(a),r*cos(a)]);
      const a=section(i*tau/36),b=section((i+1)*tau/36);
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        tri(a[j],a[k],b[j],color);
        tri(a[k],b[k],b[j],color);
      }
    }
  }
  band(.45,.518,.042,oakHull);
  band(.516,.55,.055,0x39383a);
  band(.463,.477,.045,giltEdge);
  for(let i=0;i<12;i++){
    const a=i*tau/12;

    const start=pos.length;
    panel(0,0,.26,.048,.045,.41,oakHull);
    for(let j=start;j<pos.length;j+=3){
      const h=pos[j+1],v=pos[j+2];
      pos[j+1]=h*cos(a)+v*sin(a);
      pos[j+2]=v*cos(a)-h*sin(a);
    }
  }
  round(0,0,0,.14,.122,.122,gunwale);
  round(0,0,0,.163,.085,.085,giltEdge);
  const wheel = mesh();
  for (let s of [-1, 1])
    for (let j of [-1, 1]) {
      const m = wheel.clone();
      m.position.set(s * 0.84, 0.55, j * 0.74);
      wheels.push(m);
      cart.add(m);
    }
  // Leather traces follow both local frames around the bends.
  box(0,-.013,.5,.026,.026,1,0x46281b);
  const strap=mesh(),traces=[];
  for(const side of [-1,1]){
    for(const rein of [false,true]){
      const line=strap.clone();
      line.position.set(side*(rein?.19:.56),rein?1.52:1.04,rein?.94:2.55);
      cart.add(line);
      traces.push({line,anchor:new Vec(side*(rein?.17:.41),rein?1.88:1.43,rein?1.46:.21)});
    }
  }
  scene.add(cart, draft);
  return { cart, draft, wheels, traces, driver, speed: 2.35, phase: 0, returnAt: 6 };
}
const coach = makeCoach();
// Two flat stretches beside the keep and cafe, linked by semicircles.
// Distance along the route drives the wheels and the horse's stride.
function coachPoint(distance){
  const radius=3.5,straight=11,arc=PI*radius,half=straight+arc;
  const s=((distance%(2*half))+2*half)%(2*half);
  const side=s<half?1:-1,d=s%half;
  if(d<straight)return new Vec(34.5+side*radius,0,-19+side*(5.5-d));
  const a=(d-straight)/radius;
  return new Vec(34.5+side*radius*cos(a),0,-19-side*(5.5+radius*sin(a)));
}
// Positive outside, negative inside. Allow someone already caught to
// move out, including after landing beside a wheel.
function coachGap(u,v,h,cart,draft,angle){
  if(h>cart.y+2.48||h+1.72<cart.y)return Infinity;
  const s=sin(angle),c=cos(angle),dx=u-cart.x,dz=v-cart.z;
  const side=abs(dx*c-dz*s),along=dx*s+dz*c;
  return min(max(side-.95,abs(along)-1.16),
    max(side-.6,1-along,along-2.85),hypot(u-draft.x,v-draft.z)-.83);
}
function coachBlocks(u,v,r){
  if(!coach.placed||!coach.cart.visible)return false;
  const gap=(a,b)=>coachGap(a,b,y,coach.cart.position,coach.draft.position,coach.cart.rotation.y);
  const next=gap(u,v);
  return next<r&&next<gap(x,z)-1e-7;
}
function coachFrame(dt) {
  const {cart,draft,wheels}=coach;
  cart.visible=draft.visible=hypot(x-34.5,z+19)<78;
  if(!cart.visible)return;
  if(coach.driver.userData.defeated||coach.draft.userData.stunned>t){
    coach.speed=0;
    canter(draft,coach.phase*4,0);
    return;
  }
  if(coach.stop){
    coach.speed=0;
    passengerStop(coach,coach.driver,dt);
    canter(draft,coach.phase*4,0);
    return;
  }
  const p=draft.position;
  const heading=draft.rotation.y;
  const ahead=(x-p.x)*sin(heading)+(z-p.z)*cos(heading);
  const lateral=abs((x-p.x)*cos(heading)-(z-p.z)*sin(heading));
  const yieldWay=coach.placed&&abs(p.y-y)<2.6&&ahead>-.6&&lateral<(mounted?1.65:1.26);
  const target=yieldWay?min(2.35,Math.sqrt(4*max(0,ahead-2.1))):2.35;
  const speed=min(target,coach.speed+dt*1.55);
  const a=coach.phase+dt*speed,back=coachPoint(a);
  // Keep the shafts attached on bends instead of stretching across the arc.
  let lo=2.67,hi=2.77;
  for(let i=0;i<8;i++){
    const d=(lo+hi)/2;
    if(coachPoint(a+d).distanceTo(back)<2.67)lo=d;
    else hi=d;
  }
  const front=coachPoint(a+lo),next=coachPoint(a+lo+.04);
  // Validate both footprints and the hitch before advancing either body.
  const path=groundTravel;
  const angle=Math.atan2(front.x-back.x,front.z-back.z);
  const gap=coachGap(x,z,y-ground(back.x,back.z),back,front,angle);
  if((gap<(mounted?.46:.24)&&(!coach.placed||gap<coachGap(x,z,y,cart.position,p,cart.rotation.y)-1e-6))||
     !path.supported(back,path.carriage)||!path.supported(front,path.horse)||
     !path.clear(back,front.x,front.z,path.horse)||
     (coach.placed&&(!path.clear(cart.position,back.x,back.z,path.carriage)||
       !path.clear(p,front.x,front.z,path.horse)))){
    coach.speed=0;
    if(!coach.placed)cart.visible=draft.visible=false;
    canter(draft,coach.phase*4,0);
    return;
  }
  const turn=coach.placed?angle-cart.rotation.y:0;
  const yawStep=Math.atan2(sin(turn),cos(turn));
  coach.speed=speed;
  coach.placed=true;
  coach.phase=a;
  cart.position.set(back.x,ground(back.x,back.z),back.z);
  p.set(front.x,ground(front.x,front.z),front.z);
  cart.rotation.set(Math.atan2(cart.position.y-p.y,2.67),Math.atan2(p.x-back.x,p.z-back.z),0,"YXZ");
  draft.rotation.y=Math.atan2(next.x-p.x,next.z-p.z);
  for(const w of wheels){
    const u=w.position.x,v=w.position.z;
    const wx=back.x+u*cos(angle)+v*sin(angle),wz=back.z+v*cos(angle)-u*sin(angle);
    const pitch=cart.rotation.x;
    w.position.y=(ground(wx,wz)+.55-cart.position.y+v*sin(pitch))/cos(pitch);
    w.rotation.x+=(speed*dt-u*yawStep)/.55;
  }
  canter(draft,a*4,.64*speed/2.35);
  terrainStance(draft,.66,.23,dt);
  for(const {line,anchor} of coach.traces){
    const target=draft.localToWorld(anchor.clone());
    line.lookAt(target);
    line.scale.z=line.position.distanceTo(cart.worldToLocal(target));
  }
  if(t>coach.returnAt&&abs(back.z+19)<3&&!coach.driver.userData.defeated){
    const world=cart.localToWorld(new Vec(-1.85,0,.49));
    world.y=ground(world.x,world.z);
    if(abs(world.y-cart.position.y)<.3&&!obstructed(world.x,world.z,world.y+.4))
      beginStop(coach,coach.driver,cart.worldToLocal(world));
  }
}

function brigClear(u, v, r) {
  for (const d of [-8, -4, 0, 4, 8])
    for (const w of [-2, 2])
      if (
        ground(u + d * sin(r) + w * cos(r), v + d * cos(r) - w * sin(r)) > -1.32
      )
        return false;
  return !hullBlocked(brig, u, v, r);
}
