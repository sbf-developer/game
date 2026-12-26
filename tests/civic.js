()=>{
 const check=(v,m)=>{if(!v)throw Error(m)};
 const key=code=>onkeydown({code,preventDefault(){}});
 const c=chunks.get("1,-1"),cafe=c.objects.find(o=>o.cafe);
 neighbourhood=[c];x=cafe.x;z=cafe.z+4;y=cafe.deck;keys={KeyW:true};yaw=0;
 for(let i=0;i<80;i++){doorFrame([c],.01);move(.01,[c]);}
 check(inHall(cafe,x,z),"walk in");
 shelter=cafe;
 check(hallWall(cafe,cafe.x+5.25,cafe.z),"glass");
 for(const q of [cafe.seats[0],cafe.seats.at(-1)]){
   x=q.x;z=q.z+.62;y=q.y;keys={};key("KeyY");check(civic.sitting,"sit");
   key("KeyY");check(!civic.sitting,"stand");
 }
 x=cafe.x;z=cafe.z-2.27;y=cafe.deck;energy=50;crowns=10;
 key("KeyC");check(crowns===8&&energy===68,"coffee");
 key("KeyP");check(civic.reading,"chronicle");key("Escape");
 check(!civic.reading,"put away");
 const guest=c.actors[0];
 wound(guest,1);check(c.actors.every(a=>a.hostile>t),"cafe alert");
 x=guest.x;z=guest.z+.6;y=guest.y;
 const vigour=energy;for(let i=0;i<120&&energy===vigour;i++){t+=.05;threat(guest,.05);}check(energy<vigour,"inside retaliation");
 wound(guest,99);key("KeyP");
 const paper=document.querySelector("#chronicle");
 check(paper.textContent.includes(personalName(guest)),"obituary");
 key("KeyP");shelter=null;
 check(!c.objects.some(o=>o.grave),"no graves at cafe");
 chunk(2,-2);
 const burial=chunks.get("2,-2"),stone=burial.objects.find(o=>o.grave);
 check(stone&&!burial.objects.some(o=>o.cafe),"separate memorial garden");
 x=stone.x;z=stone.z+1;y=stone.y;keys={KeyW:true};
 for(let i=0;i<30;i++)move(.01,[burial]);
 check(z>stone.z+.55,"grave collision");
 const bear=chunks.get("-1,1").actors.find(n=>n.name==="Bear");
 check(bear,"bear spawn");wound(bear,1);check(bear.hostile>t&&!bear.flee,"provoked");
 check(habitatLimit("Horse")<habitatLimit("Alpine ibex"),"elevation");
 x=-12;z=10;y=ground(x,z);wyrm.next=0;glide=true;dragonFrame(.01);
 wyrm.riding=true;glide=false;dragonFrame(.01);
 check(wyrm.walking&&wyrm.grounded,"ground mount");
 yaw=0;const before=z;keys={KeyW:true};move(.02,[]);check(z<before,"walk dragon");
 key("Space");check(wyrm.riding&&glide&&!wyrm.grounded,"takeoff");
 wyrm.riding=false;touchdown(ground(x,z));
 check(liners.length>=4&&airFleet.length>=4,"distribution");
 for(const s of liners){voyagePlan(s);check(s.route.length&&s.errand&&s.route.every(r=>Number.isFinite(r.x+r.z+r.pace)),s.name+" has no errand");}
 const captain=zeppelin.staff[0];crewLine(captain,zeppelin);const line=captain.lastReply;
 crewLine(captain,zeppelin);check(line!==captain.lastReply,"variety");
 embark(zeppelin,false,0,-4.88);company.frame();
 check(company.talk(),"crew talk");use();const hp=energy;sanctuary=0;for(let i=0;i<900&&energy>=hp;i++){t+=.033;company.frame();}check(energy<hp,"crew response");
 leaveLiner();touchdown(ground(x,z));
 borders.forEach(e=>e.mode="peace");flotilla.length=0;nextBattle=0;
 x=-70;z=-75;y=1;for(let i=0;i<40&&!flotilla.length;i++){nextBattle=0;navalFrame(.04);}
 check(flotilla.length>0,"peacetime patrol");
 t+=20;navalFrame(.04);check(flotilla.every(s=>!s.volley),"peace");
 const edge=flotilla[0].edge;// War breaks out between the two squadrons: they close and the guns speak.
 edge.mode="war";let fired=false;for(let i=0;i<6000&&!fired;i++){t+=.04;navalFrame(.04);fired=flotilla.some(s=>s.volley);}check(fired,"war");
 edge.mode="peace";t+=1;navalFrame(.04);check(flotilla.every(s=>!s.volley),"truce");
}
