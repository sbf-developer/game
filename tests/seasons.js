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
  const rock = { x: wolf.x, z: wolf.z + 0.85, r: 0.55 };
  x = 50;
  z = 50;
  for (let i = 0; i < 42; i++) {
    t += 0.025;
    animalFrame(wolf, { objects: [rock] }, 0.025);
  }
  check(
    hypot(wolf.x - rock.x, wolf.z - rock.z) > 0.9 &&
      abs(wolf.body.rotation.y) < 3.2,
    "escape rock",
  );
  borders.slice(0, 4).forEach((e) => (e.mode = "war"));
  y = 1;
  for (let j = 0; j < 90 && !flotilla.length; j++) {
    x = -70 - j * 22;
    z = -75;
    t += 6;
    navalFrame(0.04);
  }
  check(flotilla.length >= 4, "ships");
  const s = flotilla[0];
  check(hullBlocked(null, s.g.position.x, s.g.position.z, 0, true), "solid");
  for (let j = 0; j < 70; j++) {
    t += 1;
    navalFrame(0.04);
  }
  check(
    flotilla.some((f) => f.hp <= 0),
    "battle",
  );
  return "PASS";
};
