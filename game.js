let x = -12,
  z = 10,
  y = ground(x, z),
  yaw = 0.18,
  pitch = -0.055,
  vy = 0,
  climb = null,
  active = false;
let keys = {},
  near = null,
  tool = 0,
  qualityIndex = 1,
  until = 0,
  t = 0,
  last = 0,
  swim = false;
const tools = ["Journal", "Spade", "Seeds", "Axe", "Sword", "Bow"],
  found = new Set(),
  plants = [],
  holes = [];
const levels = ["Economy", "Balanced", "High"];
bag.Stone = 0;
initOutfitters();
let resolutionFactor = 1,
  elapsed = 0,
  samples = 0,
  redraw = true;
// Adjust slowly and leave High at the selected resolution.
let settleUntil = 0;
function adapt(seconds) {
  if (!prefs.auto || !active || !atlas.hidden || qualityIndex === 2 || inside || seconds > 0.2)
    return;
  elapsed += seconds;
  samples++;
  if (elapsed < 3) return;
  let fps = samples / elapsed,
    previous = resolutionFactor;
  elapsed = 0;
  samples = 0;
  if (fps < 29) { resolutionFactor = max(0.72, resolutionFactor - 0.14); settleUntil = t + 45; }
  else if (fps > 56 && t > settleUntil && !glide && !falling) resolutionFactor = min(1, resolutionFactor + 0.07);
  if (previous !== resolutionFactor) resize();
}
function resize() {
  redraw = true;
  let scale =
    min(prefs.scale > 100 ? 2 : 1, ([850, 1200, 1800][qualityIndex] / innerWidth) * prefs.scale / 100) * resolutionFactor;
  renderer.setSize(innerWidth * scale, innerHeight * scale, false);
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  renderer.shadowMap.enabled = qualityIndex > 0 && prefs.shadows;
  renderer.shadowMap.needsUpdate = true;
  scene.fog.density = [0.009, 0.0068, 0.0052][qualityIndex];
  quality.textContent = "Graphics: " + levels[qualityIndex].toLowerCase();
}
onresize = resize;
resize();
quality.onclick = () => {
  resolutionFactor = 1;
  elapsed = 0;
  samples = 0;
  prefs.quality = qualityIndex = (qualityIndex + 1) % 3;
  resize();
  say(levels[qualityIndex]);
  rehearsal.switched();
};
let streamKey = "";
let streamRest = 0;
function stream(initial) {
  const [atX, atZ] = drone.centre();
  let a = floor(atX / size),
    b = floor(atZ / size),
    r = qualityIndex + 4,
    missing = [];
  let id = [a, b, r].join();
  if (!initial && id === streamKey) return;
  for (let [key, c] of chunks) {
    if (hypot(a - c.a, b - c.b) > r + 0.8) {
      scene.remove(c.land);
      c.land.geometry.dispose();
      c.cover?.geometry.dispose();
      for (let o of c.actors)
        if (o !== mounted && o !== parked) {
          scene.remove(o.body);
          o.coat?.dispose();
          o.walkCloth?.dispose();
        }
      chunks.delete(key);
    }
  }
  for (let i = -r; i <= r; i++)
    for (let j = -r; j <= r; j++) {
      if (hypot(i, j) <= r + 0.45 && !chunks.has([a + i, b + j].join()))
        missing.push([a + i, b + j, hypot(i, j)]);
    }
  missing.sort((a, b) => a[2] - b[2]);
  // Building a tile takes several milliseconds. Space distant ones apart so
  // fast travel does not drop consecutive frames.
  if (!initial && glide && missing.length && missing[0][2] > 2.6 && ++streamRest % 4) return;
  if (initial || missing.length <= 1) streamKey = id;
  for (let [u, v] of missing.slice(0, initial ? Infinity : 1)) chunk(u, v);
}
function say(s) {
  msg.textContent = s;
  until = t + 3;
}
function journal() {
  book.innerHTML =
    "<b>Field journal　 " +
    found.size +
    "/12</b><br>" +
    Object.entries(bag)
      .map(([k, v]) => k + " " + v)
      .join(" · ") +
    "<hr>" +
    [...found].join("<br>") +
    (found.size >= 12 ? "<br>✦ Atlas complete" : "");
  renderTies();
}
let plantID = 0,
  shelter = null;
function interact() {
  if (mounted) return dismount();
  if (inside) return leave();
  if (sailing) return standInSkiff(commanded || vessel);
  if (climb) {
    climb = null;
    vy = 3;
    return;
  }
  if (glide) return;
  if (carried) return setDown();
  if (closestLog()) return carry(closestLog());
  let dropped = nearbyDrop();
  if (dropped) return recover(dropped);
  if (!near || near.gone)
    return say("Move closer to a plant, animal or building");
  let o = near;
  if (!o.down && recordSpecies(o)) return;
  found.add(o.name);
  journal();
  if (o.clan) return toggleHearth(o);
  if (o.name === "Wind spire") return rideWind();
  if (o.name === "Horse" && !o.down) return saddle(o);
  if (o.down) {
    if (hypot(o.x - x, o.z - z) > 3) return say("Move closer to gather");
    remains.delete(o.id);
    if (o === parked) parked = null;
    if (o.name === "Wayfarer") {
      const coins = 5 + floor(13 * hash(o.ox, o.oz));
      crowns += coins;
      harvested.add(o.id);
      erase(o);
      near = null;
      return say("Purse · +" + coins + " crowns");
    }
    gather(o, "Provisions", o.name === "Gull" ? 1 : 3);
    return;
  }
  if (o.keep || o.open || o.cave) return handleDoor(o);
  if (o.door) return enter(o);
  if (o.crop) return gather(o, "Provisions", 2);
  if (o.name === "Berry bush") return gather(o, "Provisions", 2);
  if (o.name === "Market") return packKey("KeyI");
  if (o.h) {
    let d = hypot(x - o.x, z - o.z) || 1;
    x = o.x + ((x - o.x) * 0.68) / d;
    z = o.z + ((z - o.z) * 0.68) / d;
    y = max(y, ground(x, z));
    orbit = Math.atan2(x - o.x, z - o.z);
    climb = o;
    o.shakenUntil = t + 5;
    vy = 0;
    swim = false;
    say("W / S　 Climb　　 Space　 Leap away");
  } else if (o.name === "Wayfarer") talk(o);
  else if (o.name === "Hearth cottage")
    say("Warm firelight spills through the shutters.");
  else if (o.body) {
    o.phase += PI;
    say(o.name + "　 ·　 Observed");
  } else if (o.begin !== undefined) gather(o, "Herbs");
  else say(o.name + "　 ·　 Recorded");
}
function use() {
  if (realm !== "home" || mounted || civic.reading || civic.sitting || wyrm.walking) return;
  if (!atlas.hidden||alps.ride||alps.kit) return;
  if(inside?.keep)return company.strike();
  if(sailing||passageDeck||railway.aboard||balloonRide||helm.active)return tool>=3?action():company.strike();
  if (heldProp) return propAction();
  if (sideWindow() && !broken.has(sideWindow())) return vault();
  if (design) return buildPart();
  if (carried) return processLog();
  if (pickEquipped && (!inside || inside.mine || inside.cave || inside.crypt)) return workPick();
  if (inside?.cave) return takeCrystal();
  if (inside) return inside.mine ? dig() : leave();
  if (!tool) {
    if (!readyPose() || yard.punch > t) return;
    yard.punch = t + 0.34;
    return resolveAction();
  }
  if (swim || climb || glide || (falling && tool < 3)) return;
  if (tool >= 3) return action();
  let u = x - 1.8 * sin(yaw),
    v = z - 1.8 * cos(yaw),
    w = ground(u, v);
  if (w < 0.1) return say("Find dry soil");
  if (tool === 1) {
    if(obstructed(u,v,w+.15)||holes.some(o=>hypot(u-o.u,v-o.v)<1.2))return say("Find a clear patch of soil");
    if(holes.length>=30){
      const old=holes.shift();
      remove(old.m);tillSoil(old.u,old.v,-1);
    }
    tillSoil(u,v,1);
    w=ground(u,v);
    oval(u, w + 0.012, v, 0.65, 0.065, 0.6, 0x634331);
    let m = mesh();
    scene.add(m);
    holes.push({ u, v, m, base:w });
    say("Soil prepared　 ·　 Press 3 then click to plant");
  } else {
    let i = holes.findIndex((o) => hypot(u - o.u, v - o.v) < 1);
    if (i < 0) return say("Prepare soil with the spade first");
    let o = holes.splice(i, 1)[0];
    remove(o.m);
    tillSoil(o.u,o.v,-1);
    maple(0, 0, 0, 4, 0xd66a7a);
    let m = mesh(landscape);
    windWeights(m, [
      { begin: 0, end: m.geometry.attributes.position.count * 3, y: 0, h: 4 },
    ]);
    m.position.set(o.u, ground(o.u, o.v), o.v);
    scene.add(m);
    plants.push({
      m,
      born: t,
      id: "planted" + ++plantID,
      name: "Rosewood",
      x: o.u,
      z: o.v,
      y: m.position.y,
      h: 4,
      r: 0.28,
      planted: true,
    });
    m.castShadow = true;
    if (plants.length > 40) remove(plants.shift().m);
    found.add("Rosewood");
    journal();
    say("Rosewood planted");
  }
}
function remove(m) {
  scene.remove(m);
  m.geometry.dispose();
}
function pause() {
  guide.hidden = true;
  book.hidden = true;
  wristLine.release();
  focusView(false);
  inspecting = false;
  freeCursor = false;
  active = false;
  dialogue.stop();
  setMix();
  keys = {};
  menu.hidden = false;
  hud.hidden = true;
  start.textContent = "Resume";
  if (document.pointerLockElement) document.exitPointerLock();
}
let mouseReady = 0;
function lock() {
  canvas.requestPointerLock?.()?.catch(() => say("Drag to look around"));
}
start.onclick = () => {
  satchel.hidden = true;
  active = true;
  enableSound();
  menu.hidden = true;
  hud.hidden = false;
  lock();
};
document.onpointerlockchange = () => {
  mouseReady = performance.now() + 120;
  if (!document.pointerLockElement && active && satchel.hidden && !freeCursor)
    pause();
};
onblur = pause;
let inspecting = false,
  lookAround = 0,
  lookElevation = 0;
canvas.oncontextmenu = (e) => e.preventDefault();
onmouseup = (e) => {
  if (e.button === 1) wristLine.release();
  if (e.button === 2) {
    combat.guard(false);
    inspecting = false;
    if (prefs.holdAim) focusView(false);
  }
};
canvas.onmousedown = (e) => {
  if (!guide.hidden) return;
  if (!book.hidden) {
    toggleJournal();
    return;
  }
  if (e.button === 1) {
    e.preventDefault();
    return wristLine.hook();
  }
  if (
    e.button === 2 &&
    active &&
    realm === "home" &&
    tool >= 5 &&
    !inside &&
    !ascend &&
    !glide &&
    !swim && !climb && !heldProp && !carried && satchel.hidden
  )
    return focusView(prefs.holdAim || !aiming);
  if (e.button === 2 && active && realm === "home" && (tool === 3 || tool === 4) && readyPose() && satchel.hidden)
    return combat.guard(true);
  if (e.button === 2 && third && realm === "home" && !ascend && !inside) {
    inspecting = true;
    return;
  }
  if (e.button !== 0) return;
  if (freeCursor) {
    cursorMode(false);
    return;
  }
  if (!satchel.hidden || ascend) return;
  if (document.pointerLockElement) realm === "home" ? use() : awayAction();
  else lock();
};
onmousemove = (e) => {
  if(civic.reading)return;
  if (!guide.hidden) return;
  if (
    active &&
    performance.now() > mouseReady &&
    (document.pointerLockElement || e.buttons)
  ) {
    if (!satchel.hidden) return;
    if (realm === "space" && cruise && abs(e.movementX) + abs(e.movementY) > 12)
      cruise = false;
    if (inspecting && third && realm === "home" && !ascend) {
      lookAround -= e.movementX * 0.006;
      lookElevation = max(-1, min(1, lookElevation - e.movementY * 0.004));
      return;
    }
    const flying = ascend || (glide && realm === "home");
    if (flying)
      mouseBank = max(-0.72, min(0.72, mouseBank - e.movementX * 0.009));
    const precision=(aiming ? (tool===9 ? .32 : .68)*prefs.aim/100 : 1)*prefs.look/100, tiltWay=prefs.invert?-1:1;
    yaw -= e.movementX * precision * (flying ? 0.0041 : 0.0023);
    pitch =
      glide && realm === "home" && !ascend
        ? pitch - e.movementY * 0.0037 * tiltWay * prefs.look / 100
        : max(-1.565, min(1.565, pitch - e.movementY * precision * tiltWay * 0.0023));
  }
};
canvas.onwheel = (e) => {
  if(civic.reading)return civic.scroll(e.deltaY);
  if (!guide.hidden) return;
  if (active && third && realm === "home")
    ((closeView = false),
      (zoom = max(0.65, min(10, zoom + Math.sign(e.deltaY) * 0.65))));
};
onkeyup = (e) => {
  keys[e.code] = false;
  if (e.code === "KeyF") wristLine.release();
};
let priorCursor = false;
function toggleHelp() {
  if (guide.hidden) {
    priorCursor = freeCursor;
    guide.hidden = false;
    inspecting = false;
    focusView(false);
    wristLine.release();
    cursorMode(true);
    guide.scrollTop = 0;
    guide.focus();
  } else {
    guide.hidden = true;
    cursorMode(priorCursor);
  }
}
guide.querySelector("button").onclick = toggleHelp;
onkeydown = (e) => {
  if(civic.reading){
    if(!e.repeat&&(e.code==="KeyP"||e.code==="Escape"))civic.close();
    if(e.code==="ArrowDown"||e.code==="ArrowUp")civic.scroll(e.code==="ArrowDown"?72:-72);
    return;
  }
  if (!guide.hidden) {
    if (!e.repeat && ["Escape", "KeyH"].includes(e.code)) toggleHelp();
    return;
  }
  if (
    active &&
    !e.repeat &&
    e.code === "KeyH" &&
    book.hidden &&
    satchel.hidden &&
    atlas.hidden
  )
    return toggleHelp();
  let k = e.code;
  if (
    aiming &&
    (/Digit/.test(k) || ["KeyI", "KeyG", "KeyV", "KeyO"].includes(k))
  )
    focusView(false);

  if (e.repeat) return;
  if (dialogue.panel.open) return;
  if (k === "F9") {
    e.preventDefault();
    return dialogue.cycle();
  }
  if (k === "F8") {
    dialogue.stop(false);
    e.preventDefault();
    soundControl.click();
    return;
  }
  if (k === "KeyQ") quality.onclick();
  if (!active) return;
  if (ascend) {
    keys[k] = true;
    return suitInput(k);
  }
  if (!book.hidden) {
    if (k === "KeyJ" || k === "Escape") toggleJournal();
    return;
  }
  if (k === "Tab") {
    e.preventDefault();
    if (satchel.hidden) cursorMode(!freeCursor);
    return;
  }
  if (packKey(k)) return;
  if (realm !== "home") {
    keys[k] = true;
    return spaceKey(k);
  }
  if (k === "KeyM" && !inside) {
    atlas.hidden = !atlas.hidden;
    keys = {};
    if (!atlas.hidden) {
      survey();
      chart();
    }
    return;
  }
  if (!atlas.hidden) {
    if (k === "Equal" || k === "Minus") {
      mapScale = max(1, min(4, mapScale * (k === "Minus" ? 2 : 0.5)));
      chart();
    }
    if (k === "Escape") {
      atlas.hidden = true;
      pause();
    }
    return;
  }

  keys[k] = true;
  if (drone.watching) return drone.key(k);
  if (inside) {
    if (inside.keep && k === "KeyE" && speakAtCourt()) return;
    if (k === "KeyV") return cycleView();
    if (k === "KeyR" && (inside.cave || inside.crypt)) return equipPick();
    if (
      inside.keep &&
      k === "Space" &&
      abs(roomX) > 6.7 &&
      abs(roomZ + 1.23) < 1.3
    )
      return castOff();
    if (inside.keep && k === "KeyY" && roomX > 5) return council();
    if (k === "Escape" || k === "KeyE") leave();
    else if (inside.cave && k === "KeyF") takeCrystal();
    else if (k === "KeyT" && !inside.mine && !inside.cave) rest();
    else if (inside.mine && (k === "KeyR" || k === "KeyF")) dig();
    return;
  }
  if (!heldProp && atSupply() && /^Digit[1-7]$/.test(k)) {
    yardPreview[yard.index].visible = false;
    yard.index = Number(k.at(-1)) - 1;
    yardPreview[yard.index].visible = true;
    say(yardKinds[yard.index] + " · Y Take");
    return;
  }
  if(wyrm.walking)return groundDragonKey(k);
  if(k==="KeyT"&&!shelter&&!railway.aboard&&company.talk())return;
  if(k==="KeyT"&&railway.aboard&&!railway.atBar()&&company.talk())return;
  if (drone.key(k)) return;
  if(k==="KeyY"&&shelter?.name==="Crown granary")return kingdoms.supply();
  if(alps.key(k))return;
  if(canopySeat){
    if(k==="Space"||k==="KeyG"){releaseCanvas(k==="Space");if(k==="KeyG")launch();return;}
    if(!["Escape","KeyV","KeyJ"].includes(k))return;
  }
  if (skiffKey(k)) return;
  if (civic.key(k) || lotusCity.key(k) || railway.key(k) || linerKey(k) || rangeKey(k) || basketKey(k)) return;
  if (!design && !carried && !heldProp && feel.key(k)) return;
  if (k === "KeyE" && shelter?.hall?.bar && z < shelter.z - 2.45) {
    const host = neighbourhood.flatMap(c=>c.actors).find(o=>o.pub===shelter && o.role==="Innkeeper" && !o.down);
    if (crowns < 3) return host ? dialogue.speak(host,"Supper costs three crowns.") : say("A meal costs 3 crowns");
    crowns -= 3;
    bag.Provisions++;
    if (host) return dialogue.speak(host,"There you are. Enjoy your supper.",{note:"+1 food"});
    return say("Warm supper · +1 food");
  }
  if (k === "KeyE" && (wyrm.riding || dragonNear())) return rideDragon();
  if (wyrm.riding && k === "KeyG") return rideDragon();
  if (wyrm.riding && ["KeyO", "KeyF"].includes(k)) return;
  if (annex.key(k) || banner.key(k)) return;
  if (k === "KeyE" && (spans.use() || works.use() || foundry.use() || annex.use())) return;
  if (k === "KeyE" && deckAction(true)) return;
  if (k === "KeyE" && nearbySkiff()) return standInSkiff(nearbySkiff());
  if (helm.active && k !== "KeyV" && k !== "Escape") return;
  if (k === "KeyO") return beginAscent();

  if (
    mounted &&
    !["KeyV", "KeyJ", "KeyE", "Space", "Escape", "KeyZ"].includes(k)
  )
    return;
  if (k === "KeyY" && campsite && shelter === campsite) return rest(19);
  if (k === "KeyY" && !mounted && !glide && !sailing && !falling)
    return propAction();
  if (k === "Space" && sideWindow()) return vault();
  if (k === "KeyZ") return eat();
  if (k === "KeyU" && !design) return pitchCamp();
  if (k === "KeyT" && shelter) return rest();
  if (k === "KeyE" && sacred(shelter?.name)) {
    if (atHatch()) return descendCrypt();
    energy = 100;
    return say("Sun blessing · Health restored");
  }
  if (k === "KeyE" && shelter?.name === "Royal library")
    return say(
      realms[shelter.region][0] +
        " · " +
        (conflict(shelter.region)
          ? "The border is contested"
          : "The roads are peaceful"),
    );
  if (k === "KeyE" && shelter?.name === "Star archive") {
    found.add("Star archive");
    journal();
    return say("Star chart · Seek the crystal arch near 57 W, 80 S");
  }
  if (k === "KeyP") return processLog();
  if (carried && k === "KeyX") return setDown();
  if (carried && (/Digit/.test(k) || ["KeyB", "KeyG", "KeyK"].includes(k)))
    return say("P Process · X Set down");
  if (k === "KeyK" && !climb && !glide && !sailing && !swim) {
    design = !design;
    return;
  }
  if (design) {
    if (k === "BracketLeft" || k === "BracketRight")
      plan =
        (plan + (k === "BracketRight" ? 1 : plans.length - 1)) % plans.length;
    if (k === "KeyR") turn = (turn + 1) % 4;
    if (k === "KeyU") undoPart();
    if (k === "KeyF") buildPart();
    if (k === "Escape") design = false;
    if (!["KeyV", "Space"].includes(k)) return;
  }
  if (k === "KeyF") return wristLine.hook();
  if (wristLine.active && k === "KeyE") return;
  if (k === "Space" && wristLine.active) {
    wristLine.release();
    vy = max(6.9, vy + 3);
    return;
  }
  if (k === "KeyR" && tool >= 6 && !sailing) return refill();
  if (k === "KeyB" && !glide && !climb) return board();
  if (sailing && !["KeyV", "KeyJ", "Escape", "KeyE"].includes(k)) return;
  if (!glide && !swim && !climb && y <= ground(x, z) + 0.15) {
    if (k === "KeyL") return kindle();
    if (k === "KeyN") return construct("hut");
    if (k === "KeyR") return pickEquipped ? workPick() : dig();
  }
  if (powder.key(k)) return;
  if (k === "Escape") pause();
  if (k === "KeyE") interact();

  if (k === "KeyJ") {
    toggleJournal();
  }
  if (k === "KeyV") cycleView();
  if (k === "KeyG") {
    if (shelter) return say("Step outside to glide");
    launch();
  }
  if (k === "KeyX") drop();
  if (loadout.key(k)) return;
  if (
    k === "Space" &&
    !glide &&
    !swim &&
    (climb || y <= walkSurface(x, z, neighbourhood) + 0.06)
  ) {
    if (climb) {
      x += 1.3 * sin(orbit);
      z += 1.3 * cos(orbit);
    }
    climb = null;
    vy = mounted ? 6.3 + min(1.7, abs(horseSpeed) * 0.12) : 6.9*Math.sqrt(carryFactor());
  }
};
let travelX = 0,
  travelZ = 0,
  forwardPace = 0,
  sidePace = 0;
// Use the full body interval so the open space under an arch stays usable.
// Weapons, reloading and food work the same on every deck and in every cabin.
function gearKey(k) {
  if (loadout.key(k)) return true;
  if (k === "KeyR" && tool >= 6) { refill(); return true; }
  if (k === "KeyZ") { eat(); return true; }
  return false;
}
function insideMasonry(o,u,v,h,r){
  return groundTravel.masonry(o,u,v,h,r,(mounted?groundTravel.rider:groundTravel.foot).height);
}
// Resolve an existing overlap once, before the ordinary axis slide. This
// matters at chunk seams, after dismounting and when a door closes on us.
function recoverOverlap(local,r){
  const nearby=[];
  for(const c of local)for(const o of c.objects){
    if(o.gone||!o.r||abs(o.x-x)>14||abs(o.z-z)>14)continue;
    nearby.push(o);
  }
  function occupied(u,v){
    for(const o of nearby){
      if(o.solid){
        if(insideMasonry(o,u,v,y,r))return true;
      }else if(o.open&&y>=o.y-1&&y<(o.deck??o.y)+(o.hall?.eaves??2.8)&&blocked(u,v,o))return true;
      else if(!o.open&&!o.door&&y<o.y+(o.h||o.wallHeight||1)&&hypot(u-o.x,v-o.z)<o.r+r)return true;
    }
    return tentWall(u,v)||solidPiece(u,v)||railway.wall(u,v)||spans.wall(u,v)||works.wall(u,v)||foundry.wall(u,v)||annex.wall(u,v)||shipWall(u,v);
  }
  for(let i=1;i<=38;i++){
    const d=i*.08;
    for(let j=0;j<16;j++){
      const a=j*PI/8,u=x+d*cos(a),v=z+d*sin(a);
      const floorY=ground(u,v);
      if(occupied(u,v)||floorY>y+.42||floorY<ground(x,z)-.55)continue;
      x=u;z=v;travelX=travelZ=0;
      return true;
    }
  }
  return false;
}
function move(dt, local) {
  if(alps.transport())return;
  if(canopySeat)return walkCanvas(dt);
  if(civic.sitting)return;
  if(wyrm.walking)return dragonWalk(dt,local);
  if (railway.move(dt)) return;
  if (passageDeck) return walkLiner(dt);
  if (balloonRide) return walkBasket(dt);
  if (helm.active || sailing || ascend || glide || falling || climb)
    travelX = travelZ = forwardPace = sidePace = 0;
  let f = +!!keys.KeyW - !!keys.KeyS,
    s = +!!keys.KeyD - !!keys.KeyA;
  if (helm.active) return steerBrig(dt);
  if (skiffRide) return walkSkiff(dt);
  if (sailing) return sail(dt);
  if (ascend) return;
  if (glide || falling) return flyStep(dt, local);
  if (climb) {
    orbit += s * dt * 1.95;
    x = climb.x + 0.74 * sin(orbit);
    z = climb.z + 0.74 * cos(orbit);
    y = min(climb.y + climb.h * 1.17, y + dt * f * (keys.ShiftLeft ? 5 : 3));
    vy = 0;
    if (climb.mast && (y >= 6.58 || y < 1.78)) {
      y = y >= 6.58 ? 6.59 : 1.78;
      climb = null;
      return;
    }
    if (y <= ground(x, z) && f < 0) {
      climb = null;
      y = ground(x, z);
    }
    return;
  }
  if (swim) f *= Math.sqrt(1 - swimPitch() ** 2);
  if (mounted) {
    f = horseDrive(f, s, dt);
    s = 0;
  }
  let speed =
    ((mounted
      ? 1
      : swim
        ? (keys.ShiftLeft ? 4.7 : 3.55) * (1 + 0.095 * sin(strokeTime * 2))
        : carried
          ? 3.5
          : feel.pace(keys.ShiftLeft && energy >= 12 ? 9 : 5)) *
      dt) /
    (mounted ? 1 : max(1, hypot(f, s)));
  const inertia=mounted?1:carryFactor();
  if(!carried)speed*=Math.sqrt(inertia);
  // Exponential response keeps braking stable across physics substeps.
  const dx = s * cos(yaw) - f * sin(yaw),
    dz = -f * cos(yaw) - s * sin(yaw);
  const response = mounted
    ? 1
    : 1 -
      Math.exp(
        -dt * inertia * (1-(swim?0:.32*weather.wet)) * (swim ? 3.4 : mounted ? 7 : vy !== 0 ? 7 : f || s ? 16 : 24),
      );
  const rate = dt > 0 ? speed / dt : 0;
  if(!alps.velocity(dt,f,s)&&!feel.drive(dt)){
    travelX = mix(travelX, dx * rate, response);
    travelZ = mix(travelZ, dz * rate, response);
  }
  const radius=(mounted ? groundTravel.rider : groundTravel.foot).radius;
  let ceiling=Infinity;
  let u = x + travelX * dt,
    v = z + travelZ * dt;
  for (let c of local)
    for (let o of c.objects) {
      if (
        o.gone ||
        !o.r ||
        y > o.y + (o.name === "Moonstone" ? o.r : o.h || o.wallHeight || (o.hall ? 24 : o.keep ? 14 : o.r > 2 ? 7 : 1))
      )
        continue;
      if(mounted&&o.door){
        const edge=o.keep?5.8:2.72;
        // An existing overlap must still allow the rider to back out.
        if(abs(u-o.x)<edge&&abs(z-o.z)<edge&&abs(u-o.x)<=abs(x-o.x))u=x;
        if(abs(v-o.z)<edge&&abs(u-o.x)<edge&&abs(v-o.z)<=abs(z-o.z))v=z;
      }
      if (y >= roof(o, x, z) - 0.23 && Number.isFinite(roof(o, x, z))) continue;
      if(o.solid){
        if(insideMasonry(o,x,z,y,radius)&&recoverOverlap(local,radius))return;
        if(insideMasonry(o,u,z,y,radius))u=x;
        if(insideMasonry(o,u,v,y,radius))v=z;
        if(o.solid.base>0&&abs(u-o.x)<o.solid.a+radius&&abs(v-o.z)<o.solid.b+radius)
          ceiling=min(ceiling,o.y+o.solid.base-(mounted?2.45:1.72));
        continue;
      }
      if (o.portal && stepIntoMine(o,u,v)) return;
      if ((o.keep || o.cave) && stepThrough(o, u, v)) return;
      if (o.lodge) {
        if (lodgeWall(o, u, z)) u = x;
        if (lodgeWall(o, u, v)) v = z;
        continue;
      }
      if (o.open) {
        if(blocked(x,z,o)&&recoverOverlap(local,radius))return;
        if (blocked(u, z, o)) u = x;
        if (blocked(u, v, o)) v = z;
        continue;
      }
      if (o.door && !o.mine) {
        let dx = u - o.x,
          dz = v - o.z,
          limit =
            abs(dx) < 1.08 && dz > 0
              ? threshold(o) + (o.cave || o.unlatched ? 0 : 0.19)
              : o.keep
                ? 5.27
                : 2.41;
        if (abs(dx) < limit && abs(dz) < limit) {
          if (abs(dx) > abs(dz)) u = o.x + Math.sign(dx) * limit;
          else v = o.z + Math.sign(dz) * limit;
        }
        continue;
      }
      let d = hypot(u - o.x, v - o.z),
        r = o.r + radius;
      if(!d&&recoverOverlap(local,radius))return;
      if (d < r && d) {
        u = o.x + ((u - o.x) * r) / d;
        v = o.z + ((v - o.z) * r) / d;
      }
    }
  if (mounted && hypot(u - x, v - z) < dt * 0.05) horseSpeed = 0;
  if (mounted && (ground(u, v) < 0.12||!animalPass("Horse",u,v,x,z))) {
    horseSpeed = 0;
    u = x;
    v = z;
  }
  if(coachBlocks(u,z,radius))u=x;
  if(coachBlocks(u,v,radius))v=z;
  if (alps.wall(u,z)||spans.wall(u,z)||works.wall(u,z)||foundry.wall(u,z)||annex.wall(u,z)||railway.wall(u,z) || outsideHull(u,z) || shipWall(u, z) || skiffWall(u, z)) u = x;
  if (alps.wall(u,v)||spans.wall(u,v)||works.wall(u,v)||foundry.wall(u,v)||annex.wall(u,v)||railway.wall(u,v) || outsideHull(u,v) || shipWall(u, v) || skiffWall(u, v)) v = z;
  if (benchTop(u, z) > y + 0.26) u = x;
  if (benchTop(u, v) > y + 0.26) v = z;
  if (tentWall(u, z)) u = x;
  if (tentWall(u, v)) v = z;
  if((solidPiece(x,z)||tentWall(x,z))&&recoverOverlap(local,radius))return;
  if (solidPiece(u, z)) u = x;
  if (solidPiece(u, v)) v = z;
  if (abs(u - x) < 0.00001) travelX = 0;
  if (abs(v - z) < 0.00001) travelZ = 0;
  forwardPace = -travelX * sin(yaw) - travelZ * cos(yaw);
  sidePace = travelX * cos(yaw) - travelZ * sin(yaw);
  let nextFloor = walkSurface(u, v, local);
  if (y <= walkSurface(x, z, local) + 0.06 && vy <= 0 && !swim)
    y = max(y - 0.1, nextFloor);
  x = u;
  z = v;
  let g = nextFloor;
  if (!swim && vy<0 && landSkiff(y-vy*dt)) return;
  if (!swim && !mounted && !alps.air && y - g > 2.2 && vy < 0) return freeDrop(5, vy);
  if (g < -1.03 && y <= -0.99 && vy <= 0) {
    swim = true;
    vy = 0;
    swimDepth(dt, g);
  } else {
    swim = false;
    vy -= (mounted ? 20 : 18) * dt;
    y += vy * dt;
    if(vy>0&&y>ceiling&&ceiling>=g){y=ceiling;vy=0;}
    if (vy<0 && railway.land(y-vy*dt)) return;
    if (y <= g) {
      alps.land();
      if (vy < -3) landingDip = min(0.21, -vy * 0.017);
      y = g;
      vy = 0;
    }
  }
}
function wildlife(c, dt) {
  for (let o of c.actors) {
    if (o.flinch && t > o.flinch && !o.down) {
      o.body.rotation.z = 0;
      o.flinch = 0;
    }
    if (o.name === "Horse" && (o.gone || harvested.has(o.id))) {
      o.body.visible = false;
      continue;
    }
    if (
      o !== parked &&
      (o.name === "Horse" || pelagic.includes(o.name)) &&
      remains.has(o.id)
    ) {
      o.body.visible = true;
      wildlifeState(o, dt);
      continue;
    }
    if (o.name === "Horse") {
      if (o === mounted || o === parked) continue;
      if (o.id === mounted?.id || o.id === parked?.id) {
        o.body.visible = false;
        continue;
      }
      o.body.visible = true;
      graze(o, dt);
      continue;
    }
    if (o.gone || harvested.has(o.id)) {
      o.gone = true;
      o.body.visible = false;
      continue;
    }
    o.body.visible = true;
    if (
      o.name === "Stag" &&
      !o.down &&
      !(o.flee > t) &&
      hypot(forwardPace, sidePace) > 5.6 &&
      hypot(x - o.x, y - o.y, z - o.z) < 6
    ) {
      o.flee = t + 2.3;
      o.escape = Math.atan2(o.x - x, o.z - z);
    }
    if (pelagic.includes(o.name)) {
      sealife.has(o.name) ? sealife.frame(o, dt) : deepFrame(o);
      continue;
    }
    if (
      uplandGame.includes(o.name) ||
      ["Stag", "Wolf", "Tiger","Bear","Snow tiger", "Lion", "Tapir", "Gazelle"].includes(o.name)
    ) {
      animalFrame(o, c, dt);
      continue;
    }
    if (jungle.has(o.name)) { jungle.animal(o, dt); continue; }
    if(wildlifeState(o,dt))continue;
    if(o.name==="Wayfarer"){
      const remaining=max(0,(o.recoilUntil||0)-t);
      o.body.rotation.x=-.26*sin(PI*min(1,remaining/.32));
      if(remaining>0){
        const u=o.x+sin(o.pushAngle)*dt*remaining*6,v=o.z+cos(o.pushAngle)*dt*remaining*6;
        if(!obstructed(u,v,o.y+.7)&&abs(ground(u,v)-o.y)<.22){
          o.x=u;o.z=v;o.y=ground(u,v);o.body.position.set(u,o.y,v);
        }
        continue;
      }
      if(!(o.hostile>t)&&!o.guild&&!o.cafe&&manners.met(o)){
        o.body.material=restingCloth(o.loyalty??o.region);
        const a=Math.atan2(o.x-x,o.z-z)-o.body.rotation.y;
        o.body.rotation.y+=Math.atan2(sin(a),cos(a))*(1-Math.exp(-dt*7));
        continue;
      }
    }
    if(threat(o,dt))continue;
    if(o.guild){kingdoms.routine(o,dt);continue;}
    if(o.cafe){civic.routine(o,dt);continue;}
    if (o.lotus) {lotusCity.routine(o,dt);continue;}
    if (o.name === "Pack camel" || o.name === "Frost seal") {
      coastalFauna(o, dt);
      continue;
    }
    if (sealife.has(o.name)) {
      sealife.frame(o, dt);
      continue;
    }
    if (o.name === "Reef fish" || oceanLife.includes(o.name)) {
      let angle = t * 0.61 + o.phase;
      o.x = o.ox + 3 * sin(angle);
      o.z = o.oz + 3 * cos(angle);
      o.y = ground(o.x, o.z);
      o.body.visible = o.y < -1.3 && y < 1.5;
      o.body.position.set(o.x, o.y * 0.46, o.z);
      o.body.rotation.y = angle + PI / 2;
      continue;
    }
    if (o.name === "Wayfarer") {
      const moved = hypot(o.x-(o.prevX ?? o.x),o.z-(o.prevZ ?? o.z));
      o.prevX = o.x;
      o.prevZ = o.z;
      o.stepPhase = (o.stepPhase ?? o.phase) + min(0.5,moved*5.45);
      o.body.material = restingCloth(o.loyalty ?? o.region);
      if (o.wait > t || (!o.work && manners.met(o, 2.6))) {
        manners.halt(o);
        faceTraveller(o, x - o.x, z - o.z, dt);
        o.body.position.set(o.x, o.y, o.z);
        continue;
      }
      o.body.rotation.x = 0;
      if (routine(o, c, dt)) continue;
      residentPatrol(o, c);
      if (!o.next || t >= o.next) {
        o.next = t + 4 + Math.random() * 6;
        o.goalX = o.ox + Math.random() * 6 - 3;
        o.goalZ = o.oz + Math.random() * 3;
      }
      let dx = o.goalX - o.x,
        dz = o.goalZ - o.z,
        d = hypot(dx, dz);
      if (d <= 0.15 || o.pauseUntil > t) manners.halt(o);
      else {
        const previous = o.bestDistance ?? Infinity;
        if (
          o.routeX !== o.goalX ||
          o.routeZ !== o.goalZ ||
          d < previous - 0.18
        ) {
          o.routeX = o.goalX;
          o.routeZ = o.goalZ;
          o.bestDistance = d;
          o.progressAt = t;
        } else if (t - o.progressAt > 2.6) {
          o.pauseUntil = t + 2 + Math.random() * 3;
          o.next = o.pauseUntil;
          o.bestDistance = Infinity;
          continue;
        }
        // Ease round stalls and trunks, keeping the chosen side at corners.
        if (manners.walk(o, o.goalX, o.goalZ, dt, manners.pace(o))) {
          const id = o.loyalty ?? o.region;
          if (!o.walkPose) {
            o.walkPose = new T.Vector4();
            o.walkCloth = characterMaterial(animatedMaterial("Wayfarer",o.walkPose));
          }
          o.walkPose.set(o.stepPhase,1,0,0);
          o.walkCloth.color.set(regionColors[id]);
          o.body.material = o.walkCloth;
        }
      }
      o.y = ground(o.x, o.z);
      o.body.position.set(o.x, o.y, o.z);
      continue;
    }
    skyPath(o, dt);
    if(o.name==="Butterfly"&&(ground(o.x,o.z)>14||province(o.x,o.z)===2))o.body.visible=false;
  }
}
function frame(now) {
  if (prefs.fps && now - last < 1000 / prefs.fps - 2.5) return requestAnimationFrame(beat);
  if (typeof settings !== "undefined") settings.tick(now);
  adapt((now - last) / 1000);
  let dt = max(0, min(0.05, (now - last) / 1000));
  last = now;
  if ((!active && chunks.size && !redraw) || !atlas.hidden) {
    requestAnimationFrame(beat);
    return;
  }
  if (typeof settings !== "undefined" && settings.opened && !redraw) {
    requestAnimationFrame(beat);
    return;
  }
  if (civic.reading || !guide.hidden || !satchel.hidden || !book.hidden) {
    showcase.frame(dt);
    requestAnimationFrame(beat);
    return;
  }
  redraw = false;
  dt = feel.time(dt);
  disasters.restore();
  manners.begin();
  t += dt;
  if (active && realm === "home" && !inside) drone.begin();
  dialogue.frame();
  hudFrame();
  gestureHUD();
  if (inside || ascend || realm !== "home") resetGesture();
  if (ascend) ascentFrame(dt);
  if (realm !== "home") updateOrbits(dt);
  constellation.hidden = realm !== "space";
  societyFrame(dt);
  if (active && soundLevel) soundscape?.mixWorld();

  if (realm !== "home") {
    time.value = t;
    spaceFrame(dt);
    requestAnimationFrame(beat);
    return;
  }
  nav.textContent = "";
  if (inside) belt.hidden = true;
  if (inside) {
    if(active)company.frame();
    time.value = t;
    roomFrame(dt);
    requestAnimationFrame(beat);
    return;
  }
  time.value = t;
  stream(!chunks.size);
  let local = [];
  for (let c of chunks.values()) {
    let d = min(hypot(c.a * 32 + 16 - x, c.b * 32 + 16 - z), drone.span(c.a * 32 + 16, c.b * 32 + 16));
    c.land.geometry.setDrawRange(
      0,
      d > [50, 68, 95][qualityIndex] ? c.detailStart : Infinity,
    );
    c.land.visible = d < [131, 174, 214][qualityIndex] && (y > -1.66 || d < 63);
    woodlandFrame(c, d);
    if (d < 36) local.push(c);
    if (d < [58, 78, 100][qualityIndex]) wildlife(c, dt);
    else for (let o of c.actors) o.body.visible = false;
  }
  local.push({
    objects: builds.concat(plants),
    actors: parked ? [parked] : [],
  });
  if (active) {
    neighbourhood = local;
    railway.frame(dt);
    alps.frame(dt);
    battery.frame(dt);crewAftermath();
    fleetFrame(dt, local);
    fabricFrame(dt);
    for (const c of liners) serviceRoute(c,dt);
    let n = Math.ceil(dt * 90);
    for (let i = 0; i < n && !inside; i++) move(dt / n, local);
    if (inside) {
      roomFrame(0);
      requestAnimationFrame(beat);
      return;
    }
    doorFrame(local, dt);
    paneFrame(local);
    if(!dynamics.active)propsFrame(dt);
    coachFrame(dt);
    survey();
  }
  shelter = null;
  for (let c of local)
    for (let o of c.objects)
      if (
        ((o.lodge && hypot(x-o.x,z-o.z) < o.r - 0.12) ||
        o.open &&
        (o.hall ? inHall(o, x, z) : abs(o.x - x) < 1.9 && abs(o.z - z) < 1.9)) &&
        y < o.deck + (o.hall?.eaves ?? 2.7)
      )
        shelter = o;
  campFrame();
  hymn();
  if (active) metabolism(dt);
  traffic(dt);
  tideFrame(dt);
  burn(dt);
  for (let p of plants) {
    let scale = min(1, 0.05 + (t - p.born) * 0.18);
    p.m.scale.setScalar(scale);
    p.h = 4 * scale;
  }
  animateItems(dt);
  if (!glide) rollAngle = railway.aboard ? railway.brace(dt).roll : (railway.feel.wind = 0);
  rideFrame(dt);
  const dry = swim;
  if (passageDeck?.afloat) swim = true; // afloat in a flooded cabin
  cameraView(local, dt);
  bridge.camera(dt);
  alps.pose(dt);
  pickMotion();
  swim = dry;
  dragonFrame(dt);
  civic.pose();civic.update();
  wristLine.show();
  if (active) feel.camera(dt);
  drone.frame(active ? dt : 0);
  if (active) yardMotion(dt);
  contacts(local);
  tracks.frame();
  windFrame(local);
  if(!glide&&!swim&&!falling&&!climb&&!sailing&&!alps.ride)meadowTouch(playerTrack,mounted ? .7 : .32);
  drone.as(() => cycle(active ? dt : 0));
  weatherFrame(active ? dt : 0);
  cloudsNear();
  atmosphere();
  drone.as(meadowFrame);
  fieldLife(local);
  navalFrame(active ? dt : 0);
  soundChannel(dt);
  cascade();
  frontierFrame(local);
  sky.position.copy(cam.position);
  sea.position.set(x, 0, z);
  if (active) {
    near = null;
    let best = Infinity;
    for (let c of local)
      for (let o of [...c.objects, ...c.actors]) {
        if (o.wallHeight || o.gone || (o.body && !o.body.visible)) continue;
        let dx = o.x - x,
          dz = o.z - z,
          d = hypot(dx, dz),
          dot = -(dx * sin(yaw) + dz * cos(yaw)) / (d || 1);
        let score =
          (o.clan && dot > 0.45 && d < 3
            ? -7
            : o.name === "Horse" && d < 4
              ? -5
              : o.down && d < 3
                ? -6
                : o.name === "Wayfarer" && d < 3
                  ? -3
                  : o.door
                    ? -2
                    : o.h
                      ? -1.35
                      : 0) +
          d * (1.3 - dot) +
          (o.h || o.body || o.r > 2 ? 0 : 1);
        if (
          abs(o.body ? o.body.position.y - y : o.y - y) <
            (raptors.includes(o.name) ? 13 : 4) &&
          d <
            (o.keep
              ? 8
              : o.door
                ? o.r + 2.35
                : o.name === "Market"
                  ? 3.7
                  : o.body
                    ? fieldBounty.has(o.name)
                      ? 12
                      : 7
                    : o.r > 2
                      ? 4
                      : 3) &&
          dot > 0.28 &&
          score < best
        ) {
          best = score;
          near = o;
        }
      }
    if (!glide && cos(yaw) > 0.2)
      for (const c of local)
        for (const o of c.objects) {
          if (
            !o.gone &&
            (o.keep || o.open || o.cave) &&
            abs(x - o.x) < 1.25 &&
            abs(z - o.z - threshold(o)) < 2.6 &&
            abs(y - o.y) < 3
          )
            near = o;
        }
    let dropped = nearbyDrop();
    hint.textContent = climb
      ? "W S Climb · A D Circle · Space Leap · G Glide"
      : glide
        ? "Space Rise · C Dive · A D Bank · " + Math.round(y) + " m"
        : dropped
          ? "E Recover " + tools[dropped.k]
          : swim
            ? "WASD · Look up or down to swim" +
              (near ? " · E " + near.name : "")
            : near
              ? "E " +
                (near.h ? "Climb " : "") +
                (near.cherry ? "Flowering cherry" : near.name)
              : "";
    if (sailing) hint.textContent = "W S Row · A D Turn · E Stand up · B Swim";
    else if (skiffRide) hint.textContent = "E Take the oars · Walk and shoot freely · Space Jump";
    else if (!climb && !glide && !dropped && near?.name === "Wayfarer")
      hint.textContent =
        "E Talk · " +
        personalName(near) +
        " · " +
        (near.role ? near.role + " · " : "") +
        (near.lotus?"Lianzhou":realms[near.loyalty ?? near.region][0]);
    else if (!climb && !glide && !dropped && near?.door)
      hint.textContent = "E Enter " + near.name;
    else if (swim && nearbySkiff()) hint.textContent = "E · Climb aboard";
    else if (!near && !climb && !glide && !dropped) hint.textContent = "";
    if (near?.down) hint.textContent = "E Gather · " + near.name;
    if (near?.cave) hint.textContent = "Walk into the grotto";
    if (near?.open || near?.keep)
      hint.textContent = "Walk through · " + near.name;
    if (shelter)
      hint.textContent =
        shelter.name +
        " · T Rest" +
        (shelter.name === "Star archive" ? " · E Read chart" : "");
    if (swim || climb || glide) design = false;
    updateCraft();
    if (["Market", "Wayfarer"].includes(near?.name))
      hint.textContent += " · I Trade";
    if (near?.name === "Horse" && !near.down && !glide && !swim)
      hint.textContent = "E Mount horse";
    if (mounted)
      hint.textContent = "A/D Turn · Shift Gallop · Space Jump · E Dismount";
    if (glide && y >= 145) hint.textContent = "O  Orbit";
    else if (glide) hint.textContent = "";
    if (shopInterior())
      hint.textContent =
        shelter.name +
        (staffed(shelter) ? " · I Trade" : " · Clerk away · 08–19");
    if (sacred(shelter?.name))
      hint.textContent = atHatch()
        ? "E · Lift the crypt hatch"
        : "E · Receive blessing";
    if (shelter?.name === "Royal library")
      hint.textContent = "E · Read chronicles";
    if (near?.name === "Wind spire" && !glide)
      hint.textContent = "E · Ride the wind";
    if (sideWindow())
      hint.textContent = broken.has(sideWindow())
        ? "Space · Vault"
        : "Click · Break glass";
    if (heldProp) hint.textContent = "Click · Throw";
    else if (closestProp()) hint.textContent = "Y · Pick up pot";
    if (falling)
      hint.textContent = wristLine.active
        ? wristLine.hanging
          ? "Release F · Drop    G · Glide"
          : "Release · Coast    G · Glide"
        : (tool>=5?"Right click · Aim   Click · Shoot   ":tool>=3?"Click · Strike   ":"")+"G · Open glider";
    if (near?.down && near.name === "Wayfarer")
      hint.textContent = "E · Take purse";
    const local_ = spans.hint() || works.hint() || foundry.hint() || annex.hint() || banner.hint() || drone.hint();
    if (local_) hint.textContent = local_;
    const shipHint = deckAction(false);
    if (shipHint && !climb) hint.textContent = shipHint;
    if (campsite && shelter === campsite)
      hint.textContent = "T Dawn · Y Dusk · U Pack tent";
    if (t > until) msg.textContent = "";
    north.textContent =
      ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][
        ((Math.round((-yaw * 4) / PI) % 8) + 8) % 8
      ] +
      "　 ◇　 " +
      (swim
        ? waterName()
        : jungleness(x, z) > 0.4
          ? "Tigerwater Jungle"
        : y > 19
          ? "Frostspires"
          : y < 1
            ? "Golden Strand"
            : lianzhou(x,z) ? "Valley of Returning Rain" : province(x, z) !== 0
              ? realms[province(x, z)][1]
              : rainGrove(x, z)
                ? "Emerald Canopy"
                : z > 85
                  ? "Petal Vale"
                  : noise(x + 341, z, 60) > 0.67
                    ? "Amberwood"
                    : "Verdant Reach") +
      "　 ·　 " +
      Math.round(x) +
      " / " +
      Math.round(-z);
    north.textContent +=
      "  ·  " +
      administration(kingdoms.local(x,z)).name +
      "  ·  " +
      seasons[day % 4] +
      "  " +
      String(floor(hours)).padStart(2, "0") +
      ":" +
      String(floor((hours % 1) * 60)).padStart(2, "0");
  }
  if (balloonRide)
    hint.textContent = balloonRide.manual
      ? "WASD Drift · Space Burner · C Vent · E Hand back"
      : balloonRide.damage ? "Space over the rim to jump out" : "E Take the burner · Walk and shoot freely · Space over the rim to jump · G Glide";
  else if (basketNear()) hint.textContent = "E · Climb in, or jump over the rim";
  else if (dockMarket()) hint.textContent = "I · Trade at the quay";
  else if (shelter?.hall?.bar)
    hint.textContent =
      z < shelter.z - 2.45
        ? "E · Supper · 3 crowns"
        : "Hearth inn · Meals at the back";
  else if(wyrm.walking)hint.textContent="W/S Walk · A/D Turn · Space Take off · E Dismount";
  else if (wyrm.riding) hint.textContent = "E · Return to glider";
  else if (dragonNear())
    hint.textContent = wyrm.grounded ? "E · Take flight" : "E · Mount dragon";
  if (near?.clan)
    hint.textContent =
      "E · " +
      (coldHearths.has(near.id) ? "Light" : "Extinguish") +
      " · " +
      near.name;
  const yardTip = rangeHint();
  if (yardTip) hint.textContent = yardTip;
  if(canopySeat)hint.textContent="Envelope · Space Jump · G Glide";
  if (pickEquipped && !near && !shelter && rockPick.visible)
    hint.textContent = "Pickaxe · Click to strike · 1 Put away";
  if (!ascend) {linerHint();railway.hud();lotusCity.hud();civic.hud();alps.hud();if(active)company.frame();}
  if(shelter?.name==="Crown granary")hint.textContent="Y Give provisions · "+states[shelter.kingdom].stock[0]+" stored · J Census";
  if (ascend) flightHUD();
  updateLight();
  finish.update();
  previewMines();
  if(active&&figures.loaded&&(!hero.visible||aiming)&&!inside&&!heldProp&&!carried&&!climb&&!glide&&!swim&&!sailing&&!helm.active&&!alps.kit&&!alps.ride){
    if(tool&&owned[tool])gear[tool].visible=false;
    if(pickEquipped)rockPick.visible=false;
  }
  bridge.frame(active ? dt : 0);
  if (active) { touch.frame(dt); airspace.frame(dt); disasters.frame(dt); combat.after(); impacts.frame(dt); timber.frame(dt); gunnery.frame(dt); ragdoll.frame(dt); combat.frame(dt); wars.frame(dt); }
  spans.frame(active ? dt : 0);
  works.frame(active ? dt : 0);
  foundry.frame(active ? dt : 0);
  annex.frame(active ? dt : 0);
  blaze.frame(active ? dt : 0);
  drifts.frame(active ? dt : 0);
  scars.frame(active ? dt : 0);
  ropes.frame(active ? dt : 0);
  powder.frame(active ? dt : 0);
  if (active) banner.frame();
  extra(active ? dt : 0);
  jungle.frame(active ? dt : 0);
  arbor.frame();
  craft.frame();
  shipwright.frame(active ? dt : 0);
  manners.apply(active ? dt : 0);
  figures.frame(active ? dt : 0);
  sealife.view(active ? dt : 0);
  grounding.frame();
  lamps.frame();
  filmPass.render();
  arms.render(dt);
  requestAnimationFrame(beat);
}
// One bad frame must never end the game: note it, show what there is, and carry on. Drawing
// starts once every file has arrived, since a frame may otherwise fall between two of them.
const faults = new Map();
function fault(e, where) { const k = where + (e?.stack || e), n = (faults.get(k) || 0) + 1; faults.set(k, n); if (n === 1) console.error("A frame failed · " + where, e); return n; }
function beat(now) {
  try { frame(now); } catch (e) { fault(e, "frame"); try { filmPass.render(); } catch {} requestAnimationFrame(beat); }
}
// Extras that the world can do without. One that keeps failing is switched off.
const extras = [["voyages", dt => voyages.frame(dt)], ["talk", dt => banter.frame(dt)], ["tips", dt => firstSteps.frame(dt)], ["thrift", () => thrift.frame()]];
function extra(dt) { for (const x of extras) if (!x[2]) try { x[1](dt); } catch (e) { if (fault(e, x[0]) > 20) x[2] = true; } }
if (document.readyState === "complete") requestAnimationFrame(beat); else addEventListener("load", () => requestAnimationFrame(beat));

