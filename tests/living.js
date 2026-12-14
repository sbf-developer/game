() => {
  function check(ok, msg) {
    if (!ok) throw Error(msg);
  }
  for (let h of [32, 60, 200, 7700])
    check(
      (orbitalRange(6371 + h, 6371) * h) / (6371 + h) > 9.99,
      "Earth clearance",
    );
  const mount = horse(0x935237);
  for (let a = 0; a < tau; a += 0.7) {
    mount.position.set(17, ground(17, -13), -13);
    mount.rotation.y = a;
    canter(mount, a, 1);
    terrainStance(mount, 0.66, 0.23, 0.016);
    for (const leg of mount.children.slice(2, 6)) {
      const hoof = leg.children[0].localToWorld(new Vec(0, -0.615, 0.069));
      check(hoof.y >= ground(hoof.x, hoof.z) - 0.0001, "hoof clearance");
    }
  }
  let c = chunks.get("0,-1");
  const pair = c.actors.filter((a) => a.role && a.role !== "Knight");
  let [a, b] = pair;
  b.x = a.x + 1;
  b.y = a.y;
  b.z = a.z;
  a.socialAt = b.socialAt = 0;
  a.wait = b.wait = 0;
  routine(a, c, 0.01);
  check(a.peer && a.peer.peer === a, "shared conversation");
  const oldHour = hours;
  hours = 18;
  const farm = { x: 7, z: 12 };
  const relatives = [
    { home: farm, x: 5, z: 16 },
    { home: { x: 21, z: 12 }, x: 23, z: 15 },
  ];
  for (const [i, n] of relatives.entries()) {
    n.familyHome = farm;
    n.kin = relatives[1 - i];
    routine(n, { actors: relatives }, 0.02);
  }
  check(
    relatives[0].goalZ === 16.4 &&
      abs(relatives[0].goalX - relatives[1].goalX) < 2,
    "farm reunion",
  );
  hours = oldHour;
  let sites = [...chunks.values()]
    .flatMap((q) => q.objects)
    .filter((o) => sacred(o.name));
  check(sites.length, "sacred site");
  shelter = sites[0];
  x = shelter.x;
  z = shelter.z - 0.75;
  y = shelter.deck;
  descendCrypt();
  check(inside?.crypt, "crypt");
  const dest = inside.outlet;
  roomZ = -24.99;
  keys = { KeyW: true };
  roomFrame(0.04);
  check(!inside && shelter === dest, "outlet");
  shelter = null;
  third = glide = true;
  y = 45;
  hero.position.set(x, y, z);
  wyrm.next = 0;
  dragonFrame(0.01);
  wyrm.model.position.copy(hero.position);
  onkeydown({ code: "KeyE" });
  dragonFrame(0.02);
  check(wyrm.riding && !wing.visible && wyrm.tail.length === 7, "mount");
  onkeydown({ code: "KeyG" });
  check(glide && !wyrm.riding, "detach");
  const p = visitors.find((n) => n.air);
  p.ready = p.group.visible = true;
  p.landAt = t - 1;
  p.phase = p.angle = 0;
  for (let u = -15; u < 0 && p.ready; u++) {
    for (let v = 1; v < 30 && p.ready; v++) {
      p.group.position.set(u, ground(u, v) + 0.07, v);
      pilotMotion(p, 0.016, u, v);
    }
  }
  check(
    !p.ready && chunks.get("-1,0").actors.some((n) => n.courier),
    "landing",
  );
  return "PASS " + sites.map((o) => o.name);
};
