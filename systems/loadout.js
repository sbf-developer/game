// What the traveller carries on the body: one blade, one gun or bow, one kind of grenade,
// the flying eye and one tool. Everything else waits in the pack. Keys 1 to 5 draw a thing,
// and the same key puts it away again.
const loadout = (() => {
  const items = {
    sword: { name: "Sword", slot: "blade", tool: 4, alt: false, index: 8 }, knife: { name: "Knife", slot: "blade", tool: 4, alt: true }, axe: { name: "Axe", slot: "blade", tool: 3, index: 7 },
    rifle: { name: "Crown rifle", slot: "gun", tool: 6, alt: false, index: 10 }, shotgun: { name: "Trench gun", slot: "gun", tool: 6, alt: 2 }, revolver: { name: "Revolver", slot: "gun", tool: 6, alt: true }, sniper: { name: "Long rifle", slot: "gun", tool: 9, index: 13 }, bow: { name: "Bow", slot: "gun", tool: 5, index: 9 }, crossbow: { name: "Crossbow", slot: "gun", tool: 10, index: 14 }, caster: { name: "Arc caster", slot: "gun", tool: 7, index: 11 }, carbine: { name: "Pulse carbine", slot: "gun", tool: 8, index: 12 },
    frag: { name: "Iron grenade", slot: "grenade", model: "frag" }, fire: { name: "Incendiary", slot: "grenade", model: "firepot" }, smoke: { name: "Smoke pot", slot: "grenade", model: "smokepot" }, powder: { name: "Powder ball", slot: "grenade", model: "powderball" },
    drone: { name: "Flying eye", slot: "drone" }, spade: { name: "Spade", slot: "tool", tool: 1, index: 5 }, seeds: { name: "Seeds", slot: "tool", tool: 2, index: 6 }, pick: { name: "Pickaxe", slot: "tool" }
  };
  const slots = [["blade", "Blade"], ["gun", "Gun or bow"], ["grenade", "Grenade"], ["drone", "Flying eye"], ["tool", "Tool"]], ids = Object.keys(items), byIndex = {}; for (const id of ids) if (items[id].index) byIndex[items[id].index] = id;
  const carried = { blade: "sword", gun: "rifle", grenade: "frag", drone: "drone", tool: "spade" }, model = id => items[id]?.model || id, idOf = k => typeof k === "string" ? k : byIndex[k];
  const has = id => { const q = items[id]; return !!q && (q.tool ? !!owned[q.tool] : true); }, inSlot = s => ids.filter(id => items[id].slot === s && has(id));
  // What the hands hold now, whatever put it there.
  const inHand = () => pickEquipped ? "pick" : tool ? ids.find(id => items[id].tool === tool && (items[id].alt === undefined || (tool === 4 ? !!bladeAlt === items[id].alt : tool === 6 ? gunAlt === items[id].alt || items[id].alt === true && gunAlt === 1 : true))) : null;
  function settle() { const h = inHand(); if (h) carried[items[h].slot] = h; for (const [s] of slots) if (!has(carried[s])) carried[s] = inSlot(s)[0] || null; carried.grenade = powder.kind; }
  function draw(id) {
    const q = items[id]; if (!has(id)) return false; focusView(false); resetGesture(); if (id === "pick") { equipPick(); return true; }
    if (q.alt !== undefined && (tool === 4 || tool === 6 || true)) { const now = q.tool === 4 ? bladeAlt : gunAlt; if (now !== q.alt) { const shut_ = satchel.hidden; variant(q.tool, q.alt); if (shut_) freeCursor = false; } } pickEquipped = false; tool = q.tool; arms.fit(tool); foley.play("cloth", { gain: .35 }); return true;
  }
  function away() { focusView(false); resetGesture(); tool = 0; pickEquipped = false; foley.play("cloth", { gain: .3 }); }
  // Put something on the body in place of what was in that slot.
  function carry(id) { const q = items[id]; if (!has(id)) return false; carried[q.slot] = id; if (q.slot === "grenade") powder.choose(id); else if (q.slot !== "drone") draw(id); return true; }
  function use(n) {
    settle(); const s = slots[n]?.[0], id = carried[s]; if (!s) return false; if (!id) { say("Nothing carried there · Open the pack with I"); return true; }
    if (s === "grenade") { powder.key("IntlBackslash"); return true; } if (s === "drone") { if (!drone.key("KeyT")) say(shelter ? "Step outside to fly it" : "Not from here"); return true; }
    inHand() === id ? away() : draw(id); return true;
  }
  const key = k => /^Digit[1-9]$/.test(k) ? use(+k.at(-1) - 1) : k === "Digit0" ? (away(), true) : false;
  // ---- The bar ----
  let cells = null, last = ""; const clock_ = s => floor(s / 60) + ":" + String(Math.ceil(s) % 60).padStart(2, "0");
  function build() {
    belt.innerHTML = slots.map(([s, name], i) => '<button data-slot="' + i + '" data-kind="' + s + '"><kbd>' + (i + 1) + '</kbd><img alt=""><em></em><s></s><span></span></button>').join("") + '<div class="side"><button data-slot="pack" title="Pack">' + packGlyph + '<kbd>I</kbd></button><button data-slot="journal" title="Journal">' + journalGlyph + "<kbd>J</kbd></button></div>";
    cells = [...belt.querySelectorAll("[data-kind]")].map(b => ({ b, img: b.querySelector("img"), n: b.querySelector("em"), w: b.querySelector("s"), t: b.querySelector("span") })); last = "";
  }
  function bar() {
    if (!cells || !cells[0].b.isConnected) build(); settle(); const hand = inHand(), wait = drone.wait, st = slots.map(([s]) => { const id = carried[s], q = items[id]; const n = s === "grenade" ? powder.left : s === "gun" && q ? (q.tool === tool && hand === id ? charges[tool] : null) : null; return [id, id && (hand === id || s === "grenade" && powder.hand || s === "drone" && drone.state.state !== "packed"), n, s === "drone" ? (wait > 0 ? Math.ceil(wait) : drone.watching ? "Seeing" : drone.state.state === "air" ? "Flying" : drone.state.state === "down" ? "Landed" : "") : ""].join("|"); });
    const now = st.join(";"); if (now === last) return; last = now; slots.forEach(([s, label], i) => { const c = cells[i], [id, on, n, note] = st[i].split("|"), q = items[id], src = q ? showcase.thumb(model(id)) : ""; c.b.title = q ? label + " · " + q.name : label + " · empty"; c.b.classList.toggle("chosen", !!on && on !== "false" && on !== "null"); c.b.classList.toggle("empty", !q); if (q && !src) last = ""; if (src && c.img.src !== src) c.img.src = src; c.img.hidden = !src; c.n.textContent = n; c.n.hidden = n === ""; c.b.classList.toggle("spent", n === "0"); const secs = s === "drone" && /^\d+$/.test(note) ? +note : 0; c.w.style.setProperty("--left", secs / drone.REBUILD); c.w.hidden = !secs; c.t.textContent = secs ? clock_(secs) : note; c.t.hidden = !note; });
  }
  return { items, slots, ids, carried, idOf, model, has, inSlot, inHand, carry, draw, away, use, key, bar, settle };
})();
