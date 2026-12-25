// A district owns its exterior edges. Adjacent parcels share roads, never walls.
const forts=(()=>{
  // Centre, ground height, culture, gates in north/east/south/west order.
  const districts=[
    [16,-16,10,0,[null,null,0,null]],
    [16,-48,8,0,[null,null,null,null]],
    [48,-48,8,0,[0,-3,null,null]],
    [48,-16,10,0,[null,null,6,null]],
    [208,-16,10,1,[null,null,0,null]],
    [240,-16,10,1,[null,null,5,null]],
    [272,-16,12,1,[0,-4,null,null]]
  ];
  function district(u,v){return districts.find(d=>d[0]===u&&d[1]===v);}
  function grade(x,z,h){
    // Build on broad terraces, then blend the shoreline into the original coast.
    if(x>=-11&&x<=104&&z>=-105&&z<=5){
      if(x<=0&&z>=0)return h;
      const blend=(lo,hi,q)=>smooth(min(1,max(0,(q-lo)/(hi-lo))));
      const base=8+2*blend(-37,-31,z);
      const east=62+31*blend(-76,-58,z)*(1-blend(-38,-27,z));
      const north=-63-29*blend(20,35,x)*(1-blend(61,74,x));
      const rim=max(-x,x-east,north-z,z-1);
      const coast=1-blend(0,10,rim+min(1,max(0,rim*.23))*2.4*sin(.32*x+.21*z));
      let elevation=mix(h,base,coast);
      if(z>=-4&&x>=10&&x<=62)elevation=mix(elevation,10,blend(0,4,min(x-10,62-x)));
      if(z< -60&&x>30&&x<66)elevation=mix(elevation,8,blend(0,4,min(x-30,66-x,-z-60,z+98)));
      // Leave the harbour and the outdoor practice yard at their original grades.
      if(x<12&&z>-4)elevation=mix(elevation,h,blend(-4,0,z)*(1-blend(0,6,x)));
      return elevation;
    }
    if(x>=181&&x<=334&&z>=-45&&z<=10){
      // A low station-side embankment carries the footpath clear of the tracks.
      if(z>=0){
        const edge=min(1,(x-181)/12,(334-x)/16);
        const rise=2*smooth(min(1,max(0,(x-251)/10)));
        return mix(h,10+rise*(1-smooth(z/10)),smooth(edge)*(1-smooth(max(0,(z-5)/5))));
      }
      const terrace=10+2*smooth(min(1,max(0,(x-251)/10)));
      const rim=max(193-x,x-318,-31-z,z);
      const level=mix(terrace,h,smooth(min(1,max(0,rim/12))));
      if(abs(x-272)<6&&z>=-39&&z<=-28)
        return mix(level,11+smooth(min(1,max(0,(z+37)/7))),smooth(min(1,(6-abs(x-272))/3)));
      return level;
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
    const [,,h,k,gates]=data;
    const trim=k?0xb4bbb6:0xd9bf94,stone=k?0x687382:0x93806e,dark=k?0x374555:0x554539;
    const silk=k?0x28517a:0x932b30,gold=0xe6b454,roof=k?0x314155:0x763825;
    const top=(k?11:9)+4.8;
    function tower(x,z,r,gate){
      const n=k?8:12,H=top+(gate?2.45:1.55),y=ground(x,z);
      const col=block(add,"Watchtower",x,y,z,r*1.86,H-y,r*1.86);
      ring(x,y-6,z,r*1.16,6.8,r,stone,n);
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
    if(u===48&&v===-48){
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
      street(245,-5,245,2,3);
      street(220,2,245,2,2);
      path(224,-20,1,0,7);path(230,-20,0,1,14);path(230,-7,1,0,17);
    }else if(u===272){street(246,-7,246,-20);street(246,-20,260,-20);path(260,-20,1,0,24);}
    const borders=[!district(u,v-32),!district(u+32,v),!district(u,v+32),!district(u-32,v)];
    for(let edge=0;edge<4;edge++){
      if(!borders[edge])continue;
      const vertical=edge%2===1,sign=edge===1||edge===2?1:-1;
      const start=borders[vertical?0:3]?-13.45:-16;
      const finish=borders[vertical?2:1]?13.45:16;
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
        const low=h-7.5;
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
      if(!vertical)for(const d of [start,finish]){
        if(abs(d)===16)continue;
        const [x,z]=at(d);tower(x,z,1.81,false);
      }
    }
    return true;
  }
  return {build,grade,block,contains,district};
})();


// Inlay streets on the same triangles used for terrain contact.
function street(x,z,X,Z,width=2.3){
  const n=Math.ceil(hypot(X-x,Z-z)*3),angle=Math.atan2(Z-z,X-x);
  streetWater.push([x,z,X,Z,width]); // scars.js lays rain on it
  function point(i,r){
    const u=mix(x,X,i/n)-r*sin(angle),v=mix(z,Z,i/n)+r*cos(angle);
    return [u,ground(u,v)+.085,v];
  }
  for(let i=0;i<n;i++){
    const w=width/2;
    for(const [a,b,col] of [[-w-.12,-w,0x867869],[-w,w,i%2?0xbfac91:0xb8a285],[w,w+.12,0x867869]]){
      const A=point(i,a),B=point(i,b),C=point(i+1,a),D=point(i+1,b);
      tri(A,B,C,col);tri(C,B,D,col);
    }
  }
}
function townSquare(add,X,Z,k){
  function shop(x,z){
    stall(x,ground(x,z),z,k);add("Market",x,z,1.52);
  }
  function tree(x,z){
    const h=ground(x,z);
    box(x,h,z,1.42,.25,1.42,0x867263);
    const begin=pos.length;
    maple(x,h,z,4.7,0x628042);
    Object.assign(add("Linden",x,z,.48,4.7),{begin,end:pos.length});
  }
  function fountain(x,z){
    const y=ground(x,z);
    ring(x,y,z,1.95,.28,1.95,0x857a69,16);
    ring(x,y+.28,z,1.76,.39,1.83,0xc0ad8e,16);
    ring(x,y+.67,z,1.64,.01,.01,0x468d98,24);
    ring(x,y+.68,z,.49,1.26,.24,0xb8a288,12);
    ring(x,y+1.94,z,.34,.31,1,0xd4c19e,16);
    ring(x,y+2.25,z,1,.04,.01,0x6ab4bc,16);
    for(let i=0;i<8;i++){
      const a=i*PI/4;
      ring(x+cos(a)*1.23,y+.68,z+sin(a)*1.23,.036,1.6,.02,0x96d5d9,5,1,-cos(a)*.26,-sin(a)*.26);
    }
    round(x,y+2.49,z,.23,.33,.23,0xc39349,9);
    add("Court fountain",x,z,1.84).wallHeight=2.8;
  }
  if(k===1){
    street(208,2,208,-11);street(208,2,220,2,2);street(200,-9,223,-9);
    street(222,-9,222,-20);street(222,-20,229,-20);
    shop(214,-7);tree(199,-16);tree(218,-17);
    return;
  }
  if(Z===-32){
    street(16,1,16,-11,3.8);street(7,-10,32,-10);
    street(31,-10,31,-32);street(24,-22,31,-22);street(31,-10,39,-10);street(39,-10,39,-18,1.56);street(39,-18,43,-18,1.56);
    // Continue the carriage road along the cafe and around both bends.
    street(38,-13.5,38,-24.5,2.3);
    for(const s of [-1,1])for(let i=0;i<24;i++){
      const pt=(j,r)=>[34.5+r*cos(j*PI/24),10.095,-19+s*(5.5+r*sin(j*PI/24))];
      const A=pt(i,2.35),B=pt(i,4.65),C=pt(i+1,2.35),D=pt(i+1,4.65);
      const shade=i%2?0xbfac91:0xb8a285;
      tri(A,B,C,shade);tri(B,D,C,shade);
    }
    street(12,-10,12,-32,1.65);street(12,-26,19,-26,1.6);
    shop(22,-6.8);shop(27,-6.8);tree(20,-8.7);tree(6,-10);
    // A sheltered traders’ arcade overlooks the station road.
    for(const x of [22,27]){
      for(let j=0;j<3;j++){
        const a=x-.84+j*.81;
        box(a,10,-5.27,.71,.52,.57,0x855536);
        box(a,10.48,-5.27,.75,.08,.61,0xaf8055);
        for(let l=0;l<6;l++)round(a+(l%3-1)*.19,10.615,-5.38+.2*floor(l/3),.105,.096,.104,[0xb14331,0xcfa03a,0x89a542][j],6);
      }
      forts.block(add,"Produce crates",x,10,-5.27,2.4,.62,.65);
    }
    // Pairs of standards mark the route from the rail platform to the keep.
    for(const s of [-1,1])for(const v of [-5,-9]){
      const x=16+s*2.7;
      ring(x,10,v,.095,3.65,.065,0x5d402c);
      box(x+s*.46,12,v,.92,1.54,.06,0x8c2935);
      box(x+s*.46,12,v,.14,1.54,.075,0xe1b360);
      round(x,13.7,v,.13,.18,.13,0xe1b360);
      add("Royal standard",x,v,.11).wallHeight=3.7;
    }
  }else{
    street(7,-39,31,-39,3);street(31,-39,31,-32);
    street(12,-39,12,-32);street(31,-39,31,-51);
    street(9,-49,36,-51);street(17,-59,17,-39);
    for(let i=0;i<10;i++)for(let j=0;j<8;j++)
      box(14+i,8.05,-48+j,.991,.018,.99,(i+j)%2?0xc7b394:0xbda991);
    fountain(18.5,-44.5);
    for(const x of [15.6,24])for(const z of [-55,-42])tree(x,z);
    shop(17,-37);shop(25,-35);
    for(const s of [-1,1]){
      const x=18.5+s*3.58;
      box(x,8.42,-44.5,.51,.12,2.52,0x72442c);
      for(const d of [-1,1])box(x,8,-44.5+d,.36,.45,.26,0x8c7764);
      forts.block(add,"Stone bench",x,8,-44.5,.51,.54,2.52);
    }
  }
}
function outerFarm(add,X,Z,k){
  const north=k===0,ox=X+16,oz=Z+16;
  if(north){
    street(ox,Z+4,ox,Z+35,3.1);street(X+6,Z+13,X+25,Z+13);
  }else{
    street(X-4,oz-4,X+27,oz-4);street(X+18,Z+9,X+18,Z+27);
  }
  // A timber hay shed on the sheltered end of the farm lane.
  const a=north?ox+1:X+25,b=north?Z+5:oz;
  const h=ground(a,b);
  for(const s of [-1,1])for(const j of [-1,1]){
    box(a+s*1.9,h,b+j*1.31,.19,2.55,.19,0x624329);
    add("Hay barn post",a+s*1.9,b+j*1.31,.16).wallHeight=2.55;
  }
  for(const s of [-1,1]){
    const p=[a,h+3.46,b-1.73],q=[a,h+3.46,b+1.73],r=[a+s*2.35,h+2.42,b-1.73],w=[a+s*2.35,h+2.42,b+1.73];
    tri(p,q,r,0x86412b);tri(r,q,w,0x944932);
    for(let i=0;i<3;i++){
      const v=b-1+i;
      box(a+s*.73,h,v,1.35,.86,.92,0xc59340);
      for(const d of [-.38,.38])box(a+s*.73+d,h,v,.05,.875,.94,0x725535);
    }
  }
  forts.block(add,"Hay stores",a,h,b,2.86,.89,2.98);
  // Wheat and barley grow in strips separated by cart lanes.
  for(const s of [-1,1])for(let i=0;i<7;i++){
    const x=north?ox+s*(4+i*1.35):X+5+i*1.4,z=north?Z+22:oz-4+s*6.2;
    const length=north?12:8;
    const start=pos.length;
    for(let j=0;j<length;j++){
      const v=z+j-length*.5,h=ground(x,v);
      box(x,h-.16,v,1.21,.23,1.02,0x76513b);
      for(let m=0;m<8;m++){
        const a=x+.81*(hash(j+i*31,m)-.5),b=v-.42+m*.12;
        const height=.59+.21*hash(j,m*5+i);
        ring(a,h,b,.033,height,.019,0x939036,4,1,.055);
        oval(a+.055,h+height,b,.073,.18,.064,s>0?0xe4b54e:0xc9a058,5);
      }
    }
    // A row is collected as one plot, using the existing harvest ledger.
    Object.assign(add("Harvest row",x,z),{crop:true,kingdom:k,begin:start,end:pos.length});
  }
  for(const side of [-1,1]){
    const x=north?ox+side*2.8:X+15,z=north?Z+17:oz-4+side*6.2;
    for(let i=0;i<5;i++){
      const u=north?x:X+4+i*2.6,v=north?z+i*2.45:z+side*4.85,h=ground(u,v);
      box(u,h,v,.17,1.02,.17,0x60422a);
      if(i===4)continue;
      for(const l of [.33,.74])box(u+(north?0:1.3),h+l,v+(north?1.225:0),north?.11:2.6,.12,north?2.45:.11,0x855835);
      forts.block(add,"Field fence",u+(north?0:1.3),h,v+(north?1.225:0),north?.18:2.6,1,north?2.45:.18);
    }
  }
}
