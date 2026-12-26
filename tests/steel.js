() => {
  // Blades meet: a raised guard turns a cut, a heavy blow beats it down, and the edge springs back off stone.
  const check = (c, m) => { if (!c) throw Error(m); };
  let n = performance.now(); const draw = renderer.render; renderer.render = () => {}; const st = (k, ms = 16) => { for (let i = 0; i < k; i++) { n += ms; energy = 100; frame(n); } };
  sanctuary = t + 1e6; keys = {}; day = 1; hours = 11; prefs.weather = "clear"; prefs.chatter = false; third = false; x = 176; z = 176; y = ground(x, z); yaw = 0; pitch = -.08; stream(true); st(40);
  // Every item in the pack puts that same item in the hand.
  for (const id of ["rifle", "sniper", "bow", "crossbow", "axe", "sword", "spade"]) { const q = loadout.items[id]; owned[q.tool] = true; packKey("KeyI"); const b = satchel.querySelector('[data-index="' + q.index + '"]'); check(b, "no tile for " + id); b.click(); packKey("Enter"); check(loadout.inHand() === id, "asked for " + id + ", got " + loadout.inHand()); if (!satchel.hidden) packKey("Escape"); }
  loadout.carry("sword"); st(30);
  const o = impacts.living().find(o => o.name === "Wayfarer" && o.body && !o.down && !o.gone && !o.guest && !o.home?.hall); check(o, "nobody"); o.role = "Knight"; const hp0 = o.hp = 30; const f = combat.of?.(o) || null;
  const stand = () => { o.x = x; o.z = z - 1.75; o.y = ground(o.x, o.z); o.hostile = t + 30; o.body.position.set(o.x, o.y, o.z); o.body.visible = true; o.body.rotation.y = PI; };
  stand(); st(3); const F = combat.fights.get(o.body); check(F, "will not fight"); F.id = "sword"; F.kit = combat.kits?.sword || F.kit;
  const swing_ = (state, heavy) => { let met = null; const M = steel.clash; stand(); action(); for (let i = 0; i < 90 && (gesture.slot || i < 3); i++) { stand(); if (gesture.pending) { F.state = state; F.at = t; F.hitDone = false; if (heavy) { blow.heavy = blow.let = true; blow.move = "over"; } } const s = F.state; st(1); if (!gesture.pending && met === null) met = { state: F.state, back: blow.back, drag: blow.drag, age: gesture.age }; } return met; };
  let hp = o.hp; let r = swing_("block", false); check(r.state === "rebound" && r.back > 0, "a guard stops nothing " + JSON.stringify(r)); check(o.hp === hp, "cut through a guard " + o.hp); check(!gesture.slot, "never recovers"); st(40);
  r = swing_("block", true); check(r.state === "stagger" && F.open > t - 2, "a heavy blow does not beat a guard down " + JSON.stringify(r)); st(60);
  F.state = "square"; r = swing_("square", false); check(o.hp < hp || o.down, "an open man is not hit"); check(steel.read && typeof steel.read === "function", "read");
  // Sparks are for hard steel only.
  let sp = 0; const S = impacts.spark; impacts.spark = (...a) => { sp += a[2]; }; const at = new Vec(x, y + 1, z), up = new Vec(0, 1, 0); for (let i = 0; i < 60; i++) steel.clash(at, up, 1, "sword", "fist"); check(sp === 0, "a fist throws sparks"); for (let i = 0; i < 60; i++) steel.clash(at, up, .4, "sword", "sword"); check(sp === 0, "a tap throws sparks"); for (let i = 0; i < 60; i++) steel.clash(at, up, 1.6, "axe", "sword"); check(sp > 100, "a hard clash has none"); impacts.spark = S;
  o.hostile = 0; o.down = false; check(isFinite(cam.position.x) && isFinite(hero.position.x), "lost"); renderer.render = draw;
  // Nobody undressed is armed, few women are, and never with an axe, a sword or a long gun.
  { const say_ = (c, m) => { if (!c) throw Error(m); }, seen = {}; for (let i = 0; i < 400; i++) { const o = { body: { id: i * 7 + 3, userData: { feminine: true } }, role: ["Farmer", "Traveller", "Guest", "Clerk", "Bather"][i % 5], ox: i * 1.37, oz: i * .71 }, k = combat.kitFor(o); seen[k] = (seen[k] || 0) + 1; o.body.userData.attire = "setF/2"; say_(combat.kitFor(o) === "fist", "armed in underwear"); } say_(Object.keys(seen).every(k => ["fist", "knife", "revolver"].includes(k)), "a woman with " + Object.keys(seen)); say_(seen.fist > 300 && seen.knife > 5 && seen.revolver > 5, "odd shares " + JSON.stringify(seen)); say_(combat.kitFor({ body: { id: 5, userData: { attire: "vestM/1" } }, role: "Farmer" }) === "fist", "a man armed in his vest"); }
}
