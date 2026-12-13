() => {
  function check(ok, msg) {
    if (!ok) throw Error(msg);
  }
  check(hullBlocked(vessel, brig.position.x, brig.position.z, 0), "brig");
  check(!hullBlocked(vessel, 9000, 9000, 0), "open water");
  const pilot = visitors.find((n) => n.air);
  pilot.ready = pilot.group.visible = true;
  pilot.group.position.set(x, y + 15, z);
  guestImpact(movingCast().find((n) => n.trip === pilot));
  visitorFall(pilot, 0.1);
  check(pilot.crashing && pilot.group.position.y < y + 15, "pilot descent");
  const sailor = movingCast().find((n) => !n.trip);
  guestImpact(sailor);
  recoverPassenger(sailor.body);
  check(sailor.body.rotation.x < 0, "crew reaction");
  check(
    chunks.get("0,-1").actors.some((n) => n.role === "Knight"),
    "patrol",
  );
  check(
    orbitTorso.parent === astro && astralKit.parent === orbitTorso,
    "orbital kit",
  );
  return "PASS";
};
