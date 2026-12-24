// Snowcrest. The rack railway and suspended gondola share the same two stops.
const alps=(()=>{
  let group,ride,kit,deck,air=false,flip=0,spin=0,lean=0,clock=0;
  let trail,tail,index=0;
  function cutSnow(){
    if(air||qualityIndex===0){tail=null;return;}
    if(!trail){
      trail=new T.InstancedMesh(new T.PlaneGeometry(1,1),
        new T.MeshBasicMaterial({color:0x7696ae,transparent:true,opacity:.32,depthWrite:false}),360);
      trail.frustumCulled=false;trail.count=0;scene.add(trail);
    }
    if(!tail){tail={x,z};return;}
    const length=hypot(x-tail.x,z-tail.z);
    if(length<.31)return;
    const a=Math.atan2(x-tail.x,z-tail.z),object=new T.Object3D();
    if(length<2)for(const d of kit==="Skis"?[-.18,.18]:[0]){
      const u=(x+tail.x)*.5+d*cos(a),v=(z+tail.z)*.5-d*sin(a);
      const rise=ground(x,z)-ground(tail.x,tail.z);
      object.position.set(u,ground(u,v)+.031,v);
      object.rotation.set(-PI/2-Math.atan2(rise,length),a,0,"YXZ");
      object.scale.set(d?.075:.28,hypot(length,rise)+.04,1);object.updateMatrix();
      trail.setMatrixAt(index,object.matrix);index=(index+1)%360;trail.count=min(360,trail.count+1);
      trail.instanceMatrix.needsUpdate=true;
    }
    tail={x,z};
  }
  const cars=[],guests=[],supports=[],red=0xb33931,iron=0x284152,oak=0x6a3923,gold=0xfcc261;
  const sx=d=>231+4*sin(d*PI/64),sz=d=>-208-d;
  const track=d=>ground(sx(d),sz(d))+.23;
  const snow=(u,v)=>ground(u,v)>=30||snowfall.value>.64&&ground(u,v)>1.8;
  // Cambered boards with shaped edges, turned-up tips and real bindings.
  function blades(board){
    const k=new craft.Kit(),L=board?1.56:1.74,tone=[0xc4472e,0x2a78a6,0x3a8a5c,0xd8a02c][floor(Math.random()*4)];
    for(const s of board?[0]:[-1,1]){
      const at=(u,v,h)=>{const q=2*v-1,tip=max(0,abs(q)-(board?.74:q>0?.80:.93))/(board?.26:q>0?.20:.07),w=(board?.128+.020*q*q:.034+.010*q*q)*Math.sqrt(max(0,1-tip**2.4)),lift=(board?.11:q>0?.15:.03)*tip*tip+(1-tip)*.010*(1-q*q);return [s*.145+(u-.5)*2*w,h+lift,(v-.5)*L];};
      k.grid((u,v)=>at(u,v,.026),6,56,craft.PAINT,(u,v)=>v>.44&&v<.56?0x23262b:abs(v-.5+(board?.10*sin(u*6):0))<.13?0xf2ead2:sin(v*70)>.93?0xf2ead2:tone).grid((u,v)=>at(u,v,.010),6,56,craft.METAL,0x8d949a,{flip:true});
      for(const e of [0,1])k.grid((u,v)=>at(e,v,.010+.016*u),1,56,craft.METAL,0xb9c0c6,{flip:e===0});
      if(board)for(const z_ of [-.27,.27]){k.box(0,.045,z_,.20,.025,.13,craft.METAL,0x2b2f35);k.box(0,.10,z_-.055,.18,.12,.02,craft.PAINT,0x2b2f35);}
      else{k.box(s*.145,.048,.10,.062,.034,.09,craft.METAL,0x30343a);k.box(s*.145,.058,-.17,.066,.055,.10,craft.METAL,0x30343a);}
    }
    return k.mesh();
  }
  function car(train,reverse=false){
    const g=new T.Group(),tone=train?0x175956:red;
    box(0,0,0,2.52,.24,3.2,iron);
    box(0,.24,0,2.43,.57,3.11,tone);
    box(0,2.21,0,2.6,.18,3.21,tone);
    for(const s of [-1,1]){
      for(const j of [-1,1]){
        box(1.13*s,.79,1.44*j,.15,1.45,.17,iron);
        round(.76*s,.56,j*1.57,.14,.14,.08,gold);
        if(train)round(s*.87,-.08,j,.14,.27,.27,iron);
      }
      box(1.16*s,.82,0,.1,.07,3.1,gold);
      box(s*.9,.27,0,.42,.46,2.45,oak);
      if(!train)ring(s*.88,2.38,0,.059,1.34,.067,iron,8,1,-s*.88);
    }
    if(!train)box(0,3.65,0,.32,.16,.77,iron);
    g.add(mesh());
    if(train){
    const passenger=villager(train?2:3);
    passenger.material=restingCloth(1);passenger.position.set(-.76,.24,.21);passenger.rotation.y=-1.52;
    g.add(passenger);}
    group.add(g);cars.push({g,train,reverse,d:0});
  }
  function cable(d){
    const j=min(3,floor(d/32)),f=d/32-j;
    const h=k=>ground(190,sz(32*k))+(k===0||k===4?4.12:10);
    return mix(h(j),h(j+1),f)-3*f*(1-f);
  }
  function init(){
    group=new T.Group();scene.add(group);
    for(let i=0;i<128;i++){
      const u=sx(i),v=sz(i),h=track(i),dx=sx(i+1)-u,dh=track(i+1)-h;
      box(u,h-.14,v,2.74,.11,.26,oak);
      for(const side of [-.88,0,.88])
        ring(u+side,h,v,side?.068:.092,dh,.068,side?iron:oak,7,1,dx,-1);
      for(let j=0;j<4;j++)box(u+j*.25*dx,h+j*.25*dh,v-j*.25,.26,.084,.093,iron);
      for(const lane of [190,193.5])ring(lane,cable(i),v,.046,cable(i+1)-cable(i),.046,iron,6,1,0,-1);
      if(i%8===0)for(const s of [-1,1]){
        const a=208+s*12+sin(i/14)*2,b=ground(a,v);
        ring(a,b,v,.046,1.85,.046,iron);
        box(a+.32,b+1.4,v,.66,.42,.04,s>0?red:0x296cba);
      }
    }
    for(let j=0;j<=4;j++){
      const d=j*32,v=sz(d),h=ground(187,v);
      box(187,h,v,.46,cable(d)-h,.49,iron);
      box(190.25,cable(d),v,7.15,.22,.33,iron);
      supports.push([187,v]);
    }
    for(const d of [0,128])for(const u of [190,231]){
      const v=sz(d),h=ground(u,v),s=u===190?-1:1;
      box(u,h+.015,v,5,.18,3.94,oak);
      for(const j of [-1,1]){
        box(u+2.35*s,h,v+j*1.79,.23,3.24,.23,oak);
        supports.push([u+2.35*s,v+j*1.79]);
        round(u+2*s,h+2.44,v+j*1.79,.14,.26,.14,gold);
      }
      box(u+s*2.7,h+3.16,v,2.4,.22,4.21,red);
      box(u+s*2.7,h+3.38,v,2.46,.12,4.26,0xf2f9ff);
    }
    group.add(mesh());car(false);car(true);car(false,true);
    for(let i=0;i<9;i++){
      const g=new T.Group(),person=villager(1+i%4),board=i%2;
      person.material=restingCloth(1);
      // Flex the knees and hinge the torso without displacing either boot.
      person.geometry=person.geometry.clone();
      const p=person.geometry.attributes.position;
      for(let j=0;j<p.count;j++){
        const h=p.getY(j);
        const knee=max(0,1-abs(h-.38)/.32);
        p.setY(j,h-.11*min(1,max(0,(h-.13)/.56)));
        p.setZ(j,p.getZ(j)+.14*knee-.085*min(1,h/.68));
      }
      person.geometry.computeVertexNormals();
      const jacket=[0xe6522d,0x2868b4,0x2d836e,0x7f3752][i%4];
      ring(0,.63,0,.29,.7,.266,jacket,12,.84);
      for(const h of [.72,1.18])ring(0,h,0,.293,.059,.287,gold,12,.85);
      round(0,1.74,0,.211,.157,.21,jacket,12);
      round(0,1.9,0,.072,.077,.072,0xffddb5);
      const coat=mesh();coat.position.set(0,-.11,-.085);person.add(coat);
      // Poles stay in hand when the detailed figure replaces the simple jacket.
      if(!board){
        person.userData.poles=[-1,1].map(s=>{const k=new craft.Kit();k.tube([[0,.10,0],[0,-1.02,0]],.0085,craft.METAL,0xaeb6bd,{n:8});k.tube([[0,.10,0],[0,-.06,0]],.017,craft.PAINT,0x22262b,{n:10});k.ringAt(0,-.94,0,.045,.006,craft.METAL,0x2b2f33,{seg:16});const m=k.mesh();m.userData.costume=false;m.userData.side=s;person.add(m);return m;});
      }
      person.userData.pose="ski";person.userData.job="Skier";
      person.position.y=.12;person.rotation.y=board?1.39:0;
      g.add(person,blades(board));group.add(g);
      guests.push({g,person,board,i});
    }
  }
  function frame(dt){
    if(kit&&(inside||glide||falling||mounted||swim||passageDeck||balloonRide||tool||pickEquipped))stop();
    if(!ride&&hypot(x-208,z+272)>232){if(group)group.visible=false;return;}
    if(!group)init();
    group.visible=true;clock+=dt;
    for(const c of cars){
      const phase=(clock+(c.train?3:0))%60,up=phase<30;
      const f=min(1,max(0,(phase%30-6)/24));
      const d=c.d=128*(up!==c.reverse?smooth(f):1-smooth(f));
      const u=c.train?sx(d):c.reverse?193.5:190,v=sz(d);
      c.stopped=phase%30<6;
      c.speed=dt>0&&dt<.2?max(-8,min(8,(v-c.g.position.z)/dt)):0;
      c.g.position.set(u,c.train?track(d)+.21:cable(d)-3.72,v);
      c.g.rotation.set(c.train?Math.atan2(track(d+1)-track(d-1),2):0,
        c.train?-Math.atan2(sx(d+1)-sx(d-1),2):0,c.train?0:.026*sin(clock*1.8),"YXZ");
    }
    // Three staggered parties share two cabins, one uphill departure every 30 s.
    for(const guest of guests){
      const {g,person,i,board}=guest;
      if(person.userData.defeated){
        // Boots leave the bindings; the skis run on down the hill alone.
        guest.downAt??=t;const skis=g.children[1],age=t-guest.downAt;
        if(age<.05){guest.loose={x:g.position.x,z:g.position.z,vx:guest.vx||0,vz:guest.vz||0};}
        const l=guest.loose;if(l&&dt){const gx=ground(l.x+.5,l.z)-ground(l.x-.5,l.z),gz=ground(l.x,l.z+.5)-ground(l.x,l.z-.5);l.vx=(l.vx-gx*7*dt)*Math.exp(-dt*.35);l.vz=(l.vz-gz*7*dt)*Math.exp(-dt*.35);l.x+=l.vx*dt;l.z+=l.vz*dt;g.position.set(l.x,ground(l.x,l.z)+.04,l.z);if(hypot(l.vx,l.vz)>.3)g.rotation.set(Math.atan(gz)*.8,Math.atan2(l.vx,l.vz),0,"YXZ");skis.visible=age<40;}
        if(age>95){Object.assign(person.userData,{defeated:false,health:undefined});guest.downAt=guest.loose=undefined;person.visible=true;}
        continue;
      }
      const team=floor(i/3),lane=i%3,cycle=clock+team*30;
      const phase=cycle%90,car=cars.find(c=>!c.train&&c.d>=0&&c.reverse===!!((floor(cycle/90)*3-team)&1));
      const seat=lane*.78-.78,start=199+lane*5;
      const end=201+lane*5,waiting=195+lane*.65;
      let u,v,h,angle=0,tilt=0,turn=0,carve=0,tuck=.35;
      const seatAt=()=>car.g.localToWorld(new Vec(-.47,.28,seat));
      const seated=phase>=4&&phase<31;
      const run=q=>{const f=min(1,max(0,(q-36)/(26+i*.32))),e=f<.12?f*f/.24:f-.06,k=e/.94,a=17*f+i*2,w=3.3+1.1*sin(f*9+i);return [mix(start,end,k)+w*sin(a)*sin(PI*f),mix(-335,-211,k)];};
      if(phase<4||phase<36&&phase>=31){
        const top=phase>=31,p=seatAt(),f=smooth(top?(phase-31)/5:1-phase/4);
        u=mix(p.x,top?start:waiting,f);v=mix(p.z,top?-335:-209-lane*.52,f);
        h=mix(p.y,ground(u,v)+.08,f);angle=top?-PI/2:PI/2;
      }else if(seated){
        const p=seatAt();u=p.x;v=p.z;h=p.y;angle=-PI/2;
      }else if(phase<62+i*.32){
        // Edge to edge: the skis point where the skier travels and the body leans inside the arc.
        const [a0,b0]=run(phase-.14),[a1,b1]=run(phase+.14),[a2,b2]=run(phase);
        const swerve=!passageDeck&&hypot(x-a2,z-b2)<3.2&&abs(y-ground(a2,b2))<2?1:0;guest.dodge=mix(guest.dodge||0,swerve*(a2>=x?1.7:-1.7),1-Math.exp(-dt*3));
        u=a2+guest.dodge;v=b2;h=ground(u,v)+.05;
        const du=(a1-a0)/.28,dv=(b1-b0)/.28,sp=hypot(du,dv),[am,bm]=run(phase-.35),[an,bn]=run(phase+.35);
        angle=Math.atan2(du,dv);const bend=Math.atan2(sin(Math.atan2(an-a2,bn-b2)-Math.atan2(a2-am,b2-bm)),cos(Math.atan2(an-a2,bn-b2)-Math.atan2(a2-am,b2-bm)))/.35;
        carve=max(-1,min(1,bend*sp*.24));guest.carve=mix(guest.carve||0,carve,1-Math.exp(-dt*7));carve=guest.carve;turn=-carve*.52;guest.vx=du;guest.vz=dv;
        const e=.7;tilt=Math.atan((ground(u-sin(angle)*e,v-cos(angle)*e)-ground(u+sin(angle)*e,v+cos(angle)*e))/(2*e));
        tuck=.45+.35*abs(cos(phase*2.6+i))-.3*abs(carve);
        if(abs(carve)>.25&&sp>3&&hypot(x-u,z-v)<34&&Math.random()<dt*26)impacts.puff(new Vec(u-Math.sign(carve)*cos(angle)*.3,h+.06,v+Math.sign(carve)*sin(angle)*.3),new Vec(-Math.sign(carve)*cos(angle)-.4*sin(angle),.75,Math.sign(carve)*sin(angle)-.4*cos(angle)),1,0xf4f9ff,.5+.5*abs(carve),1.7);
        if(sp>4&&hypot(x-u,z-v)<16&&(guest.hiss||0)<t){guest.hiss=t+.35;foley.play("snow",{at:g.position,gain:.35+.4*abs(carve),rate:.8+.3*abs(carve)});}
      }else{
        const f=smooth(min(1,(phase-62-i*.32)/12));
        u=mix(end,waiting,f);v=mix(-211,-209-lane*.52,f);h=ground(u,v)+.08;angle=PI/2;tuck=.15;
      }
      g.position.set(u,h,v);g.rotation.set(tilt,angle,turn,"YXZ");
      person.rotation.x=0;person.rotation.y=(board&&!seated?1.39:0)+PI;
      person.position.y=.10;person.userData.carve=carve;person.userData.tuck=seated?.9:tuck;person.userData.seated=seated;
      g.children[1].visible=!seated;
      const rig=figures.live.get(person);if(person.userData.poles)for(const m of person.userData.poles){m.visible=!!rig;if(!rig)continue;const p=person.worldToLocal(rig.root.localToWorld(rig.at(figures.ix[m.userData.side<0?"handR":"handL"],new Vec())));m.position.copy(p);m.rotation.set(seated?0:-.75-.35*tuck,0,m.userData.side*.10);}
    }
  }
  function catchLift(oy){
    if(!group?.visible||ride||y>oy)return false;
    for(const c of cars){
      if(c.train)continue;
      const p=c.g.worldToLocal(new Vec(x,y,z));
      if(abs(p.x)<1.32&&abs(p.z)<1.63&&p.y<=2.4&&p.y+oy-y>=2.31){
        touchdown(y+2.4-p.y);ride=c;c.top=true;return true;
      }
    }
    return false;
  }
  function stop(){
    kit=null;tail=null;air=false;spin=flip=lean=0;deck?.removeFromParent();
    if(deck)deck.geometry.dispose();deck=null;
  }
  function wear(kind){
    if(ride||inside||mounted||glide||falling||swim||passageDeck||balloonRide||climb||sailing||carried||heldProp||shelter||railway.aboard||helm.active||abs(y-ground(x,z))>.55||!snow(x,z)){
      receipt="Stand on high snow to fit winter gear";drawPack();return;
    }
    const remove=kit===kind;stop();closePack();
    if(remove)return;
    kit=kind;tool=0;pickEquipped=false;
    deck=blades(kind==="Snowboard");scene.add(deck);
    say(kind+" · W Push · S Brake · A/D Carve · Space Jump");
  }
  function nearest(){
    if(!group?.visible)return;
    return cars.find(c=>c.stopped&&c.g.position.distanceTo(new Vec(x,y,z))<4.2);
  }
  function key(k){
    if(ride){
      if(!ride.train&&k==="Space"){
        const c=ride;c.top=false;ride=null;
        const sign=sin(yaw)>0?-1:1;
        x=c.g.position.x+sign*1.52;
        freeDrop(0,4.7);driftX=sign*2.7;driftZ=c.speed||0;return true;
      }
      if(k==="KeyE"){
        if(!ride.stopped)return say("Wait for the platform"),true;
        x=ride.train?228:196;z=sz(ride.d);y=ground(x,z);
        yaw=ride.d>64?PI:0;ride.top=false;ride=null;vy=0;return true;
      }
      return !["KeyV","Escape","KeyJ"].includes(k);
    }
    if(k==="KeyE"&&nearest()&&!mounted&&!glide&&!falling&&!heldProp&&!carried){
      stop();ride=nearest();travelX=travelZ=vy=0;tool=0;pickEquipped=false;return true;
    }
    if(!kit)return false;
    if(k==="Space"&&air)return true;
    if(k==="Space"&&!air&&abs(y-ground(x,z))<.32){
      air=true;vy=6.9;return true;
    }
    if(k==="KeyG"||k==="KeyE"||k.startsWith("Digit"))stop();
    return false;
  }
  function transport(){
    if(!ride)return false;
    const p=ride.g.localToWorld(new Vec(.21,ride.top?2.4:.24,0));
    x=p.x;y=p.y;z=p.z;return true;
  }
  function velocity(dt,f,s){
    if(!kit)return false;
    if(!snow(x,z)||mounted||swim||sailing||glide||falling||climb||shelter||heldProp||carried||tool||pickEquipped){
      stop();return false;
    }
    if(air){
      flip+=f*dt*tau;spin+=s*dt*tau;return true;
    }
    const gx=ground(x+.5,z)-ground(x-.5,z),gz=ground(x,z+.5)-ground(x,z-.5);
    const gravity=12/(1+gx*gx+gz*gz);
    const speed=hypot(travelX,travelZ);
    yaw-=s*dt*(kit==="Skis"?1.43:1.75);
    const a=sin(yaw),b=cos(yaw),push=max(0,f)*max(0,4-speed*.44);
    travelX-=(gx*gravity+a*push)*dt;travelZ-=(gz*gravity+b*push)*dt;
    const edge=(travelX*b-travelZ*a)*(1-Math.exp(-dt*(kit==="Skis"?6:4)));
    const drag=Math.exp(-dt*(.045+speed*.01+(f<0?4.4:0)));
    travelX=(travelX-b*edge)*drag;travelZ=(travelZ+a*edge)*drag;
    lean=mix(lean,s*.39,1-Math.exp(-dt*7));
    return true;
  }
  function land(){
    if(!air)return;
    const trick=max(abs(flip),abs(spin))>PI;
    if(cos(flip)<.48){
      travelX*=.15;travelZ*=.15;landingDip=.33;say("Hard landing");
    }else if(trick)say("Landed · "+Math.round(abs(flip)/tau)+" flips · "+Math.round(abs(spin)/tau)+" spins");
    air=false;spin=flip=0;
  }
  function pose(dt){
    if(!kit)return;
    cutSnow();
    const angle=yaw+spin,board=kit==="Snowboard";
    const slope=air?0:Math.atan(ground(x-.5*sin(yaw),z-.5*cos(yaw))-ground(x+.5*sin(yaw),z+.5*cos(yaw)));
    const rotation=new T.Euler(slope+flip,angle,lean,"YXZ");
    deck.quaternion.setFromEuler(rotation);
    const pivot=new Vec(x,y+.93,z);
    deck.position.copy(pivot).add(new Vec(0,-.88,0).applyQuaternion(deck.quaternion));
    deck.visible=hero.visible;
    hero.position.copy(deck.position).add(new Vec(0,.09,0).applyQuaternion(deck.quaternion));
    hero.quaternion.copy(deck.quaternion);
    if(board)hero.rotateY(PI/2);
    hero.children[0].rotation.x=-.26-landingDip;
    for(const i of [0,2]){
      limbs[i].rotation.x=-.32;limbs[i].children[0].rotation.x=.64;
      limbs[i+1].rotation.z=(i-1)*(board?1.12:.45);
    }
    if(dt>0&&!air&&hypot(travelX,travelZ)>3&&(abs(lean)>.09||keys.KeyS)&&Math.random()<dt*30)
      strokeEffects.burst(x-sin(yaw+PI)*.5,y+.09,z-cos(yaw+PI)*.5,0xe2f3ff,5,true);
  }
  function hud(){
    if(ride)hint.textContent=(ride.train?"Rack railway":"Gondola · Space Jump")+(ride.stopped?" · E Step off":" · In transit");
    else if(nearest())hint.textContent=nearest().train?"E · Ride rack railway":"E · Ride gondola";
    else if(kit)hint.textContent=kit+" · "+Math.round(hypot(travelX,travelZ)*3.6)+" km/h · "+(air?"W/S Flip · A/D Spin":"S Brake · A/D Carve · Space Jump");
    else if(abs(x-208)<39&&abs(z+208)<14)hint.textContent="Snowcrest · Lift 190 E · Rail 231 E · I Winter gear";
  }
  function wall(u,v){
    return group?.visible&&supports.some(([a,b])=>hypot(a-u,b-v)<.51);
  }
  return {catchLift,guests,cars,frame,key,transport,velocity,pose,wear,hud,wall,land,stop,get kit(){return kit;},get air(){return air;},get ride(){return ride;}};
})();
