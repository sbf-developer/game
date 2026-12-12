() => {
  const check = (v, m) => {
    if (!v) throw Error(m);
  };
  keys = {};
  vy = 0;
  y = ground(x, z);
  onkeydown({ code: "Space" });
  move(0.04, []);
  check(y > ground(x, z), "jump");
  x = -45;
  z = -24;
  y = -1.2;
  vy = 0;
  move(0.04, []);
  check(swim, "swim");
  near = [...chunks.values()]
    .flatMap((c) => c.objects)
    .find((o) => o.h && !o.gone);
  x = near.x;
  z = near.z;
  y = ground(x, z);
  interact();
  keys = { KeyW: true };
  for (let i = 0; i < 8; i++) move(0.05, []);
  check(y > ground(x, z) && climb, "climb");
  climb = null;
  swim = false;
  x = -12;
  z = 10;
  y = ground(x, z);
  yaw = 0;
  tool = 1;
  use();
  tool = 2;
  use();
  check(plants.length === 1, "plant");
  let original = chunks.get("-1,0").land.geometry.attributes.position.array;
  x = 2000;
  stream(true);
  check(!chunks.has("-1,0") && chunks.size < 110, "unload");
  x = -12;
  stream(true);
  let regenerated = chunks.get("-1,0").land.geometry.attributes.position.array;
  check(
    original.every((v, i) => v === regenerated[i]),
    "regenerate",
  );
  return "PASS";
};
