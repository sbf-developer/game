// Run in a fresh, started browser session.
() => {
  function check(ok, label) {
    if (!ok) throw Error(label);
  }
  const local = [...chunks.values()];
  const all = local.flatMap(c => c.objects);
  const keep = all.find(o => o.keep);
  const lodge = all.find(o => o.lodge);
  const inn = all.find(o => o.hall?.bar);
  const walk = (n) => {
    keys = {KeyW:true};
    for (let i=0;i<n&&!inside;i++) {
      doorFrame(local,0.01);
      move(0.01,local);
    }
    keys = {};
  };
  function face(o,d) {
    x=o.x;
    z=o.z+d;
    y=ground(x,z);
    yaw=vy=travelX=travelZ=0;
    pitch=-0.1;
    third=true;
    closeView=false;
  }
  face(lodge,lodge.r+1.4);
  walk(85);
  check(hypot(x-lodge.x,z-lodge.z)<lodge.r && y>=lodge.deck-0.01,"lodge entrance");
  check(lodgeWall(lodge,lodge.x+lodge.r,lodge.z),"lodge shell");
  cameraView(local);
  check(hero.visible,"lodge camera");
  face(inn,3.8);
  walk(90);
  check(inHall(inn,x,z),"inn entrance");
  cameraView(local);
  check(hero.visible && third,"inn camera");
  face(keep,5.6);
  walk(80);
  check(inside===keep,"walk into keep");
  roomFrame(0.02);
  check(hero.visible && third && court.visible,"hall view");
  onkeydown({code:"KeyV"});
  roomFrame(0.02);
  check(!third && !hero.visible,"indoor first person");
  yaw=PI;
  keys={KeyW:true};
  for(let i=0;i<20 && inside;i++) roomFrame(0.02);
  check(!inside && !third && hero.parent===scene,"walk out");
  keys={};
  onBrig(0,2.86,1.78);
  third=true;
  deckAction(true);
  check(helm.active && third,"helm view");
  cycleView();
  deckAction(true);
  check(!helm.active && !third,"helm release");
  face({x:-12,z:10},0);
  equipPick();
  check(!inside && builds.length===0,"equip only");
  for(let i=0;i<4;i++) {
    t+=0.5;
    use();
  }
  check(!inside && builds[0]?.mine,"surface excavation");
  near=builds[0];
  interact();
  check(inside?.mine,"enter mine");
  t+=0.5;
  use();
  roomFrame(0.02);
  check(inside.cells.size===2 && third,"dig in third person");
  leave();
  enter({crypt:true,name:"Crypt",branches:[{},{}],outlet:{name:"Abbey"}});
  roomFrame(0.02);
  t+=0.5;
  use();
  check(inside.mine,"extend crypt");
  leave();
  check(inside.crypt,"return to crypt");
  leave();
  t += 4;
  y = max(y, 0);
  for (let i = 0; i < 40 && flotilla.length < 2; i++) { nextBattle = 0; navalFrame(0.02); }
  check(flotilla.length>=2 && flotilla.every(s=>s.g.userData.allegiance===s.id),"fleets");
  return "PASS";
};
