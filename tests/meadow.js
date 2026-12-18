()=>{
 const check=(v,m)=>{if(!v)throw Error(m)};
 const c=chunks.get("-1,0"),horse=c.actors.find(o=>o.name==="Horse");
 const u=horse.x,v=horse.z,h=horse.y;
 x=u;z=v+3;y=ground(x,z);
 meadowReport(u,h,v+70,34);
 check(!horse.listenUntil,"report beyond hearing range");
 meadowReport(u,h,v+30,34);
 check(horse.listenUntil>t&&!horse.startled,"distant report should only alert");
 tool=6;cam.position.set(x,y+1.5,z);cam.lookAt(x,y+20,z+1);
 action();
 check(horse.startled>t&&horse.boltAt>t,"near miss");
 graze(horse,.01);
 check(horse.x===u&&horse.z===v,"reaction delay");
 const start=horse.escape;
 x=u+8;z=v;
 for(let i=0;i<96;i++){t+=1/60;graze(horse,1/60);}
 check(start===horse.escape&&horse.hp===undefined,"noise must not steer or injure");
 check(hypot(horse.x-u,horse.z-v)>.4&&horse.stride>0,"escape movement");
 check(meadowMarks.slice(5).some(p=>p.w>t-.5),"hoof pressure");
 // Render live foliage too. WebGL reports shader errors through the console.
 for(const tile of chunks.values())woodlandFrame(tile,0);
 cam.lookAt(horse.x,h+.9,horse.z);
 renderer.render(scene,cam);
 check(renderer.getContext().getError()===0,"foliage shader");
 const neighbour=chunks.get("0,0");
 const tree={x:.15,z:12,h:4,r:.35,y:ground(.15,12)};
 neighbour.objects.push(tree);
 const actor={x:-.78,z:12,y:ground(-.78,12)};
 check(wildObstacle(actor,-.31,12,.34),"trunk across chunk seam");
 check(!wildObstacle(actor,-.81,12,.34),"moving away");
 t+=2;meadowTouch(actor,.55);
 check(tree.shakenUntil>t,"leaf brush");
 tree.gone=true;
 check(!wildObstacle(actor,-.31,12,.34),"harvested trunk still blocking");
 x=horse.x;z=horse.z;y=horse.y;saddle(horse);
 check(mounted===horse&&!horse.startled&&!horse.pace,"remount");
 meadowReport(x,y,z,52);
 check(!horse.startled,"mounted control");
}
