
// Elevations are in compressed world units, relative to sea level.
function habitatLimit(name) {
  return ({"Horse":25,"Stag":24,"Wolf":32,"Tiger":22,"Bear":30,
    "Butterfly":14,"Dune oryx":20,"Pack camel":20})[name]??Infinity;
}
function animalPass(name,u,v,x,z){
  const h=ground(u,v);
  if(h>habitatLimit(name)&&h>=ground(x,z))return false;
  const len=hypot(u-x,v-z);
  if(len<.00001)return true;
  const grade=(h-ground(x,z))/len;
  return grade<=(name==="Alpine ibex"?2.7:name==="Snow tiger"?1.94:name==="Horse"?.72:1.04);
}
function brownBear(){
  const fur=0x5e3b27,dark=0x38261e,blond=0x986946;
  round(0,.84,-.18,.43,.455,.78,fur,16);
  round(0,.96,.35,.422,.53,.52,fur,16);
  round(0,1.05,.704,.355,.393,.43,0x68442d,14);
  round(0,1.136,.978,.31,.294,.31,fur,16);
  round(0,1.042,1.225,.17,.142,.195,blond,14);
  round(0,1.066,1.397,.103,.071,.061,0x1d1614,12);
  for(const s of [-1,1]){
    round(s*.2,1.367,.918,.098,.107,.067,dark,10);
    round(s*.2,1.372,.961,.061,.067,.039,blond,10);
    round(s*.148,1.176,1.243,.031,.034,.027,0x190f0c,10);
    for(const a of [-1,1]){
      const x=s*.242,z=a*.485;
      round(x,.677,z,.195,.381,.237,fur,12);
      ring(x,.11,z,.13,.495,.16,dark,10,1.17,0,-.045);
      round(x,.102,z+.061,.143,.105,.198,dark,12);
      for(let j=-1;j<2;j++)oval(x+j*.068,.06,z+.247,.025,.025,.063,0xbaa68a);
    }
  }
}
function dragonWalk(dt,local){
  const f=+!!keys.KeyW-!!keys.KeyS,turn=+!!keys.KeyA-!!keys.KeyD;
  yaw+=turn*dt*1.72;
  const d=f*dt*(keys.ShiftLeft?6:3.3),u=x-d*sin(yaw),v=z-d*cos(yaw);
  const h=ground(u,v);
  wyrm.moving=false;
  if(!f||h<.1||abs(h-y)>abs(d)*1.3+.005||railway.wall(u,v,h)||outsideHull(u,v))return;
  for(const c of local)for(const o of c.objects){
    if(o.gone||!o.r)continue;
    if(o.door?abs(o.x-u)<(o.hall?.width||o.r)+1&&abs(o.z-v)<(o.hall?.back||o.r)+1:
      hypot(o.x-u,o.z-v)<o.r+.91)return;
  }
  wyrm.moving=true;wyrm.stride=(wyrm.stride||0)+d*3.1;
  x=u;z=v;y=h;
}
function groundDragonKey(k){
  if(k==="KeyE"){
    wyrm.walking=false;
    for(const s of [1,-1]){
      const u=x+s*1.9*cos(yaw),v=z-s*1.9*sin(yaw);
      if(ground(u,v)>.1&&!obstructed(u,v,ground(u,v)+.6)){x=u;z=v;y=ground(u,v);break;}
    }
  }else if(k==="Space"||k==="KeyG"){
    wyrm.walking=wyrm.grounded=false;wyrm.riding=true;y+=1;pitch=.12;launch();
  }else if(k==="KeyV")cycleView();
  else if(k==="Escape")pause();
  else if(k==="KeyJ")toggleJournal();
}
