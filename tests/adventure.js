() => {
  const test = (cond, name) => {
    if (!cond) throw Error(name);
  };
  keys = {};
  third = true;
  pitch = -0.22;
  yaw = 0;
  glide = false;
  cameraView([]);
  test(hero.visible && cam.position.z > z + 2, "third person");
  const canopy = wing.children[0].geometry;
  canopy.computeBoundingBox();
  const bounds = canopy.boundingBox;
  test(
    !wing.visible &&
      bounds.max.x > 3 &&
      abs(bounds.max.x + bounds.min.x) < 0.001 &&
      bounds.max.z - bounds.min.z > 2 &&
      (canopy.index ?? canopy.attributes.position).count % 3 === 0,
    "wing geometry",
  );
  launch();
  cameraView([]);
  test(wing.visible, "wing deployment");
  let old = Math.round(y * 100);
  move(0.05, []);
  test(Math.round(y * 100) > old && glide, "glider");
  launch();
  x = -45;
  z = -24;
  y = -1.05;
  vy = 0;
  pitch = -1.24;
  keys = { KeyW: true };
  for (let i = 0; i < 20; i++) move(0.05, []);
  cameraView([]);
  test(
    cam.position.y < 0 && y >= ground(x, z) && swim && !sky.visible,
    "underwater",
  );
  pitch = 1.24;
  keys = { KeyW: true };
  for (let i = 0; i < 30; i++) move(0.05, []);
  test(y > -1.2, "surface");
  keys = {};
  swim = false;
  third = false;
  x = -12;
  z = 10;
  y = ground(x, z);
  tool = 4;
  drop();
  test(!owned[4] && nearbyDrop(), "drop");
  interact();
  test(owned[4] && tool === 4, "recover");
  let tree = chunks.get("-1,0").objects.find((o) => o.h);
  x = tree.x;
  z = tree.z + 1;
  y = tree.y;
  tool = 3;
  for (let i = 0; i < 3; i++) {
    use();
    animateItems(0.8);
  }
  test(tree.gone && logs.length === 3 && bag.Timber === 0, "axe");
  interact();
  test(carried, "lift");
  processLog();
  test(bag.Timber === 3, "process");
  let deer = chunks.get("-1,0").actors.find((o) => o.name === "Stag");
  x = deer.x;
  z = deer.z + 1.4;
  y = deer.y;
  tool = 4;
  swing = 0;
  use();
  test(deer.hp === undefined, "blade still travelling");
  animateItems(0.65);
  test(!deer.gone && deer.hp === 2, "first hit");
  for (let i = 0; i < 2; i++) {
    use();
    animateItems(0.65);
  }
  test(deer.down && deer.body.visible, "downed");
  near = deer;
  interact();
  test(deer.gone && bag.Provisions === 6, "collect");
  tool = 5;
  swing = 0;
  cameraView([]);
  use();
  test(!bolts.length, "bow draw");
  animateItems(0.49);
  test(bolts.length === 1, "bow");
  animateItems(2);
  test(!bolts.length, "projectile disposed");
  return "PASS";
};
