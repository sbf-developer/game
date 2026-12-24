() => {
  function check(ok, label) {
    if (!ok) throw Error(label);
  }
  yaw = 0;
  tool = 1;
  use();
  tool = 2;
  use();
  check(plants.length === 1, "rosewood");
  tool = 3;
  for (let i = 0; i < 3; i++) {
    use();
    animateItems(0.8);
  }
  check(!plants.length, "felling");
  let horseObj = chunks.get("-1,0").actors.find((o) => o.name === "Horse");
  saddle(horseObj);
  check(mounted === horseObj, "ride");
  rideFrame(0.02);
  dismount();
  check(!mounted, "dismount");
  glide = true;
  y = 150;
  keys.KeyA = true;
  for (let i = 0; i < 21; i++) steer(PI / 2.26 / 21);
  keys = {};
  // The turn eases in, so it trails the held key slightly.
  check(abs(yaw - PI) < 0.3, "turn");
  beginAscent();
  keys = { Space: true };
  for (let j = 0; j < 310 && ascend; j++) ascentFrame(0.05);
  check(realm === "space", "launch");
  for (let id of [0, 1, 2, 3, 4, 5, 6, 7, 9, 8]) {
    selectWorld(id);
    spaceKey("KeyF");
    for (let i = 0; i < 1500 && cruise; i++) advanceSpace(0.05);
    check(!cruise, "cruise " + id);
    attemptLanding();
    if (id < 4 || id === 9) {
      check(realm === (id === 9 ? "city" : "surface"), "visit " + id);
      orbitAgain();
    } else if (id !== 8) check(realm === "space", "orbital");
  }
  keys = { KeyC: true };
  for (let i = 0; i < 310 && ascend < 0; i++) ascentFrame(0.05);
  check(realm === "home" && glide, "return");
  return "PASS orbit";
};
