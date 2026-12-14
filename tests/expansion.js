() => {
  function check(a, m) {
    if (!a) throw Error(m);
  }
  const c = chunks.get("0,-1");
  check(motionMeter.closest("#supply"), "meter");
  for (const [idx, view] of [
    [5, "open"],
    [6, "ring"],
    [9, "scope"],
    [10, "open"],
  ]) {
    tool = idx;
    focusView(true);
    check(document.body.dataset.sight === view, "view");
  }
  focusView(false);
  tool = 0;
  shelter = c.objects.find((o) => o.name === "Guild armoury");
  shop = merchant();
  check(shop && stockList().includes(14), "stock");
  crowns = 500;
  for (const i of [13, 14]) {
    trade(5 + i - 13, false);
    trade(i, true);
    check(owned[i - 4], "trade " + i);
  }
  hours = 21;
  check(!merchant(), "closed");
  clerkRoutine(shelter.clerk, 0.02);
  check(shelter.unlatched, "clerk leaving");
  hours = 11;
  shelter = c.objects.find((o) => o.hall?.bar);
  z = shelter.z - 3;
  x = shelter.x;
  y = shelter.deck;
  const count = bag.Provisions;
  onkeydown({ code: "KeyE" });
  check(bag.Provisions === count + 1, "supper");
  const inn = shelter;
  shelter = null;
  x = inn.x;
  z = inn.z;
  y = roof(inn, x, z) + 1.6;
  keys = {};
  freeDrop(0, 0);
  for (let n = 0; n < 100 && falling; n++) move(0.01, [c]);
  check(!falling && abs(y - roof(inn, x, z)) < 0.1, "tavern roof");
  third = true;
  const church = c.objects.find((o) => o.hall?.church);
  for (const side of [-1, 1]) {
    shelter = church;
    x = church.x;
    y = church.deck;
    z = church.z - 3.76;
    cameraView([c], 0.03);
    check(third && hero.visible, "cathedral view");
    check(atHatch(), "hatch");
    descendCrypt();
    roomZ = -9;
    roomX = side * 16.66;
    const target = inside.branches[side < 0 ? 0 : 1];
    keys = side < 0 ? { KeyA: true } : { KeyD: true };
    roomFrame(0.04);
    check(shelter === target && !inside, "exit");
  }
  shelter = null;
  keys = {};
  const b = airFleet[0];
  hero.position.copy(b.g.position);
  check(basketKey("KeyE") && balloonRide === b, "boarding");
  const h = b.g.position.y;
  t = b.wait + 1;
  fleetFrame(0.1, [c]);
  check(y > h + 0.18, "pilot ascent");
  basketKey("KeyE");
  keys = { KeyD: true };
  yaw = 0;
  fleetFrame(0.25, [c]);
  check(b.manual && b.vx > 0, "pilot");
  basketKey("KeyE");
  check(!b.manual, "handover");
  basketKey("KeyG");
  check(!balloonRide && glide, "launch");
  glide = false;
  keys = {};
  onBrig(1, 1, 1.78);
  captain.wait = 0;
  const original = brig.position.clone();
  crewSail(0.3);
  check(
    brig.position.distanceTo(original) > 0.01 &&
      abs(deckPoint()[0] - 1) < 0.01 &&
      abs(deckPoint()[1] - 1) < 0.01,
    "passenger " + original.z + " " + z,
  );
  check(wharf(-15, -18) === 0.64, "wharf");
  wyrm.next = 0;
  glide = true;
  dragonFrame(0.01);
  wyrm.riding = true;
  glide = false;
  falling = false;
  x = -12;
  z = 10;
  y = ground(x, z);
  dragonFrame(0.01);
  check(wyrm.grounded && !wyrm.riding, "landed");
  return "PASS";
};
