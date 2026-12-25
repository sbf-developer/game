()=>{
 const check=(v,m)=>{if(!v)throw Error(m)};
 const heavy=sampleMesh(0),light=sampleMesh(1);
 heavy.userData.speed=new Vec(3,0,0);
 exchangeImpulse(heavy,light,new Vec(-1,0,0),.01);
 const u=heavy.userData.speed.x,v=light.userData.speed.x;
 check(v>u&&u>0&&abs(propMass[0]*(3-u)-propMass[1]*v)<1e-6,"prop momentum");
 const key=code=>onkeydown({code,preventDefault(){}});
 const click=sel=>satchel.querySelector(sel).click();
 // Five places on the body: a blade, a gun or bow, a grenade, the flying eye and a tool.
 key("Digit1");check(tool===4&&!pickEquipped,"sword");key("Digit1");check(tool===0,"put away");
 key("Digit2");check(tool===6,"rifle");key("KeyI");click('[data-tab="gun"]');check(!satchel.querySelector('[data-index="8"]'),"only what fits");
 click('[data-index="shotgun"]');key("Enter");check(satchel.hidden&&gunName()==="shotgun"&&loadout.carried.gun==="shotgun","swapped in the pack");
 key("Digit1");key("Digit2");check(gunName()==="shotgun","the bar remembers");loadout.carry("rifle");check(tool===6&&gunName()==="rifle","back to the rifle");
 loadout.carry("pick");check(pickEquipped&&loadout.carried.tool==="pick","pick is a tool");key("Digit5");check(!pickEquipped&&!tool,"pick away");key("Digit5");check(pickEquipped,"pick drawn");
 key("Digit1");check(tool===4&&!pickEquipped,"sword again");
 y=85;glide=true;tool=6;use();check(!swing,"glider");
 freeDrop(15,-6);cameraView([], .02);check(gear[6].visible,"air weapon");
 canvas.onmousedown({button:2});check(aiming,"aim");use();
 check(charges[6]===4&&bolts.length===1&&falling,"shoot");
 flyStep(.04,[]);check(y<85&&falling,"continued fall");
 animateItems(1);refill();animateItems(2.6);check(charges[6]===5,"reload");
 owned[9]=true;loadout.carry("sniper");canvas.onmousedown({button:2});
 check(aiming&&document.body.dataset.sight==="scope","scope");
 key("Digit1");use();check(!aiming&&gesture.slot===4&&swing>0,"sword");
 animateItems(1);loadout.carry("bow");use();animateItems(.36);check(gesture.pending,"draw");
 key("KeyG");animateItems(.05);check(glide&&!gesture.pending,"glide cancels draw");
}
