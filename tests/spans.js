() => {
  const check = (v, m) => { if (!v) throw Error(m); };
  const tick = (n, f) => { for (let i = 0; i < n; i++) { t += 1 / 60; f?.(); spans.frame(1 / 60); works.frame(1 / 60); } };
  // The rope bridge carries a walker all the way, sags under them and settles.
  const r = spans.rope;
  [x, z] = spans.out(r, 0, -20); y = spans.height(r, 0, -20); tick(5);
  check(Number.isFinite(spans.surface(x, z)), "rope deck underfoot");
  y = spans.height(r, 0, -20); tick(120, () => { y = spans.surface(x, z, y + 1); });
  const low = Math.min(...spans.swing);
  check(low < -0.08 && low > -1, "deck gives under weight " + low);
  for (let b = -20; b <= 20; b += 0.05) { [x, z] = spans.out(r, 0, b); y = spans.surface(x, z, y + 0.5); check(Number.isFinite(y), "gap in the rope deck at " + b); tick(1); }
  check(spans.on === r, "standing on the rope bridge");
  const [ru, rv] = spans.out(r, 0.8, 0); check(spans.wall(ru, rv, spans.height(r, 0, 0)), "hand rope holds");
  [x, z] = [-12, 10]; y = ground(x, z); tick(1500); [x, z] = spans.out(r, 60, 0); tick(600);
  check(Math.max(...spans.swing.map(Math.abs)) < 0.6, "bridge calms down");
  // The stone bridge is solid, and passes above the water with headroom.
  const a = spans.arch;
  for (let b = -a.half; b <= a.half; b += 0.5) { const [u, v] = spans.out(a, 0, b); check(spans.surface(u, v, 99) > ground(u, v) - 0.2, "arch deck above ground"); }
  check(spans.surface(...spans.out(a, 0, 0), 0) === -Infinity, "boats pass underneath");
  // The drawbridge lifts, opens a gap, and closes again.
  const d = spans.draw, leaf = spans.out(d, 0, 2);
  [x, z] = spans.out(d, -1.05, -5.8); y = spans.surface(x, z, 9); tick(5);
  const flat = spans.surface(...leaf, 9);
  check(spans.use(), "windlass within reach"); tick(1500);
  check(spans.angle > 1, "leaf raised " + spans.angle);
  check(spans.surface(...leaf, 3.4) === -Infinity || spans.surface(...leaf, 3.4) > 4, "gap while raised");
  check(spans.use(), "lower it"); tick(1500);
  check(spans.angle < 0.03 && Math.abs(spans.surface(...leaf, 9) - flat) < 0.2, "leaf down again " + spans.angle + " " + spans.surface(...leaf, 9) + " was " + flat);
  // The house and the trestle are finished in the end, and can be stood on.
  [x, z] = works.out(works.trestle, 6, -20); y = ground(x, z);
  tick(2); check(works.crew.length > 7, "crew hired");
  const w = works.trestle, start = w.done, edge = works.reach(w);
  check(works.surface(...works.out(w, 0, edge + 3), 99) === -Infinity, "nothing beyond the last plank");
  tick(60 * 60); check(w.done > start + 1, "trestle grows " + start + " to " + w.done);
  [x, z] = works.out(works.house, 6, 6); y = ground(x, z);
  const h0 = works.house.done; for (let i = 0; i < 60 * 40 * 60 && works.house.done < works.house.parts.length; i++) tick(1);
  check(works.house.done === works.house.parts.length, "house finished " + h0 + " to " + works.house.done);
  check(works.surface(...works.out(works.house, 1, 0), 99) > ground(...works.out(works.house, 1, 0)), "floor to stand on");
  check(works.wall(...works.out(works.house, 3.6, 1.5), works.house.base + 1.4), "walls stop you");
  check(!works.wall(...works.out(works.house, 0, 2.8), works.house.base + 1.4), "doorway is open");
  return "PASS spans";
};
