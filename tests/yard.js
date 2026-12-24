() => {
  const check = (v, m) => {
    if (!v) throw Error(m);
  };
  x = -4;
  z = 7;
  y = ground(x, z);
  yaw = 0;
  check(atSupply() && rangeKey("KeyE") && rangeKey("KeyY"), "supply");
  const tin = heldProp;
  check(tin.userData.i === 1, "selection");
  x = -2;
  z = 4;
  y = ground(x, z);
  rangeKey("KeyY");
  check(
    !heldProp &&
      tin.parent === scene &&
      abs(tin.position.y - ground(-2, 2.72) - 0.2) < 0.01,
    "place",
  );
  const ray = new T.Ray(new Vec(-2, tin.position.y, 4), new Vec(0, 0, -1));
  check(tugSample(ray, 5), "pull");
  yardMotion(0.03);
  check(tin.position.z > 2.72, "inertia");
  const fruit = yard.props[0];
  cam.position.copy(fruit.position);
  cam.position.z += 2;
  cam.lookAt(fruit.position);
  cam.updateMatrixWorld(true);
  x = cam.position.x;
  z = 2;
  y = fruit.position.y - 1.43;
  tool = 6;
  resolveAction();
  for (let j = 0; j < 20; j++) animateItems(0.01);
  check(!yard.props.includes(fruit), "fruit");
  const b = airFleet[1],
    p = b.g.position.clone();
  const h = pickPhysical(
    new T.Ray(p.clone().add(new Vec(0, 9, 10)), new Vec(0, 0, -1)),
    18,
  );
  check(h?.obj.balloon === b, "envelope");
  physicalHit(h.obj, ray.direction, 6);
  for (let i = 0; i < 180; i++) {
    t += 0.05;
    fleetFrame(0.05, []);
  }
  check(
    b.repair &&
      abs(b.g.position.y - max(ground(b.g.position.x, b.g.position.z), 0)) < 0.5 &&
      abs(b.cloth.rotation.x) > 0.8 && b.cloth.scale.z < 0.3,
    "collapse",
  );
  t = b.repair + 1;
  fleetFrame(0.05, []);
  check(!b.damage && b.cloth.scale.y === 1, "repair");
  const cast = movingCast();
  for (const body of [b.pilot, coach.driver, coach.draft, ...dockHands])
    check(
      cast.some((o) => o.body === body),
      "traveller",
    );
  const barrier = pickPhysical(
    new T.Ray(new Vec(-2, wallTop - 0.2, 4), new Vec(0, 0, -1)),
    18,
  );
  check(
    barrier?.obj.wall && obstructed(-2, -1.15, wallTop - 0.2),
    "timber screen",
  );
  cam.position.set(-2, wallTop - 0.2, 4);
  cam.lookAt(-2, wallTop - 0.2, -1);
  x = -2;
  z = 4;
  y = wallTop - 1.63;
  resolveAction();
  for (let j = 0; j < 20; j++) animateItems(0.02);
  check(!bolts.length, "screen collision");
  return "PASS";
};
