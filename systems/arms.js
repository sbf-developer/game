// Close-focus view model. Draw after the world so the near plane and temporal
// history never clip or smear the fingers and sights.
const arms=(()=>{
 const stage=new T.Scene(),eye=new T.PerspectiveCamera(62,1,.015,8),pivot=new T.Group();
 const light=new T.DirectionalLight(0xffe6c6,2.2),skyLight=new T.HemisphereLight(0xfffaff,0xb9988c,1.7);
 light.position.set(-2,4,1);stage.add(pivot,light,skyLight);
 const material=(color,metalness=0,roughness=.57)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const brass=material(0xcf9346,.66,.28),steel=material(0x567089,.72,.28),silver=material(0xdce9ee,.7,.21),
 dark=material(0x242b33,.46),hide=material(0x48251b),seam=material(0x995933),oak=material(0x803e22),blue=material(0x134253),cord=material(0xe4c990);
 const group=p=>{let g=new T.Group();p.add(g);return g};
 const sphere=new T.SphereGeometry(1,16,12),block=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,24);
 function put(parent,geo,mat,x,y,z,w,h,d){
   const m=new T.Mesh(geo,mat);parent.add(m);m.position.set(x,y,z);m.scale.set(w,h,d);return m;
 }
 const oval=(p,m,...a)=>put(p,sphere,m,...a);
 const box=(p,m,...a)=>put(p,block,m,...a);
 function rod(p,m,a,b,r){
   const A=new Vec(...a),B=new Vec(...b),mid=A.clone().lerp(B,.5);
   const o=put(p,tube,m,...mid.toArray(),r,A.distanceTo(B),r);
   o.quaternion.setFromUnitVectors(new Vec(0,1,0),B.sub(A).normalize());return o;
 }
 function hand(side){
   const h=group(pivot);
   const cuff=(a,b,r,m)=>rod(h,m,[side*a,-a*.95,a*1.35],[side*b,-b*.95,b*1.35],r);
   cuff(.064,.35,.069,blue);cuff(.056,.16,.073,hide);
   for(const a of [.056,.074,.144,.158])cuff(a,a+.006,.075,brass);
   oval(h,hide,side*.037,-.015,.026,.057,.076,.068);
   for(let i=0;i<4;i++){
     const y=.035-i*.031;
     oval(h,hide,side*.023,y,-.032,.053,.019,.027).rotation.y=-side*.19;
     oval(h,hide,-side*.021,y,-.012,.021,.018,.036);
     oval(h,seam,side*.063,y,-.019,.016,.013,.021);
   }
   oval(h,seam,-side*.005,.032,.039,.025,.054,.024).rotation.z=-side*.88;
   oval(h,hide,-side*.034,.054,.013,.02,.023,.039);
   return h;
 }
 const main=hand(1),off=hand(-1),models=new Map();
 function model(id,world=false){
   const p=world?new T.Group():group(pivot);if(!world)models.set(id,p);const d=p.userData;
   if(id==='empty')return p;
   if(id==='seeds'){
     oval(p,oak,0,.074,0,.09,.11,.08);
     rod(p,cord,[0,.15,0],[0,.164,0],.052);
     oval(p,hide,0,.18,0,.061,.029,.052);
     return p;
   }
   if(id==='spade'){
     rod(p,oak,[0,-.17,0],[0,.43,0],.026);
     const shovel=new T.Shape([[-.105,0],[-.095,.177],[0,.26],[.095,.177],[.105,0]].map(a=>new T.Vector2(...a)));
     put(p,new T.ExtrudeGeometry(shovel,{depth:.012,bevelSize:.012,bevelThickness:.004,bevelSegments:3}),steel,0,.35,-.006,1,1,1);
     rod(p,brass,[0,.32,0],[0,.39,0],.035);
     return p;
   }
   if(id==='rifle'||id==='revolver'){
     const short=id==='revolver',end=short?-.35:-.88;
     rod(p,oak,[0,-.116,.046],[0,.087,-.02],.035);
     oval(p,oak,0,-.092,.036,.038,.045,.045);
     rod(p,steel,[0,.113,.04],[0,.113,end],.024);
     rod(p,dark,[0,.113,end],[0,.113,end-.003],.015);
     box(p,steel,0,.071,-.059,.063,.078,.199);
     for(const z of [-.012,-.144,end+.044])rod(p,brass,[0,.113,z],[0,.113,z-.012],.026);
     for(const s of [-1,1]){
       box(p,steel,s*.019,.144,.005,.012,.021,.029);
       oval(p,brass,s*.032,.075,-.02,.004,.01,.01);
     }
     box(p,brass,0,.145,end+.034,.008,.018,.026);
     const guard=new T.Mesh(new T.TorusGeometry(.04,.005,8,26),brass);
     guard.position.set(0,.026,-.058);guard.scale.y=.74;guard.rotation.y=PI/2;p.add(guard);
     if(short){
       const drum=d.drum=group(p);drum.position.set(0,.081,-.079);
       rod(drum,steel,[0,0,.058],[0,0,-.058],.055);
       for(let j=0;j<6;j++){
         const a=j*PI/3,u=.035*sin(a),v=.035*cos(a);
         rod(drum,brass,[u,v,.059],[u,v,.062],.013);
         rod(drum,dark,[u*1.41,v*1.41,.039],[u*1.41,v*1.41,-.04],.009);
       }
       rod(p,steel,[0,.103,.015],[0,.154,.059],.011);
     }else{
       oval(p,oak,0,.066,-.364,.045,.044,.351);
       const stock=new T.Shape([[-.025,.075],[.08,.063],[.16,.071],[.31,.048],[.31,-.081],[.14,-.024],[.049,.011],[-.025,.008]].map(([z,y])=>new T.Vector2(z,y)));
       const butt=new T.Mesh(new T.ExtrudeGeometry(stock,{depth:.052,bevelSize:.009,bevelThickness:.008,bevelSegments:4}),oak);
       butt.rotation.y=-PI/2;butt.position.x=.026;p.add(butt);
       box(p,brass,0,.029,.116,.073,.093,.012);
       box(p,hide,0,-.015,.317,.072,.149,.018);
       for(const s of [-1,1])for(let i=0;i<5;i++)
         rod(p,seam,[s*.035,.015+i*.007,.164],[s*.035,.008+i*.006,.298],.0012);
       for(const z of [-.23,-.52,-.65])box(p,brass,0,.082,z,.085,.091,.014);
       d.bolt=group(p);
       rod(d.bolt,steel,[.018,.107,0],[.083,.081,0],.009);oval(d.bolt,brass,.083,.081,0,.017,.017,.017);
     }
     d.flash=oval(p,new T.MeshBasicMaterial({color:0xffdc85}),0,.113,end-.073,.058,.056,.112);
   }else if(id==='bow'){
     d.strings=[];
     for(const s of [-1,1]){
       let a=[0,0,0];
       for(let i=1;i<=16;i++){
         const f=i/16,b=[0,s*.71*f,.23*f-.098*sin(f*PI)];
         rod(p,i%6===0?brass:oak,a,b,.023-.014*f);a=b;
       }
       d.strings.push([a,rod(p,cord,a,[0,0,.21],.002)]);
     }
     d.arrow=group(p);rod(d.arrow,oak,[.027,.058,.23],[.027,.058,-.58],.006);
     oval(d.arrow,steel,.027,.058,-.605,.017,.018,.053);
   }else{
     const sword=id==='sword'||id==='knife',knife=id==='knife';
     rod(p,oak,[0,-.159,0],[0,sword?.12:.49,0],.026);
     for(let i=-6;i<=4;i++)rod(p,i%5?hide:brass,[0,i*.022,0],[0,i*.022+.019,0],.028);
     oval(p,brass,0,-.16,0,.038,.041,.038);
     if(sword){
       const L=knife?.32:.87,w=knife?.029:.045;
       for(const s of [-1,1]){
         const end=s*(knife?.067:.154);
         rod(p,brass,[0,.106,0],[end,.122,0],.017);
         oval(p,brass,end,.122,0,.024,.022,.023);
         for(const z of [-1,1]){
           const geo=new T.BufferGeometry(),a=[0,.12,z*.015],b=[s*w,.12,0],c=[s*w*.65,.12+.78*L,0],e=[0,.12+.78*L,z*.011],tip=[0,.12+L,0];
           geo.setAttribute("position",new T.Float32BufferAttribute([...a,...b,...c,...a,...c,...e,...e,...c,...tip],3));
           geo.computeVertexNormals();const mat=s>0?silver:steel;mat.side=T.DoubleSide;
           p.add(new T.Mesh(geo,mat));
         }
       }
       oval(p,brass,0,.12,.013,.043,.042,.024);oval(p,blue,0,.12,.035,.02,.023,.009);
       box(p,brass,0,.225,.015,.006,.165,.003);
     }else{
       const outline=id==='pick'?[[-.29,-.09],[-.16,.025],[0,.057],[.19,.027],[.31,-.096],[.12,-.043],[0,-.022],[-.18,-.045]]:
       [[-.11,-.04],[-.11,.047],[.07,.049],[.215,.105],[.239,.015],[.216,-.135],[.08,-.053]];
       const shape=new T.Shape(outline.map(a=>new T.Vector2(...a)));
       put(p,new T.ExtrudeGeometry(shape,{depth:.045,bevelSize:.006,bevelThickness:.004,bevelSegments:3}),steel,0,.436,-.022,1,1,1);
       rod(p,brass,[0,.35,0],[0,.391,0],.033);
       for(const s of [-1,1])oval(p,brass,0,.438,s*.026,.014,.014,.006);
     }
   }
   return p;
 }
 let last,draw=0,blend=0;
 function render(dt){
   if(!active||inside||hero.visible&&!aiming||heldProp||carried||swim||climb||glide||helm.active||sailing||alps.ride||alps.kit||ascend||passageDeck||balloonRide)return;
   const id=pickEquipped?'pick':tool===4&&bladeAlt?'knife':tool===6&&gunAlt?'revolver':['empty','spade','seeds','axe','sword','bow','rifle','rifle','rifle','rifle','bow'][tool];
   if(!id)return;
   if(gear[tool])gear[tool].visible=false;
   glove.visible=false;if(pickEquipped)rockPick.visible=false;
   if(tool===9&&aiming)return;
   const p=models.get(id)||model(id),d=p.userData;
   if(last!==p){if(last)last.visible=false;last=p;draw=.28;}
   draw=max(0,draw-dt);blend=mix(blend,+aiming,1-Math.exp(-dt*18));
   const age=gesture.slot===tool?gesture.age:10,c=performanceClips[tool];
   const reload=gesture.loading&&gesture.slot===tool?sin(PI*min(1,age/c.refill)):0;
   const kick=age<.24&&!reload?sin(min(PI,age*18))*Math.exp(-age*8):0;
   const f=id==='pick'?min(1,max(0,(t-swingAt)/.39)):min(1,age/(c?.length||1));
   const cut=sin(PI*f),gun=!!d.flash,bow=!!d.arrow,empty=id==='empty';
   const pull=bow?min(1,age/.48)*max(0,1-(age-.48)*13):0;
   const aim=gun?blend:0,bob=sin(strideClock)*min(1,hypot(travelX,travelZ)/6);
   pivot.position.set((gun?.209:bow?-.14:.245)*(1-aim)*min(1,cam.aspect)+bob*.009*(1-aim),
    -.197+.049*aim-.31*draw-.065*reload+.004*(1-aim)*sin(t*2)+.012*abs(bob)*(1-aim),bow?-.76:-.53+.073*kick-.14*aim);
   pivot.rotation.set(gun?.19*kick+.37*reload:bow?0:empty?-.31:-.39-1.24*cut,
    gun?.17*(1-aim)-.44*reload:bow?-.17:.35,gun?-.69*reload:bow?.09:-.21-.88*cut);
   p.visible=true;main.visible=off.visible=true;
   main.position.set(0,0,0);off.position.set(-.44,-.036,-.1);
   if(gun){
     if(d.bolt){
       const slide=sin(PI*min(1,max(0,(age-.12)/.37)));
       d.bolt.position.z=.087*slide;d.bolt.rotation.z=.31*slide;
     }
     d.flash.visible=age<.065&&!gesture.loading;
     if(d.drum){d.drum.rotation.z=(6-charges[6]-max(0,1-age*8))*PI/3;d.drum.position.x=-.11*reload;}
     off.position.set(-.034-.036*reload,.008+.082*reload,d.drum?.015:-.382+.31*reload);
   }else if(bow){
     main.position.set(.17+.097*pull,.059,.21+.207*pull);off.position.set(0,0,0);
     d.arrow.rotation.y=.54;d.arrow.position.set(.03,0,.208*pull);d.arrow.visible=age>.76||age<.51;
     for(const [a,s] of d.strings){
       const v=new Vec(...a),end=main.position.clone().sub(v);
       s.position.copy(v).addScaledVector(end,.5);s.scale.y=end.length();s.quaternion.setFromUnitVectors(new Vec(0,1,0),end.normalize());
     }
   }else if(!empty){
     off.visible=false;
     if(id==='knife'){pivot.position.z-=cut*.39;pivot.position.x-=cut*.18;}
   }else{
     const punch=sin(PI*min(1,max(0,(yard.punch-t)/.34)));
     main.position.set(-.19*punch,.13*punch,-.36*punch);
   }
   eye.aspect=cam.aspect;eye.updateProjectionMatrix();
   skyLight.intensity=.43+1.36*sunLevel.value;light.intensity=.65+1.8*sunLevel.value;
   for(const mat of [steel,brass,silver])if(!mat.envMap&&finish.architecture.envMap){mat.envMap=finish.architecture.envMap;mat.needsUpdate=true;}
   const clear=renderer.autoClear;renderer.autoClear=false;
   try{renderer.clearDepth();renderer.render(stage,eye);}finally{renderer.autoClear=clear;}
 }
 // The held and dropped meshes use the same weapon shapes as the close view.
 const worn=new Map();
 function fit(slot){
   if(![3,4,5,6].includes(slot))return;
   const id=slot===3?'axe':slot===4?(bladeAlt?'knife':'sword'):slot===5?'bow':gunAlt?'revolver':'rifle';
   const host=gear[slot];
   if(host.userData.fitted===id)return;
   if(host.userData.fitted)worn.get(host.userData.fitted).removeFromParent();
   if(!worn.has(id)){
     const m=model(id,true);
     if(m.userData.flash)m.userData.flash.visible=false;
     if(slot===6)m.rotation.x=PI/2;
     m.traverse(o=>{if(o.isMesh)o.castShadow=true;});
     worn.set(id,m);
   }
   host.geometry.setDrawRange(0,0);
   host.add(worn.get(id));host.userData.fitted=id;
 }
 return {render,fit};
})();
