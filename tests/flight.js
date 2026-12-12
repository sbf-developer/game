() => {
  const check = (v, name) => {
    if (!v) throw Error(name);
  };
  glide = third = true;
  y = 160;
  pitch = yaw = 0;
  function fly(keysHeld, frames) {
    keys = keysHeld;
    for (let j = 0; j < frames && ascend; j++) ascentFrame(0.025);
  }
  canvas.onmousedown({ button: 2 });
  mouseReady = 0;
  onmousemove({ buttons: 2, movementX: 80, movementY: 5 });
  check(lookAround !== 0 && yaw === 0, "free look");
  onmouseup({ button: 2 });
  beginAscent();
  fly({}, 20);
  check(passage.level === 0, "no scripted ascent");
  onmousemove({ buttons: 1, movementX: 50, movementY: 0 });
  check(yaw < -0.1, "mouse steering during ascent");
  yaw = 0;
  fly({ Space: true }, 200);
  check(realm === "space" && ascend, "controlled crossing");
  fly({}, 50);
  const held = passage.level;
  const start = pilot.clone();
  fly({ KeyA: true, KeyW: true }, 40);
  check(
    abs(held - passage.level) < 0.001 && yaw > 1 && pilot.distanceTo(start) > 1,
    "hold and steer",
  );
  fly({ KeyC: true }, 90);
  check(realm === "home" && ascend, "reverse across threshold");
  fly({ Space: true, ShiftLeft: true }, 350);
  check(realm === "space" && !ascend, "complete ascent");
  beginDescent();
  fly({ KeyC: true }, 600);
  check(
    realm === "home" && !ascend && abs(y - 160) < 0.01,
    "controlled return",
  );
  keys = {};
  return "PASS flight";
};
