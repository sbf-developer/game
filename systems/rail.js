// The Crown & Skeld line. World X is chainage. Both trains reverse at their termini.
const railway = (() => {
  const stops=[46,196,362], names=["Crown Central","Skeld Vale","Eastmere"],
    iron=0x203337, gold=0xe7b566, stone=0xe2c69a, brick=0x944c39, oak=0x69402c,
    ivory=0xffebbe, green=0x12504a, wine=0x792333, base=10, deck=11.4, roofY=14.25,
    stations=[], trains=[], rails=[], sides=[-1,1];
  const people=[];
  let ride=null, recovery=0;
  function flush(parent) { const m=mesh(); parent.add(m);return m; }
  function sign(g,label,u,h,v,side) {
    const canvas=document.createElement("canvas");
    canvas.width=768;canvas.height=112;
    const c=canvas.getContext("2d");
    c.fillStyle="#113539";c.fillRect(0,0,768,112);
    c.strokeStyle=c.fillStyle="#ffe2a5";c.lineWidth=5;c.strokeRect(6,6,756,100);
    c.font="bold 65px Georgia";c.textAlign="center";c.fillText(label,384,78);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    const m=new T.Mesh(new T.PlaneGeometry(5.5,.8),new T.MeshBasicMaterial({map}));
    m.position.set(u,h,v);m.rotation.y=side<0?PI:0;g.add(m);
  }
  const roofs=[],panes=new Map();
  const glazing=new T.MeshStandardMaterial({color:0x9fd2de,metalness:.18,roughness:.13,transparent:true,opacity:.32,depthWrite:false,side:T.DoubleSide});
  function vault(u,v){
    const i=stops.findIndex(a=>abs(a-u)<24);
    if(i<0||abs(v-16)>=10)return -Infinity;
    const j=min(19,floor(Math.acos((v-16)/10)*20/PI));
    const a=PI*j/20,b=PI*(j+1)/20;
    const k=j*8+floor((u-stops[i]+24)/6);
    if(roofs[i].userData.broken.has(k))return -Infinity;
    const f=((v-16)/10-cos(a))/(cos(b)-cos(a));
    return 17.2+5.6*mix(sin(a),sin(b),f);
  }
  function strikeGlass(ray,range,shot){
    if(!stops.some(a=>abs(ray.origin.x-a)<24+range&&abs(ray.origin.z-16)<10+range))return false;
    for(const roof of roofs)roof.updateWorldMatrix(true,false);
    const hit=new T.Raycaster(ray.origin,ray.direction,0,range).intersectObjects(roofs,false)[0];
    if(!hit)return false;
    const m=hit.object,k=floor(hit.faceIndex/2),p=m.geometry.attributes.position;
    const key=m.id+":"+k,n=(panes.get(key)||0)+(shot?2:1);
    panes.set(key,n);
    if(n>=2){
      m.userData.broken.add(k);
      p.array.fill(0,k*18,k*18+18);p.needsUpdate=true;
      strokeEffects.burst(...hit.point.toArray(),0xaeeeff,24,true);
      soundscape?.event(3200,470,.44,.2,0,.1,true);
    }else soundscape?.event(1380,640,.14,.12);
    return true;
  }
  function station(i) {
    const g=new T.Group();g.position.set(stops[i],base,16);
    for(const s of sides) {
      box(0,-.24,s*8,50,1.56,6,brick);
      box(0,1.32,s*8,50,.08,6,stone);
      box(0,1.4,s*5.25,50,.015,.15,ivory);
      for(let j=-24;j<=24;j+=2){
        box(j,1.4,s*8,.025,.009,5.98,0xb49b77);
        box(j,.18,s*5,.26,1.16,.19,stone);
      }
      for(let j=0;j<7;j++)box(0,-.2,s*(11.2+j*.4),50,1.4-j*.2,.41,stone);
      for(let u=-24;u<=24;u+=6) {
        box(u,1.4,10*s,1,1.1,1,brick);
        box(u,2.4,s*10,1.18,.19,1.18,stone);
        ring(u,2.59,s*10,.27,4.5,.22,green,10);
        for(const h of [2.7,6.6,7])ring(u,h,s*10,.33,.13,.33,gold,10);
        ring(u,6.2,s*10,.22,1.5,.1,iron,6,1,0,-s*2.7);
        ring(u,5.9,s*10,.18,1.2,.09,green,6,1,u===24?-2:2);
        ring(u,5.9,s*10,.18,1.2,.09,green,6,1,-2);
        box(u,5.1,s*7.3,.04,2.6,.04,iron);
        ring(u,5.25,s*7.3,.29,.15,.07,green,8);
        round(u,5.05,s*7.3,.24,.34,.24,ivory);
        if(u%12===0) {
          box(u,1.4,s*9,2.8,.46,.58,oak);
          box(u,1.86,s*9.24,2.8,.51,.1,oak);
          box(u+1.86,1.4,s*9,.7,.53,.42,brick);
        }
      }
      box(0,7,s*10,49,.36,.48,green);
      box(0,7.36,s*10,49,.09,.55,gold);
      sign(g,names[i].toUpperCase(),0,6.4,s*10.4,s);
      sign(g,names[i].toUpperCase(),0,4.35,s*9,-s);
    }
    // Radial ribs and separate panes leave a glazed barrel vault above both lines.
    const arc=(u,a,r)=>[u,7.2+r*sin(a)*.56,r*cos(a)];
    for(let j=0;j<20;j++){
      const a=j*PI/20,b=(j+1)*PI/20;
      for(let u=-24;u<=24;u+=6) {
        const A=arc(u,a,10), B=arc(u,b,10), C=arc(u,a,9.54), D=arc(u,b,9.54);
        tri(A,B,C,green);tri(B,D,C,green);
        ring(u,C[1],C[2],.085,D[1]-C[1],.085,gold,5,1,0,D[2]-C[2]);
      }
      const [,h,v]=arc(0,a,10);
      box(0,h,v,48,.12,.12,iron);
    }
    for(const u of [-24,24]){
      box(u,7,0,.4,.35,20,green);
      box(u,7.34,0,.46,.11,20,gold);
      round(u,9.25,0,.29,1.64,1.64,gold,20);
      round(u,9.25,0,.34,1.47,1.47,ivory,20);
      for(let j=0;j<12;j++)box(u,9.19+1.25*sin(j*PI/6),1.25*cos(j*PI/6),.68,.14,.12,iron);
      box(u,9.25,0,.8,1.04,.09,iron);box(u,9.25,.36,.81,.1,.8,iron);
    }
    flush(g);
    for(let j=0;j<20;j++){
      const a=j*PI/20,b=(j+1)*PI/20;
      for(let u=-24;u<24;u+=6){
        const A=arc(u,a,10),B=arc(u,b,10),C=arc(u+6,a,10),D=arc(u+6,b,10);
        tri(A,B,C,0xb3dfeb);tri(B,D,C,0xb3dfeb);
      }
    }
    const glass=mesh(glazing);glass.userData.broken=new Set();g.add(glass);roofs.push(glass);
    scene.add(g);stations.push(g);
  }
  for(let u=16;u<392;u+=24){
    const len=min(24,392-u);
    for(const s of sides) {
      const v=16+s*3;
      box(u+len/2,9.95,v,len,.1,3.8,0x645d56);
      for(let i=0;i<len;i++)box(u+i+.5,10.05,v, .28,.1,3.2,oak);
      for(const d of sides) box(u+len/2,10.15,v+d*1.16,len,.12,.1,0x818485);
    }
    rails.push(flush(scene));
  }
  stops.forEach((_,i)=>station(i));

  function person(g,u,v,role,dress=false,luggage=false) {
    const m=villager(dress?3:1);people.push(m);m.userData.job=role;
    m.rotation.set(0,v>0?0:PI,0,"YXZ");m.position.set(u,1.4,v);
    m.material=restingCloth(1);
    const coat=dress?wine:role==="Steward"?ivory:iron;
    ring(0,.71,0,.255,.61,.225,coat,10,.81);
    ring(0,.71,0,.26,.04,.26,gold,10,.81);
    if(dress) {
      ring(0,.08,0,.44,.74,.205,wine,14);
      ring(0,.12,0,.44,.038,.43,gold,14);
    }
    const tall=role==="Traveller"&&!dress;
    ring(0,1.69,0,.24,.035,.24,coat,14);
    ring(0,1.72,0,.16,tall?.27:.1,.17,coat,14);
    ring(0,1.74,0,.17,.035,.17,gold,14);
    ring(0,tall?1.99:1.82,0,.17,.01,0,coat,14);
    if(luggage){
      flush(m);
      box(.39,.34,0,.21,.39,.59,oak);
      for(const d of sides)box(.39,.33,.2*d,.23,.41,.035,gold);
      box(.39,.73,0,.035,.1,.16,iron);
    }
    flush(m);g.add(m);return m;
  }
  function train(s) {
    const g=new T.Group(), start=s===-1?0:2, paint=s===-1?green:wine;
    g.position.set(stops[start],base,16+s*3);scene.add(g);
    const c={g,s,speed:0,stop:start,next:1,wait:22,manual:false,wheels:[],steam:[],guests:[],beat:0};
    trains.push(c);
    // Continuous corridor over coupled gangways.
    box(0,1.19,0,40,.2,1.69,iron);
    for(const u of [-15,-5,5,15]){
      box(u,1.06,0,9.76,.34,3.54,paint);
      box(u,1.4,0,9.73,.014,3.44,oak);
      const cab=u===15, mid=cab?12:u, len=cab?4:9.83;
      box(mid,3.99,0,len,.26,3.81,iron);
      box(mid,3.94,0,len,.05,3.69,ivory);
      box(mid,1.417,0,len,.012,1.29,wine);
      for(const d of sides){
        const v=d*1.72;
        box(mid,3.78,v,len,.19,.16,paint);
        box(mid,3.76,v,len,.04,.18,gold);
        box(mid,1.25,v,len,.07,.17,gold);
        for(const e of sides){
          const a=mid+e*(len/4+.43), w=len/2-.86;
          box(a,1.4,v,w,.94,.13,paint);
          box(a,2.3,v,w,.06,.17,gold);
          box(a,1.53,v,w-.15,.09,.16,gold);
          for(let j=0;j<=(cab?1:3);j++)
            box(mid+e*(.86+j*w/(cab?1:3)),2.34,v,.115,1.44,.14,oak);
          box(mid+e*.86,1.4,v,.14,2.41,.17,oak);
          if(!cab){
            box(mid+e*4.85,1.4,d*1.28,.13,2.55,.93,oak);
            if(u===-5&&d===1){
              box(a,1.4,.85,w,.88,.29,oak);
              box(a,2.28,.85,w,.07,.43,gold);
              for(let j=-1;j<=1;j++)ring(a+j,2.35,.86,.085,.14,.095,ivory,9);
            }else for(const offset of [1.4,4.27]){
              box(mid+e*offset,1.42,d*1.24,.65,.44,.78,wine);
              box(mid+e*(offset+(offset<2?-.3:.3)),1.86,d*1.24,.12,.62,.78,paint);
            }
          }
        }
      }
      round(mid,3.88,0,.24,.16,.24,0xffcf77);
    }
    box(-19.89,1.4,0,.17,2.58,3.4,paint);
    box(13.94,1.4,0,.18,2.56,3.44,iron);
    box(13.77,1.56,-.88,.17,.56,.67,0xff7025);
    // Boiler and brass hoops along the locomotive axis.
    for(let i=0;i<30;i++){
      const a=i*tau/30,b=(i+1)*tau/30;
      const pt=(u,r,h)=>[u,2.51+r*cos(h),r*sin(h)];
      for(const [u,w,r,col] of [[14,5.75,1.08,paint],[14.5,.16,1.1,gold],[16.4,.16,1.1,gold],[18.3,.16,1.1,gold],[19.3,.49,1.1,iron]]){
        tri(pt(u,r,a),pt(u,r,b),pt(u+w,r,a),col);tri(pt(u+w,r,a),pt(u,r,b),pt(u+w,r,b),col);
      }
    }
    round(19.77,2.51,0,.15,1.1,1.1,iron,20);
    round(19.9,2.51,0,.15,.37,.37,gold);
    round(20,2.51,0,.11,.27,.27,ivory);
    ring(18.86,3.33,0,.32,1.16,.41,iron,16);
    ring(18.86,4.49,0,.41,.21,.53,gold,16);
    round(15.56,3.5,0,.55,.63,.55,gold);
    for(const d of sides)box(16.92,1.45,d*1.24,5.8,.29,.26,iron);
    flush(g);
    for(const u of [-18,-12,-8,-2,2,8,11,13,15,17,19]){
      const r=u>10?.71:.43;
      for(const d of sides){
        round(0,0,d*1.16,r,r,.14,iron,12);
        round(0,0,d*1.26,r*.8,r*.8,.08,wine,12);
        for(let i=0;i<10;i++){
          const a=tau*i/10;
          ring(0,0,d*1.34,.033,r*.82*sin(a),.033,gold,5,1,r*.82*cos(a));
        }
      }
      const m=flush(g);m.position.set(u,.27+r,0);c.wheels.push({m,r});
    }
    for(const d of sides)box(15,-.065,d*1.43,8.2,.13,.1,gold);
    c.rod=flush(g);
    round(0,0,0,.57,.53,.59,0xccc6bd);
    const puff=mesh();
    // Sliding vestibule doors. Only the platform side opens.
    for(const mid of [-15,-5,5,12]){
        const v=1.84*s;
        box(mid,1.4,v,1.68,.97,.08,paint);
        box(mid,2.37,v,1.68,.05,.09,gold);
        for(const e of sides)box(mid+.79*e,2.42,v,.1,1.37,.08,oak);
        box(mid,3.69,v,1.68,.1,.08,oak);
        box(mid-.55,2.1,v,.26,.055,.16,gold);
    }
    c.doors=flush(g);
    const fixed=c.doors.clone();fixed.scale.z=-1;g.add(fixed);
    for(let i=0;i<9;i++){const m=puff.clone();g.add(m);c.steam.push(m);}
    c.driver=person(g,13.2,1.03,"Driver");c.driver.rotation.y=-PI/2;
    c.stoker=person(g,12.58,-.97,"Fireman");c.stoker.rotation.y=-PI/2;
    box(0,-.04,-.5,.06,.08,1.2,oak);box(0,-.06,-1.13,.34,.06,.35,iron);
    c.shovel=flush(c.stoker);c.shovel.position.set(.22,.94,0);
    c.bar=person(g,-3,1.37,"Bartender");
    c.server=person(g,5,.72,"Steward");
    for(const u of [-17.8,-12.1,-7.85,2.2,7.9])person(g,u,u<-13||u>5?1.18:-1.18,"Traveller",u<0);
    for(const u of [-15,-5,5]){
      const m=person(g,u,s*.48,"Traveller",u===5,true);
      c.guests.push({m,u,walk:characterMaterial(animatedMaterial("Wayfarer"))});
    }
  }
  sides.forEach(train);

  const walkMat=characterMaterial(animatedMaterial("Wayfarer"));
  const waits=[];
  stations.forEach((g,i)=>{
    for(const c of trains)for(const {u} of c.guests){
      const m=person(g,u-1.6,c.s*7.4,"Traveller",i===1,true);
      waits.push({i,c,u,m});
    }
  });
  const pony=horse(0x9c5e37), courier=person(scene,0,0,"Courier");
  scene.add(pony);
  function delivery(){
    const a=t%44, leg=min(1,max(0,(a-3)/12),max(0,(41-a)/12));
    const seat=max(0,min(1,17-a)+min(1,a-27));
    const riding=(a>3&&a<15)||(a>29&&a<41);
    pony.position.set(26+38*leg,10,31);
    pony.rotation.y=a<22?PI/2:-PI/2;
    canter(pony,t*6,riding?.73:0);
    const walk=max(0,min(1,(a-17)/4,(27-a)/4));
    courier.position.set(pony.position.x-5*walk,10+seat*(1.15+.04*sin(t*6)),31-(1-seat)*1.3);
    courier.rotation.y=seat?pony.rotation.y+PI:a<22?PI/2:-PI/2;
    courier.material=seat?skyRiderMaterial:walk>0&&walk<1?walkMat:restingCloth(1);
    courier.visible=pony.visible=hypot(x-46,z-31)<100;
  }
  function passengers(c,dt) {
    // At a scheduled halt the arriving group clears the doors first.
    for(const guest of c.guests) {
      const w=waits.find(q=>q.i===c.stop&&q.c===c&&q.u===guest.u);
      const step=(m,u,v)=>{
        const dx=u-m.position.x,dz=v-m.position.z,l=hypot(dx,dz);
        const k=min(1,dt*1.65/max(.001,l));
        m.position.x+=dx*k;m.position.z+=dz*k;
        m.material=l>.06?guest.walk:restingCloth(1);
        m.rotation.y=l>.06?Math.atan2(-dx,-dz):c.s>0?0:PI;
        m.position.y=1.43+(l>.06?.038*abs(sin(t*6)):0);
      };
      if(c.wait>0 && !guest.changed){
        const m=guest.m;
        step(m,guest.u,c.s*(abs(m.position.x-guest.u)>.1?.47:4.7));
        if(abs(m.position.z)>4.55){
          stations[c.stop].add(m);m.position.z+=c.s*3;
          c.g.add(w.m);w.m.position.z-=c.s*3;
          guest.m=w.m;w.m=m;guest.changed=true;
        }
      } else {
        const m=guest.m;
        step(m,guest.u+(abs(m.position.z)<1?1.98:0),abs(m.position.x-guest.u)>.15&&abs(m.position.z)>3?c.s*3.35:c.s*.57);
        if(c.wait)step(w.m,guest.u-1.6,c.s*7.5);
      }
    }
  }
  function update(c,dt){
    const p=c.g.position;
    let dist=stops[c.next]-p.x;
    const auto=Math.sign(dist)*min(15,Math.sqrt(4*abs(dist)));
    if(c.wait>0){
      if(c.manual&&c.guests.every(q=>q.changed&&abs(q.m.position.z)<1)) c.wait=min(c.wait,1);
      c.wait=max(0,c.wait-dt);
      if(!c.wait&&hypot(x-p.x,z-p.z)<64)soundscape?.event(490,570,.043,.66);
    }
    c.doors.position.x=1.72*min(1,c.wait);
    const target=c.wait?0:c.manual?16*(+!!keys.KeyW-!!keys.KeyS):auto;
    const limit=dt*(keys.Space&&c.manual?6:abs(target)<abs(c.speed)?2.7:1.55);
    c.speed+=max(-limit,min(limit,(c.manual&&keys.Space?0:target)-c.speed));
    const old=p.x;
    p.x=max(stops[0],min(stops[2],p.x+c.speed*dt));
    if(!c.wait){
      if(c.manual&&abs(p.x-stops[c.stop])>1)c.stop=-1;
      const reached=stops.findIndex((u,i)=>i!==c.stop && ((old-u)*(p.x-u)<=0||abs(p.x-u)<.035));
      if(reached>=0&&old!==p.x&&(!c.manual||reached!==1||abs(c.speed)<2)){
        c.next=reached===1?(old<p.x?2:0):1;
        p.x=stops[reached];c.stop=reached;c.speed=0;c.wait=15;
        for(const a of c.guests)a.changed=false;
      } else if(p.x===46||p.x===362)c.speed=0;
    }
    passengers(c,dt);
    const distance=hypot(x-p.x,z-p.z);
    c.g.visible=distance<137;
    if(!c.g.visible)return;
    const phi=-p.x/.71;
    for(const {m,r} of c.wheels)m.rotation.z=-p.x/r;
    c.rod.position.set(.35*cos(phi),.98+.35*sin(phi),0);
    c.steam.forEach((m,i)=>{
      const q=(t*.57+i/9)%1;
      m.position.set(18.86-q*c.speed*1.48+q*sin(t),4.7+4.4*q,q*cos(i));
      m.scale.setScalar((.38+q*1.48)*(1-q**6));
    });
    const load=(1+sin(t*3.1))*.5;
    c.stoker.rotation.x=.06+load*.36;
    c.stoker.rotation.y=-PI/2+.63*(1-load);
    c.shovel.rotation.x=.44-.73*load;
    c.server.position.x=5+2.42*sin(t*.58);
    c.server.rotation.y=-PI/2*Math.sign(cos(t*.58));c.server.material=walkMat;
    c.beat+=abs(c.speed)*dt;
    if(c.beat>3.5){
      c.beat-=3.5;
      if(distance<56)soundscape?.event(125,52,.065*(1-distance/56),.15,0,0,true);
    }
    if(!ride&&!inside&&!ascend&&!mounted&&!passageDeck&&!balloonRide&&!glide&&!falling&&
      y<roofY-.1&&abs(z-p.z)<1.98&&abs(x-p.x)<20.28&&t>recovery){
      if(abs(c.speed)>7){
        energy=0;recovery=t+1.6;safeAfter=t+5;
        say("Struck by the express · Respawning beside the line");
      }else if(c.speed) say("Mind the locomotive");
      z=p.z+c.s*3.1;touchdown(surface(x,z));travelX=travelZ=0;
    }
  }
  function frame(dt) {
    if(recovery&&t>=recovery){energy=100;recovery=0;}
    delivery();
    for(const g of stations)g.visible=hypot(x-g.position.x,z-16)<145;
    rails.forEach((m,i)=>m.visible=hypot(x-28-i*24,z-16)<132);
    trains.forEach(c=>update(c,dt));
  }

  function surface(u,v){
    const cap=vault(u,v);if(y>=cap-.28&&Number.isFinite(cap))return cap;
    const d=abs(v-16);
    if(stops.some(a=>abs(a-u)<25)&&d>=5&&d<13.8)
      return deck-.2*max(0,1+floor((d-11)/.4));
    return u>=16&&u<=392&&d<5?10.16:ground(u,v);
  }
  function wall(u,v,h=y){
    if(h<roofY&&trains.some(c=>abs(c.g.position.x-u)<20.25&&abs(c.g.position.z-v)<2))return true;
    const d=abs(v-16);
    for(const a of stops){
      const l=abs(u-a);
      if(l>25)continue;
      if(h<11.08&&d>=5&&d<11.4)return true;
      if(h<17&&abs(d-10)<.68&&abs(l-6*Math.round(l/6))<.68)return true;
      if(h<12.36&&abs(d-9)<.6&&abs(l-12*Math.round(l/12))<1.6)return true;
    }
    return false;
  }
  function camera(u,h,v) {
    if(!ride||ride.top)return wall(u,v,h);
    return h>13.83||abs(v-ride.c.g.position.z)>1.52||u-ride.c.g.position.x>13.67||u-ride.c.g.position.x< -19.65;
  }
  function near(){
    if(mounted||sailing||helm.active||balloonRide||passageDeck||climb||wyrm.riding||heldProp||carried||glide||falling)return;
    return trains.find(c=>abs(x-c.g.position.x)<20&&abs(z-c.g.position.z)<4.4&&abs(y-deck)<2.1&&(c.wait>1||c.manual&&abs(c.speed)<.15));
  }
  const doors=[-15,-5,5,12];
  function place(){
    const {c,u,v,top,jump}=ride;
    x=c.g.position.x+u;z=c.g.position.z+v;y=(top?roofY:deck+.04)+jump;
  }
  function board(c,top){
    const l=x-c.g.position.x;
    ride={c,u:top?l:doors.reduce((a,b)=>abs(a-l)<abs(b-l)?a:b),v:top?z-c.g.position.z:0,top,jump:0};
    travelX=travelZ=0;swim=false;touchdown(top?roofY:deck);
    place();
  }
  function land(oy){
    const cap=vault(x,z);if(y<=cap&&oy>=cap-.15&&oy>=y){touchdown(cap);return true;}
    if(ride||mounted||wyrm.riding||oy<roofY-.03||y>roofY)return false;
    const c=trains.find(q=>abs(x-q.g.position.x)<20&&x-q.g.position.x<14&&abs(z-q.g.position.z)<1.9);
    if(c){board(c,true);return true;}
    return false;
  }
  function leave(){
    const {c,top}=ride;
    c.manual=false;ride=null;vy=0;
    if(top){freeDrop(0,vy);driftX=c.speed+sidePace*cos(yaw)-forwardPace*sin(yaw);driftZ=-forwardPace*cos(yaw)-sidePace*sin(yaw);return;}
    z=c.g.position.z+c.s*2.85;touchdown(surface(x,z));
  }
  function key(k){
    if(recovery)return false;
    if(!ride){
      if(k!=="KeyE"&&k!=="Space")return false;
      const c=near();if(!c)return false;
      if(k==="Space"){
        if(y<deck-.05||vy||abs(z-c.g.position.z)>3.15||x-c.g.position.x>13.6)return false;
        vy=10.9;return true;
      }
      board(c,false);return true;
    }
    const {c,u,top}=ride;
    if(k==="KeyV")cycleView();
    if(k==="Escape")pause();
    if(k==="KeyJ")toggleJournal();
    if(k==="KeyX"&&!top){
      if(abs(c.speed)>.15)say("Brake before stepping off");
      else {ride.u=doors.reduce((a,b)=>abs(a-u)<abs(b-u)?a:b);place();leave();}
    }else if(k==="KeyR"&&!c.manual){
      ride.top=!top;ride.v=0;ride.jump=vy=0;place();
    }else if(k==="Space"&&!c.manual&&!ride.jump)vy=top?6:3.1;
    else if(!top&&k==="KeyE"&&u>10){
      c.manual=!c.manual;
      if(c.manual)yaw=-PI/2;
      if(!c.manual){
        const ahead=stops.filter(a=>(a-c.g.position.x)*Math.sign(c.speed||1)>.05);
        if(!c.wait){c.next=stops.indexOf((c.speed<0?ahead.at(-1):ahead[0])??196);c.stop=-1;}
      }
      say(c.manual?"Driver · You have the regulator":"Driver · I’ll take it from here");
    }else if(!top&&abs(u+3)<2.4&&(k==="KeyT"||k==="KeyC")){
      const ok=crowns>=2;
      if(ok){crowns-=2;energy=min(100,energy+20);}
      dialogue.speak({body:c.bar,role:"Bartender",label:"Dining car",region:1,x,z},
        ok?(k==="KeyT"?"Your tea, freshly steeped.":"One fresh coffee. Enjoy the journey."):"Two crowns for a cup, please.");
    }
    return true;
  }
  function move(dt){
    if(recovery)return true;
    if(!ride)return false;
    const {c,top}=ride;
    const f=c.manual?0:+!!keys.KeyW-!!keys.KeyS,s=c.manual?0:+!!keys.KeyD-!!keys.KeyA;
    const pace=(keys.ShiftLeft?5:3.3)/max(1,hypot(f,s));
    forwardPace=f*pace;sidePace=s*pace;
    ride.u+=(s*cos(yaw)-f*sin(yaw))*pace*dt;
    ride.v-=(f*cos(yaw)+s*sin(yaw))*pace*dt;
    vy-=18*dt;ride.jump=max(0,ride.jump+vy*dt);
    if(!ride.jump)vy=0;
    if(!top){
      ride.u=max(-19.56,min(13.45,ride.u));
      const width=doors.some(a=>abs(ride.u-a)<.58)?.86:.47;
      ride.v=max(-width,min(width,ride.v));
    }
    place();
    if(top&&(ride.u< -20||ride.u>14||abs(ride.v)>1.91))leave();
    return true;
  }
  function hud(){
    if(ride){
      const {c,u,top}=ride;
      const status=Math.round(abs(c.speed)*3.6)+" km/h · "+(c.wait?names[c.stop]+" · "+Math.ceil(c.wait)+"s":names[c.next]);
      hint.textContent=status+" · "+(c.manual?"W/S Drive or reverse · Space Brake · E Release":
        top?"R Enter car · Space Jump":u>10?"E Drive · X Exit":abs(u+3)<2.4?"T Tea · C Coffee · 2 crowns":"Cab east → · R Roof · X Exit");
    }else if(near())hint.textContent="E Board · Space + forward to vault from platform edge";
    else if(hypot(x+12,z-10)<5&&t<24)hint.textContent="Crown Central · 58 m east · Gold squares on radar";
  }
  return {vault,strikeGlass,people,release(){if(ride)ride.c.manual=false;ride=null;},frame,move,key,hud,wall,camera,surface,land,stops,trains,get aboard(){return ride;}};
})();
