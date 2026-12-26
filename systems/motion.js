// Home-world action clips. Times are in simulation seconds, so opening the
// inventory also freezes release cues and reload progress.
const performanceClips = [
  null,
  null,
  null,
  // Melee contact arrives with the edge, not with the click.
  { length: 0.78, cue: 0.42 },
  { length: 0.62, cue: 0.22 },
  { length: 0.84, cue: 0.48 },
  { length: 0.92, capacity: 5, refill: 2.5, tint: 0xffc979 },
  { length: 0.36, capacity: 7, refill: 1.24, tint: 0x91faff },
  { length: 0.24, capacity: 10, refill: 1.12, tint: 0xd9a5ff },
  { length: 1.12, capacity: 3, refill: 2.7, tint: 0xd9eeff },
  { length: 0.4, capacity: 1, refill: 1.7, tint: 0xffdd9b },
];
let bladeAlt=false,gunAlt=false;
const regularBlade=performanceClips[4],regularRifle=performanceClips[6];
const sidearm={length:.34,capacity:6,refill:2.7,tint:0xffbd63};
// Shells go into the trench gun one at a time, and loading can be broken off to fire.
const trenchGun={length:.80,capacity:6,refill:3.9,tint:0xffb45e,single:true,open:.40,each:.50,close:.42};
const savedCharges={rifle:5,revolver:6,shotgun:6};
const gunName=()=>gunAlt===2?"shotgun":gunAlt?"revolver":"rifle",gunTitle={rifle:"Crown rifle",revolver:"Revolver",shotgun:"Trench gun"};
function variant(slot,alt){
  if(!owned[slot])return say("Recover your "+tools[slot]+" first");
  resetGesture();focusView(false);
  if(slot===4){
    bladeAlt=alt;performanceClips[4]=alt?{length:.34,cue:.14}:regularBlade;
  }else if(slot===6&&gunAlt!==alt){
    savedCharges[gunName()]=charges[6];
    gunAlt=alt;
    charges[6]=savedCharges[gunName()];
    performanceClips[6]=alt===2?trenchGun:alt?sidearm:regularRifle;
  }
  arms.fit(slot);pickEquipped=false;tool=slot;if(pickSlot===slot)pickSlot=null;
  closePack();say(slot===6?gunTitle[gunName()]:alt?"Knife":tools[slot]);
}
const charges = performanceClips.map((c) => c?.capacity);
const gesture = { slot: 0, age: 0, loading: false, pending: false };
const motionMeter = document.createElement("div");
motionMeter.id = "motionMeter";
motionMeter.hidden = true;
document.querySelector("#supply .vitals").append(motionMeter);
function resetGesture() {
  gesture.slot = 0;
  gesture.pending = gesture.loading = false;
  swing = 0;
}
const strokes = { sword: ["cut", "back", "thrust"], axe: ["chop", "sweep"], knife: ["thrust", "cut"] };
const blow = { button: false, move: null, step: 0, last: -9, next: false, charge: 0, heavy: false, let: false, n: 0, back: 0, drag: 0 };
addEventListener("mousedown", (e) => { if (e.button === 0) blow.button = true; }, true);
addEventListener("mouseup", (e) => { if (e.button === 0) blow.button = false; }, true);
addEventListener("blur", () => { blow.button = false; });
const bladeName = () => tool === 3 ? "axe" : tool === 4 ? (bladeAlt ? "knife" : "sword") : null;
// A swing carries the body with it when someone is just out of reach.
function stepIn(power) {
  let best = null, far = 3.9; for (const b of combat.foes) { const o = combat.fights.get(b)?.o; if (!o || o.down) continue; const u = o.x - x, v = o.z - z, d = hypot(u, v), front = -(u * sin(yaw) + v * cos(yaw)) / (d || 1); if (d > 1.5 && d < far && front > .8 && abs(o.y - y) < 1.2) { far = d; best = [u / d, v / d, d]; } }
  if (best && vy === 0 && !railway.aboard) { const k = min(1, best[2] - 1.4) * power; travelX += best[0] * 5.2 * k; travelZ += best[1] * 5.2 * k; }
}
function readyPose() {
  return (
    realm === "home" &&
    !drone.busy &&
    !inside &&
    !ascend &&
    !glide &&
    !swim &&
    !climb &&
    (!falling || tool >= 3) &&
    !carried &&
    !heldProp &&
    owned[tool]
  );
}
function refill() {
  const c = performanceClips[tool];
  if (
    !c?.capacity ||
    !readyPose() ||
    charges[tool] === c.capacity ||
    gesture.loading ||
    swing > 0
  )
    return;
  focusView(false);
  if (c.single) c.refill = c.open + c.each * (c.capacity - charges[tool]) + c.close;
  Object.assign(gesture, { slot: tool, age: 0, loading: true, pending: false, from: charges[tool] });
  swing = c.refill;
  foley.begin("load", c.refill);
}
function action() {
  if (!readyPose()) return;
  const c = performanceClips[tool];
  if (c?.single && gesture.loading && gesture.slot === tool && charges[tool] > 0) { foley.stop(); resetGesture(); }
  // A click late in one stroke is remembered and becomes the next.
  if (swing > 0 && c?.cue && bladeName() && gesture.slot === tool && gesture.age > c.cue * .9) blow.next = true;
  if (swing > 0 || !c) return;
  const blade_ = bladeName(); if (blade_) { const l = strokes[blade_]; blow.step = t - blow.last < .75 ? (blow.step + 1) % l.length : 0; blow.move = l[blow.step]; blow.charge = 0; blow.heavy = blow.let = blow.next = false; blow.back = blow.drag = 0; blow.n++; stepIn(.7); }
  if (c.capacity && !charges[tool]) return refill();
  Object.assign(gesture, {
    slot: tool,
    age: 0,
    loading: false,
    pending: !!c.cue,
  });
  swing = c.length;
  foley.begin("fire");
  if (c.cue) return;
  if (c.capacity) {
    charges[tool]--;
    if(tool!==10)meadowReport(x,y+1.4,z,tool!==6||!gunAlt?34:gunAlt===2?40:24);
    const port = tool !== 10 && figures.loaded && arms.outlet("muzzle");
    if (port) armory.puff(port.p, port.ahead.multiplyScalar(2.4), tool === 7 || tool === 8 ? 3 : 8, tool === 7 ? 0xbdf6ff : tool === 8 ? 0xd9c4ff : 0xd8d4cc, tool === 9 ? .62 : .46);
    if (port && tool === 6 && gunAlt === 2) impacts.muzzleBlast(port.p, cam.getWorldDirection(new Vec()));
  }
  feel.recoil();
  resolveAction();
}
function advanceGesture(dt) {
  if (!gesture.slot) return;
  if (tool !== gesture.slot || !readyPose()) {
    foley.stop();
    return resetGesture();
  }
  foley.follow(dt);
  const c = performanceClips[tool], blade_ = bladeName();
  // Turned by steel or stone, the blade travels back along its own path.
  if (blade_ && blow.back) {
    gesture.age -= dt * blow.back; swing = max(.01, gesture.age);
    if (gesture.age <= 0) { const again = blow.next; blow.back = 0; swing = 0; blow.last = t; blow.next = false; resetGesture(); if (again) action(); }
    return;
  }
  // Held down, the weapon stays raised and gathers weight until the button comes up.
  if (blade_ && gesture.pending && blow.button && !blow.let && gesture.age >= c.cue * .70) {
    blow.charge += dt; if (blow.charge > .16 && !blow.heavy) { blow.heavy = true; blow.move = blade_ === "axe" ? "chop" : "over"; foley.play("cloth", { gain: .5, rate: .8 }); }
    if (blow.charge < 1.5) { swing = max(.01, c.length - gesture.age); return; } blow.let = true;
  }
  if (blow.heavy && !blow.let) { blow.let = true; stepIn(1.2); foley.play("heavyWhoosh", { gain: .7 }); }
  gesture.age += dt * (blow.heavy ? .85 : 1) * (blow.drag ? mix(1, .45, blow.drag) : 1); blow.drag = max(0, blow.drag - dt * 2.4);
  swing = max(0, (gesture.loading ? c.refill : c.length) - gesture.age);
  if (gesture.loading && c.single) {
    const n = min(c.capacity, gesture.from + max(0, floor((gesture.age - c.open) / c.each + .28)));
    if (n > charges[tool]) { charges[tool] = n; foley.play("clip", { gain: .24, rate: .84, vary: .10 }); }
  }
  if (gesture.pending && gesture.age >= c.cue) {
    gesture.pending = false;
    if (tool === 5) foley.begin("loose");
    resolveAction();
  }
  if (!swing) {
    if (gesture.loading) charges[tool] = c.capacity;
    const again = blade_ && blow.next; blow.last = t; blow.next = false; resetGesture(); if (again) return action();
    if (c.capacity && !charges[tool]) refill();
  }
}
function gestureHUD() {
  const show =
    active && readyPose() && tool >= 5 && satchel.hidden && atlas.hidden;
  motionMeter.hidden = !show;
  if (!show) return;
  const c = performanceClips[tool];
  const filling = gesture.loading || gesture.pending;
  const label = gesture.pending
    ? "Draw"
    : gesture.loading
      ? "Reload"
      : tool === 5
        ? "Bow"
        : charges[tool] + " / " + c.capacity;
  if (motionMeter.textContent !== label) motionMeter.textContent = label;
  motionMeter.style.setProperty(
    "--fill",
    100 *
      (filling
        ? gesture.age / (gesture.loading ? c.refill : c.cue)
        : tool === 5
          ? 1
          : charges[tool] / c.capacity) +
      "%",
  );
}

// A single fixed-size particle pool handles splashes, bubbles and contact sparks.
const strokeEffects = (() => {
  const count = 96,
    data = Array.from({ length: count }, () => ({ life: 0 }));
  const mesh = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.73,
      depthWrite: false,
    }),
    count,
  );
  const pivot = new T.Object3D(),
    color = new T.Color();
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  let cursor = 0;
  function burst(px, py, pz, tint, n, water = false) {
    for (let i = 0; i < n; i++) {
      const d = data[cursor++ % count],
        a = Math.random() * 2 * PI,
        s = 0.4 + Math.random() * 1.7;
      Object.assign(d, {
        px,
        py,
        pz,
        tint,
        vx: cos(a) * s,
        vz: sin(a) * s,
        vy: 1 + Math.random() * 2.2,
        life: water ? 0.72 : 0.32,
        gravity: water && py < -0.14 ? 1 : -8,
        size: water ? 0.044 : 0.027,
      });
    }
  }
  function frame(dt) {
    let k = 0;
    for (const d of data) {
      if (d.life <= 0) continue;
      d.life -= dt;
      d.vy += dt * d.gravity;
      d.px += d.vx * dt;
      d.py += d.vy * dt;
      d.pz += d.vz * dt;
      if (d.gravity > 0 && d.py > 0) {
        d.life = 0;
        continue;
      }
      pivot.position.set(d.px, d.py, d.pz);
      const r = d.size * min(1, max(0, d.life * 5));
      pivot.scale.set(r, r * (d.gravity > 0 ? 1 : 1.9), r);
      pivot.updateMatrix();
      mesh.setMatrixAt(k, pivot.matrix);
      mesh.setColorAt(k++, color.setHex(d.tint));
    }
    mesh.visible = k > 0;
    mesh.count = k;
    if (k) {
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    }
  }
  return { burst, frame };
})();

let waterSpeed = 0,
  strokeTime = 0,
  strokeMix = 0,
  airWeight = 0,
  wasSwimming = false;
// Looking just below the horizon should still allow an easy surface crossing.
function swimPitch() {
  const elevation = sin(pitch);
  return Math.sign(elevation) * max(0, (abs(elevation) - 0.14) / 0.86);
}
function swimDepth(dt, g) {
  // Keep the swimmer's face clear of small troughs during an active ascent.
  const limit = max(-1.175, -1.15 + waterLevel(x, z) + sin(t * 2.4) * 0.022);
  const drive = +!!keys.KeyW - !!keys.KeyS;
  const verticalInput = swimPitch() * drive;
  const target = verticalInput
    ? verticalInput * (keys.ShiftLeft ? 4.7 : 3.55)
    : y > -1.32
      ? 0.43
      : 0;
  waterSpeed = mix(waterSpeed, target, 1 - Math.exp(-dt * (target ? 6 : 3.5)));
  y = max(g, min(limit, y + waterSpeed * dt));
  if (y === g || y === limit) waterSpeed = 0;
}
const seatOffset = new T.Vector3();
function bodyMotion(dt, run) {
  const body = hero.children[0];
  if (swim || falling || glide) body.rotation.y = 0;
  const steer = +!!keys.KeyD - !!keys.KeyA;
  const gain = 1 - Math.exp(-dt * 11);
  airWeight = mix(
    airWeight,
    !swim && !glide && !mounted && !climb && !falling && vy !== 0 ? 1 : 0,
    gain,
  );
  if (swim) {
    if (!wasSwimming) strokeEffects.burst(x, 0, z, 0xd7faff, 22, true);
    wasSwimming = true;
    const deep = y < -1.64;
    const effort = min(1, hypot(travelX, travelZ, waterSpeed) / 3.2);
    strokeMix = mix(strokeMix, effort, gain);
    const old = strokeTime;
    strokeTime += dt * (2.5 + strokeMix * (deep ? 2.45 : 3.1));
    const a = strokeTime;
    const level = min(1, max(0, (waterLevel(x, z) - y - 1.23) * 2.1));
    const reach = strokeMix * (1 - level);
    hero.rotation.x =
      -0.19 -
      strokeMix * (1.07 + level * 0.24) +
      waterSpeed * 0.109 +
      0.042 * sin(a * 2) * reach;
    hero.rotation.z = 0.27 * sin(a) * reach - 0.13 * steer;
    hero.position.y = y - 0.055 + strokeMix * 0.79 + 0.045 * sin(a * 2);
    for (let j = 0; j < 2; j++) {
      const side = j ? 1 : -1,
        arm = limbs[j * 2 + 1],
        leg = limbs[j * 2],
        q = a + j * PI;
      // Surface crawl, symmetrical underwater sweep and relaxed treading.
      const sweep = (1 - cos(a)) * 0.5;
      arm.rotation.set(
        mix(
          0.48 + 0.25 * sin(q),
          mix(1.48 + 1.53 * cos(q), 2.85 - 1.86 * sweep, level),
          strokeMix,
        ),
        0,
        side *
          mix(
            0.94 + 0.28 * cos(q),
            mix(0.38 + 0.32 * sin(q), 0.13 + 1.14 * sweep, level),
            strokeMix,
          ),
        "ZXY",
      );
      arm.children[0].rotation.x =
        0.26 + 0.76 * max(0, sin(q)) * reach + 0.65 * level * sweep;
      leg.rotation.set(
        0.24 * (1 - strokeMix) + 0.29 * sin(2 * a + j * PI),
        0,
        side * (0.18 + 0.25 * level * sweep),
      );
      leg.children[0].rotation.x =
        -0.16 - 0.46 * max(0, cos(2 * a + j * PI)) - 0.48 * (1 - strokeMix);
    }
    if (floor(old / PI) !== floor(a / PI) && effort > 0.24) {
      const side = sin(a) > 0 ? 1 : -1;
      strokeEffects.burst(
        x + 0.42 * side * cos(yaw),
        deep ? y + 1.14 : 0,
        z - 0.42 * side * sin(yaw),
        0xa4ebff,
        deep ? 4 : 8,
        true,
      );
    }
    return;
  }
  wasSwimming = false;
  strokeMix = 0;
  waterSpeed = 0;
  if (mounted) {
    // Place the pelvis, rather than the feet, on the moving saddle.
    const horse = mounted.body;
    hero.quaternion.copy(horse.quaternion);
    hero.rotateY(PI);
    horse.children[0].localToWorld(hero.position.set(0, 1.923, -0.04));
    hero.position.sub(
      seatOffset.set(0, 0.832, 0).applyQuaternion(hero.quaternion),
    );
    body.rotation.x = -0.12 + 0.05 * sin(gait) * rideWeight;
    body.rotation.x -= 0.21 * horseTuck;
    for (const i of [0, 2]) {
      const side = i === 0 ? -1 : 1,
        thigh = limbs[i];
      thigh.position.x = side * 0.19;
      thigh.rotation.set(0.81 + 0.09 * horseTuck, 0, side * 1.04, "ZXY");
      thigh.children[0].rotation.set(-1.04, 0, -side * 0.82);

      limbs[i + 1].rotation.x += 0.11 * sin(gait) + 0.14 * saddleLean * (i - 1);
    }
    return;
  }
  if (glide || climb || sailing) return;
  const rise = max(0, min(1, vy / 6.9)),
    drop = min(1, max(0, -vy / 22));
  body.rotation.y += 0.055 * sin(strideClock) * pace * (1 - airWeight);
  body.rotation.x -= 0.1 * run + 0.68 * landingDip;
  if (falling) {
    hero.rotation.z -= 0.16 * fallBlend * sin(t * 3.2) * drop;
    body.rotation.y = 0.15 * steer * fallBlend;
  }
  for (let j = 0; j < 2; j++) {
    const side = j ? 1 : -1,
      leg = limbs[2 * j],
      arm = limbs[2 * j + 1];
    const tuck = airWeight * (0.33 + rise * (0.42 + 0.32 * side));
    leg.rotation.x += tuck + 0.09 * run;
    leg.children[0].rotation.x = max(
      -2.16,
      leg.children[0].rotation.x - tuck * 0.61,
    );
    arm.rotation.x += airWeight * (0.45 - side * rise * 0.72);
    if (falling) {
      leg.rotation.z =
        side * fallBlend * (0.26 - 0.19 * diveBlend + 0.05 * sin(4 * t + side));
      arm.rotation.x +=
        fallBlend * (0.13 * sin(5 * t + side) - steer * 0.28 * side);
    }
  }
}

function gearMotion() {
  if (!readyPose() || tool < 3) return;
  const activeClip = gesture.slot === tool;
  const c = performanceClips[tool],
    age = activeClip ? gesture.age : 0;
  const loading = activeClip && gesture.loading;
  const phase = min(1, age / (loading ? c.refill : c.length));
  const sweep = loading ? 0 : sin(PI * phase);
  const load = loading ? sin(PI * phase) : 0;
  const kick =
    tool >= 6 && !loading ? sin(min(PI, age * 28)) * Math.exp(-age * 9) : 0;
  const draw =
    tool === 5 ? min(1, age / c.cue) * max(0, 1 - (age - c.cue) * 12) : 0;
  const slash = tool === 4 ? sweep : 0,
    chop = tool === 3 ? sweep : 0;
  const main = limbs[3],
    support = limbs[1];
  main.rotation.x =
    0.84 + chop * 1.12 + 0.72 * slash - 0.64 * load + 0.34 * kick;
  // Counter the dive pose at the shoulders while the legs keep trailing.
  const correction=fallBlend*(1.24-.24*sin(pitch)+.91*diveBlend+pitch);
  main.rotation.x += correction;
  main.rotation.z = 0.12 - 0.76 * slash + 0.24 * load;
  if (tool >= 5) {
    support.rotation.x = correction + 1.09 + 0.35 * load - 0.57 * draw;
    support.rotation.z = -0.16 + 0.25 * load;
    support.children[0].rotation.x = 0.42 + draw * 1.29 + 0.48 * load;
  }
  hero.children[0].rotation.y += 0.51 * slash - 0.3 * draw + 0.26 * load;
  // The shoulder absorbs most of the impulse, then the view settles.
  const jolt = 0 && tool >= 6 && !loading ? (prefs.shake / 100) * Math.exp(-age * 9) * min(1, age * 30) * [0.034, 0.02, 0.012, 0.05, 0.014][tool - 6] * (gunAlt && tool === 6 ? 1.4 : 1) : 0;
  cam.rotation.x += jolt;
  cam.rotation.z += jolt && jolt * 0.35 * sin(charges[tool] * 2.3);
  cam.rotation.z += 0.012 * slash - 0.012 * load;
  const m = gear[tool];
  if (!m.visible) return;
  if (m.parent === cam) {
    m.position.x -= 0.32 * slash + 0.16 * load + 0.08 * draw;
    m.position.y += 0.13 * chop - 0.16 * load + 0.045 * kick;
    m.position.z += 0.11 * kick + 0.09 * draw;
    m.rotation.set(
      (tool >= 6 ? -1.42 : -0.42) -
        chop -
        0.77 * slash +
        0.59 * load +
        0.19 * kick,
      0.26 * slash,
      0.17 + 0.72 * slash + 0.63 * load - 0.16 * draw,
    );
  } else {
    m.rotation.x = tool >= 6 ? -2.68 : -1.3 - 0.47 * chop - 0.57 * slash;
  }
}

// Visual leg solver. Sample the walking plane only on bare terrain, so steps
// never reach through floors, decks or rooftops to the landscape below.
const gaitState = { rise: [0, 0], pitch: 0, lean: 0, previous: 0, beat: 0 };
function strideRate(speed) {
  const run = smooth(min(1, max(0, (speed - 4.3) / 4.3)));
  return min(13, speed * (2.03 - 0.59 * run));
}
function groundPose(dt) {
  const g = gaitState;
  const grounded =
    !swim &&
    !glide &&
    !climb &&
    !falling &&
    !mounted &&
    !sailing &&
    !balloonRide &&
    !helm.active &&
    vy === 0;
  if (!grounded) {
    g.pitch = g.lean = g.previous = g.rise[0] = g.rise[1] = 0;
    return;
  }
  const blend = 1 - Math.exp(-14 * dt),
    u = sin(yaw),
    v = cos(yaw);
  const terrain = !shelter && abs(y - ground(x, z)) < 0.22;
  const grade = terrain
    ? max(
        -0.72,
        min(
          0.72,
          ground(x - u * 0.5, z - v * 0.5) - ground(x + u * 0.5, z + v * 0.5),
        ),
      )
    : 0;
  const accel = (forwardPace - g.previous) / max(0.01, dt);
  g.previous = forwardPace;
  g.pitch = mix(g.pitch, grade, blend);
  g.lean = mix(g.lean, max(-0.11, min(0.11, accel * 0.004)), blend);
  const chest = hero.children[0];
  chest.rotation.x -= 0.21 * g.pitch * pace + g.lean;
  chest.rotation.z += 0.018 * sidePace;
  chest.position.x += 0.025 * sin(strideClock + 0.48) * pace;
  const beat = floor((strideClock + PI * 0.5) / PI);
  if (beat !== g.beat && pace > 0.19 && terrain) {
    const s = (beat % 2 ? 1 : -1) * (forwardPace<0 ? -1 : 1);
    const reach = 0.78*sin(limbs[s>0?2:0].rotation.x);
    const soft =
      snowfall.value || y < 1.6 || province(x, z) === 3 || weather.wet > 0.18;
    if (soft && qualityIndex > 0 && !alps.kit && !alps.ride && !(snowfall.value && drifts.boot(x + s*0.11*v - u*reach, z - s*0.11*u - v*reach, yaw - s*0.085, hypot(travelX, travelZ))))
      tracks.print(
        x + s*0.11*v - u*reach,
        z - s*0.11*u - v*reach,
        yaw - s*0.085,
        snowfall.value ? 30 : y < 1.6 ? 8 : 15,
      );
    if (!snowfall.value && weather.wet > 0.18)
      strokeEffects.burst(
        x + s * 0.11 * v,
        y + 0.06,
        z - s * 0.11 * u,
        0xacc5c8,
        3,
        true,
      );
  }
  g.beat = beat;
  for (let j = 0; j < 2; j++) {
    const thigh = limbs[j * 2],
      shin = thigh.children[0],
      s = j ? 1 : -1;
    const reach =
      0.38 * sin(thigh.rotation.x) +
      0.4 * sin(thigh.rotation.x + shin.rotation.x);
    const side = s * 0.11;
    const gap = terrain
      ? ground(x + side * v - u * reach, z - side * u - v * reach) - y
      : 0;
    g.rise[j] = mix(g.rise[j], max(-0.15, min(0.26, gap)), blend);
  }
  // Distribute downhill extension across the hips, compress the uphill leg.
  const sink = max(-0.04,min(0,...g.rise),max(...g.rise)-0.21);
  hero.position.y += sink;
  for (let j = 0; j < 2; j++) {
    const thigh = limbs[j * 2],
      shin = thigh.children[0];
    const bend = Math.acos(1 - max(0,min(0.36, g.rise[j] - sink)) / 0.78);
    const lift = bend * (1 - 0.46 * max(0, -shin.rotation.x));
    thigh.rotation.x += lift;
    shin.rotation.x -= 2 * lift;
  }
}
