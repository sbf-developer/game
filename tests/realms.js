() => {
  const test = (ok, name) => {
    if (!ok) throw Error(name);
  };
  let town = chunks.get("0,-1"),
    keep = town.objects.find((o) => o.keep);
  test(keep && town.objects.filter((o) => o.door).length >= 4, "town");
  x = keep.x;
  z = keep.z + 5.4;
  y = ground(x, z);
  yaw = 0;
  near = keep;
  interact();
  test(keep.unlatched && !inside, "open keep");
  keys = { KeyW: true };
  for (let i = 0; i < 45 && !inside; i++) move(0.01, [town]);
  test(inside === keep && roomMesh, "enter");
  for (const s of [-1, 1]) {
    for (let i = 0; i < 66; i++)
      test(roomWalkable(i * 0.1 * s, -1.23), "open tower arch");
    test(!roomWalkable(5 * s, 0), "tower wall");
  }
  const prev = day;
  rest();
  test(day === prev + 1 && hours === 7, "sleep");
  leave();
  let npc = town.actors.find((o) => o.name === "Wayfarer");
  bag.Herbs = 1;
  talk(npc);
  test(bag.Herbs === 1, "offer");
  talk(npc);
  test(bag.Timber === 2 && !bag.Herbs, "trade");
  bag.Timber = 12;
  function spot(kind) {
    for (let u = -15; u < 2; u += 2)
      for (let v = 5; v < 23; v += 2) {
        x = u;
        z = v;
        y = ground(u, v);
        yaw = 0;
        let before = builds.length;
        construct(kind);
        if (builds.length > before) return builds.at(-1);
      }
    throw Error("No site for " + kind);
  }
  let hut = spot("hut");
  test(hut.door, "build");
  let pit = spot("fire");
  test(fires.length === 1, "light");
  burn(4);
  test(glow.intensity > 0, "glow");
  burn(52);
  test(!fires.length, "burnout");
  let tree = [...chunks.values()]
    .flatMap((c) => c.objects)
    .find((o) => o.h && !o.gone);
  ignite(tree);
  for (let i = 0; i < 60; i++) {
    burn(1);
    test(fires.length <= 8, "fire cap");
  }
  test(tree.gone && !fires.length, "tree fire");
  let shaft = spot("mine");
  test(inside === shaft, "mine");
  dig();
  test(shaft.cells.size === 2 && bag.Stone === 1, "tunnel");
  keys = { KeyW: true };
  for (let i = 0; i < 20; i++) roomFrame(0.04);
  test(roomZ < -2, "walk into tunnel");
  leave();
  enter(shaft);
  test(inside.cells.size === 2, "re-entry");
  leave();
  hours = 23;
  cycle(0);
  test(sunLevel.value === 0, "night");
  hours = 11;
  cycle(0);
  test(sunLevel.value === 1, "day");
  x = -45;
  z = -24;
  y = -1.05;
  swim = true;
  yaw = 0;
  board();
  keys = { KeyW: true };
  sail(0.05);
  test(sailing && z < -24 && vessel.visible, "sail");
  board();
  test(swim, "disembark");
  survey();
  chart();
  let old = visited.size;
  x += 280;
  survey();
  test(visited.size > old, "map");
  test(
    new Set([0, 288, 576, 864].map((u) => province(u, 0))).size === 4,
    "kingdoms",
  );
  return "PASS";
};
