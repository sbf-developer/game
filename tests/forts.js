()=>{
 const check=(v,m)=>{if(!v)throw Error(m)};
 for(const [a,b] of [[1,-2],[2,-2],[7,-1],[8,-1],[8,-2],[-7,0]])chunk(a,b);
 const local=[...chunks.values()];
 function walk(u,v,angle,ticks){
   x=u;z=v;y=ground(x,z);vy=travelX=travelZ=0;keys={KeyW:true};yaw=angle;
   for(let j=0;j<ticks;j++)move(.01,local);
 }
 walk(54,2,0,180);
 check(z< -5,"station gate "+z);
 walk(47,2,0,180);
 check(z> -2,"wall "+z);
 check(pickPhysical(new T.Ray(new Vec(47,11,1),new Vec(0,0,-1)),6)?.obj.wall,"wall stops shots");
 check(!pickPhysical(new T.Ray(new Vec(54,11,1),new Vec(0,0,-1)),6),"gate leaves clear shot");
 check(cameraBlocked(local,47,11,-2.55),"camera");
 walk(48,-45,PI,420);
 check(z> -31,"joined streets "+z);
 walk(58,-51,-PI/2,170);
 check(x>64,"garden gate "+x);
 walk(272,-34,PI,160);
 check(z> -28,"Skeld gate "+z);
 walk(261,-33,PI,160);
 check(z< -29,"Skeld blockade "+z);
 for(const id of ["2,-2","8,-2","-7,0"]){
   const c=chunks.get(id);
   check(c.objects.filter(o=>o.grave).length===24&&!c.objects.some(o=>o.cafe),"memorial "+id);
 }
 for(const id of ["1,-1","7,-1"]){
   const c=chunks.get(id);
   check(!c.objects.some(o=>o.grave)&&c.objects.some(o=>o.cafe),"cafe "+id);
 }
}
