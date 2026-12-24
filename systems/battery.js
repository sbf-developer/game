// Deck guns use ship-local axes, so turning the brig changes the firing line.
const battery=(()=>{
 const guns=[],balls=[],iron=0x32353a;
 for(const side of [-1,1])for(const z of [-1.76,1.96]){
   const g=new T.Group();g.rotation.y=side*PI/2;g.position.set(side*2.39,1.78,z);
   for(const s of [-1,1]){
     box(s*.24,.14,0,.104,.29,1.23,oakHull);
     for(const k of [-1,1]){
       round(s*.32,.139,k*.38,.071,.139,.139,0x563325,12);
       round(s*.38,.139,k*.38,.027,.059,.059,giltEdge,10);
     }
   }
   box(0,.15,0,.52,.11,1.06,0x814026);g.add(mesh(finish.architecture));
   ring(0,-.52,0,.205,1.55,.137,iron,18);
   for(const j of [-.51,-.31,.5,.95])ring(0,j,0,j>0?.16:.217,.045,j>0?.16:.217,giltEdge,18);
   round(0,-.51,0,.206,.11,.206,iron,14);ring(0,1.036,0,.111,.003,.111,0x090b0e,18);
   const barrel=mesh();barrel.rotation.x=PI/2-.064;barrel.position.y=.48;
   g.add(barrel);brig.add(g);guns.push({g,barrel,side,z,last:-10});
 }
 function action(run){
   const [u,v]=deckPoint();
   const gun=guns.find(q=>hypot(u-q.side*2.39,v-q.z,y-1.78)<1.56);
   if(!gun||helm.active||swim||glide||falling)return "";
   const left=4-(t-gun.last);
   if(left>0)return "Reloading · "+Math.ceil(left)+"s";
   if(run){
     gun.last=t;
     meadowReport(x,y+1,z,52);
     const q=gun.g.getWorldQuaternion(new T.Quaternion()),v=new Vec(0,.075,1).normalize().multiplyScalar(78).applyQuaternion(q);
     const b=gunnery.fire(gun.g.localToWorld(new Vec(0,.62,1.2)),v,brig,{mine:true});balls.push(b);
     gun.crew=t;
   }
   return "E Fire "+(gun.side<0?"port":"starboard")+" cannon";
 }
 function frame(dt){
   for(const q of guns){
     q.dress??=(()=>{const [k,b]=gunnery.model();q.g.children[0].geometry=k.geometry();q.g.children[0].material=craft.mat;q.barrel.geometry=b.geometry();q.barrel.material=craft.mat;return true;})();
     // Recoil slams the carriage inboard to the end of its tackle, then the crew runs it out.
     const a=t-q.last,back=a<.16?smooth(a/.16):a<2.4?1:a<4?1-smooth((a-2.4)/1.6):0;
     q.g.position.x=q.side*(2.39-.78*back);q.g.position.y=1.78+(a<.3?.05*sin(a/.3*PI):0);
     q.barrel.position.z=0;
     if(a>3.9&&a<4&&!q.run){q.run=true;foley.play("wood",{at:q.g.getWorldPosition(new Vec()),gain:.9});}
     if(a<1)q.run=false;
   }
   for(let i=balls.length-1;i>=0;i--)if(!gunnery.balls.includes(balls[i]))balls.splice(i,1);
 }
 function wall(u,v){
   if(y<1.53||y>2.42||abs(u-brig.position.x)>6||abs(v-brig.position.z)>6)return false;
   const [a,b]=deckPoint(u,v);
   return guns.some(q=>abs(a-q.side*2.39)<.78&&abs(b-q.z)<.47);
 }
 // Test the swept body against the curved cloth in local space, including
 // the sag of the lower hem and the same oscillation as the vertex shader.
 function cloth(ox,oy,oz){
   if(min(y,oy)>17)return false;
   function crosses(g,kind){
     if(!g.visible||abs(g.position.x-x)>15||abs(g.position.z-z)>15)return false;
     const a=g.worldToLocal(new Vec(ox,oy,oz)),b=g.worldToLocal(new Vec(x,y,z));
     const scale=g.scale.x;
     function panel(z0,base,w,h,triangle=false,deep=.9){
       for(const H of [.16,.88,1.52]){
         function gap(p){
           const v=(p.y+H/scale-base)/h,u=p.x/w;
           const f=triangle?v:v+.34*(1-u*u)/h;
           if(f<-.03||f>1.035||abs(u)>(triangle?1-f:1-.12*f)+.035)return Infinity;
           const bow=triangle?.24*(1-f-abs(u)):deep*sin(PI*f)*(1.23-u*u);
           const wave=windPower.value*(.075*sin(t*2.7+p.y*1.61)+.026*sin(7*t+p.x*5));
           return p.z-z0+bow+wave*(triangle?abs(p.x)*.59:bow);
         }
         const before=gap(a),after=gap(b);
         if(Number.isFinite(after)&&((Number.isFinite(before)&&before*after<=0)||abs(after)<.145/scale&&abs(before)>abs(after)))return true;
       }
       return false;
     }
     if(g.userData.dismasted)return false;
     if(kind==='brig')return panel(-3.83,4.87,4.48,3.64)||panel(1.27,4.87,4.48,3.64)||panel(-3.83,9.1,3.13,1.67)||panel(1.27,9.1,3.13,4.67);
     if(kind==='skiff')return panel(-.62,1.2,1.22,2.5,false,.42);
     return panel(0,2.56,2.11,4.27)||scale>1.5&&abs(b.x)<.17&&abs(b.z+3.45)<1.35&&b.y>1.35&&b.y<3.51;
   }
   return crosses(brig,'brig')||crosses(vessel,'skiff')||flotilla.some(s=>s.hp>0&&crosses(s.g,'escort'))||
     visitors.some(q=>!q.air&&q.ready&&crosses(q.group,'skiff'));
 }
 return {action,frame,wall,cloth,guns,balls};
})();
