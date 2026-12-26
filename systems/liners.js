// Both ships use metres in a moving local frame. The bridge looks down -Z.
const liners = [];
let passageDeck = null;
const brassTrim = 0xe9b864, linerTeal = 0x19434b, rivet = 0x374051, redSilk = 0x9a3830;
function shipSkin(stations, count, tint) {
  const edge = ([z,y,w,h],i) => [w*sin(tau*i/count),y+h*cos(tau*i/count),z];
  for (let j=1;j<stations.length;j++) for(let i=0;i<count;i++) {
    const a=stations[j-1], b=stations[j], c=tint(i,j);
    tri(edge(a,i),edge(b,i),edge(a,i+1),c);
    tri(edge(b,i),edge(b,i+1),edge(a,i+1),c);
  }
}
function rotor(parent,u,h,v,r,spokes,prop) {
  if(pos.length) parent.add(mesh());
  const hub=new T.Group();
  ring(0,-0.13,0,0.135,0.26,0.135,brassTrim,10);
  for(let i=0;i<spokes;i++) {
    const a=i*tau/spokes;
    ring(0,0,0,prop?0.12:0.022,0.06,prop?0.075:0.025,prop?0xb87e43:brassTrim,6,1,r*sin(a),r*cos(a));
  }
  hub.add(mesh());
  if (!prop) {
    const rim=new T.Mesh(new T.TorusGeometry(r*.83,.038,7,30),new T.MeshStandardMaterial({color:0xaa6737}));
    rim.rotation.x=PI/2;
    hub.add(rim);
  }
  hub.position.set(u,h,v);
  hub.rotation.x=PI/2;
  parent.add(hub);
  return hub;
}
function makeLiner(air,origin,title) {
  const g=new T.Group(), home=origin|| (air?new Vec(10,14.48,43.5):new Vec(-30,-1.34,-18.6));
  const c={air,g,home,name:title||(air?"Aurelia":"Nautilus"),staff:[],props:[],speed:0,turn:0,
    lift:0,manual:false,mode:"Moored",wait:air?58:70,damage:0,clock:0,trim:0};
  g.position.copy(home);
  g.rotation.order="YXZ";
  g.rotation.y=air?0:PI/2;
  const wall=air?0x743c2e:linerTeal, lining=air?0xe5c894:0x9fb8af;
  // Glazed observation decks, separated by open bulkheads.
  for(let j=0;j<28;j++) box(0,-.18,j*.5-6.75,4.24,.18,.495,j%2?0x95623e:0x815234);
  box(0,2.77,0,4.32,.19,14.2,wall);
  box(0,.006,-2.1,1.34,.012,9.3,air?redSilk:0x315e6c);
  for(const s of [-1,1]) {
    box(s*.61,.021,-2.1,.035,.01,9.3,brassTrim);
    for(const z of [-2,2.5]) {
      box(s*1.48,0,z,1.22,2.78,.16,wall);
      box(s*.86,0,z,.085,2.32,.2,brassTrim);
      box(s*.43,2.3,z,.87,.47,.16,lining);
    }
    for (const z of [-7,7]) {
      box(0,z<0?0:2.24,z,4.25,z<0?.84:.54,.16,wall);
      box(s*1.52,0,z,1.17,2.78,.16,wall);
      box(s*.94,0,z,.088,2.78,.22,brassTrim);
    }
    for(let i=0;i<7;i++) {
      const z=2*i-6;
      box(2.06*s,0,z,.17,.81,2,wall);
      box(2.06*s,2.19,z,.17,.58,2,wall);
      box(2.03*s,.8,z,.23,.062,2,brassTrim);
      box(2.03*s,2.14,z,.23,.062,2,brassTrim);
      box(2.05*s,.8,z-1,.2,1.45,.17,lining);
      for(const h of [.72,2.32]) round(1.967*s,h,z,.039,.037,.037,brassTrim,5);
    }
    box(s*1.98,.83,6.99,.18,1.38,.14,lining);
    box(s*1.98,2.61,0,.24,.14,14,brassTrim);
    // Bridge chart table, lounge and engine room.
    box(s*1.53,0,-5.7,.78,.9,1.5,wall);
    box(s*1.53,.91,-5.7,.88,.05,1.56,brassTrim);
    box(s*1.53,.97,-5.7,.68,.02,1.21,0xeee0bf);
    box(s*1.69,0,.2,.61,.41,3.47,wall);
    box(s*1.65,.42,.2,.68,.16,3.49,air?0x397074:0x674139);
    for(let i=0;i<4;i++) {
      const z=3.28+i*.86;
      ring(1.52*s,.04,z,.36,1.15,.36,rivet,12);
      for(const h of [.22,.94,1.18]) ring(1.52*s,h,z,.383,.082,.383,brassTrim,12);
      ring(1.52*s,1.26,z,.08,1.5,.08,0xa55d3b,9);
    }
    if (!air) box(s*.54,0,7,.99,2.28,.19,linerTeal);
  }
  box(0,2.2,-7,2.08,.57,.17,wall);
  box(0,0,-6.47,2.37,.91,.72,linerTeal);
  box(0,.92,-6.47,2.48,.08,.77,brassTrim);
  for(let i=-3;i<=3;i++) {
    round(i*.31,1.05,-6.41,.138,.143,.078,0x263341,10);
    round(i*.31,1.06,-6.37,.102,.107,.079,i%3?0xffe6ab:0x92eef1,10);
    box(i*.31,1.04,-6.29,.013,.1,.016,0x462e21);
  }
  box(0,.04,-5.94,.18,1.13,.14,wall);
  for (const z of [-4,0,4]) {
    ring(0,2.62,z,.33,.13,.29,brassTrim,12);
    round(0,2.61,z,.245,.11,.245,0xffe79a,10);
  }
  g.add(mesh(hallMaterial));
  c.wheel=rotor(g,0,1.15,-5.74,.44,8,false);
  const glazing=new T.MeshBasicMaterial({color:0x9cdde9,opacity:.095,transparent:true,side:T.DoubleSide,depthWrite:false});
  for (const s of [-1,1]) box(s*2.06,.82,0,.024,1.34,14,0xffffff);
  box(0,.85,-7,1.92,1.35,.03,0xffffff);
  g.add(mesh(glazing));
  c.pistons=[];
  for(const s of [-1,1]) for(let i=0;i<4;i++) {
    ring(0,0,0,.159,.24,.159,rivet,10);
    ring(0,.19,0,.163,.052,.163,brassTrim,10);
    const piston=mesh();
    piston.position.set(1.52*s,1.38,3.28+.86*i);
    g.add(piston);
    c.pistons.push(piston);
  }
  const lamp=new T.PointLight(0xffda99,5,8);
  lamp.position.set(0,2.32,-1);
  g.add(lamp);
  c.lamp=lamp;
  if (air) {
    // Longitudinal seams and tapered tail chevrons distinguish the airship.
    const stations=[];
    for(let j=0;j<=32;j++) {
      const a=j*PI/32, r=4.36*sin(a)*(1+.12*cos(a));
      stations.push([-16.5*cos(a),8.35,r,r*.94]);
    }
    shipSkin(stations,32,(i,j)=>j<4||j>29||j===8||j===24?redSilk:
      j===9||j===23||j===4||j===29?brassTrim:
      i===7||i===8||i===23||i===24?redSilk:i%4===0?0xc39462:i%2?0xe9cd96:0xf9e4b7);
    c.skin=mesh();
    g.add(c.skin);
    for(const s of [-1,1]) {
      for(let j=-2;j<=2;j++) {
        const z=3*j;
        ring(s*1.9,2.91,z,.049,3.45,.049,rivet,7,1,s*1.12,z*.31);
      }
      box(s*2.1,2.97,0,.17,.15,13,brassTrim);
      for(const z of [-4.25,4.25]) {
        box(s*2.9,.45,z,1.9,.18,.46,linerTeal);
        round(s*3.65,.59,z,.55,.57,1.42,redSilk,12);
        c.props.push(rotor(g,s*3.65,.58,z+1.39,1.11,4,true));
      }
      box(2.54*s,8.29,13,5.15,.16,2.63,redSilk);
      tri([0,8.4,8],[0,8.4+s*5.4,15.7],[0,8.4,16.9],redSilk);
      for(const z of [-5,5]) {
        ring(1.6*s,-.69,z,.091,.65,.091,rivet,8);
        round(1.6*s,-.68,z,.21,.17,.53,0x2d2726,8);
      }
    }
    box(0,-.14,7.62,2,.14,1.38,0x865235);
    box(0,3.01,0,1.84,1.91,10,linerTeal);
  } else {
    // Elliptical pressure casing with open sight lines through the window belt.
    const sections=[[-8.75,.25,.36],[-8,1.76,1.43],[-6.94,2.77,2.28],[-5,2.94,2.44],[4,2.94,2.44],[7,2.73,2.23],[8.65,1.72,1.62],[10,.32,.38]];
    for(let n=1;n<sections.length;n++)for(let i=0;i<48;i++){
      if(i>=9&&i<15||i>=33&&i<39)continue;
      const at=(k,j)=>{
        const [z,w,h]=sections[k],a=j*PI/24;
        return [w*sin(a),1.37+h*cos(a),z];
      };
      const tint=i===8||i===39?brassTrim:i>14&&i<33?0x142d38:i%3===0?0x25535a:linerTeal;
      tri(at(n-1,i),at(n,i),at(n-1,i+1),tint);
      tri(at(n,i),at(n,i+1),at(n-1,i+1),tint);
    }
    for(const s of [-1,1])for(let j=-6;j<=6;j+=2){
      const rim=(a,r)=>[s*(2.88-.14*abs(sin(a))),1.37+r*sin(a),j+r*cos(a)];
      for(let i=0;i<24;i++){
        const a=i*PI/12,b=a+PI/12;
        tri(rim(a,.69),rim(b,.69),rim(a,.81),brassTrim);
        tri(rim(b,.69),rim(b,.81),rim(a,.81),brassTrim);
        const outer=(v,h)=>[s*(2.88-.14*abs(sin(v))),1.37+h*sin(v),j+h*cos(v)];
        const h=v=>1/max(abs(cos(v)),abs(sin(v)));
        tri(rim(a,.81),rim(b,.81),outer(a,h(a)),linerTeal);
        tri(rim(b,.81),outer(b,h(b)),outer(a,h(a)),linerTeal);
      }
    }
    // Rounded bow and stern leave the bridge viewing slit clear.
    shipSkin([[-9,.11,.02,.02],[-8,.19,1.52,.38],[-7,.21,2.11,.59],
      [-7,-.32,2.11,.24],[7,-.32,2.11,.24],[8.6,.33,1.5,1.18],[10,.81,.21,.26]],24,
      (i,j)=>j===2?brassTrim:linerTeal);
    // The bow wraps around a recessed observation window.
    for(const side of [-1,1]) {
      for(let j=0;j<12;j++) {
        const a=j*PI/24, b=(j+1)*PI/24;
        const edge=(angle,h)=>[side*(.91+1.26*cos(angle)),h,-7-1.42*sin(angle)];
        const strip=(lo,hi,tint)=>{
          tri(edge(a,lo),edge(a,hi),edge(b,lo),tint);
          tri(edge(b,lo),edge(a,hi),edge(b,hi),tint);
        };
        strip(.12,1.52,linerTeal);
        strip(1.52,1.61,brassTrim);
        strip(1.61,2.52,linerTeal);
        tri(edge(a,2.52),edge(b,2.52),[side*.92,3.04,-6.95],linerTeal);
        tri(edge(a,2.52),edge(b,2.52),[side*.91,2.52,-6.95],linerTeal);
        if(j%3===0)round(...edge(a,1.56),.05,.05,.05,brassTrim,6);
      }
      round(side*1.35,1.87,-8.32,.16,.16,.1,brassTrim,10);
      round(side*1.35,1.87,-8.4,.108,.108,.071,0xffe6a3,10);
      for(let j=0;j<7;j++){
        const z=2*j-6;
        ring(side*2.18,.59,z,.075,.05,.075,brassTrim,8,1,0,1.93);
      }
    }
    box(0,.1,-7.72,1.84,.73,1.55,linerTeal);
    box(0,2.33,-7.72,1.84,.22,1.55,linerTeal);
    box(0,2.26,-8.47,1.93,.085,.12,brassTrim);
    box(0,.79,-8.47,1.93,.085,.12,brassTrim);
    for(const s of [-1,1])box(s*.925,.8,-8.47,.07,1.54,.12,brassTrim);
    // Curved pressure hull shoulders, inspection bands and porthole fasteners.
    for(const s of [-1,1]) {
      for(let j=0;j<7;j++) {
        const z=2*j-6;
        for(const h of [.46,2.49]) {
          round(s*2.08,h,z,.29,.37,1.31,linerTeal,10);
          for(const d of [-.7,0,.7]) round(s*2.35,h,z+d,.04,.055,.055,brassTrim,6);
        }
        ring(s*2.13,.54,z-1,.084,1.9,.084,brassTrim,7);
      }
    }
    for(const s of [-1,1]) {
      for(let j=0;j<7;j++) ring(s*1.39,3.04,j*1.85-5.55,.036,.65,.036,brassTrim);
      box(s*1.39,3.64,0,.063,.065,11.3,brassTrim);
      round(s*.84,2.35,-7.12,.14,.14,.17,0xffcf70,9);
    }
    shipSkin([[-7,2.8,2.08,.03],[-5,2.8,2.12,.52],[5,2.8,2.12,.52],[7,2.8,2.08,.05]],24,()=>linerTeal);
    for(const s of [-1,1]) {
      box(s*2.12,.31,0,.14,.12,13,brassTrim);
      box(s*2.3,.51,5,2.4,.15,1.62,linerTeal);
      for(let i=0;i<6;i++) box(s*.49,.26+i*.34,6.83,.14,.065,.24,brassTrim);
    }
    ring(0,3.15,0,1.13,.37,1.01,linerTeal,20,1.95);
    ring(0,3.51,0,1.02,.08,1.02,brassTrim,20,1.8);
    ring(0,3.59,0,1.02,.95,.82,linerTeal,20,1.6);
    for(let i=0;i<12;i++){
      const a=i*PI/6;
      round(.93*sin(a),4.15,1.47*cos(a),.145,.145,.145,brassTrim,8);
      round(.99*sin(a),4.15,1.53*cos(a),.11,.11,.11,0x183540,8);
    }
    ring(0,4.54,0,.87,.12,.87,brassTrim,16,1.6);
    ring(0,4.66,0,.87,.05,0,rivet,16,1.6);
    ring(0,4.7,0,.09,1,.09,rivet);
    box(0,5.63,-.21,.2,.18,.58,rivet);
    box(0,.96,8.57,.14,1.55,1.86,redSilk);
    c.props.push(rotor(g,0,.82,10.18,.88,5,true));
  }
  if(pos.length) g.add(mesh());
  for(const [role,u,v,style] of [["Captain",-1.19,-4.32,1],["Navigator",1.24,-3.39,3],
    [air?"Steward":"Medic",-1.04,.94,2],["Engineer",1.02,4.76,4]]) {
    const body=villager(style);
    body.userData.job=role;
    body.material=restingCloth(air?0:2);
    body.position.set(u,.035,v);
    body.rotation.set(0,u>0?PI/2:-PI/2,0,"YXZ");
    ring(0,1.64,0,.155,.095,.173,role==="Captain"?linerTeal:rivet,12);
    ring(0,1.64,0,.163,.025,.165,brassTrim,12);
    box(0,1.639,-.142,.232,.023,.163,linerTeal);
    body.add(mesh());
    g.add(body);
    c.staff.push({body,role,label:c.name+" · "+role,region:air?0:2,x:u,z:v});
  }
  scene.add(g);
  liners.push(c);
  return c;
}
const zeppelin=makeLiner(true), submarine=makeLiner(false);
const skeldAir=makeLiner(true,new Vec(246,ground(246,44)+2,44),"Kestrel");
skeldAir.wait=12;
// Raise the berth until the car clears the slope beneath it.
{const h=skeldAir.home;let top=-Infinity;for(let i=-4;i<=4;i++)for(const u of [-3.9,0,3.9])top=max(top,ground(h.x+u,h.z+i*2));h.y=max(h.y,top+.95);skeldAir.g.position.y=h.y;}
function skeldBerth(){
  let best=-Infinity,home;
  for(let u=166;u<=399;u+=6)for(let v=-88;v<=-32;v+=5){
    const h=linerClearance(submarine,u,v,PI/2);
    const score=-h-.012*abs(u-210);
    if(h< -2.1&&score>best){best=score;home=new Vec(u,-1.34,v);}
  }
  return home;
}
const skeldSub=makeLiner(false,skeldBerth(),"Petrel");
skeldSub.wait=17;


// Hull-relative water mask keeps the cabin dry while preserving the sea beyond its windows.
const pressureFrame={value:new T.Matrix4()};
sea.material.uniforms.pressureFrame=pressureFrame;
sea.material.fragmentShader="uniform mat4 pressureFrame;\n"+sea.material.fragmentShader.replace("void main(){",`void main(){
 vec3 cabin=(pressureFrame*vec4(p,1.)).xyz;
 if(abs(cabin.x)<2.07 && abs(cabin.z)<7.04 && cabin.y>-.13 && cabin.y<2.8)discard;`);
const cabinPoint=new Vec(), travelPoint=new Vec();
function relativePoint(g,u=x,h=y,v=z) {
  return g.worldToLocal(cabinPoint.set(u,h,v));
}
function placePassenger(c,a,h,b) {
  c.g.localToWorld(travelPoint.set(a,h,b));
  x=travelPoint.x; y=travelPoint.y; z=travelPoint.z;
}
function envelopeHeight(a,b,c=passageDeck?.c||zeppelin) {
  const r=4.36*Math.sqrt(max(0,1-(b/16.5)**2))*(1-.12*b/16.5);
  const loss=4.2*(1-c.skin.scale.y);
  return abs(a)<r && abs(b)<16 ? 8.35-loss-(c.skin.load||0)+.94*c.skin.scale.y*Math.sqrt(r*r-a*a) : -Infinity;
}
function shipNearby() {
  if (mounted || sailing || balloonRide || helm.active || climb || heldProp || carried || wyrm.riding) return;
  for (const c of liners) {
    const p=relativePoint(c.g);
    if (abs(p.x)<4.4 && abs(p.z)<9.3 && p.y> -3.4 && p.y<(c.air?3.7:5.7)) return c;
    if (c.air && abs(p.z-7.5)<4 && abs(p.x)<2.8 && abs(p.y)<3.6) return c;
    if (c===submarine && c.mode==="Moored" && hypot(x+20,z+18)<3.3) return c;
  }
}
function embark(c,top=false,a=0,b=5.85) {
  wristLine.release();
  touchdown(y);
  swim=design=false;
  waterSpeed=travelX=travelZ=forwardPace=sidePace=0;
  passageDeck={c,top,a,b,jump:0};
  yaw=c.g.rotation.y;
  pitch=-.1;
  placePassenger(c,a,top?envelopeHeight(a,b):.035,b);
  say(top?c.name+" · Upper envelope":c.name+" · Forward to the bridge");
}
function leaveLiner(jump=false) {
  const {c,top}=passageDeck;
  passageDeck=null;
  if(c.manual&&!c.lost)c.mode="Returning";
  if(c.manual)bridge.release();
  c.manual=false;
  if (!top) {
    if (c===submarine && c.mode==="Moored") {
      x=-19.5; y=.64; z=-18; vy=0;
      return;
    }
    placePassenger(c,c.air?0:3.24,.12,c.air?9:0);
  }
  if (jump) { if(!top) yaw=c.g.rotation.y+PI; launch(); return; }
  if (c.air) {
    if(top){const q=relativePoint(c.g),l=hypot(q.x,q.z)||1;placePassenger(c,q.x+q.x/l*.5,q.y+.15,q.z+(abs(q.z)>14?Math.sign(q.z)*.5:0));}
    freeDrop(0,top?2:0);
  }
  else {
    swim=true;
    y=min(-1.12,max(ground(x,z),y));
    vy=waterSpeed=0;
  }
}
function staffNear() {
  const {c,a,b}=passageDeck;
  return c.staff.find(o=>hypot(a-o.body.position.x,b-o.body.position.z)<1.86);
}

// Sample a fresh itinerary at departure. A sub retraces its navigable channel
// when recalled, including after a manual detour.
function skyLeg(u,v,minRange=55){
  for(let i=0;i<32;i++){
    const a=Math.random()*tau,d=minRange+Math.random()*124;
    const X=u+d*sin(a),Z=v+d*cos(a);
    if([.2,.4,.6,.8,1].every(f=>{
      const x=mix(u,X,f),z=mix(v,Z,f);
      return x> -115&&x<405&&abs(z)<205&&!lianzhou(x,z)&&province(x,z)<2;
    }))return {x:X,z:Z};
  }
  return {x:90,z:0};
}
function voyagePlan(c){
  let {x:u,z:v}=c.g.position;
  c.route=[];c.trail=[];c.altitude=66+24*Math.random();
  if(!c.air&&c===submarine&&abs(u+30)<2){
    c.route.push({x:-61,z:-18.6});u=-61;
  }
  const legs=3+floor(Math.random()*4);
  for(let j=0;j<legs;j++){
    if(c.air){
      const p=skyLeg(u,v);c.route.push(p);u=p.x;v=p.z;
      continue;
    }
    let best,score=-Infinity;
    for(let i=0;i<28;i++){
      const a=i*2.4+Math.random(),d=30+Math.random()*78;
      for(let l=4;l<=d;l+=4){
        const X=u+l*sin(a),Z=v+l*cos(a);
        if(linerClearance(c,X,Z,PI/2)>-1.42)break;
        const weight=l+Math.random()*22-(c.route.some(q=>hypot(q.x-X,q.z-Z)<24)?42:0);
        if(l>=16&&weight>score){best={x:X,z:Z};score=weight;}
      }
    }
    if(!best)break;
    c.route.push(best);u=best.x;v=best.z;
  }
}
function rememberWake(c){
  if(c.air||c.mode==="Returning"||c.mode==="Docking"||c.mode==="Moored")return;
  c.trail??=[];
  const p=c.g.position,last=c.trail.at(-1)||c.home;
  if(hypot(p.x-last.x,p.z-last.z)>4)c.trail.push({x:p.x,z:p.z,r:c.g.rotation.y});
}
function crewReply(o,lines){
  const pool=lines.filter(line=>line!==o.lastReply);
  o.lastReply=pool[floor(Math.random()*pool.length)]||lines[0];
  dialogue.speak(o,o.lastReply);
}
function crewLine(o,c){
  const airborne=c.air;
  const responses={
    Captain:c.manual?(airborne?
      ["You have the flight deck. I’ll keep an eye on the wind.","She’s yours. Give the gondola a moment to settle.","Taking over? I’ll call the heights for you."]:
      ["You have the helm. I’ll mind the depth gauge.","She's yours. Listen for the soundings.","Your watch. I’ll have the navigator mark our position."]):
      (airborne?["I have her. Enjoy the view from the saloon.","My watch again. Let's find a steady current.","Leave the crossing to me."]:
      ["I have the helm. We’ll follow the channel.","Thank you. I’ll take the next watch below.","I have control. The crew can stand easy."]),
    Navigator:airborne?["Look down at the cloud shadows. You can see the wind turn.","We take a different crossing when the air gets rough."]:
      ["That echo tells us where the bottom rises.","I chart the deep channels as we pass."],
    Steward:["Tea in the saloon after the next turn.","The bow windows have the best view."],
    Medic:["Feeling the motion? Keep your eyes on a steady point.","I check every cabin before we dive."],
    Engineer:c.damage?["We're losing lift. Brace for landing."]:airborne?
      ["Four engines turning together. Hear that hum?","A good landing is quieter than a bad one."]:
      ["The ballast is trimmed.","Feel the deck level out as we change depth."]
  };
  crewReply(o,responses[o.role]);
}
function linerKey(k) {
  const d=passageDeck;
  if(!d) {
    if(k!=="KeyE") return false;
    const c=shipNearby();
    if(c) {embark(c);return true;}
    const escort=nearEscort();
    if(escort) {
      const g=escort.g;
      const p=g.localToWorld(new Vec(-.69,1.26,1.01));
      x=p.x; z=p.z; touchdown(p.y); swim=false;
      travelX=travelZ=0;
      say(realms[escort.id][0]+" · Aboard");
      return true;
    }
    return false;
  }
  const {c,top,b}=d;
  if(!c.manual&&gearKey(k))return true;
  if(k==="KeyV") {cycleView();return true;}
  if(k==="Escape") {pause();return true;}
  if(k==="KeyJ") {toggleJournal();return true;}
  if(k==="KeyX" || (k==="KeyG" && c.air)) leaveLiner(k==="KeyG");
  else if(k==="KeyF") bridge.lights(c);
  else if(k==="KeyE") {
    if(top) embark(c);
    else if(c.manual || b < -2.69) {
      if(c.lost){c.manual=!c.manual;c.manual?bridge.take(c):bridge.release();return true;}
      if(c.damage) return say("Emergency descent · Crew has control"),true;
      c.manual=!c.manual;
      if(c.manual) {
        d.a=0; d.b=-4.89; d.jump=vy=0;
        yaw=c.g.rotation.y; pitch=0;
        c.mode="Piloting";bridge.take(c);
      } else {
        bridge.release();
        const wake=c.trail||[];
        voyagePlan(c);
        if(!c.air)c.trail=wake;
        c.mode=c.air?"Ascending":"Outbound";
      }
      crewLine(c.staff[0],c);
    } else if(staffNear()) crewLine(staffNear(),c);
    else if(b>5.2) leaveLiner();
    else say("Walk forward through the two bulkheads to the bridge");
  } else if(k==="KeyL" && !c.damage && !c.lost) {
    c.manual=false;
    c.mode="Returning";
    say(c.air?"Captain returning to the landing field":"Captain returning to the quay");
  } else if(k==="Space"&&!c.manual&&!d.jump) vy=top?4.8:2.7;
  return true;
}
function cabinWall(a,h,b) {
  return abs(a)>1.81 || b< -5.57 || b>6.68 || h>2.65 ||
    (abs(a)>.63 && (abs(b+2)<.26 || abs(b-2.5)<.26)) ||
    (abs(a)>1.09 && (b>2.5 || b< -4.84 || abs(b-.2)<1.99));
}
function walkLiner(dt) {
  const d=passageDeck, {c,top}=d;
  const f=c.manual?0:+!!keys.KeyW-!!keys.KeyS, s=c.manual?0:+!!keys.KeyD-!!keys.KeyA;
  const deep=top?0:wrecks.depthIn(c,d.a,d.b);
  d.afloat=deep>1.25;
  const speed=(d.afloat?2.3:keys.ShiftLeft?5:3.1)/max(1,hypot(f,s)), r=yaw-c.g.rotation.y;
  forwardPace=f*speed; sidePace=s*speed;
  const u=d.a+(s*cos(r)-f*sin(r))*speed*dt, v=d.b-(f*cos(r)+s*sin(r))*speed*dt;
  const blocked=(a,b)=>cabinWall(a,0,b)&&!(c.air&&disasters.open(a,b))||c.staff.some(o=>hypot(o.body.position.x-a,o.body.position.z-b)<.43);
  if(top || !blocked(u,d.b)) d.a=u;
  if(top || !blocked(d.a,v)) d.b=v;
  if(disasters.stepOut(d))return;
  if(c.lost) {
    // The stern hatch has burst. Going through it is the way out, whenever you like.
    if(d.b>6.3&&v>d.b-.001&&(f||s)&&f*cos(r)+s*sin(r)<-.3){placePassenger(c,0,.5,9.8);passageDeck=null;if(c.manual){c.manual=false;bridge.release();}y=max(y,ground(x,z)+.1);swim=y< -1;vy=waterSpeed=0;return;}
    if(!d.afloat){const e=c.g.rotation,sl=-sin(e.x),st=sin(e.z);for(const [da,db] of [[-st*3*dt*(abs(st)>.38),0],[0,-sl*3*dt*(abs(sl)>.38)]])if(!blocked(d.a+da,d.b+db)){d.a+=da;d.b+=db;}}
  }
  let floorY=top?envelopeHeight(d.a,d.b):.035;
  if(top) {
    // Walk as far as boots will hold. Past that the silk is a slide, then a drop.
    const e=.15,h0=d.wasFloor??floorY,ga=(envelopeHeight(d.a+e,d.b)-envelopeHeight(d.a-e,d.b))/(2*e),gb=(envelopeHeight(d.a,d.b+e)-envelopeHeight(d.a,d.b-e))/(2*e),steep=hypot(ga,gb);
    if(d.jump>0&&Number.isFinite(floorY))d.jump+=h0-floorY;
    d.wasFloor=floorY;
    if(!Number.isFinite(floorY)||!Number.isFinite(steep)||steep>2.3||d.jump>2.6||c.damage>=3&&c.mode==="Repairs"){d.wasFloor=undefined;const up=vy;leaveLiner();vy=max(vy,min(5,up));return;}
    if(steep>.95&&d.jump<=0){const k=min(5,(steep-.95)*5)*dt;d.a-=ga/steep*k;d.b-=gb/steep*k;if(Math.random()<dt*4)foley.play("cloth",{gain:.4});}
  }
  if(d.afloat) {
    vy=0;
    const lift=f?sin(pitch)*f*2.3:.35;
    d.jump=max(0,min(.92,deep-1.12,d.jump+lift*dt));
  } else {
    vy-=dt*16;
    d.jump=max(0,d.jump+dt*vy);
    if(!d.jump)vy=0;
  }
  placePassenger(c,d.a,floorY+d.jump,d.b);
}
function catchLiner(oy) {
  if(mounted || wyrm.riding || carried || heldProp)return false;
  const c=[zeppelin,skeldAir].find(s=>s.g.position.distanceTo(new Vec(x,y,z))<24);
  if(!c)return false;
  const p=relativePoint(c.g);
  if(abs(p.z)>17 || abs(p.x)>5)return false;
  const h=envelopeHeight(p.x,p.z,c);
  if(Number.isFinite(h)&&p.y<h+.13 && p.y>h-1.1 && y<=oy+.02) {
    embark(c,true,p.x,p.z);return true;
  }
  if (Number.isFinite(h) && p.y>16.7-h && p.y<h) {
    // Shed sideways speed at the flank without letting the camera enter the fabric.
    const radius=4.36*Math.sqrt(max(0,1-(p.z/16.5)**2))*(1-.12*p.z/16.5);
    const side=Math.sign(p.x)||1;
    placePassenger(c,side*(radius+.18),p.y,p.z);
    if(glide)freeDrop(0,-1);
    driftX=side*2*cos(c.g.rotation.y);driftZ=-side*2*sin(c.g.rotation.y);
    return true;
  }
  if (abs(p.x)<1.1 && p.z>7 && p.z<8.5 && abs(p.y)<.38) {embark(c);return true;}
  return false;
}
function linerCamera(u,h,v) {
  if (!passageDeck || passageDeck.top) return false;
  const q=relativePoint(passageDeck.c.g,u,h,v);
  return cabinWall(q.x,q.y,q.z)&&!(passageDeck.c.air&&disasters.open(q.x,q.z)) || q.y<.14;
}
function linerHint() {
  if (!passageDeck) {
    const c=shipNearby(), s=!c&&nearEscort();
    if(c) hint.textContent="E Board "+c.name+" · "+c.mode;
    else if(s)hint.textContent="E Board · "+realms[s.id][0];
    return;
  }
  const {c,top,b}=passageDeck;
  const area=top?"Envelope":b< -2?"Bridge":b<2.5?"Saloon":"Engine room";
  const height=c.g.position.y;
  north.textContent=c.name+" · "+area+" · "+c.mode+" · "+(c.air?roundMetres(height-ground(x,z))+" above ground":roundMetres(-height)+" depth");
  if(c.lost){hint.textContent=c.manual?"E Release":b< -2.69?"E Take helm":b>4.6?"The stern hatch is open to the sea":"";return;}
  hint.textContent=top?"E Enter · G Glide · X Jump":
    c.manual?"Look to steer · W/S Engines · "+(c.air?"Space/C Up, down":"Look up or down to climb and dive")+" · F Lights · V View · E Release":
    (b< -2.69?"E Take helm":staffNear()?"E Speak · "+staffNear().role:b>5.2?(c.air?"Walk out through the stern door":"E Exit · Walk forward to bridge"):"Walk forward to bridge")+
    " · X Exit · L Return"+(c.air?" · G Glide":"");
}
function roundMetres(n){return Math.round(max(0,n))+" m";}
function nearEscort() {
  if (sailing||helm.active||balloonRide||mounted||wyrm.riding||climb||carried||heldProp)return;
  return flotilla.find(s=>{
    if(s.hp<=0)return false;
    const q=relativePoint(s.g);
    return abs(q.y)<3 && q.y<1.09 && hypot(q.x,q.z/2.5)<3.83;
  });
}
function escortDeck(u,v) {
  const sunk=wrecks.deck(u,v);
  if(sunk>-Infinity)return sunk;
  for(const s of flotilla) {
    if(s.hp<=0)continue;
    const g=s.g;
    const q=relativePoint(g,u,y,v);
    if(hypot(q.x,q.z/2.65)>1.8 || q.y<.91)continue;
    const h=abs(q.x)<1.08 && abs(q.z-2.66)<.85 && q.y>1.8?2.03:1.24;
    return g.localToWorld(travelPoint.set(q.x,h,q.z)).y;
  }
  return -Infinity;
}
function escortClear(g,u,v,r) {
  for(const d of [-1,0,1])for(const w of [-1,1]){
    const l=d*4.38*g.scale.x,b=w*1.32*g.scale.x;
    if(ground(u+l*sin(r)+b*cos(r),v+l*cos(r)-b*sin(r))> -1.14)return false;
  }
  return !hullBlocked(g,u,v,r);
}
// The tiller of a kingdom's warship answers to whoever stands at it.
function escortHelm() {
  if(swim||glide||falling||mounted||sailing||passageDeck||climb)return null;
  return flotilla.find(s=>{if(s.hp<=0)return false;const q=relativePoint(s.g);return q.y>.9&&q.y<3.2&&hypot(q.x,q.z-2.5)<1.5;})||null;
}
function steerEscort(dt) {
  const s=helm.ship,g=s.g,p=g.position;
  if(!g.parent){helm.active=false;helm.ship=null;return;}
  if(s.hp<=0)return; // the wheel turns, nothing answers
  floatHull(g);
  const change=dt*.55*(+!!keys.KeyA-!!keys.KeyD),r=g.rotation.y+change;
  helm.speed=mix(helm.speed,keys.KeyW?8.5*sailDrive(r)*(g.userData.dismasted?.3:1):keys.KeyS?-3:0,1-Math.exp(-dt*1.1));
  const u=p.x-sin(r)*helm.speed*dt,v=p.z-cos(r)*helm.speed*dt;
  if(escortClear(g,u,v,r)){p.x=u;p.z=v;g.rotation.y=r;yaw+=change;}else helm.speed*=.2;
  g.localToWorld(travelPoint.set(0,2.03,2.9));x=travelPoint.x;y=travelPoint.y;z=travelPoint.z;
}
function moveEscort(s,dt) {
  if(helm.ship===s)return;
  const g=s.g, p=g.position;
  const q=relativePoint(g);
  const aboard=!passageDeck&&!swim&&!glide&&!falling&&!mounted&&!sailing&&
    q.y>=1 && q.y<3.6 && hypot(q.x,q.z/2.65)<1.85;
  const a=q.x,b=q.z,h=q.y;
  floatHull(g);
  if(!(s.change>t)){
    s.course=g.rotation.y+(Math.random()-.5)*1.45;
    s.change=t+5+Math.random()*15;s.pace=.66+Math.random()*1.34;
  }
  const turn=max(-.34,min(.34,Math.atan2(sin(s.course-g.rotation.y),cos(s.course-g.rotation.y))))*dt;
  const r=g.rotation.y+turn;
  const clear=(u,v,r)=>escortClear(g,u,v,r);
  const u=p.x-dt*sin(r)*s.pace,v=p.z-dt*cos(r)*s.pace;
  if(clear(u,v,r)){p.x=u;p.z=v;g.rotation.y=r;if(aboard)yaw+=turn;}
  else{
    s.course=r+PI*.76;s.change=t+8;
    if(clear(p.x,p.z,r))g.rotation.y=r;
    else if(clear(2*p.x-u,2*p.z-v,g.rotation.y)){p.x=2*p.x-u;p.z=2*p.z-v;}
  }
  if(aboard) {g.localToWorld(travelPoint.set(a,h,b));x=travelPoint.x;y=travelPoint.y;z=travelPoint.z;}
}


// Damp thrust, rudder and buoyancy independently. Probe both ends and both chines.
function linerClearance(c,u,v,r) {
  let high=-Infinity;
  for(const a of [-2.15,0,2.15]) for(const b of [-8,-5,-2,0,3,6,8]) {
    const X=u+a*cos(r)+b*sin(r), Z=v-a*sin(r)+b*cos(r);
    high=max(high,ground(X,Z));
  }
  if(c.air) {
    for(const chunk of neighbourhood) for(const o of chunk.objects) {
      if(o.gone || !o.r || hypot(o.x-u,o.z-v)>o.r+12)continue;
      const a=(o.x-u)*cos(r)-(o.z-v)*sin(r), b=(o.x-u)*sin(r)+(o.z-v)*cos(r);
      if(abs(a)<2.4+o.r && abs(b)<8.1+o.r)
        high=max(high,o.y+(o.h|| (o.keep?14:o.open?7:o.r)));
    }
    return max(0,high)+.82;
  }
  return high+.74;
}
function shipDamage(c=zeppelin) {
  if(c.mode==="Repairs")return;
  c.manual=false;
  c.damage=min(3,c.damage+1);
  c.mode="Emergency";
  foley.play("hiss",{at:c.g.position,gain:.8});
  say(c.name+(c.damage<3?" · Gas leak · Emergency landing":" · Envelope failing"));
}
function serviceRoute(c,dt) {
  if(c.lost)return wrecks.sub(c,dt);
  const g=c.g,p=g.position, r=g.rotation.y, air=c.air;
  const startR=air?0:PI/2;
  if (c.mode!==c.previousMode) {
    if(c.previousMode && hypot(x-p.x,z-p.z)<24 &&
      ["Ascending","Landing","Docking","Moored","Emergency"].includes(c.mode)) {
      foley.play("creak",{at:p,gain:.6});
      if (passageDeck?.c===c && c.mode==="Landing") say("Captain · Landing gear down. Hold fast.");
    }
    c.previousMode=c.mode;
  }
  const target=c.home.clone();
  rememberWake(c);
  const depth=c.altitude||66;
  if(c.mode==="Moored" && t>c.wait) {
    voyagePlan(c);
    c.mode=air?"Ascending":"Outbound";
    c.clock=0;
  }
  if(c.mode==="Repairs" && t>c.wait) {
    c.damage=0;
    c.mode=air?"Ascending":"Returning";
    c.clock=0;
  }
  if(c.mode==="Ascending") {
    target.copy(p);
    target.y=depth;
    if(p.y>depth-.55) {c.mode="Outbound";return;}
  }
  if(c.mode==="Outbound") {
    const q=c.route?.[0];
    if(!q){c.mode="Returning";return;}
    target.x=q.x;target.z=q.z;
    if(hypot(p.x-q.x,p.z-q.z)<.32){c.route.shift();return;}
  }
  const returning=c.mode==="Returning";
  if(returning&&!air&&c.trail?.length){
    const q=c.trail.at(-1);
    if(hypot(p.x-q.x,p.z-q.z)<.28){c.trail.pop();return;}
    target.x=q.x;target.z=q.z;
  }
  const dist=hypot(target.x-p.x,target.z-p.z);
  if(returning && (air||!c.trail?.length) && dist<.45 && (!air || p.y>c.home.y-1)) c.mode=air?"Landing":"Docking";
  let vx=0,vz=0,lift=0,turn=0;
  const moving=c.mode==="Outbound"||c.mode==="Returning";
  if(c.manual) {
    const throttle=+!!keys.KeyW-!!keys.KeyS;
    const climb=+!!keys.Space-!!keys.KeyC;
    c.speed=mix(c.speed,throttle*(air?11:6),1-Math.exp(-dt*.91));
    // The ship follows your view. A and D swing the view, W and S set the engines.
    yaw+=(+!!keys.KeyA-!!keys.KeyD)*(air?.62:.8)*dt;
    const off=Math.atan2(sin(yaw-r),cos(yaw-r)),way=min(1,abs(c.speed)/(air?5:2.6));
    turn=max(-1,min(1,off*1.7))*(air?.46:.62)*(.22+.78*way)*(c.speed<-.4?-.6:1);
    const nose=bridge.freeLook?0:max(-.62,min(.62,abs(pitch)<.06?0:pitch));
    vx=-sin(r)*c.speed; vz=-cos(r)*c.speed;
    c.trim=mix(c.trim,climb,1-Math.exp(-dt*(air?1.7:1.04)));
    lift=c.trim*(air?5:3)+sin(nose)*c.speed*(air?.55:1.15);
  } else {
    c.trim=0;
    let heading=startR;
    if(moving) {
      let travel=air && p.y<35?0:min(air?8.6:4.6,dist*4);
      // Retrace the recorded orientations in reverse through narrow shoals.
      const course=Math.atan2(p.x-target.x,p.z-target.z);
      heading=air?course:returning?(c.trail?.at(-1)?.r??PI/2):course;
      if(!air&&!returning){
        for(const f of [.25,.5,.75,1]){
          const a=mix(r,course,f);
          if(linerClearance(c,p.x,p.z,a)>-1.42||
             linerClearance(c,p.x+sin(course)*-4,p.z+cos(course)*-4,a)>-1.42){
            heading=PI/2;break;
          }
        }
      }
      if(air)travel*=max(.15,cos(heading-r));
      if(dist>.001) {
        vx=(target.x-p.x)*travel/dist;
        vz=(target.z-p.z)*travel/dist;
      }
    }
    if(c.mode==="Emergency"||c.mode==="Repairs")heading=r;
    turn=max(-.68,min(.68,Math.atan2(sin(heading-r),cos(heading-r))*1.6));
    c.speed=mix(c.speed,hypot(vx,vz),1-Math.exp(-dt*2));
    const setPoint=air?(moving||c.mode==="Ascending"?depth:c.home.y):
      moving?-min(18,1.34+hypot(p.x-c.home.x,p.z-c.home.z)*.18):c.home.y;
    lift=max(air?-3.2:-1.6,min(air?4:1.8,(setPoint-p.y)*1.2));
    if(c.damage)lift=-2.6-c.damage*1.35;
    if(!air && returning && p.y< -1.5 && hypot(p.x-c.home.x,p.z-c.home.z)<9) lift=1.5;
    if(c.mode==="Landing" && dist<.45) {
      // Level the hull and arrest descent just above the landing gear.
      lift=max(lift,-.38-max(0,p.y-c.home.y)*.58);
    }
  }
  c.turn=mix(c.turn,turn,1-Math.exp(-dt*3));
  let rotation=r+dt*c.turn;
  const u=p.x+vx*dt, v=p.z+vz*dt;
  let bottom=linerClearance(c,u,v,rotation);
  if(!air&&!c.manual&&bottom>-.95){
    const safe=linerClearance(c,u,v,r);
    if(safe<-.95){rotation=r;bottom=safe;}
    else if(returning&&linerClearance(c,u,v,PI/2)<-1.14){rotation=PI/2;bottom=linerClearance(c,u,v,rotation);}
  }
  if((!air && (bottom> -0.91 || bottom>p.y+.06 && c.manual)) ||
    (air && (!c.manual && (lianzhou(u,v) || province(u,v)>1) || c.manual && bottom>p.y+.1))) {
    if(c.manual&&abs(c.speed)>.8)bridge.bump(c,abs(c.speed),null);
    c.speed*=c.manual?-.22:0;
    bottom=linerClearance(c,p.x,p.z,r);
    if(!air&&!c.manual){
      lift=1.6;
      if(c.mode==="Outbound")c.mode="Returning";
      else if(returning&&c.trail?.length){
        const back=c.trail.at(-1);
        if(linerClearance(c,p.x,p.z,back.r)<-.94)g.rotation.y=back.r;
      }
    }
  } else {
    p.x=u;p.z=v;g.rotation.y=rotation;
    if(passageDeck?.c===c&&!c.manual)yaw+=rotation-r;
  }
  c.lift=mix(c.lift,lift,1-Math.exp(-dt*(air?1.25:1.8)));
  if(!air && c.manual && keys.KeyC && p.y<bottom+.1 && t>(c.shallow||0)) {
    c.shallow=t+4;
    say("Seabed close · Check the depth gauge");
  }
  const ceiling=air?134:-1.34+waterLevel(p.x,p.z)*.58;
  p.y=max(bottom,min(ceiling,p.y+dt*c.lift));
  if(!air&&p.y>=ceiling)c.lift=min(0,c.lift);
  if(p.y<=bottom+.01) {
    if(c.mode==="Emergency") {
      strokeEffects.burst(p.x,p.y,p.z,0xcfaa75,34,true);
      foley.play("timberFall",{at:p,gain:1});
      c.mode="Repairs";c.wait=t+(c.damage>=3?140:32);
    }
    c.lift=max(0,c.lift);
  }
  if((c.mode==="Landing"||c.mode==="Docking") && abs(p.y-max(bottom,c.home.y))<.18) {
    c.mode="Moored";c.wait=t+29+Math.random()*32;
  }
  if(c.mode==="Moored") {p.x=c.home.x;p.z=c.home.z;}
  const roll=c.damage?.065*sin(t*2.7)*c.damage:0;
  g.rotation.z=mix(g.rotation.z,c.turn*(c.manual&&!air?.24:.095)+roll,1-Math.exp(-dt*2));
  g.rotation.x=mix(g.rotation.x,c.manual&&!air?max(-.4,min(.4,Math.atan2(c.lift,max(2,abs(c.speed)))*.75)):c.lift*.015,1-Math.exp(-dt*2));
  c.wheel.rotation.y=c.turn*2.8;
  c.phase=(c.phase||0)+dt*(2+abs(c.speed)+abs(c.lift));
  c.pistons.forEach((m,i)=>m.position.y=1.56+.245*sin(c.phase+i*PI*.5));
  c.props.forEach((m,i)=>m.rotation.y+=dt*(i%2?-1:1)*(abs(c.speed)*2.1+abs(c.lift)+.72));
  c.lamp.intensity=c.damage?3+2*sin(9*t):5;
  c.lamp.color.set(c.damage?0xff5322:0xffda99);
  c.staff.forEach((o,i)=>{
    const man=o.body;
    if(man.userData.fighting>t||man.userData.defeated)return;
    const duty=i===0&&!c.manual;
    const goal=duty?-.68:o.x;
    const landing=["Landing","Docking","Emergency","Repairs"].includes(c.mode);
    const dest=duty?-5.04:i===2 && landing?2:o.z+(i===3?.64*sin(t*.7):0);
    const walking=abs(man.position.z-dest)>.17 || abs(man.position.x-goal)>.15;
    man.position.y=.018+(walking?.046*abs(sin(t*6)):.006*sin(t*2+i));
    if(walking && !o.march) o.march=characterMaterial(animatedMaterial("Wayfarer"));
    man.material=walking?o.march:restingCloth(o.region);
    man.position.x=mix(man.position.x,goal,1-Math.exp(-dt*3));
    man.position.z=mix(man.position.z,dest,1-Math.exp(-dt*3));
    man.rotation.y=mix(man.rotation.y,walking&&abs(man.position.z-dest)>.2?(dest>man.position.z?PI:0):duty?0:(o.x>0?1:-1)*1.38+.23*sin(t*.82+i),1-Math.exp(-dt*4));
    man.rotation.x=.025*sin(t*2+i)+(i===3?.17:.03)+(c.damage?.16:0);
  });
  if(air) {
    const sag=c.mode==="Repairs"?.55:1-c.damage*.065;
    c.skin.scale.y=mix(c.skin.scale.y,sag,1-Math.exp(-dt*.95));
    c.skin.position.y=4.2*(1-c.skin.scale.y);
    if(c.damage&&c.mode==="Emergency"&&c.clock<t) {
      const f=g.localToWorld(travelPoint.set(4.24,8.48,1));
      strokeEffects.burst(f.x,f.y,f.z,0xdedacc,7,true);
      c.clock=t+.16;
    }
  } else {
    g.updateMatrixWorld(true);
    if((passageDeck?.c===c)||(!passageDeck&&hypot(p.x-x,p.z-z)<35))pressureFrame.value.copy(g.matrixWorld).invert();
    if(abs(c.speed)>.7 && c.clock<t && hypot(x-p.x,z-p.z)<45) {
      const f=g.localToWorld(travelPoint.set(0,1,10.3));
      strokeEffects.burst(f.x,f.y,f.z,0xace1da,4,true);
      c.clock=t+.27;
    }
  }
}


// Shoals follow world-space reef paths, independent of the observation windows.
const soundFish = [];
for(let i=0;i<34;i++) {
  const fish=creature("Reef fish");
  fish.scale.multiplyScalar(.72+hash(37,i)*.82);
  soundFish.push(fish);
  scene.add(fish);
}
function soundChannel(dt) {
  const c=submarine,g=c.g;
  const near=hypot(x+56,z+20)<48 && y<1.6;
  soundFish.forEach((f,i)=>{
    f.visible=near;
    if(!near)return;
    const k=i%3, a=t*(.22+.031*k)+i*.17;
    const u=-46-10*k+6*sin(a)+hash(91,i)*2.8;
    const v=-21+5.8*cos(a)+hash(5,i)*2.4;
    const h=-1.42-hash(i,4)*2.84+.3*sin(3*a);
    const q=relativePoint(g,u,h,v);
    const side=abs(q.x)<3 && abs(q.z)<11 && abs(q.y)<4;
    if(side) {
      q.x=Math.sign(q.x||1)*3;
      g.localToWorld(q);
      f.position.copy(q);
    } else f.position.set(u,h,v);
    f.visible=f.position.y>ground(f.position.x,f.position.z)+.38;
    f.rotation.y=a+PI/2;
    const swim_=f.material.userData.swim;if(swim_)swim_.phase.value=t*8+i;
  });
  const p=g.position;
  if (passageDeck?.c===c && p.y< -2 && t>(c.ping||0)) {
    c.ping=t+9;
    foley.play("creak",{gain:.35,rate:.6});
  }
  for(const ship of liners) {
    const d=ship.g.position.distanceTo(cam.position);
    if(d<32 && ship.mode!=="Moored" && t>(ship.pulse||0)) {
      ship.pulse=t+.26;
      foley.play("chuff",{at:ship.g.position,gain:.10,rate:.62+abs(ship.speed)*.01});
    }
  }
}
function outsideHull(u,v) {
  if(wrecks.wall(u,v))return true;
  for(const c of liners) {
    const q=relativePoint(c.g,u,y,v);
    const width=c.air?2.28:3.01,length=c.air?7.25:8.55;
    const inShell=p=>p.y> -1.75&&p.y<(c.air?2.8:3.58)&&
      abs(p.x)<width&&abs(p.z)<length&&
      (c.air||(p.x/width)**2+(max(0,abs(p.z)-6)/2.65)**2<1);
    if(inShell(q)&&!inShell(relativePoint(c.g)))return true;
  }
  for(const s of flotilla) if(s.hp>0) {
    const q=relativePoint(s.g,u,y,v);
    if(q.y>=1.02 && q.y<2 && (hypot(q.x,q.z)<.29 ||
      (abs(q.x)<1.02 && abs(q.z-2.66)<.85)))return true;
  }
  return false;
}


function landSkiff(oy) {
  if(y>1.3 || oy<-.3 || y>oy || mounted || sailing || heldProp || carried || wyrm.riding)return false;
  function lands(g) {
    if(abs(g.position.x-x)>2.6 || abs(g.position.z-z)>2.6)return false;
    const q=relativePoint(g);
    if(hypot(q.x,q.z/2.1)>.91 || q.y>.47 || q.y<.03)return false;
    touchdown(y);
    standInSkiff(g, max(-0.6, min(0.6, q.x)), max(-1.5, min(1.5, q.z)));
    return true;
  }
  if(lands(vessel))return true;
  return visitors.some(n=>!n.air && n.ready && n.group.visible && lands(n.group));
}
