// Run trusted Evermere browser tests. No changes to the game or its dependencies.
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const root = path.resolve(__dirname, "../../../..");
const dir = path.join(root, "tests");
const available = fs.readdirSync(dir).filter(f => /^[\w-]+\.js$/.test(f));
const requested = process.argv.slice(2).map(f => f.replace(/\.js$/, "") + ".js");
if (!requested.length || requested.some(f => !available.includes(f))) {
  console.error("Supply one or more test names from", available.join(", "));
  process.exit(2);
}
function getChromium() {
  const local = path.resolve(process.execPath, "../../node_modules/playwright");
  try { return require("playwright").chromium; }
  catch (error) {
    if (error.code !== "MODULE_NOT_FOUND" || !fs.existsSync(local)) throw error;
    return require(local).chromium;
  }
}
async function run(browser, name) {
  const page = await browser.newPage({ viewport: {width: 800, height: 500} });
  const errors = [];
  page.on("pageerror", e => errors.push(e.stack || e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  try {
    await page.addInitScript(() => { window.requestAnimationFrame = () => 1; window.noRehearsal = true; });
    await page.goto(pathToFileURL(path.join(root, "index.html")).href);
    await page.evaluate(async () => {
      renderer.debug.checkShaderErrors = true;
      await Promise.all([finish.ready, dynamics.ready, figures.ready, fauna.ready, craft.ready]);
      if (!dynamics.active || !finish.loaded) throw Error("Check Rapier and the local material bundle");
      active = true;
      menu.hidden = true;
      hud.hidden = false;
      for (let a=-1; a<=1; a++) for (let b=-1; b<=1; b++) chunk(a,b);
      t = .1;
      neighbourhood = [...chunks.values()].filter(c => hypot(c.a*32+16-x,c.b*32+16-z)<36);
    });
    if (name === "woodland.js") await page.evaluate("for(const c of chunks.values())woodlandFrame(c,0)");
    if (name === "soundscape.js") await page.evaluate("enableSound();soundscape.mixWorld()");
    for (const file of name === "smoke.js" ? ["adventure.js",name] : [name]) {
      const fn = fs.readFileSync(path.join(dir,file),"utf8").trim().replace(/;$/, "");
      const result = await page.evaluate("(" + fn + "\n)()");
      if (result === false) throw Error(file + " returned false");
    }
    if (errors.length) throw Error(errors.join("\n"));
  } finally { await page.close(); }
}
(async () => {
  const browser = await getChromium().launch({
    channel: process.env.EVERMERE_BROWSER || "chrome", headless: true,
    args: ["--enable-unsafe-swiftshader", "--disable-background-networking"]
  });
  try {
    for (const file of requested) {
      try { await run(browser,file); console.log("PASS",file); }
      catch (error) { process.exitCode = 1; console.error("FAIL",file,error.message); }
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
