() => {
  function check(ok, label) {
    if (!ok) throw Error(label);
  }
  x = 16;
  z = -7;
  y = ground(x, z);
  onkeydown({ code: "KeyI" });
  check(shop === states[0], "market");
  check(owned[6], "starter Crown rifle");
  trade(10, false);
  let initial = crowns;
  trade(10, true);
  check(
    owned[6] && crowns < initial && equipmentCount() === capacity,
    "buy equipment",
  );
  const held = crowns;
  trade(10, true);
  check(crowns === held, "duplicate");
  trade(0, false);
  check(crowns > held && bag.Provisions === 2, "provision sale");
  packKey("KeyI");
  const [a, b] = states;
  borders[0].mode = "war";
  a.power = 85;
  b.power = 1;
  evolve(() => 0.7);
  check(b.owner === a.id, "occupation");
  for (let i = 0; i < 9; i++) evolve(() => 0.12);
  check(b.owner === b.id, "independence");
  glide = true;
  y = 160;
  onkeydown({ code: "KeyO" });
  keys = { Space: true };
  for (let i = 0; i < 310 && ascend; i++) ascentFrame(0.05);
  check(realm === "space" && !ascend, "ascend");
  let r = pilot.distanceTo(earthPos),
    initialPosition = pilot.clone();
  coast(10);
  check(
    abs(pilot.distanceTo(earthPos) - r) < 0.01 &&
      initialPosition.distanceTo(pilot) > 1,
    "parking orbit",
  );
  for (let id of [12, 14, 13, 11, 9, 8]) {
    let b = bodies[id],
      d = b.at.clone().sub(pilot).normalize();
    yaw = Math.atan2(-d.x, -d.z);
    pitch = Math.asin(d.y);
    check(aimCourse() > 0.999 && destination === id, "aim " + id);
    keys = { KeyW: true, ShiftLeft: true };
    spaceFrame(0.02);
    check(cruise, "auto engage " + id);
    keys = {};
    for (let j = 0; j < 800 && cruise; j++) {
      updateOrbits(0.05);
      advanceSpace(0.05);
    }
    check(!cruise, "arrive " + id);
    spaceKey("KeyE");
    if (id >= 12) check(realm === "cabin", "dock");
    if (id === 11) {
      check(realm === "syntax", "portal");
      editLab();
      check(lessonValues.get("0,0") === 2, "edit");
      for (let i = 0; i < 5; i++) {
        groundPilot.set(i * 24, 0, 0);
        streamDistricts(true);
        check(closestLab().k === i, "program " + i);
      }
      check(districts.size === 49, "bounded lab");
    }
    if (id === 9) {
      check(realm === "city", "city");
      groundPilot.set(432, 50, -720);
      streamDistricts(true);
      destinationFrame(0.01);
      check(
        districts.size <= 121 && closestLab() && groundPilot.x === 432,
        "stream city",
      );
      check(owned[4] && owned[5] && owned[6], "equipment");
    }
    if (id !== 8) orbitAgain();
  }
  keys = { KeyC: true };
  for (let i = 0; i < 310 && ascend < 0; i++) ascentFrame(0.05);
  check(realm === "home", "return");
  return "PASS systems";
};
