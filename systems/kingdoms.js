// One turn is 15 seconds of unpaused world time. Counts include off-screen
// households. Rendering or unloading a village never creates taxpayers.
const kingdoms=(()=>{
  const sites=[[0,48,-48,8],[1,272,-16,12],[2,656,48,7],[3,-176,48,5],[8,16,-304,6]];
  const houses=[
    ["Aveline","Tor","Elin","Cedric"],["Leif","Siv","Rune","Astrid"],
    ["Inga","Erik","Liv","Ivar"],["Samir","Noor","Aziz","Layla"],
    ["Iris","Cato","Lyra"],["Orion","Tess","Niko"],["Mira","Lucan","June"],["Rowan","Elia","Vale"],
    ["Li Yan","Li Hua","Li Wei","Li Lin"]
  ];
  const jobs=["Farmer","Smith","Builder","Archer","Warrior","Knight","Noble","Peasant"];
  const colors=["#9e4034","#335978","#287677","#b16b29","#475570","#6c5178","#516078","#38644c","#087266"];
  const landIds=sites.map(a=>a[0]);
  const history=[],losses=new Set();
  let turn=0;
  function log(s,line){
    const text=s.name+" · "+line;
    s.lastEvent=line;history.unshift(text);history.length=min(history.length,30);
    civic.news(text);
  }
  function heir(s,i){
    const names=houses[s.id]||[s.name];
    const generation=floor(i/names.length);
    return {name:names[i%names.length]+(generation?" "+(generation+1):""),
      title:(s.id+i)%2?"King":"Queen",serial:i};
  }
  function register(s){
    const count=82+floor(Math.random()*29);
    const roles={Farmer:Math.ceil(count*.24),Smith:4,Builder:6,Archer:7,Warrior:9,Knight:4,Noble:4};
    roles.Peasant=count-Object.values(roles).reduce((a,b)=>a+b,0);
    Object.assign(s,{roles,homes:Math.ceil(count/6)+1,fields:Math.ceil(roles.Farmer/4),wall:55,
      land:Math.ceil(roles.Farmer/4)+floor(Math.random()*3),badHarvest:0,tools:74,sick:0,shortage:0,fatigue:0,unrest:0,harvest:0,consumed:0,missing:0,
      births:0,deaths:0,yield:[1.2,.98,.93,1.04,1.1,1,1.13,1.2,1.18][s.id]??1,
      lastEvent:"Households counted",line:[0,1,2,3].map(i=>heir(s,i)),serial:4,
      lastCrown:-1,mercenaries:0,granaries:2,works:0,balance:0});
    Object.defineProperties(s,{
      population:{get(){return Object.values(this.roles).reduce((a,b)=>a+b,0);}},
      capacity:{get(){return this.granaries*30;}},
      ruler:{get(){const r=this.line[0];return r.title+" "+r.name;}}
    });
    s.stock[0]=19+floor(Math.random()*12);
    s.consumed=Math.ceil(count/24);
    dynasties[s.id]={get ruler(){return s.ruler;},get pretender(){return s.line[1].name;}};
  }
  states.push({id:8,name:"Lianzhou",owner:8,wealth:50,stock:[24,10,9,10],power:60,occupation:0});
  states.forEach(register);
  function edge(a,b,mode="peace"){
    const e={a,b,mode,age:0};borders.push(e);return e;
  }
  edge(8,0);edge(8,1);
  // Opposite neighbours can join a defensive war even without a shared border.
  edge(0,2).remote=true;edge(1,3).remote=true;edge(8,2).remote=true;edge(8,3).remote=true;
  edge(4,6).remote=true;edge(5,7).remote=true;
  for(const e of borders)Object.assign(e,{pressure:0,grudge:0,cease:0,trust:e.mode==="alliance"?8:0});
  Object.assign(borders[3],{cause:"Saffron Court claims the western toll road",attacker:3,stake:"land"});
  const companies=[{name:"Grey Herons",size:5,employer:1},{name:"Copper Company",size:4,employer:3},
    {name:"Dawn Guard",size:4,employer:6}];
  // Whoever wears the crown brings a temper to it, and the realm lives with that until the next one.
  const tempers=[{name:"proud",war:.7},{name:"greedy",war:.5},{name:"bold",war:1.1},{name:"careful",war:-1.1},{name:"pious",war:-.4}];
  const temper=s=>tempers[floor(hash(s.id*7.3+(s.line?.[0]?.serial??0)*3.1,s.line?.[0]?.name.length??4)*4.999)];
  function site(u,v){return sites.find(([,a,b])=>abs(a-u)<16&&abs(b-v)<16);}
  function local(u,v){return site(u,v)?.[0]??(lianzhou(u,v)?8:province(u,v));}
  function level(u,v,h){
    const q=site(u,v);
    return q?mix(h,q[3],smooth(min(1,(16-max(abs(u-q[1]),abs(v-q[2])))/3))):h;
  }
  function fronts(s){return borders.filter(e=>e.mode==="war"&&(e.a===s.id||e.b===s.id));}
  function link(a,b){return borders.find(e=>e.a===a&&e.b===b||e.a===b&&e.b===a);}
  function lose(s,role){
    if(!s.roles[role])role=jobs.find(j=>s.roles[j]>0);
    if(!role||s.population<=1)return;
    s.roles[role]--;s.deaths++;s.sick=min(s.sick,s.population);
  }
  function succeed(s,why,index=0){
    const old=index?s.line[index].name:s.ruler;s.line.splice(index,1);s.line.push(heir(s,s.serial++));
    lose(s,"Noble");s.unrest+=3;
    log(s,old+" died "+why+". "+(index?s.line[1].name+" is first in line.":s.ruler+" inherits the crown."));
  }
  function succession(random){
    for(const s of states){
      if(s.lastCrown===day)continue;
      s.lastCrown=day;
      if(random()<.014+.2*s.sick/s.population+.02*fronts(s).length)
        succeed(s,s.sick?"during an outbreak":"at court");
    }
  }
  function death(o){
    if(o.name!=="Wayfarer"||losses.has(o.id))return;
    losses.add(o.id);
    const s=states[o.kingdom??(o.lotus?8:o.region??local(o.x,o.z))];
    if(o.role==="Mercenary"){
      const c=companies.find(c=>c.employer===s.id&&c.size>0);
      if(c)c.size--;
    }else lose(s,o.role);
    s.unrest+=1;
  }
  function enlist(){
    for(const s of states)s.mercenaries=0;
    for(const c of companies){
      if(!c.size)continue;
      if(turn%4===1){
        const offers=states.filter(s=>landIds.includes(s.id)===landIds.includes(c.employer))
          .map(s=>({s,bid:min(floor(s.wealth/6),1+fronts(s).length*3+Number(s.power<42)*2+max(0,floor(s.wealth/35)-floor(s.mercenaries/3)))}))
          .sort((a,b)=>b.bid-a.bid||Number(b.s.id===c.employer)-Number(a.s.id===c.employer));
        const {s,bid}=offers[0];
        if(s.id!==c.employer&&bid>0){
          log(s,c.name+" left "+states[c.employer].name+" for "+bid+" crowns per turn.");
          c.employer=s.id;
        }
        c.pay=bid;
      }
      const s=states[c.employer];
      if(c.pay&&s.wealth>=c.pay){s.wealth-=c.pay;s.mercenaries+=c.size;}
    }
  }
  function domestic(s,random){
    const n=s.population,r=s.roles,war=fronts(s).length;
    const healthy=max(.22,1-s.sick/n),crowding=max(0,n-s.homes*6);
    const outbreak=!s.sick&&random()<.009+crowding*.005+s.shortage*.012+war*.01;
    if(outbreak){s.sick=Math.ceil(n*.15);log(s,"Illness has reached "+s.sick+" residents.");}
    if(s.sick){
      const herbs=s.stock[3]>0;
      if(herbs)s.stock[3]--;
      if(random()<(herbs?.07:.28)+s.shortage*.04)lose(s,"Peasant");
      s.sick=max(0,s.sick-(herbs?4:1));
      if(!s.sick)log(s,"The last patients have recovered.");
    }
    const stock=s.stock;
    s.tools=max(0,min(100,s.tools+r.Smith*healthy-2-war));
    if(r.Smith&&stock[2]&&s.tools<50){stock[2]--;s.tools+=6;}
    if(!s.badHarvest&&random()<.024){
      s.badHarvest=4+floor(random()*5);
      log(s,day%4===3?"A late freeze damaged the grain stores.":"Crop losses have cut the harvest.");
    }
    const season=[1,1.1,1.27,.73][day%4]*(s.badHarvest?.45:1);
    if(s.badHarvest)s.badHarvest--;
    const production=min(r.Farmer,s.fields*4)*healthy*(.64+s.tools*.004)*s.yield*season;
    s.harvest=floor(production*(.88+.24*random())/5.05);
    s.consumed=Math.ceil(n/24)+war;
    const food=stock[0]+s.harvest-s.consumed;
    s.missing=max(0,-food);stock[0]=min(s.capacity,max(0,food));
    s.balance=s.harvest-s.consumed;
    s.shortage=s.missing?min(8,s.shortage+1):max(0,s.shortage-1);
    if(s.missing){
      lose(s,"Peasant");s.unrest+=2;
      if(s.shortage===1)log(s,"The granary ran dry. Households are going hungry.");
    }else if(!s.sick&&stock[0]>=s.consumed*3&&n<s.homes*6&&random()<.22){
      r.Peasant++;s.births++;stock[0]--;
    }
    if(!s.missing)s.unrest=max(0,s.unrest-.3);
    if(turn%3===0&&r.Peasant>2){
      const job=r.Farmer<n*.25||stock[0]<10&&r.Farmer<n*.36?"Farmer":
        r.Builder<4?"Builder":r.Smith<3?"Smith":war&&r.Warrior<n*.14?"Warrior":null;
      if(job){r.Peasant--;r[job]++;}
    }
    s.works+=r.Builder*healthy;
    if(s.works>=22&&stock[1]>=2&&stock[2]){
      s.works-=22;
      const task=war&&s.wall<90?"wall":s.fields<s.land&&s.fields*4<r.Farmer?"fields":
        n>=s.homes*6-1?"homes":stock[0]>s.capacity*.86&&s.granaries<4?"granaries":s.wall<95?"wall":null;
      if(task){
        stock[1]-=2;stock[2]--;
        if(task==="wall")s.wall=min(100,s.wall+12);
        else {s[task]++;log(s,"Builders completed "+({fields:"a farm plot",homes:"a six-person house",granaries:"a grain store"})[task]+".");}
      }
    }
    if(turn%2===0&&r.Peasant){stock[1]=min(30,stock[1]+1);stock[2]=min(30,stock[2]+1);}
    if(turn%5===0)stock[3]=min(30,stock[3]+1);
    const income=healthy*(r.Peasant+r.Smith*2)/12;
    const upkeep=(r.Archer+r.Warrior+2*r.Knight)*.09+s.homes*.04+s.wall*.005;
    s.wealth=max(0,min(140,s.wealth+income-upkeep-war*4));
    if(s.wealth<4)s.wall=max(0,s.wall-2);
    s.fatigue=max(0,s.fatigue+(war?war:-2));
    const strength=(r.Archer*1.6+r.Warrior*1.7+r.Knight*3+s.mercenaries*2)*healthy*(.55+s.tools*.0045)+s.wall*.18;
    s.power=war?min(s.power,strength):mix(s.power,strength,.17);
    if(s.owner!==s.id&&++s.occupation>=8){
      if((s.population>20&&s.unrest<18)||s.occupation>=12){
        s.owner=s.id;s.power=40;s.occupation=0;log(s,"Local rule restored under the settlement.");
      }
    }
  }

  function declare(e,attacker,cause,stake){
    if(!cause||e.mode==="war"||e.cease>turn||states[e.a].owner!==e.a||states[e.b].owner!==e.b)return false;
    Object.assign(e,{mode:"war",age:0,attacker,cause,stake,landClaim:0,pressure:0,trust:0,fought:false,wait:0});
    const defender=states[e.a===attacker?e.b:e.a];
    log(states[attacker],"War with "+defender.name+" · "+cause);
    return true;
  }
  function settle(e,why,winner){
    const a=states[e.a],b=states[e.b];
    if(winner){
      const loser=winner===a?b:a;
      if(e.stake==="food"){
        const grain=min(10,loser.stock[0],winner.capacity-winner.stock[0]);
        loser.stock[0]-=grain;winner.stock[0]+=grain;
        why=winner.name+" received "+grain+" provisions";
      }else if(e.stake!=="aid"){
        if(e.stake==="land"&&loser.land>3){
          loser.land--;winner.land++;loser.fields=min(loser.fields,loser.land);
        }
        for(const s of states)if(s.owner===loser.id){s.owner=winner.id;s.occupation=0;}
        why=winner.name+" occupies "+loser.name;
        loser.power=25;
      }
      e.claimant=loser.id;
    }
    log(a,"Peace with "+b.name+" · "+why+".");
    Object.assign(e,{mode:"peace",cause:null,age:0,cease:turn+8,landClaim:0,pressure:0,
      lostLand:!!winner&&e.stake==="land",grudge:winner&&e.stake==="land"?4:0,trust:0,stake:null,attacker:null});
    for(const child of borders)if(child.parent===e){
      child.parent=null;
      if(child.mode==="war")settle(child,"the original belligerents signed a treaty");
    }
  }
  function support(e){
    const defender=e.a===e.attacker?e.b:e.a;
    for(const ally of borders){
      if(ally.mode!=="alliance"||![ally.a,ally.b].includes(defender))continue;
      const patron=states[ally.a===defender?ally.b:ally.a],target=states[defender];
      const front=link(patron.id,e.attacker);
      if(!front||front.mode==="war"||patron.owner!==patron.id)continue;
      if(patron.wealth<6||patron.shortage||front.mode==="alliance"){
        ally.mode="peace";ally.age=0;ally.trust=0;ally.lostLand=false;ally.grudge=3;ally.claimant=defender;
        log(target,patron.name+" declined the call to arms. The pact has ended.");
      }else if(!fronts(patron).length&&patron.power>30&&front.cease<=turn){
        if(declare(front,patron.id,"Defence of "+target.name+" under the mutual aid treaty","aid"))front.parent=e;
      }else if(patron.wealth>=3){patron.wealth-=3;target.power+=1.2;}
    }
  }
  function diplomacy(e,random){
    const a=states[e.a],b=states[e.b];e.age++;
    if(a.owner!==a.id||b.owner!==b.id){
      if(e.mode==="war")settle(e,"occupation ended the campaign");
      else e.mode="peace";
      return;
    }
    if(e.mode==="war"){
      // An army in the field decides the matter before the clerks do.
      if(typeof wars!=="undefined"&&wars.holds(e)){e.age--;return;}
      e.attacker??=a.id;e.stake??="land";e.cause??="Border claim";
      if(e.age===2&&!e.parent)support(e);
      for(const s of [a,b]){
        const foe=s===a?b:a;
        const force=foe.power*.063+foe.mercenaries*.26+random()*2;
        const cover=s.id===e.attacker?1:1-s.wall*.005;
        s.power=max(0,s.power-(2+force)*cover-s.missing);
        if(s.id!==e.attacker)s.wall=max(0,s.wall-5);
        if(e.age%2===0)lose(s,["Warrior","Archer","Knight"][floor(random()*3)%3]);
      }
      if(min(a.power,b.power)<15)settle(e,"campaign ended",a.power>b.power?a:b);
      else if(e.age>=4&&(a.fatigue+b.fatigue>=16||min(a.wealth,b.wealth)<4||a.shortage+b.shortage>3))
        settle(e,"both courts accepted a ceasefire after mounting losses");
      return;
    }
    if(e.remote)return;
    const [poor,rich]=a.stock[0]<b.stock[0]?[a,b]:[b,a];
    if(e.petitioner!==poor.id){e.petitioner=poor.id;e.pressure=e.landClaim=0;}
    // A pressured frontier can lease a field, or escalate after a refusal.
    const frontier=poor.fields>=poor.land&&poor.balance<0&&poor.stock[0]<poor.consumed*3;
    if(frontier&&rich.land>rich.fields&&poor.wealth>=8&&e.grudge<3){
      rich.land--;poor.land++;poor.wealth-=8;rich.wealth+=8;
      log(poor,"Bought a field from "+rich.name+" to ease pressure on farmland.");
    }else if(frontier&&rich.land>=poor.land&&rich.stock[0]<rich.consumed*3){
      e.landClaim=(e.landClaim||0)+1;
      if(e.landClaim===2)log(poor,"The court petitions "+rich.name+" for border farmland.");
    }else e.landClaim=max(0,(e.landClaim||0)-1);
    const scarce=poor.stock[0]<poor.consumed*2&&rich.stock[0]>rich.consumed*3;
    if(scarce){
      const allied=e.mode==="alliance",price=allied?0:4;
      if(poor.wealth>=price&&e.grudge<3&&rich.unrest<7){
        poor.wealth-=price;rich.wealth+=price;
        poor.stock[0]+=3;rich.stock[0]-=3;e.trust+=2;e.pressure=max(0,e.pressure-2);
        if(allied)log(poor,"Grain relief arrived from "+rich.name+".");
      }else{
        e.pressure+=2;
        if(e.pressure===2)log(poor,"Grain talks with "+rich.name+" failed.");
      }
    }else e.pressure=max(0,e.pressure-1);
    if(e.cease>turn)return;
    if(e.mode==="alliance"){
      if(e.pressure>=4||e.grudge>=4||e.landClaim>=4){
        e.mode="peace";e.trust=0;e.age=0;
        log(a,"The pact with "+b.name+" broke down over unmet obligations.");
      }else if(turn%3===0){a.wealth=min(140,a.wealth+1);b.wealth=min(140,b.wealth+1);}
      return;
    }
    const claimant=states[e.landClaim>=6||e.pressure>=6?e.petitioner:e.claimant],other=claimant===a?b:a;
    if(claimant&&e.age>2&&!fronts(claimant).length&&claimant.power>26){
      if(e.landClaim>=6)declare(e,claimant.id,"Unresolved farmland claim against "+other.name,"land");
      else if(e.pressure>=6)declare(e,claimant.id,"Grain shortage after repeated failed talks with "+other.name,"food");
      else if(e.grudge>=3&&e.lostLand&&claimant.power>other.power*.93)
        declare(e,claimant.id,"Recovery of land lost to "+other.name,"land");
      else if(e.grudge>=3&&!e.lostLand&&claimant.unrest>4)
        declare(e,claimant.id,"Reprisals for a broken defence pact","grievance");
    }
    if(e.mode!=="peace")return;
    if(e.age%5===0&&e.grudge>0)e.grudge--;
    if(!e.pressure&&!e.grudge&&!e.landClaim){
      const common=fronts(a).some(f=>fronts(b).some(g=>[g.a,g.b].includes(f.attacker)&&f.attacker===g.attacker));
      e.trust+=common?3:1;
      if(e.trust>=9&&min(a.wealth,b.wealth)>16){
        e.mode="alliance";e.age=0;log(a,"Mutual defence treaty with "+b.name+".");
      }
    }
  }
  function advance(random){
    turn++;
    enlist();
    for(const s of states)domestic(s,random);
    for(const e of borders)diplomacy(e,random);
    for(const s of states)s.wealth=min(140,s.wealth);
  }
  function council(id){
    const e=fronts(states[id])[0]||borders[id];
    if(e.mode==="war"){settle(e,"a negotiated peace at the royal council");return;}
    if(e.cease>turn)return say("The peace treaty still holds");
    if(e.mode==="alliance")return say("A defence pact protects this border");
    if(warConfirm<t||!warConfirm||council.pending!==e){
      council.pending=e;warConfirm=t+4;
      return say("Y again · Press a territorial claim against "+states[e.b].name);
    }
    warConfirm=0;if(!declare(e,id,"Territorial claim approved by the royal council","land"))return say("An occupied court cannot press a claim");
    say(states[id].name+" at war with "+states[e.b].name);
  }
  function ledger(){
    const list=document.createElement("details");list.className="census";
    const title=document.createElement("summary");
    title.textContent="Kingdoms · Census, courts & wars";list.append(title);
    list.open=true;
    for(const i of [...landIds,4,5,6,7]){
      const s=states[i],r=s.roles;
      const block=document.createElement("details"),heading=document.createElement("summary");
      heading.textContent=s.name+" · "+s.population+" people · "+(fronts(s).length?"At war":s.owner!==i?"Occupied":"Peace");
      heading.style.borderLeft="4px solid "+colors[i];heading.style.paddingLeft="8px";
      block.append(heading);list.append(block);
      block.open=i===local(x,z)&&realm==="home";
      function row(str){const p=document.createElement("p");p.textContent=str;block.append(p);}
      row(s.ruler+" · Heirs in order · "+s.line.slice(1).map(h=>h.name).join(" → "));
      if(s.owner!==i)row("Under "+states[s.owner].name);
      row(s.homes+" houses · "+s.homes*6+" beds · "+s.births+(s.births===1?" birth":" births")+" · "+s.deaths+(s.deaths===1?" death":" deaths")+" · "+s.sick+" sick");
      row("Commons · "+r.Peasant+" peasants · "+r.Farmer+" farmers");
      row("Guilds · "+r.Smith+" smiths · "+r.Builder+" builders");
      row("Garrison · "+r.Archer+" archers · "+r.Warrior+" warriors");
      row("Court · "+r.Noble+" nobles · "+r.Knight+" knights");
      row(s.fields+" of "+s.land+" fields · "+s.granaries+" granaries · Food "+s.stock[0]+"/"+s.capacity+" · Harvest +"+s.harvest+" · Demand "+s.consumed);
      row("Treasury "+floor(s.wealth)+" · Walls "+floor(s.wall)+"% · Tools "+floor(s.tools)+"% · Strength "+floor(s.power)+" · Exhaustion "+s.fatigue);
      for(const c of companies)if(c.employer===i&&s.mercenaries)row(c.name+" · "+c.size+" mercenaries · "+c.pay+" crowns per turn");
      for(const e of borders.filter(e=>[e.a,e.b].includes(i)&&(e.mode!=="peace"||e.grudge||e.pressure||e.landClaim||e.cease>turn))){
        row(states[e.a===i?e.b:e.a].name+" · "+(e.cause|| (e.cease>turn?"Truce · "+(e.cease-turn)+" turns":e.landClaim?"Farmland dispute":e.pressure?"Grain dispute":e.grudge?"Grievance "+e.grudge:e.mode)));
      }
      const q=sites.find(q=>q[0]===i);
      if(q)row("Guild quarter · "+abs(q[1])+(q[1]<0?" W":" E")+" · "+abs(q[2])+(q[2]<0?" N":" S"));
      row(s.lastEvent);
    }
    return list;
  }

  // A bounded sample of each workforce is embodied in its provincial quarter.
  function build(q,add){
    const [id,u,v,h]=q,k=id===8?0:id,paint=id===8?0xa6332b:realms[k][2];
    const stone=k===3?0xc99c64:0x817976,oak=0x643a26,brass=0xe0b65c;
    const buildings=[];
    for(const [name,dx,dz] of [["Smithy",-8,-8],["Crown granary",id<2?-8:0,id<2?7.85:-8],["Builders’ lodge",8,-8],
      [id<2?"Weaver’s cottage":"Farmhouse",-8,1],["Bunkhouse",8,1],["Guild residence",8,7.85]]){
      const x=u+dx,z=v+dz,y=deck(x,z);
      let o;
      if(id===8){
        o=lotusCity.house(add,x,z,1,true);o.name=name;
      }else{
        drawHouse(x,y,z,name,k);
        o=add(name,x,z,2.74);
        Object.assign(o,{deck:y,region:k,open:true,door:true});
      }
      o.kingdom=id;o.guild=true;buildings.push(o);
      const b=z+2.35;
      box(x,y+2.21,b,1.66,.35,.08,paint);
      for(const s of [-1,1])box(x+s*.71,y+2.22,b+.05,.06,.32,.045,brass);
      // Gilded trade marks above the street doors.
      const mark=(dx,dy,w,height)=>box(x+dx,y+2.21+dy,b+.07,w,height,.04,brass);
      if(name==="Crown granary"){
        for(const i of [-1,0,1]){
          mark(i*.21,.02,.025,.21);
          for(const j of [0,1,2])mark(i*.21+(j%2?.035:-.035),.12+j*.069,.07,.053);
        }
      }
      if(name==="Builders’ lodge"){
        for(const i of [-1,1])mark(i*.19,.04,.05,.27);
        for(const j of [0,1,2])mark(0,.065+j*.09,.36,.033);
      }
      if(name==="Smithy"){
        mark(0,.03,.38,.045);mark(0,.07,.17,.13);mark(0,.19,.53,.09);mark(-.28,.22,.13,.06);
        box(x-1.42,y,z+1,.6,1.1,.88,stone);
        ring(x-1.42,y+1.1,z+1,.32,.17,.37,0x3d3636,9);
        round(x-1.42,y+1.26,z+1,.28,.14,.27,0xfb7028);
        box(x-1.44,y+1.5,z+.94,.43,2.58,.44,stone);
      }
      if(name==="Crown granary")for(const side of [-1,1])for(let i=0;i<3;i++){
        const a=x+side*1.41,d=z+.09+i*.56;
        ring(a,y,d,.25,.64,.27,oak,10);
        round(a,y+.63,d,.26,.115,.26,0xd7b054);
        for(const offset of [.08,.51])ring(a,y+offset,d,.28,.05,.28,brass,10);
      }
      if(name==="Builders’ lodge")for(let j=0;j<4;j++)box(x+1.44,y+j*.16,z+.68,.48,.13,1.65,oak);
    }
    if(!forts.build(add,u,v)){
      for(const d of [-1,1]){
        box(u+d*6.86,h,v+12.6,10.36,1.67,.61,stone);
        for(let j=0;j<10;j++){
          const a=u+d*(2.18+j*1.035);
          box(a,h+1.67,v+12.6,.59,.49,.59,stone);
          const wall=add("Rampart",a,v+12.6,.55);
          wall.wallHeight=j===0?3.99:2.16;
        }
        const a=u+d*1.97;
        box(a,h,v+12.6,.93,3.8,1.01,stone);
        box(a,h+3.8,v+12.6,1.24,.19,1.22,brass);
        box(a,h+2.06,v+13.14,.55,1.46,.04,paint);
        box(a,h+2.07,v+13.17,.085,1.44,.02,brass);
        for(const height of [.13,1.79,3.54])box(a,h+height,v+12.6,1.04,.115,1.12,stone);
        for(let j=0;j<3;j++)box(u+d*2.7,h+.035,v-3.1+j*1.35,.17,.012,1.28,stone);
      }
      box(u,h+3.33,v+12.6,4.2,.36,.91,oak);
      box(u,h+3.68,v+12.6,4.86,.24,1.22,paint);
    }
    box(u,h-.05,v+4,3.18,.083,18,0xb29b79);
    if(id<2){
      street(u,v-14,u,v-3,3);
      street(u-10,v+4,u+10,v+4);
      if(id===0)street(36,-51,58,-51);
      return buildings;
    }
    for(let i=0;i<6;i++){
      const a=u-11+i*1.27,b=v+8.41;
      box(a,h,b,1.17,.085,4.51,0x6a4830);
      const start=pos.length;
      for(let j=0;j<18;j++){
        const z=b-2+j*.23,x=a+.27*sin(j*4);
        ring(x,h+.08,z,.028,.61,.016,0x929542,4);
        oval(x,h+.72,z,.075,.19,.075,id===8?0xa5bc55:0xd9ae4a,5);
      }
      Object.assign(add("Harvest row",a,b),{crop:true,kingdom:id,begin:start,end:pos.length});
    }
    return buildings;
  }
  function populate(q,buildings,spawn,actors){
    const [id,u,v,h]=q,k=id===8?0:id;
    const posts=[["Smith",-8,-4,0],["Builder",8,-4,2],["Farmer",-8,5,3],["Archer",-3,11,4],
      ["Warrior",3,11,4],["Knight",2,-3,4],["Noble",4.55,5,5],["Peasant",-3,3,3],["Mercenary",3,2,4]];
    for(const [role,a,b,i] of posts){
      spawn("Wayfarer",u+a,v+b,1+i%4);
      const o=actors.at(-1);
      Object.assign(o,{kingdom:id,role,guild:true,home:buildings[i],region:k,lotus:id===8});
      o.body.rotation.set(0,PI,0,"YXZ");o.body.position.set(o.x,h,o.z);
      const trim=["Knight","Noble"].includes(role)?0xf1c36d:0x372f29;
      const paint=id===8?0xa3332b:realms[k][2];
      if(["Archer","Knight","Warrior","Mercenary"].includes(role)){
        ring(0,1.62,0,.206,.17,.11,role==="Mercenary"?0x756453:0x535f68,10);
        ring(0,1.79,0,.11,.056,0,trim,10);
        box(0,.64,.19,.45,.69,.054,paint);
        box(0,.78,.22,.076,.52,.025,trim);
      }else{
        ring(0,1.67,0,.31,.06,.16,role==="Farmer"?0xc59b53:paint,12);
        ring(0,1.73,0,.16,.13,0,trim,12);
        box(0,.52,-.213,.35,.67,.045,role==="Smith"?0x653824:paint);
      }
      o.body.add(mesh());
    }
  }
  let march;
  function routine(o,dt){
    const s=states[o.kingdom],hired=o.role==="Mercenary";
    o.body.visible=!!(hired?s.mercenaries:s.roles[o.role]);
    if(!o.body.visible)return;
    const met=manners.met(o,2.5),guard=["Archer","Knight","Warrior","Mercenary"].includes(o.role);
    const reach=guard?.88:o.role==="Noble"?.72:1.38;
    // Walk the beat end to end, stand a while, and turn. The old target swung back and
    // forth faster than a stride and slower than a step, so they stuttered along it.
    if(!o.beat){o.beat=o.phase<PI?1:-1;o.standUntil=t+hash(o.ox,o.oz)*3;}
    const goal=o.ox+o.beat*reach;
    if(abs(goal-o.x)<.07&&!(o.standUntil>t)){o.beat*=-1;o.standUntil=t+1.6+3*hash(o.ox+floor(t),o.oz);}
    const moving=!met&&!(o.standUntil>t)&&manners.walk(o,o.ox+o.beat*reach,o.oz,dt,guard&&fronts(s).length?1.35:.95,clearBeat);
    if(!moving){manners.halt(o);faceTraveller(o,met?x-o.x:0,met?z-o.z:1,dt*.5);}
    march??=characterMaterial(animatedMaterial("Wayfarer"));
    o.body.material=moving?march:restingCloth(o.region);
    o.body.position.set(o.x,o.y,o.z);
  }
  // Beats lie on paved ground that was checked when the tile was built.
  function clearBeat(o,u,v){return abs(u-o.ox)<1.6&&abs(v-o.oz)<.5;}
  function talk(o){
    const s=states[o.kingdom],r=s.roles;
    remember(o);
    dialogue.speak(o,({
      Farmer:"We gathered "+s.harvest+" provisions last turn. Our people needed "+s.consumed+".",
      Builder:"Our "+s.homes+" houses have space for "+s.homes*6+". There are "+s.population+" of us.",
      Smith:"There are "+r.Smith+" of us keeping the tools in order. The farms depend on us.",
      Mercenary:"Our company follows the pay chest. Today we serve "+s.name+".",
      Noble:s.ruler+" rules here. "+s.line[1].name+" is next in line.",
      Peasant:"The granaries hold "+s.stock[0]+" provisions. You can give food at the storehouse."
    })[o.role]||fronts(s)[0]?.cause||"The watch is quiet. Our walls are at "+floor(s.wall)+" percent.");
  }
  function supply(){
    const s=states[shelter.kingdom];
    if(!bag.Provisions||s.stock[0]>=s.capacity)return say(!bag.Provisions?"No provisions to give":"Granaries full");
    bag.Provisions--;s.stock[0]++;journal();say(s.name+" · "+s.stock[0]+" provisions in storage");
  }
  return {temper,log,colors,advance,succession,death,succeed,ledger,site,level,build,populate,routine,talk,supply,council,
    local,landIds,companies,history,declare,settle,fronts,link,register,get turn(){return turn;}};
})();
