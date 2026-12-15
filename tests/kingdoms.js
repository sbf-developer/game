()=>{
 const check=(v,m)=>{if(!v)throw Error(m)};
 const K=kingdoms,[a,b,c,d]=states;
 check(states.length===9&&K.local(16,-260)===8,"local kingdom");
 for(const s of states){
   check(s.population===Object.values(s.roles).reduce((a,b)=>a+b,0)&&s.population<=6*s.homes,"census");
   check(s.line.length===4&&s.roles.Farmer>0&&s.roles.Knight>0&&s.roles.Smith>0,"house and jobs");
 }
 for(const [id,u,v] of [[0,48,-48],[1,272,-16],[2,656,48],[3,-176,48],[8,16,-304]]){
   const key=floor(u/32)+","+floor(v/32);
   if(!chunks.has(key))chunk(floor(u/32),floor(v/32));
   const q=chunks.get(key);
   check(q.actors.length>=8&&q.objects.some(o=>o.name==="Smithy")&&q.objects.some(o=>o.wallHeight),"quarter "+id);
   shelter=q.objects.find(o=>o.name==="Crown granary");
   const before=states[id].stock[0];bag.Provisions=2;
   K.supply();check(states[id].stock[0]===before+1&&bag.Provisions===1,"supply");
   check(Number.isFinite(roof(shelter,shelter.x,shelter.z)),"roof");
   const farmer=q.actors.find(o=>o.role==="Farmer"),count=states[id].roles.Farmer;
   wound(farmer,99);check(states[id].roles.Farmer===count-1,"worker death");
 }
 shelter=null;
 const peaceful=()=>{for(const e of borders)Object.assign(e,{mode:"peace",cause:null,pressure:0,landClaim:0,trust:0,grudge:0,cease:0,age:0,parent:null});};
 peaceful();
 for(const s of states){s.stock[0]=45;s.sick=0;s.wealth=60;}
 for(let i=0;i<5;i++)evolve(()=>.4);
 check(!borders.some(e=>e.mode==="war"),"peace with no cause");
 const crown=a.ruler,next=a.line[2];K.succeed(a,"at court",1);check(a.ruler===crown&&a.line[1]===next,"heir death");
 const old=a.ruler,heir=a.line[1].name;
 K.succeed(a,"at court");check(a.ruler.includes(heir)&&a.ruler!==old,"succession");
 K.succeed(a,"at court");check(a.ruler!==old,"no resurrection");
 const pop=b.population;b.stock[0]=0;b.roles.Farmer=0;b.wealth=0;b.stock[3]=0;b.sick=8;
 a.stock[0]=54;c.stock[0]=58;states[8].stock[0]=45;
 for(let i=0;i<3;i++){b.wealth=0;evolve(()=>.65);}
 check(b.population<pop&&b.shortage>0,"shortage");
 check(K.fronts(b).some(e=>e.stake==="food"),"failed food negotiations");
 peaceful();
 for(const s of states){s.owner=s.id;s.wealth=90;s.power=65;s.stock[0]=42;s.shortage=0;s.fatigue=0;}
 b.roles.Farmer=24;
 const pact=K.link(0,1),main=K.link(3,0);
 pact.mode="alliance";
 check(K.declare(main,3,"Test territorial claim","land"),"declaration");
 evolve(()=>.7);evolve(()=>.7);
 const ally=K.link(1,3);
 check(ally.mode==="war"&&ally.parent===main,"alliance intervention");
 K.settle(main,"agreed terms");
 check(main.mode==="peace"&&ally.mode==="peace"&&!K.declare(main,3,"claim","land"),"truce");
 for(const s of states)s.wealth=1;
 d.wealth=100;for(let i=0;i<4;i++)evolve(()=>.7);
 check(d.mercenaries>0,"mercenary contract");
 const seeded=()=>{let seed=11;return ()=>((seed=seed*16807%2147483647)/2147483647)};
 const rng=seeded();
 for(let i=0;i<350;i++){
   day=floor(i/40);evolve(rng);succession(rng);
   for(const e of borders)check(e.mode!=="war"||e.cause,"causal war");
   for(const s of states){
     check(s.stock[0]>=0&&s.stock[0]<=s.capacity&&s.population>0&&s.fields<=s.land,"resource invariant "+s.name);
     check(s.sick<=s.population&&s.sick>=0&&s.power>=0&&Number.isFinite(s.wealth),"health invariant");
   }
 }
 journal();check(book.textContent.includes("Lianzhou")&&book.textContent.includes("Heirs"),"journal");
}
