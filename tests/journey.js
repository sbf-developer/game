() => {
  const check = (v, m) => {
    if (!v) throw Error(m);
  };
  let town = chunks.get("0,-1"),
    inn = town.objects.find((o) => o.open),
    local = [town];
  x = inn.x;
  z = inn.z + 3.45;
  y = ground(x, z);
  pitch = 0;
  yaw = 0;
  near = inn;
  interact();
  check(inn.unlatched, "inn door");
  keys = { KeyW: true };
  for (let i = 0; i < 65; i++) move(0.01, local);
  check(
    abs(z - inn.z) < 0.5 && abs(y - inn.deck) < 0.05 && !inside,
    "walk inside",
  );
  keys = { KeyD: true };
  for (let i = 0; i < 55; i++) move(0.01, local);
  check(x < inn.x + 2, "wall collision");
  keys = { KeyS: true };
  x = inn.x;
  for (let i = 0; i < 72; i++) move(0.01, local);
  check(z > inn.z + 3.4, "walk outside");
  energy = 9;
  eat();
  check(energy === 51 && bag.Provisions === 2, "meal");
  keys = { Space: true };
  launch();
  for (let i = 0; i < 120; i++) steer(0.04);
  check(y > 54 && glide, "cloud altitude");
  cloudsNear();
  check(mist.visible, "clouds");
  keys = { KeyA: true, KeyC: true };
  for (let i = 0; i < 30; i++) steer(0.04);
  check(y < 69 && yaw > 1 && bank > 0.2, "bank and dive");
  launch();
  keys = {};
  yaw = 0;
  pitch = 0;
  x = -64;
  z = 64;
  check(waterName() === "Mirror Lake" && ground(x, z) < -6, "lake");
  z = 4;
  x = -64 + 6 * sin(-48 * 0.11) + 2 * sin(-48 * 0.31);
  check(ground(x, z) < 0 && waterName() === "Willow River", "river");
  chunk(-2, 2);
  let cave = chunks.get("-2,2").objects.find((o) => o.cave);
  check(cave, "grotto");
  enter(cave);
  roomZ = -2;
  takeCrystal();
  takeCrystal();
  check(bag.Crystals === 1, "relic once");
  leave();
  let shore = chunks.get("-2,2");
  check(
    shore.actors.some((o) => oceanLife.includes(o.name)),
    "marine animals",
  );
  bag.Timber = 12;
  for (let u = -21; u < 0 && !pieces.length; u += 3)
    for (let v = 6; v < 21 && !pieces.length; v += 3) {
      x = u;
      z = v;
      y = ground(u, v);
      if (proposal().valid) buildPart();
    }
  check(pieces.length === 1, "foundation");
  plan = 2;
  buildPart();
  turn = 1;
  plan = 3;
  buildPart();
  plan = 4;
  buildPart();
  check(pieces.length === 4 && bag.Timber === 8, "place modular parts");
  undoPart();
  check(pieces.length === 3 && bag.Timber === 9, "refund");
  let bird = chunks.get("-1,0").actors.find((o) => o.name === "Gull");
  x = -12;
  z = 10;
  y = ground(x, z);
  third = false;
  tool = 5;
  swing = 0;
  bird.x = x;
  bird.z = z - 5;
  bird.body.position.set(x, y + 6.66, z - 5);
  pitch = PI / 4;
  yaw = 0;
  cameraView([]);
  use();
  animateItems(0.47);
  check(!bird.down, "wait for draw");
  animateItems(0.25);
  check(bird.down && bird.body.visible, "bird remains");
  return "PASS";
};
