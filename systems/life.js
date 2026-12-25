// Behaviour state belongs to streamed actors. Only nearby animals receive
// a private pose uniform. Their mesh and shader program stay shared.
// Inspect adjacent tiles too. Only people can change latch state.
function animalWall(u, v, r = 0.24) {
  if(railReserve(u,v,5.2))return true;
  function intersects(p) {
    if (
      p.gone ||
      !(p.open || p.door || p.keep) ||
      abs(p.x - u) > 8 ||
      abs(p.z - v) > 8
    )
      return false;
    if (!p.open)
      return (
        abs(p.x - u) < (p.keep ? 5.6 : 2.5) &&
        abs(p.z - v) < (p.keep ? 5.6 : 2.5)
      );
    if (
      !p.unlatched &&
      abs(p.x - u) < (p.hall?.width ?? 2.05) + r &&
      v - p.z < 2.1 + r &&
      v - p.z > -(p.hall?.back ?? 2.05) - r
    )
      return true;
    return (
      blocked(u + r, v, p) ||
      blocked(u - r, v, p) ||
      blocked(u, v + r, p) ||
      blocked(u, v - r, p) ||
      blocked(u, v, p)
    );
  }
  if (builds.some(intersects)) return true;
  for (let i = floor((u - 8) / 32); i <= floor((u + 8) / 32); i++)
    for (let j = floor((v - 8) / 32); j <= floor((v + 8) / 32); j++)
      if (chunks.get(i + "," + j)?.objects.some(intersects)) return true;
  return false;
}
// Coordinates are in world space, including at a streamed tile boundary.
// Let an actor already touching a trunk step away from it.
function wildObstacle(o,u,v,r,height=1.45,h=o.y){
  const blocks=p=>{
    if(p.gone||p.open||p.door)return false;
    if(p.solid)return groundTravel.masonry(p,u,v,h,r,height);
    if(!p.r)return false;
    const dx=u-p.x,dz=v-p.z,limit=p.r+r+(p.name==="Moonstone"?.34:0);
    const d2=dx*dx+dz*dz;
    return d2<limit*limit&&d2<=(o.x-p.x)**2+(o.z-p.z)**2;
  };
  if(plants.some(blocks))return true;
  for(let a=floor((u-5)/32);a<=floor((u+5)/32);a++)
    for(let b=floor((v-5)/32);b<=floor((v+5)/32);b++)
      if(chunks.get(a+","+b)?.objects.some(blocks))return true;
  return false;
}

// Herds keep together and bolt together. Hunters pick one out, run it down or lose it.
const hunters = ["Wolf", "Tiger", "Snow tiger", "Lion"], quarry = ["Stag", "Tapir", "Gazelle"];
function herd(o, dt) {
  if (o.down || t < (o.mindAt || 0)) return; o.mindAt = t + .5 + .3 * Math.random();
  const kin = [], game = []; for (const c of neighbourhood) for (const q of c.actors) if (q !== o && !q.down && !q.gone && q.body?.visible) { const d = hypot(q.x - o.x, q.z - o.z); if (q.name === o.name && d < 18) kin.push([q, d]); else if (d < 17 && hunters.includes(o.name) && (quarry.includes(q.name) || uplandGame.includes(q.name))) game.push([q, d]); }
  if (!hunters.includes(o.name)) {
    if (o.flee > t) { for (const [q, d] of kin) if (d < 13 && !(q.flee > t)) { q.flee = t + 1.6 + Math.random(); q.escape = (isFinite(o.escape) ? o.escape : o.heading) + (Math.random() - .5) * .7; } return; }
    const far = kin.filter(([, d]) => d > 7); if (kin.length && far.length === kin.length && o.mode === "walk") o.heading = Math.atan2(far[0][0].x - o.x, far[0][0].z - o.z); return;
  }
  if (o.hostile > t || o.prey || t < (o.sated || (o.sated = t + 12 + 50 * hash(o.phase * 91, 7)))) { if (o.prey && (o.prey.down || t > o.giveUp || hypot(o.prey.x - o.x, o.prey.z - o.z) > 26)) { o.sated = t + (o.fed ? 160 : 45) + 40 * Math.random(); o.prey = null; } return; }
  game.sort((a, b) => a[1] - b[1]); if (game.length) { o.prey = game[0][0]; o.giveUp = t + 9 + 4 * Math.random(); o.fed = false; for (const [q] of kin) if (!q.prey && !(q.hostile > t)) { q.prey = o.prey; q.giveUp = o.giveUp; q.sated = 0; } foley.play("growl", { at: o, gain: .7 }); }
}
function hunt(o, dt) {
  const q = o.prey; if (!q || o.hostile > t) return false; if (q.down) { const d = hypot(q.x - o.x, q.z - o.z); if (o.fed && d < 1.6 && t < o.mealUntil) { o.mode = "browse"; o.until = t + 1; o.heading = Math.atan2(q.x - o.x, q.z - o.z); return false; } return false; }
  const d = hypot(q.x - o.x, q.z - o.z), a = Math.atan2(q.x - o.x, q.z - o.z); if (d < 11 && !(q.flee > t + .3)) { q.flee = t + 1.4; } if (q.flee > t && (d < 9 || !isFinite(q.escape))) q.escape = a + .5 * sin(t * .9 + q.phase);
  o.mode = d > 9.5 ? "walk" : "run"; o.until = t + .6; if (!(o.avoidUntil - .7 > t)) o.heading = a; o.burst = d > 9.5 ? 1.3 : 6.6 - .22 * max(0, t - (o.giveUp - 9));
  if (d < 1.25) { o.fed = true; o.mealUntil = t + 26; o.leap = t; q.lastBlow = { part: "body", dir: new Vec(sin(a), 0, cos(a)), push: 3, point: q.body.position.clone(), at: t, id: "bite" }; q.down = true; ragdoll.collapse(q); remains.set(q.id, { x: q.x, y: q.y, z: q.z, at: t }); if (q.body.userData.sea === undefined && q.pose) q.body.material = q.coat; if (prefs.blood) impacts.bleed?.(q.body.position.clone().setY(q.y + .7), new Vec(), .8); foley.play("flesh", { at: q, gain: .9 }); foley.play("growl", { at: o, gain: .9, rate: .9 }); o.mode = "browse"; o.until = t + 24; }
  return true;
}
function animalFrame(o, c, dt) {
  const stag = o.name === "Stag" || o.name === "Gazelle" || uplandGame.includes(o.name),
    m = o.body;
  if (!o.pose) {
    o.pose = new T.Vector4(o.phase, 0, 0, 0);
    o.coat = animatedMaterial(o.name, o.pose);
    m.material = o.coat;
    m.customDepthMaterial = o.coat.userData.shade;
    o.until = t + 1 + Math.random() * 5;
    o.mode = "walk";
    o.heading = o.phase;
  }
  const startX = o.x,
    startZ = o.z;
  if (wildlifeState(o, dt) && o.down) return;
  if (o.hooked > t) {
    // On the wrist line: hooves dig in while the winch wins.
    m.position.set(o.x, o.y, o.z);
    o.pose.z *= Math.exp(-dt * 8);
    o.pose.w *= Math.exp(-dt * 8);
    terrainStance(m, 0.485, stag ? 0.145 : 0.2, dt, 0, o.pose, 0);
    m.rotation.x += 0.10 * sin(t * 9 + o.phase);
    gaits.drive(o.pose, o.name, 0.5 + 0.7 * (o.haul || 0), dt, o);
    o.velocity = 0;
    return;
  }
  herd(o, dt);
  const hunting = hunt(o, dt), fleeing = o.flee > t;
  const chasing = !fleeing && threat(o, dt);
  const alarm = fleeing || chasing || hypot(o.x - x, o.z - z) < 2.6;
  if (alarm && !hunting && o.mode !== "run") {
    o.mode = "run";
    o.until = t + 1.6;
    o.heading = Math.atan2(o.x - x, o.z - z);
  }
  if (!alarm && t > o.until) {
    const r = Math.random();
    o.mode =
      r < 0.24 ? "rest" : r < 0.51 ? "browse" : r < 0.83 ? "walk" : "run";
    o.until = t + (o.mode === "run" ? 1.5 : 3 + Math.random() * 6);
    o.heading += Math.random() * 3 - 1.5;
    if (hypot(o.x - o.ox, o.z - o.oz) > 6)
      o.heading = Math.atan2(o.ox - o.x, o.oz - o.z);
    // Nothing stands head-up on a steep bank: at rest an animal turns along the hill.
    const gx = ground(o.x + .5, o.z) - ground(o.x - .5, o.z), gz = ground(o.x, o.z + .5) - ground(o.x, o.z - .5);
    if (o.mode !== "run" && hypot(gx, gz) > .32) { const along = Math.atan2(gz, -gx); o.heading = cos(along - o.heading) > 0 ? along : along + PI; }
  }
  const running = o.mode === "run",
    rest = o.mode === "rest";
  o.pose.z = mix(o.pose.z, rest ? 1 : 0, 1 - Math.exp(-dt * (alarm ? 12 : 4)));
  o.pose.w = mix(o.pose.w, o.mode === "browse" ? 1 : 0, 1 - Math.exp(-dt * 4));
  if (!chasing && !fleeing) {
    const grade =
      (ground(o.x + 0.65 * sin(o.heading), o.z + 0.65 * cos(o.heading)) - o.y) /
      0.65;
    const resistance =
      1 / (1 + 0.66 * max(0, grade) + 0.44 * max(0, -grade - 0.31));
    const target =
      (hunting ? o.burst : running ? 5.4 * (1 - 0.55 * (o.limp || 0)) : o.mode === "walk" ? 0.74 : 0) *
      (1 - o.pose.z) *
      resistance;
    o.velocity = mix(o.velocity || 0, target, 1 - Math.exp(-dt * 5));
    const turn = o.heading - m.rotation.y;
    m.rotation.y += Math.atan2(sin(turn), cos(turn)) * (1 - Math.exp(-dt * 5));
    const u = o.x + sin(m.rotation.y) * o.velocity * dt,
      v = o.z + cos(m.rotation.y) * o.velocity * dt,
      h = ground(u, v);
    if (
      h > 0.12 && animalPass(o.name,u,v,o.x,o.z) &&
      abs(h - o.y) < 0.62 &&
      groundTravel.clear(o,u,v,groundTravel.profile(o.name))
    ) {
      o.x = u;
      o.z = v;
      o.y = h;
    } else if (o.velocity > 0.1) {
      // Commit to an escape bearing while turning, even inside a collider.
      if (!(o.avoidUntil > t)) {
        o.avoidUntil = t + 1.45;
        const a = m.rotation.y;
        o.heading = a + PI;
        for (const delta of [0.85, -0.85, 1.98, -1.98, 2.4, -2.4]) {
          const X = o.x + sin(a + delta),
            Z = o.z + cos(a + delta);
          if (
            ground(X, Z) > 0.15 &&
            animalPass(o.name,X,Z,o.x,o.z) &&
            groundTravel.clear(o,X,Z,groundTravel.profile(o.name))
          ) {
            o.heading = a + delta;
            break;
          }
        }
      }
      o.velocity = 0;
    }
  }
  const speed = hypot(o.x - startX, o.z - startZ) / max(0.001, dt);
  if(speed>.24)meadowTouch(o,.47);
  // Startled deer spring away before they settle into the run.
  if (stag && fleeing && !o.bolted) o.leap = t;
  o.bolted = fleeing;
  if (stag && !(o.limp > .3) && speed > 4.4 && t > (o.nextLeap || 0)) {
    o.leap = t;
    o.nextLeap = t + 1.6 + Math.random() * 3;
  }
  const f = min(1, (t - (o.leap ?? -1)) / 0.58),
    arc = 4 * f * (1 - f);
  gaits.drive(o.pose, o.name, min(12, speed), dt, o);
  const compression = max(0, 1 - abs(t - (o.leap ?? -1) - 0.61) / 0.09);
  m.position.set(o.x, o.y, o.z);
  terrainStance(
    m,
    0.485,
    stag ? 0.145 : o.name==="Bear"?.242:.174,
    dt,
    arc,
    o.pose,
    0.34 * arc * (2 * f - 1),
  );
  m.position.y += arc * (stag ? 0.74 : 0.46) - compression * 0.025;

  m.position.y += 0.008 * sin(2.53 * t + o.phase) * (1 - min(1, speed));
}

// Fit the body to the support plane, then sample the rotated hoof positions.
// Keep simulation height independent of visual clearance and stride.
const hoofPoint = new T.Vector3();
function terrainStance(
  m,
  length,
  width,
  dt,
  arc = 0,
  pose = null,
  leapPitch = 0,
) {
  const { x: u, y: h, z: v } = m.position,
    a = m.rotation.y,
    s = sin(a),
    c = cos(a);
  const slope =
    (ground(u + s * length, v + c * length) -
      ground(u - s * length, v - c * length)) /
    (2 * length);
  const cross =
    (ground(u + c * width, v - s * width) -
      ground(u - c * width, v + s * width)) /
    (2 * width);
  const blend = 1 - Math.exp(-dt * 17);
  m.rotation.order = "YXZ";
  m.rotation.x = mix(m.rotation.x, max(-0.7, min(0.7, -Math.atan(slope))) + leapPitch, blend);
  m.rotation.z = mix(
    m.rotation.z,
    max(-0.6, min(0.6, Math.atan(cross / Math.hypot(1, slope)))) * (1 - arc),
    blend,
  );
  let raise = -0.08;
  for (let i = 0; i < 5; i++) {
    const p = hoofPoint;
    if (i === 4) p.set(0, length * 1.35, length * 2.35);
    else if (pose) {
      // Planted feet stay at the body's own ground level; see gaits.js.
      p.set(i % 2 ? width : -width, 0, i < 2 ? length : -length);
    } else {
      const leg = m.children[2 + i],
        shin = leg.children[0];
      p.set(0, -0.615, 0.069)
        .applyQuaternion(shin.quaternion)
        .add(shin.position)
        .applyQuaternion(leg.quaternion)
        .add(leg.position);
    }
    p.multiply(m.scale).applyQuaternion(m.quaternion);
    raise = max(raise, ground(u + p.x, v + p.z) - p.y - h);
  }
  m.position.y += raise;
}
// Reach the doorstep before turning in. Let players sharing the doorway
// finish crossing before closing a door opened by its resident.
function visitHouse(o, dt) {
  const h = o.home;
  if (!h || h.gone) return false;
  if (!o.visit) {
    if (o.visitAt == null) o.visitAt = t + 3 + Math.random() * 9;
    if (t < o.visitAt) return false;
    o.visit = 1;
  }
  const stage = o.visit;
  const u = h.x,
    v = h.z + [0, 4.24, 2.77, o.work ? -0.22 : 0.7, 2.77, 4.24][stage];
  const dx = u - o.x,
    dz = v - o.z,
    d = hypot(dx, dz);
  if ((stage === 3 || stage === 4) && !h.unlatched) {
    h.unlatched = true;
    o.opened = true;
    o.waitDoor = t + 0.39;
  }
  if (o.waitDoor > t) return true;
  if (d > 0.054) {
    const fraction = min(1, (dt * 1.34) / d);
    o.x += dx * fraction;
    o.z += dz * fraction;
    const s = o.z - h.z;
    o.y = mix(ground(o.x, o.z), h.deck, min(1, max(0, (3.86 - s) / 1.76)));
    faceTraveller(o, dx, dz, dt);
    o.body.material = cloth[o.region];
    o.body.position.set(o.x, o.y, o.z);
  } else {
    if (stage === 3 || stage === 4) {
      if (o.opened && shelter !== h && hypot(x - h.x, z - h.z - 2.08) > 1.4)
        h.unlatched = false;
      o.opened = false;
    }
    if (stage === 3 && !o.work) o.wait = t + 5 + Math.random() * 9;
    o.visit = (stage + 1) % 6;
    if (!o.visit) {
      o.visitAt = t + 14 + Math.random() * 30;
      o.next = 0;
    }
  }
  return true;
}

// A stop uses carrier-local coordinates, so it remains valid at any heading.
function passengerStop(trip, rider, dt) {
  const stop = trip.stop;
  stop.elapsed += dt;
  const e = stop.elapsed,
    a = stop.start,
    b = stop.end;
  const direction = e < stop.duration / 2 ? 1 : -1;
  const progress = min(1, max(0, min(e, stop.duration - e) / 1.82));
  const step = smooth(progress);
  rider.position.lerpVectors(a, b, step);
  rider.position.y += 0.53 * sin(step * PI);
  rider.rotation.y =
    step >= 1
      ? sin(e * 1.1) * 0.86
      : Math.atan2((a.x - b.x) * direction, (a.z - b.z) * direction);
  rider.material = step >= 1 ? stop.idle : stop.walk;
  if (e >= stop.duration) {
    rider.position.copy(a);
    rider.material = stop.idle;
    rider.rotation.y = stop.angle;
    trip.stop = null;
    trip.returnAt = t + 12 + Math.random() * 14;
  }
}
function beginStop(trip, rider, end) {
  trip.stop = {
    start: rider.position.clone(),
    end,
    elapsed: 0,
    duration: 7 + Math.random() * 5,
    angle: rider.rotation.y,
    idle: rider.material,
    walk: walkingPassenger,
  };
}
const walkingPassenger = characterMaterial(animatedMaterial("Wayfarer"));
function findLanding(npc) {
  const g = npc.group;
  for (const sign of [-1, 1]) {
    const point = new T.Vector3(sign * 0.61, 0, -3.18);
    const shore = g.localToWorld(point.clone());
    const h = ground(shore.x, shore.z);
    if (h < 0.03 || h > 1.06 || obstructed(shore.x, shore.z, h + 0.45))
      continue;
    if (
      ground(
        g.position.x - 1.6 * sin(npc.angle),
        g.position.z - 1.6 * cos(npc.angle),
      ) > 0.14
    )
      continue;
    point.y = h - g.position.y;
    beginStop(npc, g.children[0], point);
    return true;
  }
  return false;
}
