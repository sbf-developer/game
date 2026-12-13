() => {
  const check = (v, m) => {
    if (!v) throw Error(m);
  };
  const c = chunks.get("0,-1"),
    npc = c.actors.find((o) => o.home);
  npc.visitAt = 0;
  let entered = false,
    left = false,
    opened = false;
  for (let i = 0; i < 800; i++) {
    t += 0.05;
    if (npc.wait > t) continue;
    visitHouse(npc, 0.05);
    if (npc.home.unlatched) opened = true;
    if (npc.z < npc.home.z + 1) entered = true;
    if (entered && !npc.visit) {
      left = true;
      break;
    }
  }
  check(entered && left && opened && !npc.home.unlatched, "house round trip");
  const region = chunks.get("-1,0"),
    deer = region.actors.find((o) => o.name === "Stag");
  animalFrame(deer, region, 0.01);
  deer.mode = "rest";
  deer.until = t + 12;
  for (let i = 0; i < 40; i++) {
    t += 0.05;
    animalFrame(deer, region, 0.05);
  }
  check(deer.pose.z > 0.98, "lie down");
  deer.flee = t + 3;
  deer.escape = 0;
  for (let i = 0; i < 6; i++) {
    t += 0.05;
    animalFrame(deer, region, 0.05);
  }
  check(deer.pose.z < 0.1 && deer.body.position.y > deer.y + 0.1, "bound");
  const p = coach.driver,
    origin = p.position.clone();
  beginStop(coach, p, new T.Vector3(-1.9, 0, 0));
  passengerStop(coach, p, 2);
  check(p.position.x < -1.8, "alight");
  passengerStop(coach, p, 12);
  check(!coach.stop && p.position.equals(origin), "return");
  const boat = visitors[1];
  boat.angle = PI;
  boat.group.rotation.y = PI;
  for (let a = -40; a <= 40 && !boat.stop; a++)
    for (let b = -38; b < 10 && !boat.stop; b++) {
      if (ground(a, b) > -0.38) continue;
      boat.group.position.set(a, 0, b);
      findLanding(boat);
    }
  check(boat.stop, "landing");
  passengerStop(boat, boat.group.children[0], 2);
  check(boat.group.children[0].position.z < -3, "shore");
  passengerStop(boat, boat.group.children[0], 12);
  check(!boat.stop, "reboard");
  return "PASS life";
};
