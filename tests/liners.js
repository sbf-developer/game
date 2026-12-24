// Fresh, active home session. Exercise actual key handlers and deck movement.
() => {
  const check=(v,m)=>{if(!v)throw Error(m)};
  const press=code=>onkeydown({code,preventDefault(){}});
  function tick(c,n) {
    for(let i=0;i<n;i++) {
      t+=.04;
      serviceRoute(c,.04);
      for(let j=0;j<4;j++) if(passageDeck) move(.01,neighbourhood);
    }
  }
  function bridge(c) {
    keys={KeyW:true};tick(c,81);keys={};
    check(passageDeck.b< -2.7,"walk to bridge "+passageDeck.b);
    press("KeyE"); keys={};
    check(c.manual,"captain handoff");
  }
  const a=zeppelin, s=submarine;
  x=a.home.x;z=a.home.z+8.4;y=ground(x,z);third=true;
  press("KeyE");
  check(passageDeck?.c===a,"land boarding");
  bridge(a);
  keys={Space:true};tick(a,120);keys={};
  check(y>28 && third,"takeoff");
  press("KeyE");keys={};
  check(!a.manual,"release");
  press("KeyG");keys={};
  check(!passageDeck && glide,"jump and glide");
  placePassenger(a,2.4,.51,0);
  press("KeyE");keys={};
  check(!glide && passageDeck?.c===a,"air boarding");
  press("KeyG");keys={};
  placePassenger(a,0,envelopeHeight(0,0)+.03,0);
  check(catchLiner(y+.1)&&passageDeck.top,"top landing");
  keys={KeyW:true};tick(a,12);keys={};
  check(passageDeck.b<-.5,"walk on envelope");
  press("KeyE");keys={};
  check(!passageDeck.top,"descend to cabin");
  shipDamage();shipDamage();shipDamage();
  tick(a,240);
  check(a.mode==="Repairs" && !a.manual && a.g.position.y>=ground(a.g.position.x,a.g.position.z),"emergency landing");
  press("KeyX");keys={};touchdown(ground(x,z));
  x=-19.5;z=-18;y=.64;
  press("KeyE");keys={};
  check(passageDeck?.c===s,"dock boarding");
  bridge(s);
  keys={KeyW:true};tick(s,142);
  keys={KeyC:true};tick(s,100);keys={};
  check(s.g.position.y < -2.9 && !swim,"dive "+s.g.position.y);
  check(s.g.position.y+.001>=linerClearance(s,s.g.position.x,s.g.position.z,s.g.rotation.y),"keel clearance");
  press("KeyX");keys={};
  check(!passageDeck && swim && y< -2,"submerged egress");
  press("KeyE");keys={};
  check(passageDeck?.c===s && !swim,"submerged boarding");
  press("KeyL");keys={};
  tick(s,560);
  check(s.mode==="Moored","dock return "+s.mode);
  press("KeyX");keys={};
  check(!swim && y===.64,"quay exit");
  const e=escort(1,true);
  scene.add(e);e.position.set(-62,0,-28);
  const ship={g:e,id:1,hp:3};
  flotilla.push(ship);
  x=-58;z=-28;y=-1.05;swim=true;
  press("KeyE");keys={};
  check(!swim && abs(y-escortDeck(x,z))<.1,"escort boarding");
  const dz=z;moveEscort(ship,.04);
  check(z!==dz && Number.isFinite(escortDeck(x,z)),"moving deck");
  x=-12;z=10;y=ground(x,z);yaw=pitch=0;
  equipPick();
  for(let i=0;i<4;i++){t+=.5;use()}
  const o=builds.at(-1);
  if (!neighbourhood.some(c=>c.objects.includes(o))) neighbourhood.push({objects:builds,actors:[]});
  check(o.portal && o.preview,"visible mine");
  third=false;cameraView(neighbourhood);previewMines();
  check(o.portal.visible,"gallery preview");
  keys={KeyW:true};
  for(let i=0;i<80 && !inside;i++)move(.01,neighbourhood);
  check(inside===o,"mine entrance");
  keys={};yaw=0;dig();roomFrame(.01);
  check(o.cells.size===2,"gallery extended");
  yaw=PI;keys={KeyW:true};
  for(let i=0;i<8 && inside;i++)roomFrame(.03);
  check(!inside && o.preview.geometry.attributes.position.count>0,"mine exit");
  inside=o;
  try {
    check(Array.from({length:250},(_,n)=>vein(n,0,0)).every(k=>k<3),"no shallow precious ores");
  } finally { inside=null; }
  x=vessel.position.x;z=vessel.position.z;y=.43;falling=true;vy=-2;
  flyStep(.01,neighbourhood);
  check(skiffRide?.g===vessel && !sailing,"land on skiff");
  skiffKey("KeyE");check(sailing && commanded===vessel && !skiffRide,"take the oars");
  return "PASS";
};
