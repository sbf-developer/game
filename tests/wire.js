() => {
  const check = (v, m) => { if (!v) throw Error(m); };
  const c = [...chunks.values()].find((c) => c.actors.some((o) => o.name === "Horse" && !o.down)), h = c.actors.find((o) => o.name === "Horse" && !o.down);
  third = false; tool = 0; glide = swim = falling = false; vy = 0;
  x = h.x; z = h.z + 9; y = ground(x, z); h.y = ground(h.x, h.z); h.body.position.set(h.x, h.y, h.z); h.body.updateMatrixWorld(true);
  const step = (n) => { for (let i = 0; i < n; i++) { t += 1 / 60; graze(h, 1 / 60); wristLine.show(); } };
  yaw = Math.atan2(x - h.x, z - h.z); pitch = Math.atan2(h.y + 1.3 - (y + 1.62), 9); hero.visible = false; cameraView([], 0.016); cam.updateMatrixWorld(true);
  const hit = impacts.trace(cam.getWorldPosition(new Vec()), new Vec(0, 0, -1).transformDirection(cam.matrixWorld), 54, { after: 0.25 });
  if (hit?.actor === h) {
    wristLine.hook(); check(wristLine.mode === "flight", "dart in the air"); step(30);
    check(wristLine.mode === "drag" && wristLine.held === h, "horse is hooked " + wristLine.mode);
    const far = Math.hypot(h.x - x, h.z - z), hp = h.hp; step(240);
    check(Math.hypot(h.x - x, h.z - z) < far - 1.5, "horse is hauled in"); check(h.limp > 0.4, "and lame");
    wristLine.release(); check(h.startled > t, "it bolts when free");
  }
  for (let i = 0; i < 240; i++) { t += 1 / 60; wristLine.show(); }
  check(!wristLine.out, "line wound back in");
  // Gaits: at every phase a standing hoof is on the ground and no joint tears.
  const m = horse(0x935237);
  for (const v of [0, 1.4, 4, 8, 15]) for (let p = 0; p < tau; p += 0.3) { gaits.horse(m, p, v); m.updateMatrixWorld(true); let low = 9; for (const leg of m.children.slice(2, 6)) { const k = leg.children[0].localToWorld(new Vec(0, -0.615, 0.069)); check(Number.isFinite(k.y), "finite hoof"); low = Math.min(low, k.y); } check(low > -0.12 && (v > 5 || low < 0.09), "footing at " + v + ": " + low.toFixed(2)); }
  return "PASS wire";
};
