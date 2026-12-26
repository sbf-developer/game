// Open the game the way a player does: real files, real frames, a real click on Begin.
//   node .agents/skills/evermere-realism/scripts/start.cjs [folder] [picture.png]
// Run it before every release. The other suites drive frames by hand and cannot see a broken start.
const { chromium } = require("playwright"), path = require("path"), { pathToFileURL } = require("url");
(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, "../../../..")), b = await chromium.launch({ channel: "chrome", headless: true, args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"] }), p = await b.newPage({ viewport: { width: 640, height: 420 } }), bad = [];
  p.on("pageerror", e => bad.push(e.stack || String(e))); p.on("console", m => { if (/A frame failed|Rehearsal ended early|Place switched off/.test(m.text())) bad.push(m.text()); }); p.on("requestfailed", r => bad.push("missing " + r.url()));
  await p.goto(pathToFileURL(path.join(root, "index.html")).href, { timeout: 120000 }); await p.waitForFunction(() => rehearsal.state === "ready", null, { timeout: 200000 });
  await p.click("#start", { timeout: 60000 }); const from = await p.evaluate(() => t); await p.waitForFunction(q => t > q + 1.5, from, { timeout: 200000 }).catch(() => bad.push("time stands still"));
  const s = await p.evaluate(() => ({ active, triangles: renderer.info.render.triangles, pictures: [...document.querySelectorAll("#belt [data-kind] img")].filter(i => i.src.length > 200).length }));
  if (!s.active) bad.push("did not begin"); if (s.pictures < 5) bad.push("the bar shows " + s.pictures + " of 5 pictures"); if (process.argv[3]) await p.screenshot({ path: process.argv[3], timeout: 120000 }); await b.close();
  console.log(bad.length ? "FAIL start\n" + bad.join("\n") : "PASS start " + JSON.stringify(s)); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log("FAIL start", e.message); process.exit(1); });
