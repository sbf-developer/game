// Witnesses share a household, camp, crew or allegiance. Alerts are local.
const company=(()=>{
  const profiles=new WeakMap(),angry=new Set();
  let cast=[],swing=0;
  function faction(o){
    if(o.lotus)return "Lianzhou";
    if(o.hearth)return o.hearth;
    return o.loyalty??o.region??province(o.x,o.z);
  }
  function alarm(victim,home){
    const group=victim?faction(victim):home?.region;
    let count=0;
    for(const c of neighbourhood)for(const n of c.actors){
      if(n.name!=="Wayfarer"||n.gone||n.down||n===victim)continue;
      const family=home&&(n.home===home||n.familyHome===home||n.pub===home||n.work===home);
      const d=hypot(n.x-(victim||home).x,n.z-(victim||home).z);
      if(family||(victim&&n.kin===victim)||victim&&faction(n)===group&&d<16||
         !victim&&d<11&&faction(n)===group){
        n.hostile=t+24;n.wait=0;count++;
        if(n.home&&n.home.open)n.home.unlatched=true;
      }
    }
    for(const p of cast)if((p.group===group||p.group===victim?.group&&p.group!=null)&&
      hypot(p.x-(victim||home).x,p.z-(victim||home).z)<16)anger(p);
    if(count)say("Witnesses are coming to help");
  }
  function add(body,role,group,staff=null){
    if(body?.userData.defeated||!body?.visible||!body.parent?.visible)return;
    const pos=body.getWorldPosition(new Vec());
    const d=hypot(pos.x-x,pos.y-y,pos.z-z);
    if(d>48)return;
    let o=profiles.get(body);
    if(!o){
      o={body,role,name:"Wayfarer",label:role,guest:true,staff,region:typeof group==="number"?group:province(pos.x,pos.z)};
      profiles.set(body,o);
    }
    Object.assign(o,{x:pos.x,y:pos.y,z:pos.z,d,group});
    cast.push(o);
  }
  function refresh(){
    cast=[];
    for(const c of liners)if(hypot(c.g.position.x-x,c.g.position.z-z)<32)
      for(const o of c.staff)add(o.body,o.role,c,o);
    for(const b of airFleet)add(b.pilot,"Balloon pilot",b);
    for(const s of flotilla)if(s.hp>0)for(const child of s.g.children)
      if(child.userData.allegiance!==undefined)add(child,"Marine",s.id);
    for(const n of crew)add(n,"Sailor",crew);
    for(const n of dockHands)add(n,"Dock worker",dockHands);
    for(const n of patrol)add(n.actor,"Guard",n.actor.userData.realm);
    for(const n of visitors)if(n.ready&&!n.crashing)add(n.group.children[0],"Traveller",n);
    add(coach.driver,"Coach driver",coach);
    if(hypot(x-205,z+270)<130)for(const q of alps.guests)if(q.g.parent?.visible)add(q.person,"Skier",q);
    for(const body of railway.people)add(body,body.userData.job,body.parent);
  }
  function nearest(){
    let best,d=2.86;
    for(const o of cast){
      const score=o.d+.52*((o.x-x)*sin(yaw)+(o.z-z)*cos(yaw))/max(.1,o.d);
      if(o.d<2.88&&score<d){best=o;d=score;}
    }
    return best;
  }
  function talk(){
    const o=nearest();if(!o)return false;
    if(angry.has(o))say("They won't speak while fighting.");
    else if(o.staff&&o.role!=="Captain")crewLine(o.staff,o.group);
    else crewReply(o,({
      Captain:["Ask at the bridge if you want to take a watch.","I’ll call down when we’re coming in."],
      "Balloon pilot":["We’ll drift with the breeze once we clear the trees.","The wind changes over the hills. Watch the basket."],
      Driver:["Mind the platform edge when we pull away.","I’ll sound the whistle before departure."],
      Fireman:["Hot work today. I’ll be glad of a stop.","The climb keeps me busy."],
      Bartender:["Tea or coffee? Two crowns either way.","We serve until the last stop."],
      Marine:["Our orders come from "+states[o.region].name+".","We keep watch even in peacetime."],
      Guard:["Stay on the road after dark.","Keep the peace and we’ll get along."],
      Skier:["Fresh snow all the way down!","Keep your weight forward and look where you turn.","Last one to the lift buys the soup."],
      Sailor:["The tide will turn soon.","Welcome aboard. Watch your footing."]
    })[o.role]||["I’m due home before evening.","Have you read the latest Chronicle?","I hope the roads stay open."]);
    return true;
  }
  function anger(o){
    // Somebody half dressed has nothing to fight with: they shrink back and call out.
    if(figures.loaded&&combat.bare(o.body)){
      if(!(o.scared>t)){o.scared=t+5;foley.play("scream",{at:o,gain:.45,rate:o.body.userData.feminine?1.2:.9});}
      manners.act(o.body,o.d<3?"cower":"hands-up",5,"player");return;
    }
    if(!angry.has(o)){o.next=t+.6+Math.random()*.6;angry.add(o);}
    o.hostile=t+19;
  }
  function provoke(body){
    const o=profiles.get(body);if(!o)return;
    anger(o);alarm(o,null);
    // Word spreads along the deck: the nearest turn first, the rest a moment later.
    for(const n of cast)if(n!==o&&n.group===o.group&&n.d<26){anger(n);const f=n.next;n.next=f+n.d*.12;}
    foley.play("grunt",{at:o,gain:.8});
    if(o.staff&&o.group.manual){o.group.manual=false;o.group.mode="Returning";}
    say(o.role+" calls for help");
  }
  function strike(){
    if(inside?.keep){
      const p=courtSpeaker();if(!p)return;
      if(t<swing)return;
      swing=t+.5;
      if(p.userData.monarch||p.userData.heir){
        const index=p.userData.heir||0;
        const s=states[inside.region],r=s.line[index];
        r.hp=(r.hp??4)-1;
        if(!r.hp){
          kingdoms.succeed(s,"in the royal hall",index);p.name=index?s.line[index].name:s.ruler;
          court.userData.alert=t+16;court.userData.next=t+.55;
          return say(index?"The heir has fallen. Next in line is "+s.line[1].name:"The crown passes to "+s.ruler);
        }
      }
      court.userData.alert=t+16;court.userData.next=t+.55;
      p.rotation.x=.41;say("The court guard intervenes");return;
    }
    if(t<swing)return;
    const n=nearest();
    if(!n||n.d>2.42)return say("Face someone within reach");
    swing=t+.51;yard.punch=t+.34;provoke(n.body);
    guestImpact(n,1);
  }
  function hurt(){
    if(t<sanctuary)return;
    if(figures.loaded&&!inside)return combat.hurt(10,null,"blow");
    energy=max(0,energy-10);safeAfter=t+7;
    say("Counterattack · "+Math.ceil(energy)+" HP");
    if(!energy){
      sanctuary=t+18;energy=48;
      if(passageDeck){passageDeck.c.manual=false;if(!passageDeck.c.lost)passageDeck.c.mode="Returning";passageDeck=null;bridge.release();}
      if(railway.aboard)railway.release();
      if(balloonRide){balloonRide.manual=false;balloonRide=null;}
      if(inside)leave();
      sailing=false;helm.active=false;mounted=climb=null;swim=false;
      x=-12;z=10;touchdown(ground(x,z));say("Rescued at the meadow");
    }
  }
  function frame(){
    if(inside){
      if(inside.keep&&court.userData.alert>t&&court.userData.next<t){
        court.userData.next=t+1.6;
        if(court.children.some(p=>hypot(roomX-p.position.x,roomZ-p.position.z)<3))hurt();
      }
      return;
    }
    refresh();
    const dt=min(.05,max(0,t-(frame.at??t)));frame.at=t;
    for(const n of cast)if(!angry.has(n)&&n.d<2.6&&!n.staff&&!n.body.userData.job){
      const p=n.body.parent.worldToLocal(new Vec(x,y,z)),b=n.body;
      const delta=Math.atan2(b.position.x-p.x,b.position.z-p.z)-b.rotation.y;
      b.rotation.y+=.12*Math.atan2(sin(delta),cos(delta));
    }
    for(const o of angry){
      if(o.hostile<t||!cast.includes(o)){o.body.rotation.x=0;angry.delete(o);continue;}
      if(figures.loaded){if(dt&&!(o.body.userData.limp))combat.crew(o,dt);continue;}
      const p=o.body.parent.worldToLocal(new Vec(x,y,z));
      o.body.rotation.y=Math.atan2(o.body.position.x-p.x,o.body.position.z-p.z);
      o.body.rotation.x=o.body.userData.stunned>t?.29:0;
      if(o.d<2.5&&o.next<t&&abs(o.y-y)<1.9&&!obstructed((x+o.x)/2,(z+o.z)/2,y+1)){
        o.next=t+1.5+Math.random()*.7;hurt();
      }
      if(o.next-t>1.3)o.body.rotation.x=-.29;
    }
    const o=nearest();
    if(o&&!glide&&!shelter&&!sittingDown()&&!(railway.atBar()))hint.textContent+=" · T "+(angry.has(o)?"Hostile ":"Talk to ")+o.role;
  }
  function sittingDown(){return civic.sitting||shelter?.cafe;}
  return {alarm,frame,provoke,talk,strike,extra:()=>cast.filter(o=>o.staff||["Marine","Guard"].includes(o.role)||o.body.userData.job)};
})();
