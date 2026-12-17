()=>{
 const check=(c,m)=>{if(!c)throw Error(m)};
 x=190;z=-208;y=ground(x,z);
 for(let a=5;a<=7;a++)for(let b=-11;b<=-7;b++)chunk(a,b);
 check(chunks.get("6,-11").objects.some(o=>o.name==="Snowcrest Hotel"),"hotel");
 alps.frame(.1);check(alps.key("KeyE")&&alps.ride,"lift");
 alps.frame(30);alps.transport();
 check(y>75&&z===-336,"summit "+[x,y,z]);alps.key("KeyE");
 x=231;y=ground(x,z);check(alps.key("KeyE")&&alps.ride.train,"rail");
 alps.frame(30);alps.transport();alps.key("KeyE");check(z===-208,"rail base");
 x=208;z=-329;y=ground(x,z);yaw=PI;
 packKey("KeyI");satchel.querySelector('[data-winter="Snowboard"]').click();
 check(alps.kit==="Snowboard","wear "+receipt);
 keys={KeyW:true};
 for(let i=0;i<200;i++)move(.01,[]);
 check(z>-323&&travelZ>4,"downhill "+[z,y,travelZ]);
 alps.key("Space");keys={KeyD:true};
 for(let i=0;i<15;i++)move(.01,[]);
 check(alps.air&&y>ground(x,z)+.3,"jump");cameraView([]);alps.pose(.01);
 for(let i=0;i<180;i++)move(.01,[]);
 check(!alps.air&&vy===0,"land");alps.stop();keys={};
 const b=airFleet[0];x=b.g.position.x;z=b.g.position.z;y=b.g.position.y+12.6;
 freeDrop(0,-2);check(catchCanvas(y+.22)&&canopySeat,"crown landing");
 fabricFrame(.2);check(b.cloth.load>.1,"cloth load");releaseCanvas(true);
 x=b.g.position.x+2;z=b.g.position.z;y=b.g.position.y+9;
 check(catchCanvas(y)&&abs(x-b.g.position.x)>3.8,"deflect");
 touchdown(y);
 x=216;z=-201;y=ground(x,z);yaw=0;pitch=0;pickEquipped=false;
 construct("mine");check(inside?.mine,"construct "+msg.textContent);
 const root=inside;
 dig();roomZ=-3;pitch=.6;
 for(const a of [-PI/2,PI/2]){yaw=a;dig();}
 check(root.mouths.length===3,"three gates "+msg.textContent);
 for(const gate of root.mouths.slice(1)){
   roomX=0;roomZ=-3;yaw=gate.turn+PI;keys={KeyW:true};
   for(let j=0;j<12&&inside;j++)roomFrame(.04);
   check(!inside&&abs(x-gate.x)<1.3&&abs(z-gate.z)<1.3,"walk out");
   enter(gate);check(inside===root&&roomZ===-3&&abs(roomX)<.01,"return");
 }
 leave();check(builds.includes(root)&&root.mouths.every(o=>o.portal&&builds.includes(o)),"retained");
}
