async()=>{
 const check=(v,m)=>{if(!v)throw Error(m)};
 await Promise.all([finish.ready,dynamics.ready]);
 check(dynamics.active&&finish.loaded&&finish.architecture.envMap,"PBR and Rapier");
 check(renderer.toneMapping===T.ACESFilmicToneMapping,"ACES");
 const initial=ground(0,0);
 tillSoil(0,0,1);
 check(ground(0,0)<initial-.17,"soil displacement");
 for(const key of ["-1,-1","-1,0","0,-1","0,0"]){
   const p=chunks.get(key).land.geometry.attributes.position;
   let found=false;
   for(let i=0;i<1536;i++)if(!p.getX(i)&&!p.getZ(i)){
     check(abs(p.getY(i)-ground(0,0))<.0001,"terrain seam");found=true;
   }
   check(found,"missing corner");
 }
 tillSoil(0,0,-1);
 check(abs(initial-ground(0,0))<.0001,"soil restoration");
 const run=n=>{for(let j=0;j<n;j++){t+=1/60;dynamics.update(1/60)}};
 x=-12;z=10;y=ground(x,z);
 const crate=sampleMesh(6),tin=sampleMesh(1);
 for(const m of [crate,tin]){yard.props.push(m);scene.add(m);}
 crate.position.set(-11,6,9);tin.position.set(-9.85,6,9);
 crate.userData.speed=new Vec(6,0,0);run(10);
 check(tin.position.x>-9.77,"crate failed to push tin "+tin.position.x);
 check(dynamics.bodies.get(crate).body.mass()>23,"crate mass");
 for(let i=0;i<4;i++)sampleImpact(crate,new Vec(0,0,1),3);
 check(!yard.props.includes(crate)&&!dynamics.bodies.has(crate),"fracture");
 run(3);check([...dynamics.bodies.values()].some(o=>o.kind==="fragment"),"shards");
 x=-64;z=64;y=1;
 const log=new T.Mesh();log.position.set(-61,.45,64);log.rotation.x=PI/2;scene.add(log);logs.push(log);
 const pot=sampleMesh(1);pot.position.set(-62,.45,61);scene.add(pot);yard.props.push(pot);
 run(180);
 check(abs(log.position.y)<.22&&pot.position.y< -1,"buoyancy "+[log.position.y,pot.position.y]);
 const axis=new Vec(0,1,0).applyQuaternion(log.quaternion);
 x=log.position.x+.66*axis.x;z=log.position.z+.66*axis.z;y=log.position.y+.175;vy=0;
 check(Number.isFinite(dynamics.surface(x,z)),"walkable log");
 run(12);
 check(new Vec(0,1,0).applyQuaternion(log.quaternion).y<axis.y-.02,"off-center weight");
 x=410;run(2);
 check(!dynamics.bodies.has(log),"distance retirement");
}
