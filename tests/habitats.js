() => {
  const check = (c, msg) => {
    if (!c) throw Error(msg);
  };
  for (const name of [
    ...raptors,
    ...uplandGame,
    ...pelagic,
    "Pack camel",
    "Frost seal",
  ]) {
    const m = creature(name);
    check(m.geometry.attributes.position.array.every(Number.isFinite), name);
    m.position.set(x, y + 1, z - 5);
    scene.add(m);
    check(m.material.customProgramCacheKey().length > 0, "shader");
  }
  const start = crowns;
  check(recordSpecies({ name: "Alpine ibex" }), "first sighting");
  check(
    !recordSpecies({ name: "Alpine ibex" }) && crowns === start + 5,
    "no repeat",
  );
  const giant = {
    name: "Blue whale",
    ox: -45,
    oz: -24,
    phase: 0,
    body: creature("Blue whale"),
  };
  deepFrame(giant);
  check(giant.y > ground(giant.x, giant.z), "above seabed");
  check(skySpecies(1, -12, 10) !== "Butterfly", "raptor");
  for (const [a, b, name] of [
    [-2, -2, "Reef shark"],
    [-4, -2, "Giant octopus"],
    [-5, 5, "Blue whale"],
  ]) {
    if (!chunks.has(a + "," + b)) chunk(a, b);
    check(
      chunks.get(a + "," + b).actors.some((o) => o.name === name),
      name + " habitat",
    );
  }
  if (!chunks.has("2,0")) chunk(2, 0);
  const farm = chunks.get("2,0");
  const row = farm.objects.find((o) => o.crop);
  check(row && farm.objects.some((o) => o.door), "farm and fields");
  const food = bag.Provisions;
  gather(row, "Provisions", 2);
  check(row.gone && bag.Provisions === food + 2, "crop harvest");
  third = false;
  yaw = 0;
  pitch = 0;
  cameraView([]);
  renderer.render(scene, cam);
  return "PASS habitats";
};
