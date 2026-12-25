() => {
  const check = (c, m) => { if (!c) throw Error(m); };
  document.querySelector("#quality")?.click?.();
  let n = performance.now(); const draw = renderer.render; renderer.render = () => {}; const st = (k, dt = 16.7) => { for (let i = 0; i < k; i++) { n += dt; frame(n); } };
  // Open flat ground.
  let spot = null; for (let r = 0; r < 60 && !spot; r += 3) for (let a = 0; a < 6.2 && !spot; a += .5) { const u = -12 + r * cos(a), v = 10 + r * sin(a); if (ground(u, v) > 1 && [0, 3, 6, 9].every(d => abs(ground(u, v - d) - ground(u, v)) < .9 && !obstructed(u, v - d, ground(u, v - d) + .6))) spot = [u, v]; }
  check(spot, "no flat ground"); [x, z] = spot; y = ground(x, z); yaw = 0; pitch = 0; keys = {}; energy = 100; st(20); sanctuary = 0; prefs.harm = 20;
  // Crouch lowers the eye and slows the walk, and Space stands up again.
  const eye = cam.position.y - y; keys.KeyC = true; feel.key("KeyC"); st(40); check(eye - (cam.position.y - y) > .35, "crouch leaves the eye high " + (eye - cam.position.y + y).toFixed(2)); check(feel.pace(6) <= 2.31, "crouched pace"); keys = {}; st(40); check(abs(cam.position.y - y - eye) < .12, "standing up");
  // Recoil climbs and then settles.
  tool = 6; st(30); feel.recoil(); let top = 0; const base = cam.rotation.x; for (let i = 0; i < 14; i++) { st(1); top = max(top, cam.rotation.x - base); } check(top > .004, "no recoil " + top); st(90); check(abs(cam.rotation.x - pitch) < .03, "recoil never settles");
  // A dodge moves the body sideways about two metres and turns blows aside.
  const from = [x, z]; feel.key("KeyD"); st(4); feel.key("KeyD"); check(feel.dodging, "double tap does not dodge"); st(26); const far = hypot(x - from[0], z - from[1]); check(far > .8 && far < 4, "dodge length " + far.toFixed(2)); keys = {}; st(30);
  // Two people never stand in the same place, and only so many swing at once.
  const c0 = [...chunks.values()].find(c => c.a === floor(x / 32) && c.b === floor(z / 32)), men = [...chunks.values()].flatMap(c => c.actors).filter(a => a.name === "Wayfarer" && !a.gone && !a.down).slice(0, 5); check(men.length > 3, "too few people");
  men.forEach((a, i) => { const src = [...chunks.values()].find(c => c.actors.includes(a)); src.actors.splice(src.actors.indexOf(a), 1); c0.actors.push(a); a.x = x + 3 + i * .1; a.z = z - 3; a.y = ground(a.x, a.z); a.role = "Guard"; a.body.userData.weapon = "sword"; a.hostile = t + 999; a.anger = 9; });
  for (let i = 0; i < 150; i++) { energy = 100; st(1, 33); } let tokens = 0, close = 9; for (const a of men) { if (squad.order(a)?.token) tokens++; for (const b of men) if (a !== b && !a.down && !b.down) close = min(close, hypot(a.x - b.x, a.z - b.z)); } check(close > .45, "fighters share a spot " + close.toFixed(2)); check(tokens <= 3, "everyone swings at once " + tokens);
  renderer.render = draw;
}
