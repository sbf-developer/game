()=>{
 const check=(v,m)=>{if(!v)throw Error(m)};
 const local=[...chunks.values()],c=chunks.get("0,-1");
 const wall=c.objects.find(o=>o.name==="Curtain wall"&&o.x<4&&o.z< -8);
 x=wall.x;z=wall.z;y=ground(x,z);vy=travelX=travelZ=0;keys={};
 move(.01,local);
 check(!c.objects.some(o=>o.solid&&insideMasonry(o,x,z,y,.24)),"wall overlap");
 check(hypot(wall.x-x,wall.z-z)<2,"excessive correction");
 const inn=c.objects.find(o=>o.name==="Hearth inn");
 x=inn.x;z=inn.z-inn.hall.back;y=inn.deck;
 move(.01,local);check(!blocked(x,z,inn),"inn overlap");
 x=16;z=-2.55;y=ground(x,z);vy=7;
 for(let j=0;j<90;j++){
   move(.01,local);
   check(!c.objects.some(o=>o.solid&&insideMasonry(o,x,z,y,.24)),"arch contact");
 }
 // Synthetic flat endpoints with an unsafe ridge between them.
 const path=groundTravel,origin={x:-12,z:10,y:5};
 check(!path.clear(origin,-10,10,path.carriage,(u)=>5+max(0,1-abs(u+11))),"crossed ridge");
 check(!path.supported(origin,path.carriage,u=>u<-12.5?1:5),"unsupported wheel");
 const gate={x:0,z:0,y:0,wallHeight:4,solid:{a:2,b:1,base:2}};
 check(!path.masonry(gate,0,0,0,.24,path.foot.height)&&path.masonry(gate,0,0,0,.46,path.rider.height),"body clearance");
 const meadow={x:-13,z:6.8};
 check(path.spawnClear("Horse",meadow.x,meadow.z,[]),"valid animal spawn");
 check(!path.spawnClear("Horse",meadow.x,meadow.z,[{...meadow,r:.35}]),"spawn in trunk");
 check(!path.spawnClear("Horse",meadow.x,meadow.z,[{...gate,...meadow,y:ground(meadow.x,meadow.z)}]),"spawn through arch");
 const part={kind:3,x:-11,z:10,y:5,turn:1};
 check(!path.piece(part,-11,10,5,path.foot)&&path.piece(part,-11,10,5,path.rider),"door lintel");
 part.kind=1;pieces.push(part);
 check(!path.clear(origin,-10,10,path.foot,()=>5),"skipped thin wall");
 pieces.pop();
 check(path.clear(origin,-10,10,path.foot,()=>5),"path not restored");
 x=22;z=-23;coach.returnAt=Infinity;
 for(let j=0;j<410;j++){
   coachFrame(.05);
   check(coach.placed&&coach.phase>(j+.99)*.05*2.35,"coach stopped at "+coach.phase);
   const p=coach.draft.position,b=coach.cart.position;
   check(abs(p.distanceTo(b)-2.67)<.12,"shaft length "+p.distanceTo(b));
   for(const wheel of coach.wheels){
     const center=wheel.getWorldPosition(new Vec());
     check(abs(center.y-ground(center.x,center.z)-.55)<.025,"wheel lost road");
   }
   for(const m of [coach.draft,coach.cart]){
     const a=m.position;
     check(abs(a.y-ground(a.x,a.z))<.2,"steep route "+a.toArray());
     for(const tile of local)for(const o of tile.objects){
       if(o.solid)check(!forts.contains(o,a.x,a.y+1,a.z,1),"coach hit "+o.name);
       if(o.hall)check(abs(o.x-a.x)>o.hall.width+1||a.z<o.z-o.hall.back-1||a.z>o.z+3.1,"coach overlaps "+o.name);
     }
   }
 }
 check(abs(coach.wheels[0].rotation.x-coach.wheels[2].rotation.x)>8,"locked axle on bends");
 const p=coach.draft.position,b=coach.cart.position;
 {
     pieces.push({x:p.x,z:p.z,y:p.y-.1,turn:0,kind:1});
     const at=coach.phase;coachFrame(.05);
     check(coach.phase===at,"advanced into new construction");
     pieces.pop();

   check(coach.speed===0,"blocked horse kept trotting");
   coachFrame(.05);
   check(coach.phase>at&&coach.speed<.2,"restart without acceleration");
 }
 x=b.x+1.3;z=b.z;y=b.y;
 check(coachBlocks(b.x+.98,z,.24),"walk through side");
 x=b.x+.9;
 check(!coachBlocks(b.x+1.3,z,.24),"trapped beside wheel");
 x=p.x;z=p.z-3.6;y=p.y;
 for(let j=0;j<90;j++)coachFrame(.05);
 check(coach.speed===0&&p.z-z>1.9,"failed to yield");
 const stopped=coach.phase;
 x=22;z=-23;
 coachFrame(.05);
 check(coach.phase>stopped,"did not resume");
 coach.driver.userData.defeated=true;
 const lastDistance=coach.phase;
 coachFrame(.05);
 check(coach.phase===lastDistance,"driverless coach");
}
