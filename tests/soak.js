async () => {
  // Fly, walk, fight and fall across every region, checking physical invariants.
  const draw = renderer.render, faults = new Map(), minutes = globalThis.SOAK_MINUTES || 6;
  renderer.render = () => {};
  let clock = performance.now();
  const step = (n, dt = 50) => { for (let i = 0; i < n; i++) { clock += dt; frame(clock); } };
  const note = (where) => { for (const f of airspace.audit()) { const k = f.replace(/:-?[\d.]+$/, ""); if (!faults.has(k)) faults.set(k, { first: f, where, count: 0 }); faults.get(k).count++; } };
  try {
    hours = 10;
    const places = [[-12, 10], [34, -40], [120, 40], [220, -60], [300, 60], [60, 130], [350, 30], [-60, -40]];
    const seconds = Math.ceil((minutes * 60) / places.length);
    for (const [a, b] of places) {
      if (glide || falling) touchdown(ground(x, z));
      x = a; z = b; y = max(ground(a, b), 0) + 0.02; vy = 0; swim = false; energy = 100; sanctuary = 0; third = a % 2 === 0; keys = {};
      for (const w of airFleet) if (w.g.position.distanceTo(new Vec(x, y, z)) > 160 && !w.damage) { w.g.position.set(x + 30, ground(x + 30, z + 20) + 6, z + 20); w.phase = 1; w.wait = 0; w.destination = null; }
      for (let s = 0; s < seconds; s++) {
        const beat = s % 40;
        keys = beat < 12 ? { KeyW: true, KeyA: beat % 5 === 0 } : beat < 26 ? { KeyW: true, KeyD: beat % 7 === 0 } : {};
        if (beat === 12 && !swim && !shelter) { y = ground(x, z) + 8; launch(); glide = true; }
        if (beat === 24 && glide) freeDrop(0, 0);
        if (beat === 30) for (const n of impacts.living()) if (["Wayfarer", "Horse", "Stag"].includes(n.name) && !n.guest && !n.down && hypot(n.x - x, n.z - z) < 25) { impacts.wounds({ actor: n, part: "chest", boost: 3, point: new Vec(n.x, n.y + 1.2, n.z) }, impacts.spec(6), new Vec(1, 0, 0)); break; }
        energy = 100;
        step(20);
        note([Math.round(x), Math.round(y), Math.round(z)].join());
      }
    }
  } finally { renderer.render = draw; keys = {}; }
  const list = [...faults.entries()].map(([k, v]) => k + " x" + v.count + " at " + v.where + " (" + v.first + ")");
  if (globalThis.SOAK_REPORT) return list;
  if (list.length) throw Error("Soak found:\n" + list.join("\n"));
  return "PASS";
}
