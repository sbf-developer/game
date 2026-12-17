()=>{
 const check=(v,m)=>{if(!v)throw Error(m)};
 const heavy=sampleMesh(0),light=sampleMesh(1);
 heavy.userData.speed=new Vec(3,0,0);
 exchangeImpulse(heavy,light,new Vec(-1,0,0),.01);
 const u=heavy.userData.speed.x,v=light.userData.speed.x;
 check(v>u&&u>0&&abs(propMass[0]*(3-u)-propMass[1]*v)<1e-6,"prop momentum");
 const key=code=>onkeydown({code,preventDefault(){}});
 const click=sel=>satchel.querySelector(sel).click();
 key("KeyI");click("[data-pick]");key("Escape");check(!satchel.hidden&&!choosingPick,"cancel");
 click("[data-pick]");click('[data-key="Digit5"]');
 check(pickEquipped&&owned[4]&&pickSlot===4,"store sword");
 key("Digit7");check(tool===6&&!pickEquipped,"rifle");
 key("Digit5");check(pickEquipped,"recall pick");
 key("KeyI");click('[data-index="8"]');key("Enter");
 check(tool===4&&!pickEquipped&&pickSlot===null,"restore sword");
 y=85;glide=true;tool=6;use();check(!swing,"glider");
 freeDrop(15,-6);cameraView([], .02);check(gear[6].visible,"air weapon");
 canvas.onmousedown({button:2});check(aiming,"aim");use();
 check(charges[6]===4&&bolts.length===1&&falling,"shoot");
 flyStep(.04,[]);check(y<85&&falling,"continued fall");
 animateItems(.55);refill();animateItems(1.7);check(charges[6]===5,"reload");
 owned[9]=true;key("Digit0");canvas.onmousedown({button:2});
 check(aiming&&document.body.dataset.sight==="scope","scope");
 key("Digit5");use();check(!aiming&&gesture.slot===4&&swing>0,"sword");
 animateItems(1);key("Digit6");use();animateItems(.36);check(gesture.pending,"draw");
 key("KeyG");animateItems(.05);check(glide&&!gesture.pending,"glide cancels draw");
}
