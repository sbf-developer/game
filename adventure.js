const harvested = new Set(),
  drops = [],
  bag = { Timber: 0, Herbs: 0, Provisions: 3 },
  owned = [true, true, true, true, true, true];
let third = false,
  zoom = 4.8,
  glide = false,
  swing = 0,
  flight = 0,
  orbit = 0;
function erase(o) {
  dynamics.invalidate(o);
  arbor.dirty();
  if (o.planted) {
    if (o.gone) return;
    o.gone = true;
    plants.splice(plants.indexOf(o), 1);
    remove(o.m);
    renderer.shadowMap.needsUpdate = true;
    return;
  }
  o.gone = true;
  if (o.body) {
    o.body.visible = false;
    return;
  }
  if (o.sprays) {
    const { buffer, start, end } = o.sprays;
    buffer.array.fill(0, start, end);
    buffer.needsUpdate = true;
  }
  let p = o.land.geometry.attributes.position;
  p.array.fill(0, o.begin, o.end);
  p.needsUpdate = true;
  renderer.shadowMap.needsUpdate = true;
}
function gather(o, item, amount = 1) {
  if(o.crop&&item==="Provisions"){const s=states[o.kingdom??kingdoms.local(o.x,o.z)];s.stock[0]=max(0,s.stock[0]-amount);}
  harvested.add(o.id);
  erase(o);
  bag[item] += amount;
  found.add(o.name);
  journal();
  say("+" + amount + " " + item + "  ·  " + o.name);
  near = null;
}
function part(parent, x, y, z) {
  let m = mesh();
  parent.add(m);
  m.position.set(x, y, z);
  return m;
}
const hero = new T.Group(),
  limbs = [],
  wing = new T.Group();
scene.add(hero, cam);
const teal = 0x235661,
  gold = 0xe6b563,
  leather = 0x593326;
outfit(0, true);
soften(part(hero, 0, 0, 0));
hero.scale.set(0.84, 1, 0.92);
for (let side of [-1, 1]) {
  rangerLimb(side, false);
  let thigh = soften(part(hero, side * 0.112, 0.832, 0));
  limbs.push(thigh);
  boot();
  let shin = part(thigh, 0, -0.38, 0);
  shin.geometry.translate(0, 0.38, 0);
  rangerLimb(side, true);
  const arm = soften(part(hero, side * 0.281, 1.304, 0));
  limbs.push(arm);
  forearm(side);
  const elbow = soften(part(arm, 0, -0.332, 0));
  elbow.geometry.translate(0, 0.332, 0);
}
for (let s of [-1, 1]) {
  const rib = (u, v) => [
    s * u * 3.4,
    2.4 - 0.58 * u + 0.23 * sin(PI * u) - 0.24 * v,
    -1.47 + 2.28 * u + v * (2.5 - 2.37 * u),
  ];
  for (let j = 0; j < 12; j++) {
    const a = j / 12,
      b = (j + 1) / 12;
    for (let [v, w, c] of [
      [0, 0.09, leather],
      [0.09, 0.135, gold],
      [0.135, 0.91, j % 3 ? 0xb54327 : 0xffe3ab],
      [0.91, 1, 0x203f46],
    ]) {
      tri(rib(a, v), rib(b, v), rib(b, w), c);
      tri(rib(b, w), rib(a, w), rib(a, v), c);
    }
    if (j % 3 === 0) {
      const [u, h, z] = rib(a, 0);
      ring(u, h, z, 0.018, -0.24, 0.014, leather, 5, 1, 0, 2.5 - 2.37 * a);
    }
  }
  ring(s * 0.31, 1.26, 0, 0.025, 0.78, 0.024, leather, 5, 1, s * 1.28, 0.39);
}
rigCanvas(part(wing, 0, 0, 0), "wing");
hero.add(wing);
const gear = [null];
for (let k = 1; k < 6; k++) {
  if (k === 2) {
    round(0, 0, 0, 0.14, 0.167, 0.112, 0xa15632);
    ring(0, 0.116, 0, 0.093, 0.05, 0.083, gold);
  } else if (k === 5) {
    for (let s of [-1, 1]) {
      ring(0, 0, 0, 0.032, s * 0.34, 0.021, leather, 6, 1, 0, -0.128);
      ring(0, s * 0.34, -0.128, 0.021, s * 0.35, 0.013, gold, 6, 1, 0, 0.254);
      ring(0, 0, 0.126, 0.004, s * 0.69, 0.004, 0xffebc0);
    }
  } else {
    ring(0, -0.31, 0, 0.034, 0.67, 0.031, leather);
    if (k === 1) {
      box(0, 0.33, 0, 0.216, 0.239, 0.045, 0x93a2a3);
      oval(0, 0.566, 0, 0.15, 0.154, 0.034, 0xb7c7c4, 4);
    }
    if (k === 3) {
      box(0.03, 0.284, 0, 0.336, 0.155, 0.091, 0x819393);
      box(0.182, 0.24, 0, 0.09, 0.235, 0.061, 0xc0caca);
    }
    if (k === 4) {
      box(0, 0.106, 0, 0.37, 0.056, 0.076, gold);
      ring(0, 0.16, 0, 0.085, 0.688, 0.053, 0xc2d6e0, 4, 0.48);
      ring(0, 0.848, 0, 0.053, 0.17, 0, 0xf6ffff, 4, 0.48);
    }
  }
  gear.push(mesh());
}
function drop() {
  if (!tool || !owned[tool] || climb || glide || swim) return;
  arms.fit(tool);
  let m = gear[tool],
    u = x - 1.42 * sin(yaw),
    v = z - 1.42 * cos(yaw);
  if (ground(u, v) < 0) return say("Drop on dry land");
  scene.add(m);
  m.position.set(u, ground(u, v) + 0.58, v);
  m.rotation.set(0, yaw, 0.96);
  m.scale.setScalar(1);
  drops.push({ m, k: tool });
  owned[tool] = false;
  say("Dropped " + tools[tool] + "  ·  E to recover");
  tool = 0;
}
function nearbyDrop() {
  return drops.find(
    (o) => o.m.position.distanceTo(new T.Vector3(x, y + 0.6, z)) < 2.8,
  );
}
function recover(o) {
  if (equipmentCount() >= capacity) return say("Pack full");
  owned[o.k] = true;
  pickEquipped=false;
  if(pickSlot===o.k)pickSlot=null;
  tool = o.k;
  drops.splice(drops.indexOf(o), 1);
  say("Equipped " + tools[tool]);
}
let strideClock = 0,
  pace = 0,
  boom = 0;
const soar = new T.Vector2(),
  harness = new T.Vector3();
function cameraView(local, dt = 0.016) {
  let moving = !sailing && (keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD);
  pace = mix(
    pace,
    !glide && !mounted && !falling
      ? climb
        ? +!!moving
        : min(1, hypot(forwardPace, sidePace) / 4.5)
      : 0,
    1 - Math.exp(-dt * 13),
  );
  const speed = hypot(forwardPace, sidePace);
  const run = smooth(min(1, max(0, (speed - 4.3) / 4.3)));
  strideClock += dt * (climb || swim ? 7.3 : strideRate(speed));
  updateMantle(dt,sidePace,forwardPace);
  clothSpeed.value = mix(
    clothSpeed.value,
    glide
      ? 1
      : mounted
        ? rideWeight * 0.84
        : max(railway.feel.wind * 0.95, pace * (keys.ShiftLeft ? 0.72 : 0.29)),
    1 - Math.exp(-dt * 5),
  );
  let stride =
    (forwardPace < -0.5 ? -1 : 1) *
    sin(strideClock) *
    (0.53 + 0.31 * run) *
    pace;
  hero.children[0].rotation.y = -stride * 0.21;
  hero.children[0].position.x = 0.024 * stride;

  hero.visible = third;
  for (const i of [0, 2]) {
    limbs[i].position.x = i === 0 ? -0.112 : 0.112;
    limbs[i].rotation.order = "XYZ";
    limbs[i].children[0].rotation.z = 0;
  }
  let lift = mounted ? 1.09 + rideWeight * 0.035 : 0;
  const fov = aiming
    ? tool === 9
      ? 21
      : tool === 5
        ? 56
        : tool === 10
          ? 49
          : 41
    : prefs.fov +
      (glide
        ? min(11, airspeed * 0.32)
        : mounted
          ? 5 * rideWeight
          : keys.ShiftLeft && !feel.crouched
            ? 4 * pace
            : 0);
  if (abs(cam.fov - fov) > 0.02) {
    cam.fov = mix(cam.fov, fov, 1 - Math.exp(-dt * 4));
    cam.updateProjectionMatrix();
  }
  hero.position.set(x, y + (swim ? 1.19 : abs(stride) * 0.054), z);
  hero.position.y += lift;
  if (!mounted && !glide && !swim && !falling && !climb) {
    const bounce = (0.018 + 0.043 * run) * pace;
    hero.position.y += bounce * (1 - cos(strideClock * 2)) - 0.018 * pace;
    hero.children[0].position.y = 0.006 * sin(2.2 * t) * (1 - pace);
  } else hero.children[0].position.y = 0;
  hero.rotation.set(
    swim ? -1.38 : glide ? soar.x - 0.09 : 0,
    climb ? orbit : sailing ? boatHeading : yaw,
    glide ? bank + rollAngle : 0,
    "YXZ",
  );
  if (glide) {
    // Swing from the harness. Pivoting at the boots threw the body sideways.
    soar.x += Math.atan2(sin(pitch - soar.x), cos(pitch - soar.x)) * (1 - Math.exp(-dt * 11));
    hero.rotation.x = soar.x - 0.09;
    harness.set(0, 1.5, 0).applyEuler(hero.rotation);
    hero.position.x -= harness.x;
    hero.position.y += 1.5 - harness.y;
    hero.position.z -= harness.z;
  } else soar.x = pitch;
  wing.visible = glide;
  wing.scale.y = 1 + 0.009 * sin(t * 5) + 0.013 * abs(bank);
  hero.children[0].rotation.z = sin(t * 3) * 0.008 + stride * 0.038;
  hero.children[0].rotation.x = glide
    ? -0.15 - 0.07 * sin(t * 2.7)
    : mounted
      ? rideWeight * (-0.12 + 0.05 * cos(2 * gait))
      : -0.016 * forwardPace + 0.012 * sin(t * 2.7);

  limbs.forEach((m, i) => {
    let phase = i < 2 ? stride : -stride;
    if (i % 2 === 0)
      m.children[0].rotation.x = mounted
        ? -0.81
        : glide
          ? -0.36
          : pace > 0.02
            ? -0.08 -
              (0.72 + 0.42 * run) *
                max(0, (i === 0 ? 1 : -1) * pace * cos(strideClock))
            : 0;
    m.rotation.x =
      i % 2 ? (climb ? 2.45 + phase : swim ? 1.56 + phase : -phase) : phase;
    m.rotation.z = glide && i % 2 ? (i === 1 ? -2.25 : 2.25) : 0;
  });
  if (!mounted && !glide && !climb && !falling && !swim) {
    const turn = min(0.31, max(-0.31, -0.044 * sidePace));
    hero.rotation.z = turn * 0.35;
    hero.children[0].rotation.y += turn;
    for (const i of [0, 2]) {
      const leg = limbs[i];
      leg.rotation.z = (i === 0 ? 1 : -1) * turn * sin(strideClock);
      const rising = min(1, max(0, vy * 0.23));
      leg.rotation.x += rising * (i === 0 ? 0.81 : -0.34);
      if (!tool || i === 0)
        limbs[i + 1].rotation.x +=
          rising * (i === 0 ? 0.59 : 1.04) + min(0.57, max(0, -vy * 0.076));
      leg.children[0].rotation.x -= min(0.81, abs(vy) * 0.103);
    }
  }
  if (mounted) {
    limbs.forEach((limb, i) => {
      limb.rotation.x = i % 2 ? 0.94 : 0.63;
      limb.rotation.z = i % 2 ? 0 : i === 0 ? -0.51 : 0.51;
    });
  }
  if (carried) limbs[3].rotation.x = 1.27;
  if (tool && !climb && !glide && !swim) limbs[3].rotation.x = 1.02 + swing;
  for (const i of [1, 3]) {
    const arm = limbs[i],
      elbow = arm.children[0];
    const curl = glide
      ? 0.24 + 0.43 * max(0, (i === 1 ? 1 : -1) * bank)
      : falling
        ? 0.18
        : climb
          ? 0.48
          : swim
            ? 0.35
            : mounted
              ? 0.57
              : tool && i === 3
                ? 0.67
                : 0.14 + run * 0.96 + 0.14 * pace;
    elbow.rotation.x = mix(elbow.rotation.x, curl, 1 - Math.exp(-dt * 14));
    if (!glide && !falling) arm.rotation.x -= 0.48 * elbow.rotation.x;
  }
  airbornePose(dt);
  bodyMotion(dt, run);
  groundPose(dt);
  if (!inspecting || !third || ascend) {
    lookAround =
      Math.atan2(sin(lookAround), cos(lookAround)) * Math.exp(-dt * 11);
    lookElevation *= Math.exp(-dt * 11);
  }
  cam.rotation.set(
    pitch + (third ? lookElevation : 0),
    yaw + (third ? lookAround : 0),
    glide ? (third ? 0 : rollAngle) + bank * 0.26 : 0,
    "YXZ",
  );
  if (climb) treeFade.value.set(climb.x, climb.z);
  else treeFade.value.set(1e8, 1e8);
  const eyeHeight=civic.sitting?1.32:wyrm.walking?2.36:1.66-feel.drop;
  let below = y + eyeHeight < 0;
  const bob = third || swim || glide ? 0 : 0.027 * pace * sin(2 * strideClock) * prefs.bob / 100;
  cam.position.set(
    x,
    y + eyeHeight + lift + bob + (mounted ? horseSeat * 0.48 : 0),
    z,
  );
  if (mounted) cam.rotation.z += saddleLean * 0.16;
  if (third && hero.visible && !aiming) {
    const dir = cam.getWorldDirection(new T.Vector3()),
      full = (closeView ? 1.54 : zoom) +
        (sailing ? 3 : mounted ? 1.8 : wyrm.riding ? 6 : glide ? 2 : 0),
      rise = sailing ? 0.43 : glide ? 0.12 : swim ? 0.11 : 0.056,
      clear = (i) => {
        const u = x - dir.x * i, v = z - dir.z * i, w = y + eyeHeight + lift - dir.y * i + rise * i;
        return w >= ground(u, v) + 0.18 && !cameraBlocked(local, u, w, v);
      };
    let reach = 0;
    while (reach < full && clear(min(full, reach + 0.2))) reach = min(full, reach + 0.2);
    if (reach < full) {
      // Refine the contact so the view slides along a slope instead of stepping.
      let far = min(full, reach + 0.2);
      for (let k = 0; k < 4; k++) { const m = (reach + far) / 2; if (clear(m)) reach = m; else far = m; }
    }
    boom = boom && reach > boom ? min(reach, mix(boom, reach, 1 - Math.exp(-dt * 6)) + dt * 0.4) : reach;
    if (boom > 0.1) {
      const w = y + eyeHeight + lift - dir.y * boom + rise * boom;
      cam.position.set(x - dir.x * boom, passageDeck ? w : below ? min(-0.16, w) : max(0.1, w), z - dir.z * boom);
    }
    if (cam.position.distanceTo(new T.Vector3(x, y + eyeHeight, z)) < 0.42)
      hero.visible = false;
  } else boom = 0;
  glove.visible = false;
  for (let k = 1; k < gear.length; k++) {
    let m = gear[k];
    if (!owned[k]) {
      m.visible = drops.some((o) => o.k === k);
      continue;
    }
    m.visible =
      !heldProp &&
      !helm.active &&
      (!falling || k >= 3) &&
      !sailing &&
      tool === k &&
      !glide &&
      !swim &&
      !climb;
    if (!m.visible) continue;
    if (aiming) hero.visible = false;
    if (third && hero.visible) {
      arms.fit(k);
      limbs[3].children[0].add(m);
      m.position.set(0, -0.293, 0);
      m.rotation.set(-1.3, 0, 0);
      m.scale.setScalar(1);
    } else {
      cam.add(m);
      m.add(glove);
      glove.visible = !aiming;
      m.position.set(min(0.36, cam.aspect * 0.28), -0.305, -0.58);
      m.rotation.set(-0.42 - swing, 0, 0.17 + swing * 0.5);
      m.scale.setScalar(0.68);
      if (aiming) {
        m.visible = tool !== 9;
        m.position.set(tool === 5 ? 0.13 : 0, -0.165, -0.72);
        m.rotation.set(-1.34, 0, 0);
        m.scale.setScalar(0.41);
      }
    }
  }
  if (aiming) hero.visible = false;
  gearMotion();
  sky.visible = !below;
  scene.background = below ? deep : null;
  scene.fog.color.set(below ? 0x064253 : 0xb5d6e8);
  scene.fog.density = below ? 0.068 : ([0.0076, 0.0057, 0.0045][qualityIndex] * 100) / prefs.view;
}
const deep = new T.Color(0x064253);
function launch() {
  wristLine.release();
  windLift = 0;
  if (swim) return;
  if (glide) return freeDrop(airspeed * cos(pitch), min(5, vertical));
  const carryY = vy,
    carry = falling ? hypot(driftX, driftZ) : 0;
  falling = false;
  glide = true;

  bank = bankRate = turnRate = 0;
  soar.set(pitch, 0);
  if (glide) {
    climb = null;
    vy = 0;
    flight = carry > 10 ? 0.16 : 1.1;
    airspeed = max(12, carry);
    vertical = carry > 10 ? max(-8, carryY) : 8;
    bank = 0;
    until = 0;
  }
}
const targets = ["Bear","Snow tiger","Wayfarer", "Stag", "Tiger", "Wolf", "Reef fish", "Gull"];
const bolts = [];
function resolveAction() {
  if (tool >= 5 && figures.loaded) return impacts.fire(tool);
  let best = Infinity,
    hit;
  const ray = new T.Ray(
    cam.position.clone(),
    cam.getWorldDirection(new T.Vector3()),
  );
  let point = ray.at(46, new T.Vector3());
  for (let c of [
    ...chunks.values(),
    {
      a: floor(x / 32),
      b: floor(z / 32),
      objects: plants,
      actors: parked ? [...movingCast(), parked] : movingCast(),
    },
  ]) {
    if (hypot(c.a * 32 + 16 - x, c.b * 32 + 16 - z) > 72) continue;
    for (let o of c.actors.concat(
      c.objects.filter((item) => item.h || item.r),
    )) {
      if (
        o.open ||
        o.keep ||
        o.down ||
        o.gone ||
        (tool === 3 && !o.h && !o.body) ||
        o === mounted ||
        o.body?.visible === false
      )
        continue;
      let dx = o.x - x,
        dz = o.z - z,
        d = hypot(dx, dz);
      if (tool >= 5) {
        let p = o.body
          ? o.body.getWorldPosition(new Vec())
          : new Vec(o.x, o.y, o.z);
        if (o.h) {
          const along = ray.direction.dot(p.clone().sub(ray.origin));
          p.y = max(
            o.y,
            min(o.y + o.h, ray.origin.y + along * ray.direction.y),
          );
        } else if (
          !["Gull", "Reef fish"].includes(o.name) &&
          !raptors.includes(o.name) &&
          !pelagic.includes(o.name)
        )
          p.y += o.name === "Wayfarer" ? max(.42,min(1.47,ray.origin.y+ray.direction.y*p.clone().sub(ray.origin).dot(ray.direction)-p.y)) : o.name === "Stag" ? 1 : 0.71;
        let range = p.distanceTo(cam.position);
        if (
          range < best &&
          range < 46 &&
          ray.distanceToPoint(p) <
            (o.h
              ? 0.42
              : o.name === "Blue whale"
                ? 2
                : o.name === "Gull"
                  ? 1.25
                  : 0.77) &&
          ray.direction.dot(p.clone().sub(cam.position)) > 0
        ) {
          best = range;
          hit = o;
          point = p;
        }
      } else if (
        d < (tool===4&&bladeAlt?1.64:3) &&
        (!falling || hypot(d,(o.body?.position.y ?? o.y)-y)<3) &&
        abs((o.body && !o.guest ? o.body.position.y : o.y) - y) < 2.6 &&
        -(dx * sin(yaw) + dz * cos(yaw)) > 0.32 * d &&
        d < best
      ) {
        best = d;
        hit = o;
      }
    }
  }
  const solid = pickPhysical(
    ray,
    tool >= 5
      ? min(best, 46)
      : cam.position.distanceTo(new Vec(x, y + 1.4, z)) + 2.6,
  );
  if(railway.strikeGlass(ray,min(best,solid?ray.origin.distanceTo(solid.point):Infinity,tool>=5?46:2.55),tool>=5))return;
  if (solid) {
    if (tool >= 5) {
      point = solid.point;
      hit = solid.obj;
    } else if (solid.point.distanceTo(new Vec(x, y + 1, z)) < 2.65)
      return physicalHit(solid.obj, ray.direction, tool);
  }
  if (!tool && !hit) return;
  if (tool >= 5) {
    let origin = new T.Vector3(x, y + 1.43, z),
      dir = point.clone().sub(origin).normalize();
    const shaft = (tool === 5 || tool === 10) && figures.loaded;
    let m = shaft ? armory.arrow(tool === 10) : new T.Mesh(
      tool === 6 || tool === 9 ? new T.CylinderGeometry(0.004, 0.0015, 1.1, 5) : new T.ConeGeometry(
        tool === 5 ? 0.031 : 0.024,
        tool === 5 ? 0.81 : 0.38,
        6,
      ),
      new T.MeshBasicMaterial({
        color: performanceClips[tool].tint ?? 0xffdfa0,
      }),
    );
    m.position.copy(origin);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
    scene.add(m);
    bolts.push({
      m,
      shaft,
      dir,
      hit,
      tint: m.material.color.getHex(),
      slot: tool,
      damage: tool === 5 || tool===6&&gunAlt ? 2 : 3,
      left: origin.distanceTo(point),
    });
    return;
  }
  // Edges and fists meet whatever is really in front of them.
  if (figures.loaded) ropes.slash(tool);
  const contact = figures.loaded && impacts.swingHit(tool);
  if (contact && !hit?.h && (contact.h.actor || !hit)) {
    const { h, w, dir } = contact;
    if (h.actor && !h.actor.down) {
      hit = h.actor;
      h.normal = dir.clone().negate();
      const hard = blow.heavy && bladeName() ? { ...w, dmg: w.dmg * 2.5, push: w.push * 2.4 } : blow.move === "thrust" && tool === 4 ? { ...w, dmg: w.dmg * 1.5, push: w.push * .8 } : w;
      if (steel.meet(h.actor, h, hard, dir)) return;
      impacts.respond(h, hard, dir); impacts.wounds(h, hard, dir);
      if (bladeName()) { for (const q of impacts.others(tool, h.actor)) { const to = new T.Vector3(q.point.x - x, 0, q.point.z - z).normalize(); q.normal = to.clone().negate(); impacts.respond(q, w, to); impacts.wounds(q, w, to); } if (blow.heavy) feel.shake(.12); }
      return;
    }
    if (h.balloon || h.airship) return;
    if (!hit) {
      if (h.owner?.h && h.kind === "wood" && tool === 3) hit = h.owner;
      else if (gunnery.hew(h, dir, tool === 3 ? 1 : tool === 4 ? 0.34 : 0)) { impacts.respond(h, w, dir); return; }
      else {
        impacts.respond(h, w, dir); steel.strikeThing(h.kind, w);
        impacts.force(h, w, dir);
        if (h.prop) physicalHit({ prop: h.prop }, dir, tool);
        return;
      }
    }
  }
  if (!hit)
    return say(tool === 3 ? "Face a nearby trunk" : "Move closer to wildlife");
  if (!tool && hit.h) return;
  if (tool === 3 && hit.h) {
    foley.play("chop", { gain: 0.95 });
    if (figures.loaded) timber.chop(hit, contact?.h.owner === hit ? contact.h : null);
    hit.cuts = (hit.cuts || 0) + 1;
    if (hit.cuts < 3) return say("Chopping  ·  " + hit.cuts + "/3");
    fell(hit);
  } else {
    const dir = cam.getWorldDirection(new T.Vector3()),
      point = new T.Vector3(hit.x, (hit.guest ? hit.y : hit.body?.position.y ?? hit.y) + 1.1, hit.z);
    impacts.respond({ point, normal: dir.clone().negate(), kind: "flesh", actor: hit }, impacts.meleeSpec(tool), dir);
    impacts.wounds({ actor: hit, part: "chest", boost: 1, point }, { ...impacts.meleeSpec(tool), dmg: 1 }, dir);
  }
}
function animateItems(dt) {
  const previous = bolts.length;
  const releaseTime = gesture.pending
    ? max(0, gesture.age + dt - performanceClips[gesture.slot].cue)
    : dt;
  advanceGesture(dt);
  strokeEffects.frame(dt);
  for (let [i, b] of [...bolts].entries()) {
    if (b.w) {
      if (impacts.advance(b, i < previous ? dt : releaseTime)) bolts.splice(bolts.indexOf(b), 1);
      continue;
    }
    let step = min(b.left, (i < previous ? dt : releaseTime) * (b.slot===5?48:128));
    b.left -= step;
    b.m.position.addScaledVector(b.dir, step);
    let p = b.m.position;
    if (
      (atWall(p.x, p.z) && p.y < wallTop) ||
      (abs(p.z + 1.16) < step + 0.22 &&
        new T.Ray(p, b.dir.clone().negate())
          .intersectBox(yardWall, new Vec())
          ?.distanceTo(p) <= step)
    ) {
      b.left = 0;
      b.hit = { wall: true };
      b.tint = 0xd49856;
    } else if (obstructed(p.x, p.z, p.y)) {
      if (b.hit?.h && hypot(p.x - b.hit.x, p.z - b.hit.z) < b.hit.r + 0.09)
        contactEvent(b.hit, 1);
      b.left = 0;
      b.hit = null;
    }
    if (p.y < ground(p.x, p.z) || b.left <= 0) {
      if (!b.left && (b.hit?.airship || b.hit?.prop || b.hit?.balloon || b.hit?.wall))
        physicalHit(b.hit, b.dir, b.slot);
      else if (
        !b.left &&
        b.hit &&
        !b.hit.gone &&
        (b.hit.name === "Gull" || hypot(b.hit.x - p.x, b.hit.z - p.z) < 1.85)
      )
        contactEvent(b.hit, b.damage);
      if (!b.hit?.prop) strokeEffects.burst(p.x, p.y, p.z, b.tint, 10);
      const flesh = !!b.hit?.body && !b.hit.prop;
      foley.play(flesh ? "flesh" : b.shaft && (b.hit?.h || b.hit?.wall || b.hit?.prop) ? "arrowHit" : b.hit?.h || b.hit?.prop ? "wood" : b.hit?.wall ? "stone" : b.hit?.airship || b.hit?.balloon ? "cloth" : "earth", { at: p, gain: b.shaft ? 0.7 : 0.9 });
      if (b.shaft) {
        // Leave a spent shaft where it struck, unless the target can walk away.
        if (!flesh && !b.hit?.prop && !b.hit?.airship && !b.hit?.balloon) armory.lodge(b.m, b.dir);
        else remove(b.m);
      } else {
        remove(b.m);
        b.m.material.dispose();
      }
      bolts.splice(bolts.indexOf(b), 1);
    }
  }
}
