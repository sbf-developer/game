() => {
  // Snow has depth: it takes boots, bodies, shot and fire, keeps them while it travels with you, and stays off floors.
  const check = (c, m) => { if (!c) throw Error(m); };
  let n = performance.now(); const draw = renderer.render; renderer.render = () => {}; const st = (k, ms = 33) => { for (let i = 0; i < k; i++) { n += ms; energy = 100; frame(n); } };
  const low = (u, v, r = .2) => { const M = 512, P = 25.6 / M; let m = 0; for (let b = -r; b <= r; b += P) for (let a = -r; a <= r; a += P) m = max(m, drifts.marks[((floor((v + b) / P) % M + M) % M) * M + ((floor((u + a) / P) % M + M) % M)]); return m; };
  sanctuary = t + 1e6; third = false; tool = 0; keys = {}; hours = 10; x = 176; z = 176; y = ground(x, z); yaw = 0; day = 1; stream(true); st(20); check(!drifts.sheet.visible, "snow in summer"); day = 3; st(200); check(drifts.sheet.visible && drifts.coverAt(x, z) > .6, "no snow in winter " + drifts.coverAt(x, z));
  const X = x, Z = z; keys = { KeyW: true }; st(75); keys = {}; st(10); check(Z - z > 4, "did not walk"); let prints = 0; for (let q = 1; q < Z - z - 1; q += .1) if (low(X, Z - q, .16) > 200) prints++; check(prints > 6, "no footprints " + prints); check(low(X + 1.4, Z - 3) < 150, "the snow is trodden where nobody went");
  const p = new Vec(x + 2, ground(x + 2, z) + .1, z); check(drifts.hit(p, .3) && low(p.x, p.z) > 240, "shot leaves no hole");
  const far = [X, Z - 1.5, low(X, Z - 1.5, .5)]; x += 5; y = ground(x, z); st(3); check(low(...far) === far[2] || abs(low(far[0], far[1], .5) - far[2]) < 12, "marks lost on the way"); x = X + 40; y = ground(x, z); st(3); check(low(x, z, 1) < 140, "old marks turn up elsewhere");
  x = foundry.plot.x; z = foundry.plot.z; y = foundry.plot.h + .5; stream(true); st(60); check(drifts.coverAt(x, z) < .05, "snow on the foundry floor"); x = 176 + 288 * 2; z = 176; y = ground(x, z); stream(true); st(30); if (province(x, z) === 3) check(drifts.coverAt(x, z) < .05, "snow in the desert");
  renderer.render = draw; const bad = renderer.info.programs?.filter(q => q.diagnostics && !q.diagnostics.runnable); check(!bad?.length, "shader fails");
}
