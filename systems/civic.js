// Civic sites are streamed with their terrain. Coordinates remain stable
// across visits so news, household membership and seats survive unloading.
const civic=(()=>{
  const sites=[[48,-16,10,0],[240,-16,10,1],[-208,16,6,3,true],[80,-48,8,0,true],[272,-48,11,1,true]];
  const gold=0xdba958,fern=0x143f39,stone=0xe6d4ad,oak=0x694331,ruby=0x922f30,ink=0x242c33;
  const glass=new T.MeshStandardMaterial({color:0xcfe3e2,opacity:.10,roughness:.05,transparent:true,side:T.DoubleSide,depthWrite:false});
  const deaths=[],reports=[],known=new Set(),relations=new Map();
  let sitting=null,reading=false,copy=false,serverMat;
  const paper=document.createElement("article");
  paper.id="chronicle";paper.style.cssText="position:fixed;inset:6% 0 auto;margin:auto;max-height:86vh;overflow:auto;width:min(690px,84vw);padding:22px;background:#f1e4c4;color:#302516;border:7px double #392d1e;box-shadow:0 12px 60px #000b;font:16px/1.26 Georgia;z-index:90;text-align:left";
  paper.hidden=true;document.body.append(paper);
  function site(u,v){return sites.find(([x,z])=>abs(u-x)<16&&abs(v-z)<16);}
  function level(u,v,h){
    if(abs(v)>64)return h;
    if(u>=76&&u<=94&&v>=0&&v<=12)return mix(h,10,smooth(min(1,(u-76)/3,(94-u)/3,(12-v)/3)));
    const s=site(u,v);
    if(!s)return h;
    return mix(h,s[2],smooth(min(1,(16-max(abs(u-s[0]),abs(v-s[1])))/3)));
  }
  function graveyard(add,u,y,v,k){
    for(let i=0;i<3;i++)for(let j=0;j<4;j++){
      const a=u+i*1.72,b=v+j*3.1;
      const o=add(k===3?"Carved sandstone memorial":"Churchyard cross",a,b,.49);
      o.grave=true;o.wallHeight=1.56;o.region=k;
      const col=k===3?0xc58b54:0x9c9b96;
      box(a,y,b,.92,.19,.61,col);
      box(a,y,b+1,.87,.105,1.61,k===3?0xe1b67c:0x7d8171);
      if(k===3){
        ring(a,y+.17,b,.4,1.13,.32,col,8,.6);
        oval(a,y+1.29,b,.32,.28,.19,col);
        oval(a,y+1.16,b+.197,.11,.13,.025,0x276865);
        box(a,y,b+1.68,.64,.41,.19,col);
        const foot=add("Footstone",a,b+1.68,.34);foot.foot=true;
      }else{
        box(a,y+.18,b,.58,.47,.32,col);
        box(a,y+.62,b,.22,.93,.22,stone);
        box(a,y+1.14,b,.79,.19,.21,stone);
      }
      for(let n=0;n<3;n++)box(a,y+.31+n*.08,b+.24,.29-n*.028,.022,.035,ink);
    }
  }
function memorialGarden(add,u,y,v,k){
    const sand=k===3,cap=sand?0xe4bc83:0xbcb7a5,base=sand?0xb87c46:0x74746b;
    function fence(x,z,w,d,h=.82){
      box(x,y-.19,z,w,h+.19,d,base);
      box(x,y+h,z,w+.08,.13,d+.08,cap);
      forts.block(add,"Memorial wall",x,y,z,w,h+.13,d);
    }
    for(const s of [-1,1]){
      graveyard(add,u+(s<0?-6.34:2.9),y,v-5,k);
      for(const d of [-6,-2,2,6])fence(u+s*9,v+d,.39,4);
      fence(u+s*4.5,v-8,9,.39);
      fence(u+s*5.42,v+8,7.18,.39);
      fence(u+s*1.78,v+8,.67,.67,2.1);
      ring(u+s*1.78,y+2.23,v+8,.35,.37,.09,cap,8);
      for(const d of [-6.62,0,6.53]){
        const a=u+s*7.81;
        if(!sand){
          ring(a,y,v+d,.15,1.35,.1,oak);
          for(let j=0;j<4;j++)ring(a,y+.56+j*.73,v+d,.78-j*.13,1.88,.05,0x21493b+j*0x030403,9);
          add("Cypress",a,v+d,.27,4.4);
        }else{
          ring(a,y,v+d,.46,.74,.34,base,8);
          ring(a,y+.74,v+d,.41,.13,.43,cap,8);
          add("Memorial urn",a,v+d,.46).wallHeight=.87;
        }
      }
      for(let j=0;j<16;j++)box(u+s*.59,y+.012,v-6.94+j*.98,1.16,.035,.94,cap);
      for(let j=0;j<18;j++){
        const a=u+s*(1.71+hash(j,k)*.26),b=v-6+j*.73;
        oval(a,y+.105,b,.24,.14,.29,sand?0x838356:0x486144,6);
        for(let i=0;i<3;i++)round(a+.11*sin(i*3),y+.24,b+.1*cos(i*3),.055,.052,.055,sand?gold:0xebe2cc,5);
      }
    }
    fence(u,v-6.22,2.25,1.25,.47);
    if(sand){
      ring(u,y+.6,v-6.22,.74,2.38,.36,base,8);
      ring(u,y+2.98,v-6.22,.43,.58,.02,cap,8);
    }else{
      box(u,y+.6,v-6.22,.36,3.38,.39,cap);
      box(u,y+2.86,v-6.22,1.94,.39,.39,cap);
    }
    forts.block(add,"Memorial",u,y,v-6.22,.8,3.96,.79);
  }

  function cafe(add,u,y,v,k){
    const o=add(k?"Skeld Conservatory":"Grand Café Meridian",u,v,5.1);
    Object.assign(o,{cafe:true,region:k,deck:y+.18,hall:{width:5.25,back:5.36,eaves:5.3,rise:1.75},
      door:true,open:true,seats:[],tables:[]});
    const h=o.deck;
    box(u,y-.18,v-1.6,10.94,.36,7.85,stone);
    box(u,y,v+5.23,11.4,.15,5.88,0xb5a284);
    for(let i=-5;i<=5;i++)for(let j=-5;j<=1;j++)
      box(u+i*.94,h,v+j+.45,.936,.021,.994,(i+j)%2?0xd4c59f:0x988772);
    box(u,h,v-5.36,10.5,5.22,.19,fern);
    for(const s of [-1,1]){
      const a=u+s*5.25;
      box(a,h,v-1.65,.21,.76,7.4,fern);
      box(a,h+3.99,v-1.65,.2,1.31,7.4,stone);
      for(let j=0;j<7;j++)box(a,h+.7,v+2-j*1.21,.12,3.35,.105,fern);
      box(u+s*3.04,h,v+2.04,4.44,.75,.22,fern);
      for(let j=0;j<5;j++)box(u+s*(.82+j*1.09),h,v+2.04,.114,4.25,.17,fern);
      for(const b of [1,3.16,4]){
        box(a,h+b,v-1.65,.21,.08,7.42,gold);
        box(u+s*3.04,h+b,v+2.04,4.46,.08,.18,gold);
      }
      for(const dx of [1,5.24]) {
        const p=u+s*dx;
        ring(p,h,v+2.23,.155,4.6,.129,fern,12);
        for(const dy of [0,.28,3.92,4.13])ring(p,h+dy,v+2.23,.212,.12,.212,gold,12);
      }
      for(let i=0;i<12;i++){
        const a=u+s*(1.09+.36*i),color=i%2?stone:k?fern:ruby;
        box(a,h+3.22,v+2.79,.366,.1,1.54,color);
        oval(a,h+3.19,v+3.52,.207,.19,.045,color);
      }
    }
    box(u,h+2.18,v+2,1.75,2,.19,fern);
    for(const [dy,w,col] of [[4,10.82,fern],[4.3,11.1,gold],[4.45,11.3,fern],[4.8,11.46,stone]])
      box(u,h+dy,v+2.11,w,.37,.45,col);
    for(let j=-9;j<=9;j++)box(u+j*.55,h+4.49,v+2.4,.19,.29,.26,gold);
    box(u,h+5,v-1.63,11,.3,7.87,oak);
    for(const s of [-1,1]){
      const edge=u+s*5.49;
      const A=[edge,h+5.3,v-5.61],B=[edge,h+5.3,v+2.34],C=[u,h+7.05,v-5.61],D=[u,h+7.05,v+2.34];
      tri(A,B,C,ink);tri(C,B,D,ink);
      tri(B,D,[u,h+5.3,v+2.34],fern);
      tri(A,C,[u,h+5.3,v-5.61],fern);
    }
    round(u,h+5.92,v+2.35,.52,.52,.09,gold,14);
    round(u,h+5.92,v+2.39,.42,.42,.08,stone,14);
    box(u,h+5.92,v+2.47,.05,.31,.05,ink);box(u+.12,h+5.91,v+2.47,.26,.055,.05,ink);
    // Back bar, shelves, porcelain cups and brass coffee urns.
    box(u,h,v-3.13,5.2,.98,.62,oak);
    box(u,h+.98,v-3.13,5.46,.112,.83,stone);
    for(let i=-2;i<=2;i++){
      box(u+i,h+.11,v-2.81,.85,.77,.03,fern);
      for(let j=1;j<=3;j++){
        box(u+i,h+.86*j,v-5.08,1.01,.087,.43,oak);
        for(let l=-1;l<=1;l++)ring(u+i+l*.24,h+.86*j+.09,v-5,.087,.28,.063,l?gold:stone,8);
      }
    }
    for(const s of [-1,1]){
      ring(u+s*2,h+1.1,v-3.13,.25,.57,.23,gold,16);
      round(u+s*2,h+1.67,v-3.13,.22,.15,.22,gold);
      ring(u+s*2.7,h+3.37,v-1,.035,1.66,.035,gold);
      for(let l=0;l<6;l++){
        const a=u+s*2.7+.51*cos(l*PI/3),b=v-1+.51*sin(l*PI/3);
        ring(u+s*2.7,h+3.35,v-1,.035,.15,.035,gold,6,1,a-u-s*2.7,b-v+1);
        round(a,h+3.57,b,.112,.17,.112,0xffdb85);
      }
      for(const dz of [-1.52,.89,4.85,7]){
        const a=u+s*3.56,b=v+dz,f=dz>2?y+.15:h+.021;
        o.tables.push({x:a,z:b});
        ring(a,f,b,.122,.74,.1,fern,10);
        ring(a,f+.74,b,.53,.071,.53,gold,16);
        ring(a,f+.811,b,.53,.01,0,stone,16);
        ring(a,f+.83,b,.087,.15,.112,0xfff4de,10);
        ring(a,f+.97,b,.102,.018,0,0x452619,10);
        for(const d of [-1,1]){
          const x=a+d*.91;
          o.seats.push({x,z:b,y:f,angle:d*PI/2});
          box(x,f,b,.46,.43,.48,oak);box(x,f+.43,b,.5,.082,.51,ruby);
          box(x+d*.23,f+.48,b,.069,.51,.5,fern);
        }
      }
    }
    box(u-.81,h+1.096,v-3.06,1.04,.05,.53,0xffefc3);
    for(let j=0;j<6;j++)box(u-.81,h+1.148,v-3.23+.065*j,.84,.003,.021,ink);
    o.glassStart=pos.length/3;
    for(const s of [-1,1]){
      box(u+s*5.25,h+.76,v-1.64,.018,3.23,7.26,0xffffff);
      box(u+s*3.05,h+.76,v+2.04,4.33,3.23,.018,0xffffff);
    }
    return o;
  }

  function build(a,b,add){
    const [u,v,h,k,burial]=site(a*32+16,b*32+16);
    if(burial)return memorialGarden(add,u,h,v,k);
    forts.build(add,u,v);
    // Keep an open public promenade between the terrace and city gates.
    for(let i=-6;i<=6;i++){
      box(u+6,h+.008,v+i*1.78,3.54,.023,1.73,0xb5a284);
      for(const s of [-1,1])box(u+6+1.79*s,h+.01,v+i*1.78,.11,.041,1.76,stone);
    }
    return cafe(add,u-3,h,v,k);
  }
  function populate(o,spawn,actors){
    if(!o)return;
    for(const [role,a,b,i] of [["Barista",0,-4.13,1],["Server",1.58,-1,2],["Editor",-1.56,5.4,3]]){
      spawn("Wayfarer",o.x+a,o.z+b,i);
      const n=actors.at(-1);
      Object.assign(n,{role,region:o.region,home:o,cafe:true,y:o.deck+(b>2?-.03:.021)});
      n.body.rotation.set(0,PI,0,"YXZ");n.body.position.set(n.x,n.y,n.z);
    }
  }
  function routine(o,dt){
    const pause=manners.met(o),serves=o.role==="Server";
    if(serves&&!o.beat){o.beat=1;o.standUntil=t+2;}
    if(serves&&abs(o.oz+o.beat*1.73-o.z)<.07&&!(o.standUntil>t)){o.beat*=-1;o.standUntil=t+2.5+3*hash(floor(t),o.ox);}
    const move=serves&&!pause&&!(o.standUntil>t)&&manners.walk(o,o.ox,o.oz+o.beat*1.73,dt,1.1,(q,u,v)=>abs(u-q.ox)<.3&&abs(v-q.oz)<1.8);
    if(!move){manners.halt(o);faceTraveller(o,pause?x-o.x:0,pause?z-o.z:1,dt*.5);}
    serverMat??=characterMaterial(animatedMaterial("Wayfarer"));
    o.body.material=move?serverMat:restingCloth(o.region);
    o.body.position.set(o.x,o.y,o.z);
  }
  function talk(o){
    const replies={Barista:["The house roast is ready. Two crowns for a cup.","I can pour you a coffee, if you like."],
      Server:["The terrace catches the morning light.","Help yourself to a copy of the Chronicle on the counter."],
      Editor:["The treaties on the front page change with the courts.","We print the names of the lost when word reaches us."]};
    crewReply(o,replies[o.role]);
  }
  function wall(o,u,v){
    return (abs(u-o.x)<2.9&&abs(v-o.z+3.13)<.54)||
      o.tables.some(q=>hypot(q.x-u,q.z-v)<.69)||o.seats.some(q=>hypot(q.x-u,q.z-v)<.39);
  }
  function news(line){reports.unshift("Day "+(day+1)+" · "+line);reports.length=min(12,reports.length);}
  function death(o){
    if(o.name!=="Wayfarer")return;
    deaths.unshift("Day "+(day+1)+" · "+personalName(o)+" · "+(o.role||"Resident")+" of "+(o.lotus?"Lianzhou":realms[o.region??0][0]));
    deaths.length=min(12,deaths.length);
  }
  function update(){
    if(sitting&&hypot(x-sitting.x,z-sitting.z)>1)sitting=null;
    for(const e of borders){
      if(relations.has(e)&&relations.get(e)!==e.mode)news(states[e.a].name+" and "+states[e.b].name+" · "+e.mode);
      relations.set(e,e.mode);
    }
    for(const f of found)if(!known.has(f)){known.add(f);news("Field journal · "+f);}
  }
  function read(){
    update();reading=true;copy=true;keys={};paper.replaceChildren();
    function line(tag,txt,css=""){
      const el=document.createElement(tag);el.style.cssText=css;el.textContent=txt;paper.append(el);
    }
    line("div","DAY "+(day+1)+"    ✦    "+seasons[day%4].toUpperCase()+"    ✦    "+floor(hours)+":"+String(floor(hours*60)%60).padStart(2,"0")+"    •    ↑ ↓ SCROLL    •    P CLOSE","letter-spacing:2px;text-align:center;font-size:12px");
    line("h1","The Evermere Chronicle","text-align:center;font:bold clamp(23px,5vw,46px) Georgia;margin:5px 0;border-bottom:4px double");
    function section(name,lines){
      line("h3",name,"margin:12px 0 3px;border-bottom:1px solid #554731;font:italic bold 20px Georgia");
      for(const row of lines)line("div",row);
    }
    section("Dispatches from the courts",borders.filter(e=>e.mode!=="peace"||!e.remote&&e.a<4).map(e=>states[e.a].name+" and "+states[e.b].name+
      ({war:" are at war.",alliance:" are allied.",peace:" are at peace."}[e.mode]||" · "+e.mode)+(e.mode==="war"&&e.cause?" "+e.cause:"")));
    section("Port & sky",liners.map(c=>c.name+" · "+(["Outbound","Ascending"].includes(c.mode)&&c.bound?"Bound for "+c.bound:c.mode)+" · "+abs(Math.round(c.g.position.x))+(c.g.position.x<0?" W / ":" E / ")+abs(Math.round(c.g.position.z))+(c.g.position.z<0?" N":" S")));
    section("Latest reports",reports.length?reports.slice(0,5):["No new reports this edition."]);
    section("In memoriam",deaths.length?deaths.slice(0,4):["No deaths reported."]);
    paper.hidden=false;paper.scrollTop=0;
  }
  function close(){reading=false;paper.hidden=true;keys={};}
  function context(){
    if(swim||mounted||glide||falling||passageDeck||railway.aboard||balloonRide||wyrm.walking||sailing||helm.active||climb||design||heldProp||carried)return;
    const c=neighbourhood.find(c=>c.objects.some(o=>o.cafe&&hypot(o.x-x,o.z-z)<10&&abs(y-o.deck)<1.1));
    if(!c)return;
    const o=c.objects.find(o=>o.cafe);
    const seat=o.seats.find(q=>hypot(q.x-x,q.z-z)<1.07);
    const counter=abs(x-o.x)<2.7&&abs(z-o.z+3.13)<1.8;
    const host=c.actors.find(a=>a.role==="Barista"&&!a.down&&!a.gone&&!(a.hostile>t)&&hypot(a.x-x,a.z-z)<3.8);
    return {o,seat,counter,host};
  }
  function key(k){
    if(k==="KeyP"&&copy&&!carried&&!heldProp&&!design&&!passageDeck&&!railway.aboard&&!balloonRide&&!glide&&!swim){read();return true;}
    const q=context();
    if(sitting&&["KeyY","Space","KeyW","KeyS","KeyD","KeyA"].includes(k)){
      const {u,v}=sitting;sitting=null;x=u;z=v;return true;
    }
    if(!q)return false;
    if(k==="KeyY"&&q.seat){
      sitting={...q.seat,u:x,v:z};x=sitting.x;z=sitting.z;y=sitting.y;yaw=sitting.angle;
      travelX=travelZ=forwardPace=sidePace=vy=0;return true;
    }
    if(k==="KeyP"&&q.counter){read();return true;}
    if(k==="KeyC"&&q.counter&&q.host){
      if(crowns<2)say("Coffee costs two crowns");
      else{crowns-=2;energy=min(100,energy+18);dialogue.speak(q.host,"Your coffee. Enjoy the view.",{note:"−2 crowns · Restores up to 18 HP"});found.add("House coffee");}
      return true;
    }
    if(sitting&&!["KeyV","KeyE","Escape","KeyJ"].includes(k))return true;
    return false;
  }
  function pose(){
    if(!sitting)return;
    hero.position.y=sitting.y-.31;hero.rotation.y=sitting.angle;
    for(const i of [0,2]){limbs[i].rotation.x=1.48;limbs[i].children[0].rotation.x=-1.52;}
  }
  function hud(){
    const q=context();
    if(!q)return;
    if(q.counter)hint.textContent=(q.host?"C Coffee · 2 crowns · ":"")+"P Read Chronicle";
    else if(sitting)hint.textContent="Y Stand"+(copy?" · P Read Chronicle":"");
    else if(q.seat)hint.textContent="Y Sit";
    else if(shelter?.cafe)hint.textContent="Café · Coffee & Chronicle at the counter · E Talk";
  }
  return {scroll(n){paper.scrollTop+=n;},site,level,build,populate,glass,wall,news,death,update,key,hud,pose,talk,routine,close,
    get reading(){return reading;},get sitting(){return sitting;}};
})();
