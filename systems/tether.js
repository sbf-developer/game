// Pick solid scenery once at engagement. The existing aerial collision
// solver remains responsible for walls, crowns, decks and touchdown.
const wristLine = (() => {
  const ray = new T.Raycaster(),
    point = new T.Vector3(),
    hand = new T.Vector3(),
    axis = new T.Vector3(0, 1, 0),
    delta = new T.Vector3();
  const wire = new T.Mesh(
    new T.CylinderGeometry(0.024, 0.024, 1, 9),
    new T.MeshPhongMaterial({
      color: 0xb6ccd4,
      specular: 0xffffff,
      shininess: 65,
    }),
  );
  const clasp = new T.Mesh(
    new T.OctahedronGeometry(0.098),
    new T.MeshBasicMaterial({ color: 0xffcb66 }),
  );
  const talon = new T.Group();
  for (let j = 0; j < 3; j++) {
    const hook = new T.Group();
    ring(0, -0.17, 0, 0.045, 0.23, 0.033, 0xe3ad58, 7, 1, 0.145, 0);
    ring(0.145, 0.06, 0, 0.033, 0.115, 0.004, 0xe5faff, 7, 1, -0.116, 0);
    hook.add(mesh());
    hook.rotation.y = (j * tau) / 3;
    talon.add(hook);
  }
  clasp.add(talon);
  const cuff = makeGlove();
  cuff.scale.x = -1;
  scene.add(wire, clasp);
  cam.add(cuff);
  let hanging = false,
    duration = 0,
    pulling = false,
    age = 0;
  function release() {
    hanging = false;
    pulling = wire.visible = clasp.visible = cuff.visible = false;
  }
  release();
  function hook() {
    if (
      !active ||
      pulling ||
      wyrm.riding ||
      realm !== "home" ||
      inside ||
      ascend ||
      sailing ||
      helm.active ||
      mounted ||
      carried ||
      heldProp ||
      swim ||
      design ||
      !atlas.hidden ||
      !satchel.hidden
    )
      return;
    cam.updateWorldMatrix(true, false);
    ray.setFromCamera({ x: 0, y: 0 }, cam);
    ray.far = 54;
    const solids = [];
    for (const c of chunks.values())
      if (hypot(c.a * 32 + 16 - x, c.b * 32 + 16 - z) < 73) solids.push(c.land);
    for (const o of plants) if (o.m && !o.gone) solids.push(o.m);
    let hit = ray.intersectObjects(solids, false)[0];
    const wallPoint = ray.ray.intersectBox(yardWall, new Vec());
    if (
      wallPoint &&
      wallPoint.distanceTo(ray.ray.origin) < (hit?.distance ?? 54)
    )
      hit = {
        point: wallPoint,
        distance: wallPoint.distanceTo(ray.ray.origin),
      };
    if (tugSample(ray.ray, hit?.distance ?? 54)) return;
    if (
      !hit ||
      hit.point.y < 0 ||
      hit.point.distanceTo(hand.set(x, y + 1, z)) < 2.35
    )
      return say("Aim at a tree, rooftop or hillside");
    point.copy(hit.point);
    duration = min(0.27, 0.068 + point.distanceTo(hand) / 220);
    const priorFall = falling;
    if (!priorFall) {
      if (glide) freeDrop(airspeed * cos(pitch), vertical);
      else {
        freeDrop(0, max(vy, 5.6));
        driftX = travelX;
        driftZ = travelZ;
      }
    }
    resetGesture();
    focusView(false);
    pulling = true;
    age = 0;
    soundscape?.event(1180, 335, 0.14, 0.21, 0, -0.3, true);
  }
  function latch() {
    if (!pulling) return;
    if (!hanging) soundscape?.event(490, 125, 0.18, 0.16);
    hanging = true;
    vy = driftX = driftZ = 0;
  }
  function pull(dt) {
    age += dt;
    if (hanging) return;
    if (age < duration) {
      if (y > ground(x, z) + 0.1) {
        vy -= dt * 12;
        y += dt * vy;
        x += dt * driftX;
        z += dt * driftZ;
      }
      return;
    }
    if (age - dt < duration) {
      soundscape?.event(840, 210, 0.16, 0.12);
      strokeEffects.burst(point.x, point.y, point.z, 0xffd489, 9);
    }
    delta.copy(point).sub(hand.set(x, y + 0.72, z));
    const distance = delta.length();
    if (distance < 1.38) return latch();
    if (distance > 65) {
      release();
      return;
    }
    const gain = 1 - Math.exp(-dt * 8),
      side = (+!!keys.KeyD - !!keys.KeyA) * 6;
    delta.multiplyScalar(min(32, 5 * distance) / distance);
    driftX = mix(driftX, delta.x + side * cos(yaw), gain);
    driftZ = mix(driftZ, delta.z - side * sin(yaw), gain);
    vy = mix(vy, delta.y + min(6, distance * 0.3), gain);
    x += dt * driftX;
    z += dt * driftZ;
    y += dt * vy;
    if (y <= ground(x, z) + 0.03) {
      y = ground(x, z) + 0.05;
      if (distance < 2.6) latch();
    }
  }
  function show() {
    if (!pulling) return;
    if (!falling) return release();
    const progress = min(1, age / duration);
    const hang = hanging ? 1 : 0;
    hero.rotation.x = mix(hero.rotation.x, -0.16 + 0.046 * sin(t * 3), hang);
    hero.position.y -= hang * 0.91 * fallBlend;
    hero.rotation.z += 0.13 * sin(age * 7) * (hanging ? 0.28 : 1);
    for (const i of [0, 2]) {
      limbs[i].rotation.x += hang * (i ? 0.54 : 0.17);
      limbs[i].children[0].rotation.x -= hang * 0.35;
    }
    cuff.visible = !hero.visible;
    if (hero.visible) {
      const arm = limbs[1];
      const elevation = Math.atan2(
        point.y - y - 1.26,
        hypot(point.x - x, point.z - z),
      );
      const turn = Math.atan2(x - point.x, z - point.z) - yaw;
      arm.rotation.set(
        PI / 2 - hero.rotation.x + elevation,
        turn,
        -0.15,
        "YXZ",
      );
      arm.children[0].rotation.x = 0.12;
      arm.children[0].localToWorld(hand.set(0, -0.3, 0));
    } else {
      cuff.position.set(-0.21, -0.145, -0.48);
      cam.localToWorld(hand.copy(cuff.position));
    }

    delta.copy(point).sub(hand).multiplyScalar(progress);
    wire.visible = clasp.visible = true;
    clasp.position.copy(hand).add(delta);
    wire.position.copy(hand).addScaledVector(delta, 0.5);
    const width = 1 + delta.length() * 0.038;
    wire.scale.set(width, delta.length(), width);
    clasp.scale.setScalar(1 + delta.length() * 0.027);
    clasp.quaternion.setFromUnitVectors(axis, delta.clone().normalize());
    talon.scale.set(1 - 0.48 * progress, 1, 1 - 0.48 * progress);
    wire.quaternion.setFromUnitVectors(axis, delta.normalize());
  }
  return {
    hook,
    release,
    pull,
    show,
    latch,
    get hanging() {
      return hanging;
    },
    get active() {
      return pulling;
    },
  };
})();
