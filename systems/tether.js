// Pick solid scenery once at engagement. The existing aerial collision
// solver remains responsible for walls, crowns, decks and touchdown.
const wristLine = (() => {
  const ray = new T.Raycaster(),
    point = new T.Vector3(),
    hand = new T.Vector3(),
    axis = new T.Vector3(0, 1, 0),
    delta = new T.Vector3();
  const wire = new T.Mesh(
    new T.CylinderGeometry(0.014, 0.014, 1, 7),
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
  const cuff = makeGlove();
  cuff.scale.x = -1;
  scene.add(wire, clasp);
  cam.add(cuff);
  let pulling = false,
    age = 0;
  function release() {
    pulling = wire.visible = clasp.visible = cuff.visible = false;
  }
  release();
  function hook() {
    if (
      !active ||
      pulling ||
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
    const hit = ray.intersectObjects(solids, false)[0];
    if (
      !hit ||
      hit.point.y < 0 ||
      hit.point.distanceTo(hand.set(x, y + 1, z)) < 2.35
    )
      return say("Aim at a tree, rooftop or hillside");
    point.copy(hit.point);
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
  function pull(dt) {
    age += dt;
    delta.copy(point).sub(hand.set(x, y + 0.72, z));
    const distance = delta.length();
    if (distance < 1.38 || distance > 60 || age > 4) {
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
  }
  function show() {
    if (!pulling) return;
    if (!falling) return release();
    cuff.visible = !hero.visible;
    if (hero.visible) {
      const arm = limbs[1];
      arm.rotation.set(1.64 - hero.rotation.x + pitch, 0, -0.15);
      arm.children[0].rotation.x = 0.12;
      arm.children[0].localToWorld(hand.set(0, -0.3, 0));
    } else {
      cuff.position.set(-0.21, -0.145, -0.48);
      cam.localToWorld(hand.copy(cuff.position));
    }
    const progress = min(1, age * 12);
    delta.copy(point).sub(hand).multiplyScalar(progress);
    wire.visible = clasp.visible = true;
    clasp.position.copy(hand).add(delta);
    wire.position.copy(hand).addScaledVector(delta, 0.5);
    wire.scale.y = delta.length();
    wire.quaternion.setFromUnitVectors(axis, delta.normalize());
  }
  return {
    hook,
    release,
    pull,
    show,
    get active() {
      return pulling;
    },
  };
})();
