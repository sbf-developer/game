let safeAfter = 0,
  sanctuary = 0,
  warConfirm = 0;
function threat(o, dt) {
  const person = o.name === "Wayfarer";
  if (!person && !["Bear","Snow tiger","Lion"].includes(o.name) && o.name !== "Tiger" && o.name !== "Wolf") return false;
  const d = hypot(x - o.x, z - o.z);
  if (prefs.temper === "fierce" && !person && d < 15 && t > sanctuary && !shelter && !glide && abs(y - o.y) < 2.5) o.hostile = t + 7;
  if (
    prefs.temper !== "calm" &&
    ["Tiger","Snow tiger","Lion"].includes(o.name) &&
    d < 5.4 &&
    abs(y - o.y) < 2.1 &&
    !shelter &&
    !glide &&
    t > sanctuary
  )
    o.hostile = t + 7;
  if (!(o.hostile > t) || d > (figures.loaded && person ? 38 : 22) || t < sanctuary || abs(o.y - y) > (person && !o.home?.hall && !shelter ? 9 : 3.5))
    return false;
  if (figures.loaded) return person ? combat.person(o, dt) : combat.beast(o, dt);
  if(person)o.body.material=regionalCloth(o.region??0,o.body.material);
  const angle = Math.atan2(x - o.x, z - o.z);
  o.body.rotation.y = angle + (person ? PI : 0);
  if (d > 1.45) {
    const speed = person ? 3.7 : 5.7;
    const u = o.x + sin(angle) * dt * speed,
      v = o.z + cos(angle) * dt * speed;
    if (
      ground(u, v) > 0.04 &&
      (person || (animalPass(o.name,u,v,o.x,o.z)&&groundTravel.clear(o,u,v,groundTravel.profile(o.name)))) &&
      !obstructed(u, v, o.y + 0.6)
    ) {
      o.x = u;
      o.z = v;
      o.y = o.home?.hall&&inHall(o.home,u,v)?o.home.deck:ground(u, v);
    }
  } else if (
    (o.strike || 0) <= t &&
    abs(y - o.y) < 1.65 &&
    (!shelter||person&&!obstructed((x+o.x)/2,(z+o.z)/2,y+.91)) &&
    !glide
  ) {
    o.strike = t + 1.37;
    safeAfter = t + 7;
    energy = max(0, energy - (person ? 12 : 16));
    say(o.name + " · " + Math.ceil(energy) + " HP");
    if (!energy) {
      sanctuary = t + 18;
      energy = 48;
      safeAfter = t + 4;
      mounted = null;
      climb = null;
      falling = swim = false;
      vy = 0;
      x = -12;
      z = 10;
      y = ground(x, z);
      say("Rescued at the meadow");
    }
  }
  const lunge = max(0, (o.strike || 0) - t - 1) * 0.86;
  o.body.position.set(
    o.x + lunge * sin(angle),
    o.y + lunge * 0.25,
    o.z + lunge * cos(angle),
  );
  return true;
}
function obstructed(u, v, h) {
  if (atWall(u, v) && h < wallTop) return true;
  for (const c of neighbourhood)
    for (const o of c.objects) {
      if (o.gone || !o.r || abs(o.x - u) > 6 || abs(o.z - v) > 6) continue;
      if(forts.contains(o,u,h,v,.12))return true;
      if (o.h && h <= o.y + o.h && hypot(o.x - u, o.z - v) < o.r) return true;
      if (o.open && h < o.deck + (o.lotus?o.hall.eaves:2.8) && blocked(u, v, o)) return true;
      if (o.keep && h < roof(o, u, v)) return true;
    }
  return false;
}
function council(){kingdoms.council(inside.region);}
// Lightweight nearby glazing and reusable hand props, keyed by structure.
const broken = new Set(),
  brokenAt = new Map(),
  windowPanes = new Map(),
  lootProps = [],
  glaze = new T.MeshStandardMaterial({
    color: 0xcfe3e2,
    roughness: 0.05,
    transparent: true,
    opacity: 0.12,
    side: T.DoubleSide,
    depthWrite: false,
  });
let heldProp = null;
function paneFrame(local) {
  const live = new Set();
  for (const c of local)
    for (const o of c.objects) {
      if (o.hall || !o.open || hypot(o.x - x, o.z - z) > 24) continue;
      if (!o.furnished) {
        o.furnished = true;
        looseItem(o.x - 0.69, o.deck + 0.18, o.z + 1.07);
      }
      for (const s of [-1, 1]) {
        const key = o.id + ":" + s;
        live.add(key);
        if (!windowPanes.has(key)) {
          box(0, 0, 0, 0.043, 1.23, 1.84, 0x82c9dc);
          const p = mesh(glaze);
          scene.add(p);
          windowPanes.set(key, p);
          p.position.set(o.x + s * 2.025, o.deck + 0.96, o.z);
          panes.add(p, { weld: true, onFall: (q) => { broken.add(key); if (brokenAt.has(key)) q.at = brokenAt.get(key); else brokenAt.set(key, q.at); }, onMend: () => { broken.delete(key); brokenAt.delete(key); } });
          if (broken.has(key)) for (const q of panes.sheets.get(p).list.values()) panes.fall(q, null, null, 1, true);
        }
      }
    }
  for (const [key, p] of windowPanes)
    if (!live.has(key)) {
      remove(p);
      panes.sheets.delete(p);
      windowPanes.delete(key);
    }
}
function sideWindow() {
  if (
    !shelter ||
    shelter.hall ||
    abs(z - shelter.z) > 0.94 ||
    abs(sin(yaw)) < 0.64
  )
    return null;
  const s = sin(yaw) > 0 ? -1 : 1;
  if ((x - shelter.x) * s < 0.32) return null;
  return shelter.id + ":" + s;
}
function vault() {
  const key = sideWindow();
  if (!key) return false;
  if (!broken.has(key)) {
    if (windowPanes.has(key)) panes.smash(windowPanes.get(key), null, new Vec(Math.sign(windowPanes.get(key).position.x - x), 0.1, 0), 1.6);
    broken.add(key);
    company.alarm(null,shelter);
    say("Window broken · Space to vault");
    return true;
  }
  const side = sin(yaw) > 0 ? -1 : 1;
  x = shelter.x + side * 2.67;
  y = shelter.deck + 1.02;
  shelter = null;
  freeDrop(6, 3.8);
  return true;
}
function castOff() {
  const o = inside,
    side = Math.sign(roomX);
  leave();
  yaw = (-side * PI) / 2;
  pitch = -0.19;
  x = o.x + side * 5.61;
  z = o.z - 1.23;
  y = o.y + 7.82;
  freeDrop(8, 3.6);
}
function looseItem(u, h, v) {
  if (lootProps.length >= 24) {
    const idx = lootProps.findIndex(
      (m) => m !== heldProp && hypot(m.position.x - x, m.position.z - z) > 36,
    );
    if (idx < 0) return;
    remove(lootProps.splice(idx, 1)[0]);
  }
  ring(0, -0.17, 0, 0.122, 0.238, 0.169, 0xa65031, 10);
  ring(0, 0.068, 0, 0.169, 0.069, 0.083, 0xc57842, 10);
  ring(0, 0.137, 0, 0.089, 0.056, 0.091, 0xf6bf65, 10);
  ring(0, -0.043, 0, 0.153, 0.036, 0.158, 0xffd48a, 10);
  const m = mesh();
  m.position.set(u, h, v);
  scene.add(m);
  lootProps.push(m);
}
function closestProp() {
  return lootProps.find(
    (m) => m.position.distanceTo(new T.Vector3(x, y + 0.9, z)) < 2.1,
  );
}
function propAction() {
  if (heldProp) {
    const m = heldProp;
    heldProp = null;
    scene.attach(m);
    m.position.set(x, y + 1.48, z);
    m.userData.justThrown = true;
    m.userData.speed = cam
      .getWorldDirection(new T.Vector3())
      .multiplyScalar(min(11,23/Math.sqrt(propMass[m.userData.i]??.86)));
    m.userData.speed.x+=travelX;
    m.userData.speed.z+=travelZ;
    m.userData.speed.y+=vy+3;
  } else {
    heldProp = closestProp();
    if (!heldProp) return;
    dynamics.release(heldProp);
    delete heldProp.userData.speed;
    heldProp.rotation.set(0, 0, 0);
    carryPose();
  }
}
function propsFrame(dt) {
  for (const m of lootProps) {
    const speed = m.userData.speed;
    if (!speed || m === heldProp) continue;
    const p = m.position;
    speed.y -= 17 * dt;
    p.addScaledVector(speed, dt);
    m.rotation.z += dt * 6;
    if (obstructed(p.x, p.z, p.y)) {
      p.addScaledVector(speed, -dt);
      speed.x = speed.z = 0;
    }
    const floorY = max(
      ground(p.x, p.z),
      shipFloor(p.x, p.z),
      shelter && abs(p.x - shelter.x) < 2 && abs(p.z - shelter.z) < 2
        ? shelter.deck
        : -Infinity,
    );
    if (p.y < floorY + 0.17) {
      p.y = floorY + 0.17;
      m.rotation.set(0, 0, 0);
      delete m.userData.speed;
    }
  }
}
