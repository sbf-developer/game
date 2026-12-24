()=>{
 const check=(v,m)=>{if(!v)throw Error(m)};
 owned[6]=true;variant(6,true);
 check(gunAlt&&charges[6]===6,"revolver");
 action();check(charges[6]===5,"shot");variant(6,false);check(charges[6]===5,"rifle");
 variant(6,true);check(charges[6]===5,"cylinder memory");
 variant(4,true);check(performanceClips[4].length<.4,"knife");
 x=48;z=16.6;y=railway.vault(x,z)-.1;
 check(railway.land(y+.3)&&y>22,"vault landing");
 const ray=new T.Ray(new Vec(x,y+1,z),new Vec(0,-1,0));
 check(railway.strikeGlass(ray,2,true)&&railway.vault(x,z)===-Infinity,"broken pane");
 check(railway.vault(x+6,z)>22,"adjacent pane");
 x=190;z=-208;y=ground(x,z);alps.frame(.1);
 check(alps.key("KeyE"),"gondola");
 alps.frame(10);alps.transport();
 check(alps.guests.filter(n=>!n.g.children[1].visible).length===3,"riders");
 check(alps.key("Space")&&falling&&!alps.ride,"moving exit");
 const c=alps.cars[0];x=c.g.position.x;z=c.g.position.z;y=c.g.position.y+2.35;
 check(alps.catchLift(y+.25)&&alps.ride.top,"lift roof");
 alps.key("Space");touchdown(1.78);
 onBrig(1.5,-1.76,1.78);check(battery.action(true)&&battery.balls.length===1,"fire gun");
 battery.action(true);check(battery.balls.length===1,"cooldown");
 for(let i=0;i<400&&battery.balls.length;i++){t+=.02;gunnery.frame(.02);battery.frame(.02);}
 check(!battery.balls.length,"water impact");
 onBrig(0,.27,6.17);
 check(battery.cloth(x,y,z-.43),"sail");
 const n={body:crew[0],guest:true};contactEvent(n,3);contactEvent(n,2);crewAftermath();
 check(n.body.userData.defeated&&!n.body.visible,"crew down");
}
