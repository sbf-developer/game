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
     const m=fleetShot.clone();scene.add(m);
     m.position.copy(gun.g.localToWorld(new Vec(0,.55,1.11)));
     const v=new Vec(0,2.95,29).applyQuaternion(gun.g.getWorldQuaternion(new T.Quaternion()));
     balls.push({m,v});
     strokeEffects.burst(...m.position.toArray(),0xffb345,19);
     strokeEffects.burst(...m.position.toArray(),0xaaa49c,17,true);
     soundscape?.event(102,26,.36,.53);
   }
   return "E Fire "+(gun.side<0?"port":"starboard")+" cannon";
 }
 function frame(dt){
   for(const q of guns)q.barrel.position.z=-.33*max(0,1-(t-q.last)*1.6)**2;
   for(let i=balls.length-1;i>=0;i--){
     const {m,v}=balls[i],p=m.position;
     v.y-=9.81*dt;p.addScaledVector(v,dt);
     const target=flotilla.find(s=>{
       if(s.hp<=0||s.g.position.distanceTo(p)>10)return false;
       const a=s.g.worldToLocal(p.clone());
       return (a.x/1.82)**2+(a.z/4.7)**2<1&&a.y<1.6;
     });
     if(target||p.y<max(ground(p.x,p.z),waterLevel(p.x,p.z))){
       if(target){target.hp-=2;say("Hull hit · "+max(0,target.hp)+" remaining");}
       strokeEffects.burst(...p.toArray(),target?0xb87d41:0xe6fcff,23,true);
       scene.remove(m);balls.splice(i,1);
     }
   }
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
     if(kind==='brig')return panel(-3.83,4.87,4.48,3.64)||panel(1.27,4.87,4.48,3.64)||panel(-3.83,9.1,3.13,1.67)||panel(1.27,9.1,3.13,4.67);
     if(kind==='skiff')return panel(-.62,1.2,1.22,2.5,false,.42);
     return panel(0,2.56,2.11,4.27)||scale>1.5&&abs(b.x)<.17&&abs(b.z+3.45)<1.35&&b.y>1.35&&b.y<3.51;
   }
   return crosses(brig,'brig')||crosses(vessel,'skiff')||flotilla.some(s=>s.hp>0&&crosses(s.g,'escort'))||
     visitors.some(q=>!q.air&&q.ready&&crosses(q.group,'skiff'));
 }
 return {action,frame,wall,cloth,guns,balls};
})();
