// The two districts share a boundary. Build only the exterior edges of each
// streamed half, with the same wall height and foundation at the join.
const forts=(()=>{
  const districts=[
    // centre, elevation, palette, open edge, gates [north,east,south,west]
    [48,-48,8,0,2,[0,-3,null,-3]],
    [48,-16,10,0,0,[null,null,6,null]],
    [240,-16,10,1,1,[null,null,5,-4]],
    [272,-16,12,1,3,[0,-4,null,null]]
  ];
  function district(u,v){return districts.find(d=>d[0]===u&&d[1]===v);}
  function grade(x,z,h){
    // Continue the station forecourt and keep both burial routes above the ravine.
    if(x>=30&&x<=66&&z>=-4&&z<=4)
      return mix(h,10,smooth(min(1,(x-30)/5,(66-x)/5)));
    if(x>=60&&x<=94&&z>=-60&&z<=-32)
      return mix(h,8,smooth(min(1,(94-x)/5,(-32-z)/3,(z+60)/5)));
    if(abs(x-272)<6&&z>=-39&&z<=-28)
      return mix(h,11+smooth(min(1,max(0,(z+37)/7))),smooth(min(1,(6-abs(x-272))/3)));
    for(const [u,v,y,k,open] of districts){
      const cross=k?z-v:x-u,along=(k?x-u:z-v)*(open===1||open===2?1:-1);
      const distance=max(abs(cross)-14,-along-14,along-16);
      if(distance>=3||along>16)continue;
      const base=mix(y,k?11:9,smooth(min(1,max(0,(along-12)/4))));
      // Ease into the approach roads without dropping the gate into a ditch.
      return mix(base,h,smooth(max(0,distance/3)));
    }
    return h;
  }
  function block(add,name,x,y,z,w,h,d,base=0){
    const o=add(name,x,z,.1);
    Object.assign(o,{y,wallHeight:h,solid:{a:w/2,b:d/2,base}});
    return o;
  }
  function contains(o,x,y,z,r=0){
    const s=o.solid;
    return s&&y<o.y+o.wallHeight&&y>=o.y+s.base&&abs(x-o.x)<s.a+r&&abs(z-o.z)<s.b+r;
  }
  function build(add,u,v){
    const data=district(u,v);
    if(!data)return false;
    const [,,h,k,open,gates]=data;
    const trim=k?0xb4bbb6:0xd9bf94,stone=k?0x687382:0x93806e,dark=k?0x374555:0x554539;
    const silk=k?0x28517a:0x932b30,gold=0xe6b454,roof=k?0x314155:0x763825;
    const top=(k?11:9)+4.8;
    function tower(x,z,r,gate){
      const n=k?8:12,H=top+(gate?2.45:1.55),y=ground(x,z);
      const col=block(add,"Watchtower",x,y,z,r*1.86,H-y,r*1.86);
      ring(x,y-1.6,z,r*1.16,2.4,r,stone,n);
      ring(x,y+.8,z,r,H-y-.8,r,stone,n);
      // Courses follow the tower radius, with staggered joints.
      for(let j=0;j<n;j++){
        const point=(a,b)=>[x+sin(a)*r*1.006,b,z+cos(a)*r*1.006];
        for(let row=0;row<9;row++){
          const base=y+.96+row*.53;
          if(base+.49>=H-.74)break;
          const a=(j-.5+.012)*tau/n,b=(j+.5-.012)*tau/n;
          const cut=mix(a,b,row%2?.33:.68);
          for(const [lo,hi] of [[a,cut-.008],[cut+.008,b]]){
            const c=stone+(hash(j+floor(x),row*3+floor(lo*14))>.5?0x0d0b09:-0x070707);
            tri(point(lo,base),point(hi,base),point(hi,base+.49),c);
            tri(point(lo,base),point(hi,base+.49),point(lo,base+.49),c);
          }
        }
      }
      for(const b of [y+.75,H-2.6,H-.79,H-.18])ring(x,b,z,r*1.04,.16,r*1.05,trim,n);
      for(let j=0;j<n;j++){
        const a=tau*j/n,x1=x+sin(a)*r*.951,z1=z+cos(a)*r*.951;
        if(j%2===0){
          box(x1,H-2.14,z1,.12,.87,.12,0x211c1b);
          box(x1,H-2.2,z1,.25,.082,.25,trim);
        }
        box(x1,H-.7,z1,.31,.52,.31,dark);
        if(!gate)box(x1,H,z1,.45,.69,.45,stone);
      }
      if(gate){
        ring(x,H,z,r*1.29,1.77,.08,roof,n);
        ring(x,H+1.77,z,.048,1.71,.045,dark);
        box(x+.56,H+2.56,z,1.13,.81,.047,silk);
        box(x+.6,H+2.56,z,.14,.81,.06,gold);
        col.spire={r:r*1.29,h:1.77};
      }
    }
    function path(x,z,dx,dz,count){
      for(let i=0;i<count;i++){
        const a=x+i*dx,b=z+i*dz;
        box(a,ground(a,b)-.08,b,dx?.96:2.38,.118,dz?.96:2.38,0xc0ad8e);
      }
    }
    if(v===-48){
      path(58,-51,1,0,10);path(68,-51,0,1,14);path(68,-37,1,0,13);path(80,-39,0,1,2);
      path(36,-51,1,0,12);
    }else if(u===272){
      for(let j=0;j<20;j++){
        const z=-38+j*.5;
        box(272,ground(272,z)-.13,z,2.4,.17,.51,0xad9d89);
      }
    }else if(u===48){
      path(54,-4,0,1,7);
      // The market promenade bends into the narrower guild street.
      const pt=(i,s)=>{
        const x=54-6*smooth(i/16)+s*1.33,z=-27.4-i*.96;
        return [x,ground(x,z)+.064,z];
      };
      for(let j=0;j<16;j++){
        const a=pt(j,-1),b=pt(j,1),c=pt(j+1,-1),d=pt(j+1,1);
        const shade=j%2?0xb5a284:0xc2aa88;
        tri(a,b,c,shade);tri(c,b,d,shade);
      }
    }else if(u===240){
      path(228,-20,1,0,3);path(230,-20,0,1,14);path(230,-7,1,0,17);
    }else if(u===272)path(260,-20,1,0,24);
    for(let edge=0;edge<4;edge++){
      if(edge===open)continue;
      const end=edge===(open+2)%4,vertical=edge%2===1,sign=edge===1||edge===2?1:-1;
      const start=end?-13.45:open===0||open===3?-16:-13.45;
      const finish=end?13.45:open===1||open===2?16:13.45;
      const at=(d,out=0)=>[u+(vertical?sign*(13.45+out):d),v+(vertical?d:sign*(13.45+out))];
      function rect(d,y,out,w,height,depth,color){
        const [x,z]=at(d,out);
        box(x,y,z,vertical?depth:w,height,vertical?w:depth,color);
      }
      function solid(d,w,y,H,depth,base=0){
        const [x,z]=at(d);
        block(add,base?"Gate arch":"Curtain wall",x,y,z,vertical?depth:w,H-y,vertical?w:depth,base);
      }
      function span(a,b){
        const l=b-a,mid=(a+b)/2;
        if(l<.05)return;
        const low=h-3.4;
        rect(mid,low,0,l,top-low,1.52,stone);
        rect(mid,top-.24,0,l,.24,1.75,trim);
        rect(mid,top-.52,.81,l,.18,.16,dark);
        const pieces=Math.ceil(l/4);
        for(let i=0;i<pieces;i++)solid(a+(i+.5)*l/pieces,l/pieces,low,top,1.52);
        // Stagger the masonry on both faces. Only the raised stones need geometry.
        for(let row=0;row<8;row++){
          for(let d=a+.56+(row%2)*.51;d<b-.5;d+=1.09){
            const r=hash(floor((u+d)*11)+edge,row+v);
            if(r<.44)continue;
            for(const s of [-1,1])rect(d,top-.98-row*.52,s*.766,1.045,.48,.052,r>.8?stone+0x10100e:stone-0x0b0907);
          }
        }
        const count=Math.ceil(l/1.49);
        for(let i=0;i<count;i++){
          const d=a+(i+.5)*l/count;
          rect(d,top,.51,.71,.86,.51,stone);
          rect(d,top+.86,.51,.8,.1,.59,trim);
          rect(d,top-.84,.87,.31,.43,.28,trim);
        }
      }
      const gate=gates[edge];
      if(gate===null)span(start,finish);
      else{
        span(start,gate-2.06);span(gate+2.06,finish);
        const [gx,gz]=at(gate),floorY=ground(gx,gz);
        solid(gate,4.14,floorY,top,1.6,3.55);
        rect(gate,floorY+3.55,0,4.14,top-floorY-3.55,1.6,stone);
        rect(gate,top-.18,0,4.3,.18,1.82,trim);
        for(const s of [-1,1]){
          const [a,b]=at(gate+s*3.51);
          tower(a,b,1.54,true);
          for(let j=0;j<5;j++)rect(gate+s*2.15,floorY+j*.61,0,.33,.59,1.95,trim);
          for(let j=0;j<5;j++)rect(gate+s*(1.97-j*.135),floorY+2.88+j*.14,0,.36+j*.22,.15,1.92,trim);
          rect(gate+s*1.73,floorY+2.28,1.03,.15,.46,.17,dark);
          rect(gate+s*1.73,floorY+2.34,1.1,.13,.29,.12,0xffbb4a);
        }
        // Tapered voussoirs around the arch and a raised iron grille.
        for(const side of [-1,1]){
          const vertex=(angle,r)=>{
            const [x,z]=at(gate+1.91*r*cos(angle),side*.99);
            return [x,floorY+2.42+.99*r*sin(angle),z];
          };
          for(let j=0;j<13;j++){
            const a=(j+.028)*PI/13,b=(j+.972)*PI/13;
            const r=j===6?1.38:1.24;
            const color=j===6?gold:j%2?trim:0xbaab91;
            tri(vertex(a,1),vertex(a,r),vertex(b,1),color);
            tri(vertex(b,1),vertex(a,r),vertex(b,r),color);
          }
          for(let j=-5;j<=5;j++)rect(gate+j*.32,floorY+3.09,side*.4,.057,.52,.057,0x272528);
          rect(gate,floorY+3.22,side*.4,3.54,.063,.071,0x272528);
          rect(gate,top-.72,side*1.03,.82,.84,.13,silk);
          rect(gate,top-.65,side*1.114,.12,.67,.06,gold);
          rect(gate,top-.42,side*1.114,.47,.12,.06,gold);
        }
        for(let j=-2;j<=2;j++)rect(gate+j*.85,top,.52,.52,.75,.52,stone);
        for(let j=-3;j<=2;j++)rect(gate,floorY-.03,j*.71,3.84,.061,.67,j%2?0xa38b72:0xb39c80);
      }
      if(end)for(const d of [-13.45,13.45]){
        const [x,z]=at(d);tower(x,z,1.81,false);
      }
    }
    return true;
  }
  return {build,grade,block,contains};
})();
