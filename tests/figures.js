() => {
  const check = (ok, label) => {
    if (!ok) throw Error(label);
  };
  check(figures.loaded && fauna.loaded, "detailed models loaded");
  let now = performance.now();
  // Logic only. Queued software-rendered frames would stall the next suite.
  renderer.render = () => {};
  const step = (n) => {
    for (let i = 0; i < n; i++) frame((now += 16));
  };
  step(4);
  // Everybody stands on their feet. Copies once turned upside down underground.
  const folk = [...chunks.values()].flatMap((c) => c.actors).filter((o) => o.name === "Wayfarer" && !o.down);
  check(folk.length > 5, "people present");
  for (const o of folk) {
    o.body.updateWorldMatrix(true, false);
    const head = o.body.localToWorld(new Vec(0, 1.6, 0)), feet = o.body.localToWorld(new Vec());
    check(head.y - feet.y > 0.9, "upright " + (o.role || ""));
  }
  const one = villager(2), copy = one.clone();
  check(copy.rotation.x === 0 && copy.rotation.z === 0 && copy.rotation.y === PI, "plain copy rotation");
  // A near person borrows a rig and gives it back.
  copy.position.set(x, y, z - 2.5);
  scene.add(copy);
  step(3);
  const rig = figures.live.get(copy);
  check(rig && copy.layers.mask === 0, "detailed body nearby");
  check(!copy.clone().children.some((c) => c.userData.rig), "rig is not copied");
  copy.position.x += 400;
  step(2);
  check(!figures.live.has(copy) && copy.layers.mask === 1, "simple body far away");
  scene.remove(copy);
  // Looks follow birthplace rather than allegiance.
  const casting = (region, style, extra) => {
    const body = villager(style), o = { body, region, name: "Wayfarer", ...extra };
    body.position.set(x + 1, y, z - 2);
    scene.add(body);
    figures.known(o);
    step(1);
    const name = figures.live.get(body)?.cast.name;
    scene.remove(body);
    return name;
  };
  check(casting(0, 1) === "maid" && casting(1, 2) === "smith", "castle towns");
  check(casting(3, 1) === "duneF" && casting(3, 2) === "duneM", "Sun dunes");
  check(casting(3, 2, { loyalty: 0 }) === "duneM", "conquest keeps birthplace");
  check(casting(0, 2, { lotus: true }) === "hanM", "Lianzhou");
  check(casting(0, 2, { role: "Knight" }) === "knight", "guards");
  // Mechanisms move, then return to battery.
  const rifle = armory.build("rifle"), r = rifle.userData, rest = r.bolt.position.z;
  armory.operate(rifle, 0.45, -1);
  check(r.bolt.position.z - rest > 0.05 && r.bolt.rotation.z > 0.9, "bolt drawn");
  armory.operate(rifle, 0.9, -1);
  check(abs(r.bolt.position.z - rest) < 1e-3 && abs(r.bolt.rotation.z) < 1e-2, "bolt closed");
  const pistol = armory.build("revolver").userData;
  check(pistol.rounds.length === 6, "six chambers");
  const bow = armory.build("bow");
  armory.operate(bow, -0.1, -1, 0);
  const slack = bow.userData.nock.z;
  armory.operate(bow, -0.1, -1, 1);
  check(bow.userData.nock.z - slack > 0.4, "string drawn");
  // A shot costs one round, ejects during the cycle and leaves a finite view.
  owned[6] = true;
  third = false;
  tool = 6;
  charges[6] = 5;
  step(4);
  action();
  check(charges[6] === 4, "one round");
  step(60);
  check(Number.isFinite(cam.rotation.z) && Number.isFinite(cam.rotation.x) && !gesture.slot, "recoil settles");
  // Selecting every item must not disturb the camera.
  for (let i = 0; i <= 10; i++) {
    owned[i] = true;
    tool = i;
    step(2);
    if (i > 2) action();
    step(5);
    resetGesture();
    check([cam.position.x, cam.position.y, cam.rotation.x, cam.rotation.z].every(Number.isFinite), "camera with " + tools[i]);
  }
  // Every sound renders to a finite, audible buffer.
  const ctx = new OfflineAudioContext(1, 48000, 48000);
  for (const name in foley.recipes) {
    const a = foley.render(name, ctx).getChannelData(0);
    let peak = 0;
    for (const v of a) {
      if (!Number.isFinite(v)) throw Error("bad sample in " + name);
      peak = max(peak, abs(v));
    }
    check(peak > 0.2 && peak <= 1.001, "level of " + name);
  }
  return "PASS figures";
};
