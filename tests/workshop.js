() => {
  function check(a, m) {
    if (!a) throw Error(m);
  }
  hud.hidden = false;
  menu.hidden = true;
  onkeydown({ code: "KeyH" });
  check(!guide.hidden && freeCursor, "cursor");
  guide.scrollTop = 100;
  check(guide.scrollTop > 0, "scroll");
  onkeydown({ code: "Escape" });
  check(guide.hidden && !freeCursor, "close");
  third = true;
  hero.visible = true;
  x = -4;
  z = 7;
  y = ground(x, z);
  yaw = 0;
  for (let i = 0; i < 6; i++) {
    onkeydown({ code: "Digit" + (i + 1) });
    rangeKey("KeyY");
    check(heldProp.parent === hero && heldProp.userData.i === i, "carry " + i);
    propAction();
  }
  enter({ mine: true, cells: new Set(["0,0"]), name: "Mine", x, z });
  pitch = -0.55;
  dig();
  roomZ = -3;
  roomFrame(0);
  check(third && hero.position.y < -0.5, "third-person descent");
  third = false;
  roomFrame(0);
  check(eye.position.y < 1.3, "down");
  pitch = 0.6;
  dig();
  roomZ = -6;
  roomFrame(0);
  check(eye.position.y > 1.16, "up");
  third = true;
  roomFrame(0);
  check(hero.position.y > -0.31, "third-person ascent");
  leave();
  const hut = { open: true, door: true, x: 5000, z: 5000 };
  builds.push(hut);
  check(animalWall(5000, 5002) && !hut.unlatched, "closed door");
  hut.unlatched = true;
  check(!animalWall(5000, 5002) && animalWall(5002, 5000), "open door");
  builds.pop();
  const fire = { id: "test", name: "Test", clan: true };
  toggleHearth(fire);
  check(coldHearths.has(fire.id), "extinguish");
  toggleHearth(fire);
  check(!coldHearths.has(fire.id), "light");
  const tin = yard.props.find((p) => p.userData.i === 1);
  sampleImpact(tin, new Vec(0.1, 0, 0.2), 6);
  for (let i = 0; i < 160; i++) yardStep(0.02);
  check(yard.props.includes(tin) && tin.userData.dents > 0, "reusable tin");
  return "PASS";
};
