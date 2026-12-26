() => {
  function check(v, label) {
    if (!v) throw Error(label);
  }
  fleetFrame(0.04, []);
  for (const b of airFleet)
    check(
      new Vec(0, 1, 0).applyQuaternion(b.pilot.quaternion).y > 0.9,
      "inverted pilot",
    );
  check(waveExposure(-64, 64) < 0.02, "lake swell");
  check(waveExposure(-64, 83) === 0, "shore");
  qualityIndex = 2;
  fieldLife([...chunks.values()]);
  const grove = [...chunks.values()]
    .flatMap((c) => c.objects)
    .find((o) => o.name === "Silver fir");
  check(grove && !grove.cherry, "fir");
  const wolf = chunks.get("-1,0").actors.find((o) => o.name === "Stag");
  wolf.name = "Wolf";
  wolf.phase = 0;
  wolf.pose = null;
  wolf.velocity = 0;
  wolf.avoidUntil = 0;
  wolf.body.rotation.set(0, 0, 0);
  // Start on open ground, with only the test rock in the way.
  const near = [...chunks.values()].flatMap((c) => c.objects).filter((o) => o.r || o.solid);
  search: for (let r = 0; r < 14; r++)
    for (let a = 0; a < 6.2; a += 0.4) {
      const u = -16 + r * sin(a), v = 16 + r * cos(a);
      if (ground(u, v) > 1 && abs(ground(u, v + 2) - ground(u, v)) < 0.5 && near.every((o) => hypot(o.x - u, o.z - v) > (o.r || 1) + 2.6)) {
        wolf.x = u; wolf.z = v; wolf.y = ground(u, v); break search;
      }
    }
  const rock = { x: wolf.x, z: wolf.z + 0.85, r: 0.55 };
  const home = chunks.get([floor(rock.x / 32), floor(rock.z / 32)].join());
  home.objects.push(rock);
  x = 50;
  z = 50;
  for (let i = 0; i < 110; i++) {
    t += 0.025;
    animalFrame(wolf, { objects: [rock] }, 0.025);
  }
  check(
    hypot(wolf.x - rock.x, wolf.z - rock.z) > 0.9 &&
      abs(wolf.body.rotation.y) < 3.2,
    "escape rock " + hypot(wolf.x - rock.x, wolf.z - rock.z).toFixed(2),
  );
  home.objects.splice(home.objects.indexOf(rock), 1);
  borders.slice(0, 4).forEach((e) => (e.mode = "war"));
  y = 1;
  for (let j = 0; j < 90 && !flotilla.length; j++) {
    x = -70 - j * 22;
    z = -75;
    t += 6;
    nextBattle = 0;
    navalFrame(0.04);
  }
  check(flotilla.length >= 2, "ships");
  const s = flotilla[0];
  check(hullBlocked(null, s.g.position.x, s.g.position.z, 0, true), "solid");
  // Broadsides are real shot now: step the balls as well as the ships.
  // Not every meeting is decided: squadrons turn away or lose each other. Within a few, somebody sinks or strikes.
  let decided = false;
  for (let j = 0; j < 24000 && !decided; j++) {
    t += 0.04;
    if (!flotilla.length) nextBattle = 0;
    navalFrame(0.04);
    gunnery.frame(0.04);
    decided = flotilla.some((f) => f.hp <= 0 || f.struck);
  }
  check(decided, "battle");
  return "PASS";
};
