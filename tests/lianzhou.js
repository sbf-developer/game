()=>{
 const check=(v,m)=>{if(!v)throw Error(m)};
 x=-12;z=10;y=ground(x,z);onkeydown({code:"KeyN"});
 check(lianzhou(x,z)&&y===8,"travel");
 const rows=[];
 for(let a=-2;a<2;a++)for(let b=-9;b<=-8;b++){
   if(!chunks.has(a+","+b))chunk(a,b);
   rows.push(chunks.get(a+","+b));
 }
 neighbourhood=rows;
 check(rows.flatMap(c=>c.actors).length===16,"population");
 for(const c of rows){
   const g=c.land.geometry,points=g.attributes.position;
   for(const o of c.objects.filter(o=>o.lotus)){
     const h=o.hall;
     // Sample interior triangles, ridge and corners against the actual vertex buffer.
     let n=0;
     for(let i=0;i<points.count;i+=3){
       const u=(points.getX(i)+points.getX(i+1)+points.getX(i+2))/3;
       const v=(points.getZ(i)+points.getZ(i+1)+points.getZ(i+2))/3;
       const w=(points.getY(i)+points.getY(i+1)+points.getY(i+2))/3;
       if(abs(w-roof(o,u,v))<.0001)n++;
     }
     check(n>=960,"roof mesh "+o.name+" "+n);
     check(blocked(o.x,o.z+2.04,o),"closed");
     x=o.x;z=o.z+3;y=8;yaw=0;keys={KeyW:true};travelX=travelZ=0;
     for(let i=0;i<55;i++){doorFrame(rows,.01);move(.01,rows);}
     check(o.unlatched&&inHall(o,x,z)&&abs(y-o.deck)<.05,"enter "+o.name);
     keys={KeyS:true};
     for(let i=0;i<80;i++)move(.01,rows);
     check(z>o.z+2.3,"exit "+o.name);
     keys={};x=o.x;z=o.z;vy=-5;y=roof(o,x,z)+.02;driftX=driftZ=0;falling=true;
     flyStep(.01,rows);
     check(!falling&&abs(y-roof(o,x,z))<.01,"touchdown "+o.name);
     keys={KeyW:true};travelX=travelZ=0;
     for(let i=0;i<38;i++)move(.01,rows);
     check(abs(y-roof(o,x,z))<.05,"walking on roof "+o.name);
     keys={};y=roof(o,x,z)+.01;glide=true;pitch=-.6;airspeed=8;vertical=-5;
     for(let step=0;step<40&&glide;step++){
       flyStep(.01,rows);
       check(y>=roof(o,x,z)-.001,"penetration "+o.name);
     }
     check(!glide&&abs(y-roof(o,x,z))<.05,"gliding "+o.name);
   }
 }
 const c=chunks.get("-1,-8"),host=c.actors[0];
 shelter=host.home;x=host.x+.6;z=host.z;y=host.y;crowns=15;energy=45;
 check(lotusCity.key("KeyE")&&personalName(host)==="Wang Mei","host");
 check(lotusCity.key("KeyF")&&crowns===13&&energy===69,"tea");
 const potter=chunks.get("-2,-9").actors[0];
 shelter=potter.home;x=potter.x;z=potter.z;lotusCity.talk(potter);
 shelter=host.home;x=host.x;z=host.z;lotusCity.talk(host);lotusCity.talk(host);
 check(crowns===19,"one-time cup delivery");
 wound(host,100);wildlife(c,.03);
 check(host.down&&remains.has(host.id)&&!lotusCity.key("KeyF"),"death");
 x=16;z=-260;y=8;check(lotusCity.key("KeyN")&&x===-12,"return");
}
