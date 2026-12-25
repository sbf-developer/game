()=>{
 const check=(v,m)=>{if(!v)throw Error(m)};
 const c=railway.trains[0];
 function tick(seconds,f){
   for(let j=0;j<seconds*30;j++){t+=1/30;railway.frame(1/30);for(let i=0;i<3;i++)railway.move(1/90);f?.();}
 }
 const face=(u,v)=>{const a=railway.aboard.car.g.rotation.y;yaw=Math.atan2(-u,-v)+a;};
 const steady=()=>{const r=railway.aboard;if(r){const lane=r.u>7.65&&r.u<13.2?-.93:0;r.v+=(lane-r.v)*.2;face(1,0);}};
 inside=null;sanctuary=1e9;crowns=12;energy=50;
 check(railPath.stops.length===4&&railPath.length>900,"loop");
 // The line keeps its mountain above the tunnel and its valley beneath the arches.
 {const [a,b]=railPath.bores[0],p=railPath.at((a+b)/2);check(height(p.x,p.z)>p.y+8,"tunnel under a mountain");}
 {const [a,b]=railPath.spans[0],p=railPath.at((a+b)/2);check(height(p.x,p.z)<p.y-3,"viaduct over a valley");}
 // Walk from the platform through an open gate, with no key but W.
 c.wait=60;tick(.6);x=c.cars[2].g.position.x-4.65;z=9.4;y=11.4;vy=0;yaw=PI;keys={KeyW:true};
 for(let i=0;i<60&&!railway.aboard;i++){t+=1/30;railway.frame(1/30);if(!railway.move(1/30))z+=3.1/30;}
 check(railway.aboard&&abs(y-11.4)<.12,"walk aboard");
 tick(2.4,steady);check(railway.atBar(),"door opens and dining car");
 railway.key("KeyT");check(crowns===10&&energy===70,"tea");
 tick(6,()=>{steady();if(railway.inCab())keys={};});keys={};
 check(railway.inCab(),"walk past the coal to the footplate");
 railway.key("KeyE");check(c.manual,"cab");
 c.wait=.01;keys={KeyW:true};tick(9);
 check(c.speed>7&&x>90,"drive");
 keys={Space:true};tick(3);check(!c.speed,"braking");
 keys={};railway.key("KeyE");
 // Up the ladder beside the end door, along the roof, and off the side.
 {const r=railway.aboard;r.u=c.cars[2].off+4.6;r.v=-1.02;r.h=1.4;railway.move(1/90);face(-1,0);}
 keys={KeyW:true};tick(1.9);keys={};check(railway.aboard&&y-railway.aboard.car.g.position.y>3.8,"roof");
 tick(.3);railway.key("Space");tick(.15);check(railway.aboard.h>4.2,"jump");tick(1);
 for(let i=0;i<60&&c.stop!==1;i++)tick(1);check(c.stop===1&&c.wait>0,"second halt");
 tick(14);check(c.guests.every(q=>q.changed),"passenger exchange");
 face(0,-1);keys={KeyW:true};for(let i=0;i<60&&railway.aboard;i++)tick(1/30);keys={};check(!railway.aboard,"off the roof");falling=false;
 x=c.cars[3].g.position.x;z=c.cars[3].g.position.z;y=c.cars[3].g.position.y+4.2;
 for(let i=0;i<20&&t<0;i++);t+=1;check(railway.land(y+.4),"glide onto roof");railway.release();
 // Swords and rifles come to hand on board.
 {const w=c.cars[3].g.localToWorld(new Vec(0,1.35,0));x=w.x;y=w.y;z=w.z;t+=1;check(railway.land(y+.3),"cabin floor");railway.key("Digit1");check(tool===4||!tool,"weapon keys");railway.release();}
 // Stand between the rails.
 {c.at=250;c.speed=12;c.wait=0;c.stop=-1;c.next=2;const p=railPath.at(300,c.side);x=p.x;z=p.z;y=p.y+.1;energy=100;safeAfter=0;}
 for(let j=0;j<24&&energy;j++)tick(.5);
 check(!energy,"train impact");tick(2);check(energy===100,"respawn");
 // Through the mountain and home again without a hand on the regulator.
 let top=0,under=false;for(let i=0;i<150;i++){tick(1);const s=c.at;top=max(top,c.cars[0].g.position.y);under||=!!railPath.inBore(s);if(c.stop===0)break;}
 check(under&&top>18.5&&c.stop===0,"round the loop");
 keys={};
}
