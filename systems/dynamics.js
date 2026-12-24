// Rapier owns loose bodies only. Stream collider tiles independently of render LOD.
const dynamics=(()=>{
  let world,player,bank=0,wet=-1;
  const R=RAPIER,step=1/60,bodies=new Map(),tiles=new Map(),debris=[];
  const ready=R.init().then(()=>{
    world=new R.World({x:0,y:-9.81,z:0});
    world.timestep=step;
    player=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,-200,0));
    world.createCollider(R.ColliderDesc.capsule(.53,.27).setCollisionGroups(0x0002ffff).setFriction(.34),player);
    const fixed=world.createRigidBody(R.RigidBodyDesc.fixed());
    const slab=(a,h,b,w,H,d)=>world.createCollider(R.ColliderDesc.cuboid(w/2,H/2,d/2).setTranslation(a,h,b),fixed);
    for(const o of yard.stands)slab(o.u,o.top-.43,o.v,o.w,.86,o.d);
    slab(-2,wallTop-1.68,-1.16,7.68,3.36,.4);
    return true;
  }).catch(err=>{console.warn("Using lightweight physics",err);return false;});
  function tile(a,b,c){
    const fixed=world.createRigidBody(R.RigidBodyDesc.fixed());
    const p=[],indices=[];
    for(let i=0;i<=16;i++)for(let j=0;j<=16;j++){
      const u=a*32+i*2,v=b*32+j*2,k=i*17+j;
      p.push(u,ground(u,v),v);
      if(i<16&&j<16)indices.push(k,k+1,k+17,k+1,k+18,k+17);
    }
    const floorShape=world.createCollider(R.ColliderDesc.trimesh(new Float32Array(p),new Uint32Array(indices)),fixed);
    for(const o of c?.objects||[]){
      if(o.gone)continue;
      const box=(u,h,v,w,H,d)=>world.createCollider(R.ColliderDesc.cuboid(w*.5,H*.5,d*.5).setTranslation(u,h+H*.5,v),fixed);
      if(o.solid){
        const {a,b,base}=o.solid;
        box(o.x,o.y+base,o.z,2*a,o.wallHeight-base,2*b);
      }else if(o.door&&!o.mine){
        const w=o.hall?.width||(o.keep?5:2.1),back=o.hall?.back||w,front=o.hall?2.1:w;
        const h=o.deck??o.y,H=o.hall?.eaves||(o.keep?6:3);
        box(o.x,h-.18,o.z+(front-back)/2,2*w,.18,front+back);
        box(o.x,h,o.z-back,2*w,H,.18);
        for(const s of [-1,1]){
          box(o.x+s*w,h,o.z+(front-back)/2,.18,H,front+back);
          box(o.x+s*(w+.87)/2,h,o.z+front,w-.87,H,.18);
        }
      }else if(o.h&&o.r)world.createCollider(R.ColliderDesc.cylinder(o.h*.38,min(.45,o.r)).setTranslation(o.x,o.y+o.h*.38,o.z),fixed);
    }
    return {fixed,floorShape,c};
  }
  function bind(m,kind){
    const d=m.userData,p=m.position;
    const desc=R.RigidBodyDesc.dynamic().setTranslation(p.x,p.y,p.z).setRotation(m.quaternion)
      .setCcdEnabled(true).setLinearDamping(.065).setAngularDamping(.43);
    const body=world.createRigidBody(desc);
    const log=kind==="log",crate=d.crate,shard=kind==="fragment",r=d.r||.17;
    const mass=log?91:crate?24:shard?1.6:propMass[d.i]||.86;
    const shape=log?R.ColliderDesc.cylinder(.96,.176):crate?R.ColliderDesc.cuboid(.43,.43,.43):
      shard?R.ColliderDesc.cuboid(.39,.066,.055):
      d.i===0||d.i===4?R.ColliderDesc.ball(r):R.ColliderDesc.cylinder(r,r*.72);
    const collider=world.createCollider(shape.setMass(mass).setRestitution(bounce[d.i]??.22).setFriction(.62),body);
    const obj={body,collider,mass,m,kind,r,points:crate?corners:log?[-.82,-.41,0,.41,.82]:[0],wet:0};
    bodies.set(m,obj);m.castShadow=m.receiveShadow=true;
    return obj;
  }
  function release(m){
    const o=bodies.get(m);
    if(o){world.removeRigidBody(o.body);bodies.delete(m);}
  }
  function invalidate(o){
    for(const [key,tile] of tiles)if(tile.c===o||tile.c?.objects.includes(o)){
      world.removeRigidBody(tile.fixed);tiles.delete(key);
    }
  }
  // Use the finished local mesh so the actual openings and roof pitch survive rotation.
  const buildings=new Map();
  function syncBuildings(){
    const keep=new Set();
    if(bodies.size)for(const p of pieces){
      if(!p.m||hypot(p.x-x,p.z-z)>43)continue;
      keep.add(p);
      if(buildings.has(p))continue;
      const m=p.m,g=m.geometry,attr=g.attributes.position;
      const idx=g.index?new Uint32Array(g.index.array):Uint32Array.from({length:attr.count},(_,i)=>i);
      const fixed=world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(p.x,p.y,p.z).setRotation(m.quaternion));
      world.createCollider(R.ColliderDesc.trimesh(attr.array.slice(),idx).setFriction(.68),fixed);
      buildings.set(p,fixed);
    }
    for(const [p,b] of buildings)if(!keep.has(p)){
      world.removeRigidBody(b);
      buildings.delete(p);
    }
  }
  function impact(o){
    const {body,m,kind}=o,v=body.linvel(),before=o.before;
    const change=hypot(v.x-before.x,v.y-before.y,v.z-before.z);
    if(o.wet>.15||change<1.6||kind==="fragment")return;
    if((o.nextSound??0)<=t&&hypot(x-m.position.x,z-m.position.z)<17){
      foley.play(kind==="log"||m.userData.crate?"wood":m.userData.i===1?"latch":"earth",{at:m.position,gain:min(.7,.08+change*.06),rate:kind==="log"?.75:1});
      o.nextSound=t+.17;
    }
    if(m.userData.crate&&change>8)fracture(m);
    else if(kind==="yard"&&!m.userData.crate&&m.userData.i!==1&&change>4.9){
      sampleImpact(m,new Vec(0,1,0),-1);release(m);
    }else if(kind==="pot"&&change>4.9){
      physicalHit({prop:m},new Vec(0,1,0),-1);release(m);
    }
  }
  function sync(){
    const keep=new Set(),needed=new Set();
    function visit(m,kind){
      const p=m.position;
      if(m===heldProp||m===carried||!m.parent||hypot(p.x-x,p.z-z)>36)return;
      keep.add(m);
      const o=bodies.get(m)||bind(m,kind);
      if(m.userData.speed){
        if(m.userData.justThrown){
          // Keep contacts with scenery while the object clears the thrower's hands.
          o.collider.setCollisionGroups(0x0001fffd);
          o.clearance=18;
          delete m.userData.justThrown;
        }
        o.body.setLinvel(m.userData.speed,true);
        o.body.setAngvel({x:2,y:.6,z:m.userData.spin||3},true);
        m.userData.speed=null;
      }
      for(let a=floor((p.x-3)/32);a<=floor((p.x+3)/32);a++)
        for(let b=floor((p.z-3)/32);b<=floor((p.z+3)/32);b++){
          const key=a+","+b,c=chunks.get(key);
          needed.add(key);
          if(tiles.has(key)&&tiles.get(key).c!==c){
            world.removeRigidBody(tiles.get(key).fixed);tiles.delete(key);
          }
          if(!tiles.has(key))tiles.set(key,tile(a,b,c));
        }
    }
    for(const m of logs)visit(m,"log");
    for(const m of yard.props)visit(m,"yard");
    for(const m of lootProps)visit(m,"pot");
    for(const m of debris)visit(m,"fragment");
    for(const m of bodies.keys())if(!keep.has(m))release(m);
    for(const [key,o] of tiles)if(!needed.has(key)){world.removeRigidBody(o.fixed);tiles.delete(key);}
    const water=Math.round(weather.wet*12)/12;
    for(const o of tiles.values())o.floorShape.setFriction(.84-.55*water);
    if(water!==wet){for(const o of bodies.values())o.collider.setFriction(.64-.32*water);wet=water;}
  }
  // Eight pontoon samples track the immersed corners even when the crate capsizes.
  const corners=Array.from({length:8},(_,i)=>new Vec(i&1?.215:-.215,i&2?.215:-.215,i&4?.215:-.215));
  const arm=new Vec();
  const point=new Vec(),axis=new Vec(),q=new T.Quaternion();
  function float(o){
    const {body,mass,m,kind}=o,p=body.translation(),log=kind==="log";
    if(p.y>1.8){o.wet=0;return;}
    const crate=m.userData.crate;
    if((log||crate)&&!swim&&!glide&&!falling&&!mounted&&abs(vy)<.7&&abs(y-p.y-(crate?.43:.17))<.23){
      const shoe=new R.Ray({x,y:p.y+1,z},{x:0,y:-1,z:0});
      const hit=body.collider(0).castRay(shoe,1.8,true);
      if(hit>=0&&abs(p.y+1-hit-y)<.17)
        body.applyImpulseAtPoint({x:0,y:-step*9.81*76,z:0},{x,y:p.y+.15,z},true);
    }
    const radius=log?.176:crate?.215:o.r;
    const volume=log?.187:m.userData.crate?.28:kind==="fragment"?.012:
      kind==="pot"?.00055:mass/([900,1800,1500,1700,810,580][m.userData.i]||1000);
    q.copy(body.rotation());axis.set(0,1,0).applyQuaternion(q);
    let water=0;
    for(const offset of o.points){
      if(crate)point.copy(p).add(arm.copy(offset).applyQuaternion(q));
      else point.copy(p).addScaledVector(axis,offset);
      if(ground(point.x,point.z)>-.05)continue;
      const depth=waterLevel(point.x,point.z)-point.y;
      const sub=min(1,max(0,.5+depth/(2*radius)));
      if(!sub)continue;
      const v=body.velocityAtPoint(point),fraction=sub/o.points.length;
      const scale=mass*step*fraction;
      const lift=9.81*1000*volume*step*fraction;
      body.applyImpulseAtPoint({x:-v.x*scale*2.6,y:lift-v.y*scale*5,z:-v.z*scale*2.6},point,true);
      water+=fraction;
    }
    if(water>.12&&o.wet<=.12&&body.linvel().y< -1.6)
      strokeEffects.burst(p.x,0,p.z,0xd7faff,9,true);
    o.wet=water;
  }
  function fracture(m){
    const i=yard.props.indexOf(m);if(i<0)return;
    const velocity=bodies.get(m)?.before||bodies.get(m)?.body.linvel()||new Vec();
    yard.props.splice(i,1);release(m);scene.remove(m);m.geometry.dispose();
    for(let j=0;j<7;j++){
      box(0,-.066,0,.78,.132,.11,j%2?0x865331:0xb68146);
      const piece=mesh(finish.architecture);
      piece.position.set(0,(j-3)*.137,0).applyQuaternion(m.quaternion).add(m.position);
      piece.quaternion.copy(m.quaternion);piece.rotateY(j*.6);
      piece.userData.speed=new Vec(2*sin(j*3),1.2+j*.25,2*cos(j*3)).addScaledVector(velocity,.38);
      piece.userData.until=t+12;scene.add(piece);debris.push(piece);
    }
    strokeEffects.burst(...m.position.toArray(),0xaa7b44,16);
  }
  // A shove from a walking body: never faster than the leg that gave it.
  function push(m,nx,nz,speed,k){
    const o=bodies.get(m);if(!o){if(k>1&&!m.userData.speed)m.userData.speed=new Vec(nx*speed*k,.5,nz*speed*k);return;}
    const v=o.body.linvel(),along=v.x*nx+v.z*nz,want=speed*k;if(along>=want)return;
    o.body.setLinvel({x:v.x+nx*(want-along),y:v.y,z:v.z+nz*(want-along)},true);
    if(k>1)o.body.setAngvel({x:nz*want/o.r*.7,y:0,z:-nx*want/o.r*.7},true);
  }
  function update(dt){
    if(!world||!dt)return;
    for(let i=debris.length-1;i>=0;i--)if(debris[i].userData.until<t||i>38){
      const m=debris.splice(i,1)[0];release(m);scene.remove(m);m.geometry.dispose();
    }
    sync();
    syncBuildings();
    if(!bodies.size){bank=0;return;}
    const target=new Vec(x,y+.91,z);
    if(target.distanceTo(player.translation())>2)player.setTranslation(target,true);
    bank=min(.1,bank+dt);
    while(bank>=step){
      bank-=step;
      player.setNextKinematicTranslation(target);
      for(const o of bodies.values()){
        if(o.clearance&&!--o.clearance)o.collider.setCollisionGroups(0x0001ffff);
        float(o);
        o.before=o.body.linvel();
      }
      world.step();
      for(const o of bodies.values()){
        const {body,m,kind}=o;
        m.position.copy(body.translation());m.quaternion.copy(body.rotation());
        impact(o);
      }
    }
  }
  function surface(u,v){
    let h=-Infinity;
    for(const {m,kind,body} of bodies.values()){
      if(kind!=="log"&&!m.userData.crate)continue;
      const p=m.position;
      if(abs(u-p.x)>1.2||abs(v-p.z)>1.2)continue;
      const ray=new R.Ray({x:u,y:p.y+1.65,z:v},{x:0,y:-1,z:0});
      const hit=body.collider(0).castRay(ray,3,true);
      if(hit<0)continue;
      const top=p.y+1.65-hit;
      if(y>=top-.32)h=max(h,top);
    }
    return h;
  }
  return {ready,update,invalidate,release,fracture,surface,bodies,buildings,get active(){return !!world;}};
})();
