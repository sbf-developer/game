()=>{
 const check=(v,m)=>{if(!v)throw Error(m)};
 const c=railway.trains[0];
 function tick(seconds){
   for(let j=0;j<seconds*30;j++){t+=1/30;railway.frame(1/30);railway.move(1/30);}
 }
 x=41;z=10;y=11.4;keys={};crowns=12;energy=50;
 check(railway.key("KeyE")&&railway.aboard,"boarding");
 railway.key("KeyT");check(crowns===10&&energy===70,"tea");
 yaw=-PI/2;keys.KeyW=true;tick(5.2);keys={};
 check(railway.aboard.u>10,"walk through cars");
 railway.key("KeyE");check(c.manual,"cab");
 tick(17);keys.KeyW=true;tick(6);
 check(c.speed>8&&x>70,"drive");
 keys={Space:true};tick(2);check(!c.speed,"braking");
 keys={};railway.key("KeyE");railway.key("KeyR");
 check(y===14.25,"roof");railway.key("Space");tick(.2);check(y>14.55,"jump");
 tick(20);check(c.stop===1&&c.wait>0,"middle halt");
 check(c.guests.every(q=>q.changed),"passenger exchange");
 railway.key("KeyR");railway.key("KeyX");check(!railway.aboard,"exit");
 x=c.g.position.x;z=c.g.position.z;y=14.2;
 check(railway.land(14.5),"glide onto roof");railway.key("KeyR");railway.key("KeyX");
 x=260;z=13;y=10.16;
 tick(c.wait);
 for(let j=0;j<24&&energy;j++)tick(.5);
 check(!energy&&z<11,"train impact");tick(2);check(energy===100,"respawn");
 tick(20);check(c.stop===2,"terminus");
 tick(30);check(c.stop===1,"return service");
}
