async()=>{
 await dynamics.ready;
 const check=(v,m)=>{if(!v)throw Error(m)};
 const run=n=>{for(let i=0;i<n;i++){t+=1/60;dynamics.update(1/60)}};
 x=-12;y=16;z=9;
 function send(i){
   const m=sampleMesh(i);m.position.set(-11.5,17.5,12);
   m.userData.speed=new Vec(12,0,0);yard.props.push(m);scene.add(m);return m;
 }
 heldProp=sampleMesh(6);
 scene.add(heldProp);
 check(carryFactor()===.76,"crate inertia");
 const load=heldProp;
 travelX=3;travelZ=-2;vy=-6;cam.rotation.set(0,0,0);
 propAction();
 check(load.userData.speed.x===3&&load.userData.speed.y===-3&&load.userData.speed.z< -6,"inherited velocity");
 remove(load);travelX=travelZ=vy=0;
 check(carryFactor()===1,"released load");
 const part={kind:1,x:-10,y:16,z:12,turn:1};
 part.m=createPart(part,false);pieces.push(part);
 const glass=send(2);run(13);
 check(!yard.props.includes(glass),"sideways break");
 pieces.pop();remove(part.m);run(2);
 check(!dynamics.buildings.size,"undo left solid wall");
 const door={...part,kind:3};door.m=createPart(door,false);pieces.push(door);
 const tin=send(1);run(16);
 check(tin.position.x>-9.4,"blocked doorway "+tin.position.x);
 x=-64;z=64;y=1;
 const crate=sampleMesh(6);crate.position.set(-61,.6,64);
 scene.add(crate);yard.props.push(crate);run(240);
 check(crate.position.y>-.2&&crate.position.y<.65,"crate buoyancy "+crate.position.y);
}
