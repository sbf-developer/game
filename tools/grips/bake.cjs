// Solve every hand against every weapon once and save the result, so nobody has
// to wait for it in the middle of a fight. Run after changing a weapon or a hand:
//   NODE_PATH=<folder with playwright> node tools/grips/bake.cjs
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");
(async () => {
  const root = path.resolve(__dirname, "../.."), b = await chromium.launch({ channel: "chrome", headless: true, args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"] }), p = await b.newPage({ viewport: { width: 200, height: 120 } });
  await p.addInitScript(() => { window.requestAnimationFrame = () => 1; window.bakedGrips = {}; });
  await p.goto(pathToFileURL(path.join(root, "index.html")).href);
  const out = await p.evaluate(async () => {
    await Promise.all([figures.ready, craft.ready]); clasp.memo.clear(); clasp.stored = null; const out = {}, r = v => +v.toFixed(4);
    for (const id of ["rifle", "sniper", "revolver", "shotgun", "caster", "carbine", "crossbow", "bow", "axe", "spade", "pick", "sword", "knife", "seeds"]) { let m; try { m = armory.build(id); } catch { continue; }
      for (const c of Object.values(figures.cast)) for (const s of ["R", "L"]) clasp.of(m, c, s); }
    for (const [k, g] of clasp.memo) out[k] = [...g.p.toArray(), g.gap, g.thumb ?? 0, ...Object.values(g.q).flatMap(q => q.toArray())].map(r);
    return out;
  });
  fs.writeFileSync(path.join(root, "assets/grips.js"), "// Finger poses for every hand and weapon, solved by tools/grips/bake.cjs.\nvar bakedGrips = " + JSON.stringify(out) + ";\n"); console.log(Object.keys(out).length, "grips"); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
