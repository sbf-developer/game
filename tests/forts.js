()=>{
 const check=(v,m)=>{if(!v)throw Error(m)};
 for(const [a,b] of [[1,-2],[2,-2],[7,-1],[8,-1],[8,-2],[-7,0]])chunk(a,b);
 for(const [a,b] of [[0,-2],[1,-3],[6,-1],[9,-1]])if(!chunks.has(a+","+b))chunk(a,b);
 const local=[...chunks.values()];
 for(const [a,b] of [[0,-1],[0,-2],[1,-1],[1,-2],[6,-1],[7,-1],[8,-1]]){
   const district=chunks.get(a+","+b);
   check(!district.objects.some(o=>o.crop),"field inside "+a+","+b);
   const defenses=district.objects.filter(o=>o.solid&&o.wallHeight>3);
   for(const o of district.objects.filter(o=>o.door))
     check(defenses.every(w=>!forts.contains(w,o.x,o.y+1,o.z,2.4)),"wall through "+o.name);
 }
 for(const [a,b] of [[0,-1],[6,-1]])check(chunks.get(a+","+b).objects.some(o=>o.keep),"keep "+a);
 for(const [a,b] of [[1,-3],[9,-1]]){
   const farm=chunks.get(a+","+b);
   check(farm.objects.some(o=>o.name==="Farmstead")&&farm.objects.filter(o=>o.crop).length>=12,"fields "+a);
 }
 function walk(u,v,angle,ticks){
   x=u;z=v;y=ground(x,z);vy=travelX=travelZ=0;keys={KeyW:true};yaw=angle;
   for(let j=0;j<ticks;j++)move(.01,local);
 }
 walk(16,2,0,195);
 check(z< -6,"keep forecourt "+z);
 walk(31,-29,0,180);
 check(z< -36,"open civic junction "+z);
 walk(48,-56,0,240);
 check(z< -65,"north fields "+z);
 walk(245,3,0,195);
 check(z< -5,"Skeld station approach "+z);
 for(let u=215;u<=245;u++)check(abs(ground(u,2)-10)<.12,"station path "+u);
 walk(282,-20,-PI/2,220);
 check(x>290,"east fields "+x);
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
