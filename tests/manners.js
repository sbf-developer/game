() => {
  // People take up room: nobody walks through the player, and nobody through anybody.
  const old = typeof manners === "undefined", report = [], fail = []; let n = performance.now(); const draw = renderer.render; renderer.render = () => {}; const st = (ms = 16.7) => { n += ms; energy = 100; frame(n); };
  sanctuary = 1e9; prefs.weather = "clear"; day = 1; third = false; for (const o of annex.list) o.raise?.();
  const at_ = o => [o.x, o.z], spots = { market: [-12, 10], castle: [34, -40], station: at_(railway.stations[0]), hotel: at_(hotelPlot), museum: at_(museumPlot), foundry: at_(foundryPlot), mill: at_(millPlot) };
  const p = new Vec(), q = new Vec(), seen = b => { let o = b; while (o.parent) { if (!o.visible) return false; o = o.parent; } return o === scene; };
  const around = (r) => [...figures.bodies].filter(b => b.visible && b.parent && !b.userData.limp && !b.userData.act && seen(b)).map(b => ({ b, p: b.getWorldPosition(new Vec()) })).filter(o => hypot(o.p.x - x, o.p.z - z) < r && abs(o.p.y - y) < 9);
  for (const [name, [a, c]] of Object.entries(spots)) {
    hours = 11; mounted = null; realm = "home"; x = a; z = c; y = max(0, ground(a, c)) + .02; vy = 0; keys = {}; stream(true); for (let i = 0; i < 90; i++) st();
    // People among themselves.
    let bad = 0, worst = 9, pairs = new Set(), frames = 900; x = a + 9; z = c + 9; for (let i = 0; i < frames; i++) { st(33); if (i % 3) continue; const l = around(32).filter(o => !["sit", "lie", "swim", "ski"].includes(o.b.userData.pose)); for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { if (abs(l[i].p.y - l[j].p.y) > 1.2) continue; const d = hypot(l[i].p.x - l[j].p.x, l[i].p.z - l[j].p.z); if (d < worst) worst = d; if (d < .34) { bad++; pairs.add([l[i], l[j]].map(o => o.b.userData.job || o.b.userData.style).sort().join("+")); } } }
    // The player walks straight at each of them.
    const near_ = around(30).filter(o => (o.b.material?.userData?.motion !== "Sky rider")).sort((a, b) => hash(a.b.id, 3) - hash(b.b.id, 3)).slice(0, 12); let through = 0, tried = 0, min_ = 9; const who = [];
    for (const o of near_) { o.b.getWorldPosition(p); let ok = null; for (let k = 0; k < 8 && !ok; k++) { const e = k * PI / 4, u = p.x + sin(e) * 1.5, v = p.z + cos(e) * 1.5; if ([1.5, 1, .6].some(r => annex.wall(p.x + sin(e) * r, p.z + cos(e) * r, p.y) || foundry.wall(p.x + sin(e) * r, p.z + cos(e) * r, p.y) || railway.wall(p.x + sin(e) * r, p.z + cos(e) * r, p.y) || obstructed(p.x + sin(e) * r, p.z + cos(e) * r, p.y + .7))) continue; ok = [u, v]; } if (!ok || p.y < -.2) continue;
      x = ok[0]; z = ok[1]; y = p.y + .02; vy = 0; travelX = travelZ = 0; tried++; let m = 9; keys = { KeyW: true }; for (let i = 0; i < 70; i++) { o.b.getWorldPosition(q); if (hypot(q.x - x, q.z - z) > .3) yaw = Math.atan2(x - q.x, z - q.z); pitch = 0; st(); if (!o.b.visible || abs(q.y - y) > 1) break; o.b.getWorldPosition(q); m = min(m, hypot(q.x - x, q.z - z)); } keys = {}; min_ = min(min_, m); if (m < .36) { through++; who.push((o.b.userData.job || "resident") + " " + m.toFixed(2)); } st(); }
    report.push(name + ": people " + around(32).length + ", overlaps " + bad + " worst " + worst.toFixed(2) + " " + [...pairs].slice(0, 6).join("|") + "; player through " + through + "/" + tried + " " + who.slice(0, 9).join(",")); if (bad > 2 || through) fail.push(name);
  }
  renderer.render = draw; if (fail.length || globalThis.MREPORT) throw Error("\n" + report.join("\n")); return report;
}
