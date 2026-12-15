// Lianzhou is an independent valley within the northern overworld grid.
// Keep the four existing diplomatic indices intact for old saves and fleets.
function lianzhou(u,v) {return u>=-64&&u<64&&v>=-288&&v< -224;}
function valleyLevel(u,v,h){
  const edge=max(abs(u)-64,abs(v+256)-32);
  return edge>=16?h:mix(8,h,smooth(max(0,edge/16)));
}
const lotusCity=(()=>{
  const red=0x9d3023, ink=0x26373e, jade=0x19645d, gold=0xe6b55e, plaster=0xffe6bc,
    beam=0x602927, brown=0x814830, ash=0xaba49b, sides=[-1,1];
  const wards=[
    ["West Kiln","Shen Tao","Potter","The clay here fires pale. Look beneath a bowl and you’ll see where I rested it in the kiln.","I trade my small cups for the tea house’s broken ones. Ground pottery gives new clay a little backbone."],
    ["Pine Study","Lin Wen","Calligrapher","I copy the town records. A careless stroke can give a field to the wrong family.","My pupil asked when to lift the brush. I said to listen for the end of the thought."],
    ["Temple of Returning Rain","Xu Jing","Temple keeper","You’re welcome to sit awhile. We leave the courtyard open so anyone can listen to the rain.","Every spring we read out the names of those who repaired the canal. Even the children who carried water."],
    ["Mulberry Court","Gu Lan","Weaver","I dye the silk before I weave it. That blue took five mornings in the indigo vat.","My sister designs the borders. She hides a pair of swallows in every wedding sash."],
    ["Willow Bakery","Luo Yun","Baker","The sesame cakes are still warm. I brushed the tops with malt syrup.","The dough rests while I grind the sesame. If I hurry either one, you’ll taste it.","Sesame cake",2],
    ["Jade Leaf Tea House","Wang Mei","Tea host","Please take a seat. The first spring leaves need water just short of boiling.","I keep a cup here for the courier. She brings news from the mountain passes.","Longjing tea",2],
    ["Lantern Noodle House","Chen Bo","Cook","I’ve just pulled the noodles. Would you like a bowl with scallion oil?","My daughter likes the crisp scallion ends. I save them for her when she comes back from the study.","Scallion noodles",3],
    ["East Market","Zhou Ning","Market gardener","We filled the dumplings with chives from the east garden. Try one before you go.","My neighbours take turns clearing the irrigation channel. No family owns the water.","Chive dumplings",3]
  ];
  const walkers=["He Min","Pan Rui","Qin Yue","Yu Song","Li An","Fang Hui","Sun Yi","Cai Rong"];
  const fabric=[0x3f657a,0x596152,0xa66534,0x934463,0x365966,0x247064,0x803937,0x58754b];
  const outfits=new Map(),progress=new Map();
  let walking,order,ceramics=0,finish;
  const glow={value:0};
  function material(){
    if(finish)return finish;
    finish=mat.clone();
    finish.onBeforeCompile=shader=>{
      shader.uniforms.lotusGlow=glow;
      shader.fragmentShader="uniform float lotusGlow;\n"+shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\n"+
        "if(vColor.r>.78 && vColor.g<.08) totalEmissiveRadiance+=lotusGlow*vec3(1.,.112,.018);\n"+
        "if(vColor.r>.87 && vColor.g>.47 && vColor.g<.58) totalEmissiveRadiance+=lotusGlow*vec3(.82,.34,.066);"
      );
    };
    return finish;
  }
  // Triangulate each tile exactly as drawn, including the lifted corners.
  function roofGrid(o,u,v,draw=false){
    const h=o.hall, w=h.width+.82, d=(h.back+2.04)/2+.82;
    const nx=24,nz=20,center=o.z+2.04+.82-d;
    function point(i,j){
      const a=i*2/nx-1,b=j*2/nz-1;
      const slope=max(abs(b),max(0,(abs(a)-.36)/.64));
      return [o.x+w*a,o.deck+h.eaves+h.rise*(1-slope)**1.65+
        .68*(a*b)**4,center+d*b];
    }
    const p=(u-o.x+w)*nx/(2*w),q=(v-center+d)*nz/(2*d);
    if(!draw&&(p<0||q<0||p>nx||q>nz))return -Infinity;
    if(!draw){
      const i=min(nx-1,floor(p)),j=min(nz-1,floor(q)),a=p-i,b=q-j;
      const A=point(i,j)[1],B=point(i+1,j)[1],C=point(i,j+1)[1],D=point(i+1,j+1)[1];
      return a+b<=1?A+(B-A)*a+(C-A)*b:D+(C-D)*(1-a)+(B-D)*(1-b);
    }
    const trim=(A,B,col,r)=>{
      for(const s of sides){
        const a=[A[0],A[1]+r*s,A[2]],b=[B[0],B[1]+r*s,B[2]];
        tri(A,B,a,col);tri(a,B,b,col);
      }
    };
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const A=point(i,j),B=point(i+1,j),C=point(i,j+1),D=point(i+1,j+1);
      const color=(o.temple?0x21665d:0x314453)+(i%2*9+j%2*4)*0x010101;
      tri(A,B,C,color);tri(B,D,C,color);
      if(!i)trim(A,C,gold,.093);
      if(!j)trim(A,B,gold,.093);
      if(i===nx-1)trim(B,D,gold,.093);
      if(j===nz-1)trim(C,D,gold,.093);
      if(j===nz/2)trim(A,B,ink,.12);
    }
  }
  function lantern(u,y,v){
    ring(u,y-.67,v,.025,.67,.025,ink);
    round(u,y-.4,v,.265,.33,.265,0xeb4228,10);
    for(const dy of [-.7,-.15])ring(u,y+dy,v,.153,.063,.153,gold,10);
    ring(u,y-1,v,.036,.31,.06,0xe2922e);
  }
  function house(add,u,v,index,small){
    const temple=index===2&&!small;
    const h={width:small?3:temple?4.7:index%2?4:4.38,back:small?3:temple?5:4,
      eaves:small?3:temple?5.1:3.35+.24*(index%3),rise:temple?2.45:1.35+.2*(index%3)};
    const o=add(small?"Courtyard home":wards[index][0],u,v,h.width);
    Object.assign(o,{door:true,open:true,hall:h,lotus:true,temple,deck:8.24,region:0,ward:index,small});
    const y=o.deck,w=h.width,l=h.back+2.04,m=v+2.04-l/2;
    box(u,7.92,m,2*w+.42,.32,l+.37,ash);
    box(u,8.24,m,2*w,.015,l,0xac7251);
    box(u,8.01,v+2.48,2.4,.11,.58,ash);
    box(u,y,v-h.back,2*w,h.eaves,.17,plaster);
    for(const s of sides){
      box(u+s*w,y,m,.18,h.eaves,l,plaster);
      box(u+s*(w+.8)/2,y,v+2.04,w-.8,h.eaves,.17,plaster);
      const a=u+s*(w+.85)/2;
      box(a,y+.83,v+2.04,w-1.42,1.42,.22,beam);
      box(a,y+.93,v+2.04,w-1.61,1.22,.24,0xf5bd77);
      for(let j=-2;j<=2;j++){
        box(a+j*(w-1.6)/5,y+.9,v+2.04,.052,1.29,.29,beam);
        box(a,y+1.53+j*.246,v+2.04,w-1.56,.048,.29,beam);
      }
      for(const r of [.88,w]){
        const x=u+s*r;
        ring(x,y,v+2.15,.135,h.eaves,.135,red,10);
        for(let j=0;j<3;j++)box(x,y+h.eaves-.72+j*.19,v+2.21,.35+.24*j,.18,.39+.21*j,j===1?gold:jade);
        ring(x,y,v+2.15,.18,.26,.18,ash,10);
      }
      lantern(u+s*1.6,y+h.eaves-.2,v+2.52);
      for(let j=0;j<3;j++)box(u+s*(w+.08),y+.24+j*.16,m,.12,.105,l,beam);
    }
    if(!small){
      const shade=temple?red:fabric[index];
      for(const s of sides){
        // Painted frieze, hanging shop pennants and carved window sills.
        box(u+s*(w+.85)/2,y+.74,v+2.18,w-1.22,.11,.14,beam);
        box(u+s*(w-.47),y+.51,v+2.29,.43,h.eaves-1.18,.065,shade);
        for(let i=0;i<4;i++)oval(u+s*(w-.47),y+.74+i*(h.eaves-1.6)/4,v+2.34,.116,.14,.02,gold);
        if(temple){
          box(u+s*2.77,y+2.76,v+2.17,3.55,1.56,.14,red);
          for(let j=0;j<4;j++)box(u+s*(1.4+j*.91),y+2.82,v+2.26,.084,1.41,.115,gold);
          for(let j=0;j<3;j++)oval(u+s*(1.85+j*.91),y+3.53,v+2.26,.32,.49,.1,j===1?gold:jade);
        }
      }
      box(u,y+h.eaves-.64,v+2.15,2*w,.22,.21,shade);
      for(let j=-10;j<=10;j++)box(u+j*w/11,y+h.eaves-.62,v+2.27,.14,.14,.1,gold);
    }
    box(u,y+2.17,v+2.04,1.7,h.eaves-2.17,.23,red);
    box(u,y+h.eaves-.24,m,w*2+.6,.22,l+.42,red);
    box(u,y+h.eaves-.31,v+2.34,2*w+.51,.08,.19,gold);
    box(u,y+2.31,v+2.22,1.64,.52,.11,jade);
    for(const s of [-1,0,1])oval(u+s*.43,y+2.56,v+2.3,.12,.16,.03,gold);
    roofGrid(o,u,v,true);
    // Ridge caps, painted tie beams and exposed rafters.
    box(u,y+h.eaves+h.rise-.04,m,w*.72,.16,.17,ink);
    for(const s of sides){
      ring(u+s*w*.36,y+h.eaves+h.rise,m,.108,.18,.059,gold,7,1,s*.31);
      box(u+s*(w-.12),y+h.eaves-.36,m,.17,.22,l,jade);
      box(u+s*(w-.12),y+.06,m,.24,.21,l,beam);
      for(let j=0;j<4;j++)box(u+s*(w-.13),y,m-1.6+j*1.1,.19,h.eaves,.12,red);
    }
    for(let i=-3;i<=3;i++)box(u+i*w/4,y+h.eaves-.42,m,.14,.18,l+.96,beam);
    if(temple){
      for(const s of sides){
        lantern(u+s*2,y+4.2,m);
        box(u+s*1.98,y+.55,v-h.back+.15,.72,3.54,.12,red);
        for(let i=0;i<6;i++)oval(u+s*1.98,y+1+i*.5,v-h.back+.24,.17,.2,.04,gold);
      }
    }
    // Raised workbench, tea service and wall scroll.
    box(u,y,v-h.back+.64,2.54,.79,.87,brown);
    box(u,y+.79,v-h.back+.64,2.72,.085,1,beam);
    box(u,y+1.13,v-h.back+.13,1.32,1.46,.06,0xf4d9ac);
    for(const j of [1.1,2.57])box(u,y+j,v-h.back+.13,1.5,.07,.095,beam);
    for(let j=-1;j<=1;j++){
      oval(u+.32*j,y+1.56,v-h.back+.18,.34,.44+.15*cos(j*3),.015,j?jade:ink);
      const a=u+.85*j,b=v-h.back+.6;
      ring(a,y+.875,b,.139,.17,.24,0xadd7cc,12);
      ring(a,y+1.045,b,.235,.01,0,temple?gold:0x7d4924,12);
      if(temple)ring(a,y+1.04,b,.026,.55,.026,red);
    }
    if(!temple){
      for(const s of sides){
        const a=u+s*(w-1.12);
        box(a,y,m,1.06,.53,1.56,brown);
        box(a,y+.53,m,1.18,.08,1.68,beam);
        round(a,y+.82,m,.23,.22,.23,0xa0ceca);
        if(!small&&index>=4){
          const c=m+.54;
          ring(a,y+.61,c,.21,.17,.3,0xf2e5be,12);
          ring(a,y+.78,c,.3,.01,0,0x96602e,12);
          for(let j=0;j<5;j++)round(a+.14*cos(j*1.26),y+.8,c+.14*sin(j*1.26),.086,.059,.084,
            index===5?0x748233:index===4?0xd29042:0xffe6b3);
          if(index!==5)for(const d of sides)box(a+.32+d*.031,y+.615,c,.019,.02,.58,ink);
        }
        if(!small&&index===3)for(let j=0;j<5;j++)box(a,y+.61+j*.072,m-.47,.71,.07,.29,fabric[j]);
        if(!small&&index===1)for(let j=0;j<4;j++)ring(a+.26,y+.61,m-.55+j*.09,.03,.44,.024,ink,6,1,j*.04);
        ring(a,y+1,m,.11,.1,.14,jade);
        for(const j of (small?sides:[]))round(a,y+.69,m+.56*j,.125,.11,.125,0xf7edd7);
      }
    }else{
      for(const s of sides)for(const j of [0,-3]){
        ring(u+s*2.85,y,v+j,.24,h.eaves,.24,red,12);
        ring(u+s*2.85,y,v+j,.33,.23,.33,gold,12);
      }
      for(let j=0;j<3;j++)box(u,y+.02,v-1+j*.82,1.3,.09,.55,0xd2964b);
    }
    return o;
  }

  function district(a,b,add){
    const u=a*32+16,v=b*32+10,index=a+2+(b+9)*4;
    const hall=house(add,u,v,index,false);
    for(const s of sides)house(add,u+10*s,v+11,index,true);
    for(let i=-8;i<8;i++){
      box(u+2*i+1,8,v+5,1.98,.034,3.98,i%2?0xa9a397:0xbab3a4);
      if(i!==-1&&i!==0)box(u,8,v+2*i+7,3.9,.024,1.98,i%2?0xbdb7a9:0xb3ada2);
    }
    for(const s of sides){
      const x=u+12*s;
      for(let j=0;j<5;j++){
        const a=x+sin(j*3)*1.6,b=v-1+cos(j*2.7)*1.43;
        for(let l=0;l<5;l++){
          ring(a,8+l*.92,b,.076,.93,.067,0x597944,6);
          ring(a,8+l*.92,b,.092,.057,.091,0x829949,6);
          const d=cos(j+l*2.4);
          if(l>1)for(let k=0;k<4;k++)
            tri([a,8+l*.92,b],[a+d*.76,8.27+l*.92,b+k*.2],[a+d*1.28,8.06+l*.92,b+k*.22],k%2?0x508146:0x326444);
        }
      }
      if(index!==2 && (index+s)%3!==0){
        const a=u+6.1*s,b=v+1.6;
        add("Plum tree",a,b,.33,3.65);
        ring(a,8,b,.18,2.4,.109,brown,8,1,s*.35);
        for(let j=0;j<6;j++){
          const dx=1.1*cos(j*2.4),dz=sin(j*2.4),dy=2.34+j*.22;
          ring(a+s*.3,9.76,b,.085,dy-1.76,.04,brown,6,1,dx,dz);
          round(a+s*.3+dx,8+dy,b+dz,.86,.54,.91,j%2?0xd88394:0xf2b8a9,7);
        }
      }
      const post=add("Lantern post",u+s*3.3,v+12,.28);
      box(post.x,8,post.z,.23,3.88,.23,beam);
      box(post.x,11.67,post.z,1.34,.14,.18,red);
      lantern(post.x-s*.5,11.67,post.z);
      for(const j of [0,1,2]){
        const a=u+s*(5.2+j*3.73);
        box(a,8,v+18,3.52,.17,2.2,0x594630);
        for(let k=0;k<6;k++)oval(a+k*.55-1.42,8.23,v+18,.3,.36,.91,j===1?0x708735:0x497839);
      }
    }
    return hall;
  }
  function dress(index,wander){
    const key=index+8*Number(wander);
    if(!outfits.has(key)){
      const silk=fabric[(index+(wander?3:0))%8];
      ring(0,.27,0,.323,.59,.22,silk,12,.84);
      ring(0,.28,0,.327,.047,.325,gold,12,.84);
      ring(0,.84,0,.23,.54,.265,silk,12,.83);
      ring(0,.86,0,.249,.09,.246,beam,12,.85);
      for(const s of sides){
        ring(.17*s,1.33,-.17,.029,-.27,.03,plaster,6,1,-.21*s,-.053);
        ring(.31*s,.78,0,.149,.48,.106,silk,10);
        ring(.31*s,.78,0,.156,.06,.15,plaster,10);
      }
      ring(-.04,1.06,-.22,.029,-.13,.027,plaster,6,1,-.12,.04);
      round(0,1.665,.043,.177,.088,.161,0x211c23,12);
      round(0,1.762,.074,.108,.109,.106,0x211c23,10);
      if(wander){
        ring(0,1.68,0,.402,.214,.044,0xc9944b,16);
        ring(0,1.67,0,.41,.035,.4,brown,16);
      }else box(0,1.76,.08,.42,.03,.034,gold);
      outfits.set(key,mesh());
    }
    return outfits.get(key).clone();
  }
  function populate(hall,spawn,actors){
    const i=hall.ward;
    for(const wander of [false,true]){
      const u=hall.x+(wander?-5:-1.6),v=hall.z+(wander?5:-.56);
      spawn("Wayfarer",u,v,1+(i+Number(wander))%4);
      const o=actors.at(-1);
      Object.assign(o,{lotus:true,ward:i,wander,region:0,home:hall,role:wander?"Courier":wards[i][2],
        localName:wander?walkers[i]:wards[i][1],y:wander?8.034:hall.deck+.015});
      o.body.rotation.set(0,PI,0,"YXZ");o.body.position.set(u,o.y,v);
      o.body.material=restingCloth(0);
      o.robe=dress(i,wander);o.body.add(o.robe);
    }
  }
  function routine(o,dt){
    const h=o.home;
    const meet=hypot(x-o.x,z-o.z,y-o.y)<2.78||o.wait>t;
    if(!o.goal||hypot(o.x-o.goal.x,o.z-o.goal.z)<.06){
      if(!o.pauseUntil)o.pauseUntil=t+2+o.ward%3;
      if(t>=o.pauseUntil){
        o.trip=((o.trip||0)+1)%(o.wander?5:4);
        const path=o.wander?[[-11,5],[11,5],[.5,5],[.5,13],[.5,5]]:[[-1.58,-.5],[-1.58,-1.7],[1.56,-1.7],[1.56,.54]];
        const [u,v]=path[o.trip];
        o.goal={x:h.x+u,z:h.z+v};o.pauseUntil=0;
      }
    }
    const dx=o.goal?o.goal.x-o.x:0,dz=o.goal?o.goal.z-o.z:0,d=hypot(dx,dz);
    const moving=!meet&&d>.06;
    if(moving){
      const step=min(d,dt*(o.wander?1.56:.91));
      const u=o.x+dx/d*step,v=o.z+dz/d*step;
      if(!hallWall(h,u,v)){o.x=u;o.z=v;}
      else {o.goal=null;o.pauseUntil=0;}
      o.stride=(o.stride||0)+step*5.3;
      faceTraveller(o,dx,dz,dt);
    }else if(meet)faceTraveller(o,x-o.x,z-o.z,dt);
    else faceTraveller(o,h.x-o.x,h.z+2-o.z,dt);
    walking??=characterMaterial(animatedMaterial("Wayfarer"));
    o.body.material=moving?walking:restingCloth(0);
    o.robe.rotation.z=moving?.043*sin(o.stride):0;
    o.body.rotation.x=o.bow>t?.18*sin((o.bow-t)*PI):0;
    o.body.position.set(o.x,o.y+(moving?.038*abs(sin(o.stride)):0),o.z);
  }
  function talk(o){
    if(o.hostile>t||o.down)return;
    if(hypot(o.x-x,o.z-z,y-o.y)>3||(!o.wander&&shelter!==o.home))return say("Move closer to speak");
    const w=wards[o.ward],count=progress.get(o.id)||0;
    o.wait=t+6;o.bow=t+1;remember(o);
    progress.set(o.id,count+1);
    if(!o.wander&&o.ward===0&&!ceramics){
      ceramics=1;
      return dialogue.speak(o,"Would you take these new cups to Wang Mei? Her tea house is one street south and one ward east.",{note:"Delivery · Jade Leaf Tea House"});
    }
    if(!o.wander&&o.ward===5&&ceramics===1){
      ceramics=2;crowns+=6;found.add("West Kiln delivery");journal();
      return dialogue.speak(o,"Shen Tao left a little space under the rim for my thumb. Here’s your fee, with my thanks.",{note:"+6 crowns · Talk again for tea"});
    }
    const text=o.wander?["I carry letters between the wards. The temple is north of the noodle house.",
      "Follow the stone path west for tea. Mei keeps the pot warm until my last delivery."][count%2]:w[3+count%2];
    order=!o.wander&&w[5]?o:null;
    dialogue.speak(o,text,{note:order?"F · "+w[5]+" · "+w[6]+" crowns":w[0]});
  }
  function canBuy(){
    return order&&!order.down&&!order.gone&&!(order.hostile>t)&&order.wait>t&&
      hypot(x-order.x,y-order.y,z-order.z)<3&&shelter===order.home;
  }
  function contact(){
    if(!lianzhou(x,z)||glide||falling||mounted)return;
    let nearest,dist=2.95;
    for(const c of neighbourhood)for(const o of c.actors){
      if(!o.lotus||o.gone||o.down||o.hostile>t||(!o.wander&&shelter!==o.home))continue;
      const d=hypot(o.x-x,o.z-z,o.y-y);
      if(d<dist){dist=d;nearest=o;}
    }
    return nearest;
  }
  function key(k){
    if(heldProp||carried||design||mounted||sailing||passageDeck||railway.aboard||balloonRide||helm.active||swim||climb||glide||falling)return false;
    if(k==="KeyN"&&(hypot(x+12,z-10)<6||hypot(x-16,z+260)<4)){
      const arrive=!lianzhou(x,z);
      x=arrive?16:-12;z=arrive?-260:10;touchdown(ground(x,z));yaw=0;pitch=0;
      travelX=travelZ=0;near=shelter=null;stream(false);
      say(arrive?"Lianzhou · Returning Rain courtyard":"Alder Crown · Meadow");
      return true;
    }
    if(k==="KeyE"){
      const o=contact();
      if(o){talk(o);return true;}
    }
    if(k==="KeyF"&&canBuy()){
      const w=wards[order.ward];
      if(crowns<w[6])say("You need "+w[6]+" crowns");
      else{
        crowns-=w[6];energy=min(100,energy+24);found.add(w[5]);journal();
        dialogue.speak(order,"Enjoy your "+w[5]+".",{note:"−"+w[6]+" crowns · Restores up to 24 HP"});
        order=null;
      }
      return true;
    }
    return false;
  }
  function hud(){
    glow.value=(hours>=18||hours<6)?.82+.065*sin(t*4.8):.075;
    if(railway.aboard||passageDeck||mounted||glide||design||balloonRide)return;
    if(hypot(x+12,z-10)<5){hint.textContent+=" · N Travel to Lianzhou";return;}
    if(!lianzhou(x,z))return;
    if(hypot(x-16,z+260)<4)hint.textContent="N Return to starting meadow";
    const o=contact();
    if(o)hint.textContent="E Talk · "+o.localName+" · "+o.role+(canBuy()?" · F Buy "+wards[order.ward][5]:"");
  }
  return {house,material,district,populate,routine,roofGrid,talk,hud,key};
})();
