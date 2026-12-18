// Grounded travel only. Aircraft, swimming and moving decks own their support.
const groundTravel = (() => {
  const foot = { radius: .24, height: 1.72, grade: .92, water: .12 };
  const rider = { radius: .46, height: 2.45, grade: .72, water: .12 };
  const horse = { radius: .43, height: 2.48, grade: .72, water: .32 };
  const carriage = { radius: 1.04, height: 2.56, grade: .26, water: .32 };
  const wildlife = { radius: .34, height: 1.45, grade: 1.04, water: .12 };
  const climber = { ...wildlife, grade: 2.7 };
  const tiger = { ...wildlife, grade: 1.94 };
  function profile(name){
    if(name==="Horse")return horse;
    if(name==="Wayfarer")return foot;
    if(name==="Alpine ibex")return climber;
    if(name==="Snow tiger")return tiger;
    return wildlife;
  }
  function masonry(o,u,v,h,r,height){
    const base=o.y+o.solid.base;
    return h+height>base+.001 && forts.contains(o,u,max(h,base),v,r);
  }
  function piece(p,u,v,h,body){
    if(![1,2,3,5].includes(p.kind)||h>=p.y+2.8||h+body.height<=p.y)return false;
    let a=abs(u-p.x),b=abs(v-p.z);
    if(p.turn%2)[a,b]=[b,a];
    const r=body.radius;
    if(b>=.09+r||a>=(p.kind===5 ? .105 : 1.5)+r)return false;
    return p.kind!==3||a+r>.675||h+body.height>p.y+2.19;
  }
  function built(u,v,h,body){
    return pieces.some(p=>piece(p,u,v,h,body));
  }
  // Sample the whole path, including a stationary footprint at spawn.
  // Grade is independent of frame duration. A crest between endpoints counts.
  function clear(from,u,v,body,terrain=ground){
    const length=hypot(u-from.x,v-from.z);
    if(!Number.isFinite(length)||length>64)return false;
    const steps=max(1,Math.ceil(length/.2)),stride=length/steps;
    let last=terrain(from.x,from.z);
    for(let i=1;i<=steps;i++){
      const a=mix(from.x,u,i/steps),b=mix(from.z,v,i/steps),h=terrain(a,b);
      if(!Number.isFinite(h)||h<body.water||abs(h-last)>stride*body.grade+.0001)return false;
      if(built(a,b,h,body)||animalWall(a,b,body.radius)||wildObstacle(from,a,b,body.radius,body.height,h))return false;
      if(benchTop(a,b)>h+.24)return false;
      last=h;
    }
    return true;
  }
  // Check a train of connected bodies before committing any of them.
  function footing(p,body,terrain=ground){
    const r=body.radius,h=terrain(p.x,p.z);
    if(!Number.isFinite(h)||h<body.water)return false;
    for(const [a,b] of [[r,0],[-r,0],[0,r],[0,-r]]){
      const edge=terrain(p.x+a,p.z+b);
      if(!Number.isFinite(edge)||edge<body.water||abs(edge-h)>r*body.grade+.001)return false;
    }
    return true;
  }
  function supported(p,body,terrain=ground){
    return footing(p,body,terrain)&&clear(p,p.x,p.z,body,terrain);
  }
  // The tile being built is not yet in chunks. Inspect its own colliders too.
  function spawnClear(name,u,v,objects){
    const body=profile(name),r=body.radius,h=ground(u,v);
    if(h>habitatLimit(name)||!footing({x:u,z:v},body)||railReserve(u,v)||built(u,v,h,body))return false;
    return !objects.some(o=>{
      if(o.gone)return false;
      if(o.solid)return masonry(o,u,v,h,r,body.height);
      if(o.door)return abs(u-o.x)<(o.hall?.width??(o.keep?5.3:2.1))+r+.15&&
        abs(v-o.z)<(o.hall?.back??(o.keep?5.3:2.1))+r+.15;
      return o.r&&hypot(u-o.x,v-o.z)<r+o.r;
    });
  }
  return {foot,rider,horse,carriage,profile,masonry,piece,built,clear,supported,spawnClear};
})();
