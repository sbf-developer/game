() => {
  function check(c, msg) {
    if (!c) throw Error(msg);
  }
  for (let j = 0; j < 90; j++) tracks.print(-12, 10, 0.5, 9);
  tracks.frame();
  check(tracks.trail.count === 64, "bounded tracks");
  t += 12;
  tracks.frame();
  check(!tracks.trail.visible, "fading");
  const b = airFleet[1];
  b.manual = true;
  b.vx = 0;
  keys = { KeyD: true };
  yaw = 0;
  fleetFrame(0.04, []);
  check(b.vx > 0 && b.vx < 6 && b.g.rotation.z > 0, "pendulum");
  balloonRide = b;
  b.seat = { a: 0.51, c: 0, up: 0, v: 0 };
  seatPassenger(b);
  check(
    b.g.worldToLocal(new Vec(x, y, z)).distanceTo(new Vec(0.51, 0.18, 0)) <
      0.00001,
    "local basket seat",
  );
  balloonRide = null;
  const m = new T.Object3D();
  m.position.set(-12, ground(-12, 10), 10);
  for (let j = 0; j < 150; j++)
    terrainStance(m, 0.4, 0.14, 0.01, 0.8, new T.Vector4(), 0.11);
  check(abs(m.rotation.x) < 1.5, "pitch");
  sailing = true;
  boatHeading = 1;
  skiffSpeed = 5;
  atmosphere();
  check(wake.value.w > 0 && wake.value.z === 1, "skiff foam");
  skiffSpeed = 0;
  atmosphere();
  check(!wake.value.w, "idle");
  sailing = false;
  keys = {};
  x = -12;
  z = 10;
  y = ground(x, z);
  for (let j = 0; j < 35; j++) cameraView([], 1 / 60);
  check(
    limbs.every((m) => m.rotation.toArray().slice(0, 3).every(Number.isFinite)),
    "pose",
  );
  return "PASS";
};
