const emblems = [
  '<path fill="#ed8052" d="M32 23Q12 11 11 32T25 54L32 51Q48 62 53 34Q54 12 32 23Z"/><path fill="#95ce87" d="M31 22Q29 5 52 8Q46 21 31 22Z"/><path d="M31 23L26 10M18 36Q16 30 22 27"/>',
  '<path fill="#a96339" d="M6 38L39 9Q56 5 56 24L24 54Z"/><circle fill="#e1a66b" cx="16" cy="45" r="11"/><circle cx="16" cy="45" r="5"/><path d="M19 30L39 13M29 40L46 25"/>',
  '<path fill="#859cac" d="M5 42L18 17L38 10L55 24L59 44L33 54Z"/><path fill="#b9ced5" d="M18 17L38 10L44 28L24 35Z"/><path d="M24 35L33 54M44 28L55 24"/>',
  '<path fill="#6bb98c" d="M28 34Q7 36 8 13Q30 18 28 34M32 27Q32 6 55 6Q49 29 32 27M23 49Q32 31 52 35Q44 54 23 49"/><path d="M16 58L39 18"/>',
  "",
  '<path d="M18 46L46 14M40 11L48 19Q62 5 40 11Z" stroke-width="4"/><path fill="#92becd" d="M5 57L11 37L21 30L34 43L26 53Z"/>',
  '<path fill="#b56e40" d="M23 19L16 8L45 8L40 19Q71 57 32 56Q-5 57 23 19Z"/><path d="M20 20L45 18M31 45Q22 38 32 29Q42 36 31 45Z"/>',
  '<path d="M12 56L47 10" stroke="#d49660" stroke-width="6"/><path fill="#93baca" d="M26 8L53 24L55 42Q37 42 21 24L35 17Z"/>',
  '<path fill="#c6e8ed" d="M17 39L44 10L58 5L53 20L24 46Z"/><path d="M10 52L22 40M12 33L31 52" stroke-width="5"/>',
  '<path d="M6 15Q52 10 49 58L6 15M9 55L53 11M44 11L53 11L53 20"/><path d="M6 15Q52 10 49 58" stroke="#bf8153" stroke-width="5"/>',
  ...["#c98957", "#62c7c7", "#97a9de"].map(
    (c, i) =>
      '<path fill="' +
      c +
      '" d="M5 48L19 34L24 35L40 17L47 25L29 42L23 43L14 58Z"/><path d="M42 20L56 6M28 35L32 43" stroke-width="4"/>' +
      (i
        ? '<circle fill="' + c + '" cx="35" cy="28" r="' + (4 + i) + '"/>'
        : ""),
  ),
  '<circle cx="32" cy="32" r="20" fill="#284459"/><path d="M32 4V60M4 32H60"/><circle cx="32" cy="32" r="5" fill="#98dff9"/>',
  '<path d="M10 55L50 12" stroke="#cf9957" stroke-width="7"/><path d="M13 8Q46 18 55 50L13 8M23 41L13 8M23 41L55 50" stroke-width="3"/>',
];
const itemTitle = (i) => (typeof i === "string" ? loadout.items[i].name : i < 4 ? goods[i] : loadout.items[loadout.idOf(i)]?.name ?? tools[i - 4]);
const heldCount = (i) => (typeof i === "string" ? Number(loadout.has(i)) : i < 4 ? bag[goods[i]] : Number(owned[i - 4]));
const icon = (i) =>
  '<svg aria-hidden="true" viewBox="0 0 64 64" stroke="#ffe2ad" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
  emblems[i] +
  "</svg>";
let pickSlot = null, packTab = "";
function selectShortcut(i) {
  if (!owned[i]) return say("Recover your " + tools[i] + " with E");
  pickEquipped = false;
  tool = i;
}
function closePack() {
  freeCursor = false;
  satchel.hidden = true;
  if (active && !document.pointerLockElement) lock();
}
// What each thing does, in numbers taken from the weapon tables.
const itemFacts = {
  0: ["Bread, fruit and cheese. Restores 42 health.", null], 1: ["Seasoned logs for walls, floors, boats and camp fires.", null], 2: ["Dressed stone for walls and repairs.", null], 3: ["Healing herbs. Bandage wounds or trade them inland.", null],
  5: ["Digs soil and sand and shapes the land.", { Damage: 1, Reach: 2 }], 6: ["Plant a seed and a tree grows there.", null], 7: ["Fells trees, splits doors and bites deep.", { Damage: 5, Reach: 2, Speed: 4 }],
  8: ["A forged blade. Hold right mouse to guard.", { Damage: 5, Reach: 3, Speed: 7 }], 9: ["Draw and loose. Arrows drop over distance.", { Damage: 4, Range: 4, Speed: 5, Accuracy: 6 }],
  10: ["Bolt-action service rifle, five rounds.", { Damage: 6, Range: 7, Speed: 5, Accuracy: 7 }], 11: ["Throws a burning arc. Sets cloth and gas alight.", { Damage: 7, Range: 5, Speed: 4, Accuracy: 5 }], 12: ["Fast energy bolts with little recoil.", { Damage: 4, Range: 5, Speed: 9, Accuracy: 5 }],
  13: ["Long-range rifle with a glass scope. Right mouse to look through it.", { Damage: 10, Range: 10, Speed: 2, Accuracy: 10 }], 14: ["Heavy bolts, quiet and accurate. Slow to wind.", { Damage: 6, Range: 5, Speed: 2, Accuracy: 7 }],
  pick: ["Breaks rock and ore. Mines and side galleries need it.", { Damage: 4, Reach: 3 }], drone: ["Fly it through the goggles and set it off with a click. Bring it home and it keeps its charge. A new one takes two minutes to build.", { Damage: 10, Range: 8, Speed: 7 }],
  frag: ["Three seconds, then iron splinters. Walls stop them.", { Damage: 9, Range: 3 }], fire: ["Bursts where it strikes and goes on burning.", { Damage: 7, Range: 3 }], smoke: ["A bank nobody sees through. Hunters lose you.", { Range: 3 }], powder: ["The old ball and match. Water puts it out.", { Damage: 8, Range: 3 }],
  knife: ["Short and quick. Best up close.", { Damage: 3, Reach: 1, Speed: 10 }], revolver: ["Six-shot sidearm, quick to draw.", { Damage: 4, Range: 4, Speed: 8, Accuracy: 5 }],
  shotgun: ["Pump-action trench gun. Nine pellets a shell, terrible up close. Fire at any time to stop loading.", { Damage: 10, Range: 2, Speed: 4, Accuracy: 2 }]
};
const factsOf = i => itemFacts[i] || ["", null];
let bulk = 1;
function drawPack() {
  wallet.textContent = "◈ " + crowns; loadout.settle();
  const i = selection, held = heldCount(i), trading = !!shop, home = realm === "home", id = loadout.idOf(i), kit = loadout.items[id], pic = k => showcase.thumb(typeof k === "string" ? loadout.model(k) : k);
  const button = (key, title, ok = true, cls = "") => '<button data-key="' + key + '" class="' + cls + '" ' + (ok ? "" : "disabled") + ">" + title + "</button>", cap = k => "<kbd>" + k + "</kbd>";
  const inStock = k => trading && typeof k === "number" && stockList().includes(k) && (k < 4 ? shop.stock[k] > 0 : !heldCount(k) && !drops.some(o => o.k === k - 4)), on = k => { const q = loadout.idOf(k); return q && loadout.carried[loadout.items[q].slot] === q; };
  const tile = k => { const n = heldCount(k), img = pic(k), sellable = trading && n && typeof k === "number", buyable = inStock(k), num = typeof k === "number" && k < 4, grenade = loadout.items[loadout.idOf(k)]?.slot === "grenade";
    const tag = trading ? (num ? "" : sellable ? '<b class="sell">Sell ◈ ' + max(1, floor(price(k) * .56)) + "</b>" : buyable ? '<b class="buy">◈ ' + price(k) + "</b>" : "") : on(k) ? '<b class="on">Carried</b>' : "";
    return '<button data-index="' + k + '" aria-pressed="' + (k === i) + '" class="item' + (k === i ? " focus" : "") + (on(k) && !trading ? " worn" : "") + (n || buyable ? "" : " absent") + '">' + (img ? '<img alt="" src="' + img + '">' : "") + "<span>" + itemTitle(k) + "</span>" + (num ? "<em>" + n + (trading ? " · shop " + shop.stock[k] : "") + "</em>" : grenade ? "<em>" + powder.have[k] + "</em>" : "") + tag + "</button>"; };
  const keyOf = q => loadout.items[q].index ?? q, list = s => trading ? { blade: [8, 7], gun: [10, 13, 9, 14, 11, 12], tool: [5, 6] }[s] || [] : loadout.inSlot(s).map(keyOf), group = (title, l) => l.length ? "<h4>" + title + '</h4><div class="items">' + l.map(tile).join("") + "</div>" : "";
  const names = { blade: "Blades", gun: "Guns and bows", grenade: "Grenades", drone: "Flying eye", tool: "Tools" };
  const body = trading ? "" : '<div class="body">' + loadout.slots.map(([s, label], n) => { const q = loadout.carried[s], img = q && pic(q); return '<button data-tab="' + s + '" aria-pressed="' + (packTab === s) + '" class="' + (packTab === s ? "focus" : "") + '"><kbd>' + (n + 1) + "</kbd>" + (img ? '<img alt="" src="' + img + '">' : "") + "<small>" + label + "</small><span>" + (q ? itemTitle(q) : "Empty") + "</span></button>"; }).join("") + "</div>";
  const shown = packTab && !trading ? [[packTab, names[packTab]]] : ["blade", "gun", "grenade", "drone", "tool"].map(s => [s, names[s]]);
  const snow = trading || !home || packTab && packTab !== "tool" ? "" : '<h4>On your feet</h4><div class="items">' + ["Skis", "Snowboard"].map((kind, j) => '<button class="item" data-winter="' + kind + '"><img alt="" src="' + showcase.thumb(j ? "board" : "skis") + '"><span>' + kind + "</span><b>" + (alps.kit === kind ? "Take off" : "Put on") + "</b></button>").join("") + "</div>";
  const shelf = shown.map(([s, title]) => group(title, list(s))).join("") + snow + (packTab && !trading ? "" : group("Supplies", [0, 1, 2, 3]));
  const num = typeof i === "number", goods_ = num && i < 4, available = inStock(i), cost = trading && num ? price(i) : 0, gain = trading && num ? max(1, floor(price(i) * .56)) : 0, n = goods_ ? bulk : 1, room = goods_ || equipmentCount() < capacity;
  const [words, stats] = factsOf(i), other = kit && loadout.carried[kit.slot], mine = other && other !== id ? factsOf(keyOf(other))[1] : null;
  const bars = stats ? '<div class="stats">' + Object.entries(stats).map(([name, v]) => "<label>" + name + '<div class="bar"><u style="width:' + v * 10 + '%"></u>' + (mine?.[name] ? '<s title="' + itemTitle(other) + '" style="left:' + mine[name] * 10 + '%"></s>' : "") + "</div></label>").join("") + (mine && Object.keys(stats).some(k => mine[k]) ? "<small>The line marks your " + itemTitle(other).toLowerCase() + "</small>" : "") + "</div>" : "";
  const why = !trading ? "" : !available && !held ? "Not sold here" : available && crowns < cost ? "You need " + (cost - crowns) + " more crowns" : available && !room ? "Pack is full. Sell or drop something first" : "", carriedNow = kit && other === id;
  const main_ = trading ? button("KeyB", "Buy " + (n > 1 ? n + " " : "") + "　◈ " + (cost ? (n > 1 ? "≈" + cost * n : cost) : "–") + cap("B"), available && crowns >= cost && room, "main") + button("KeyS", "Sell " + (n > 1 ? n + " " : "") + "　◈ " + (held ? (n > 1 ? "≈" + gain * n : gain) : "–") + cap("S"), !!held && num) : kit ? (kit.slot === "drone" ? "" : button("Enter", (carriedNow ? (kit.slot === "grenade" ? "Carried" : "Draw it") : "Carry instead of " + (other ? itemTitle(other).toLowerCase() : "nothing")) + cap("Enter"), !!held && !(carriedNow && kit.slot === "grenade"), "main")) : i === 0 ? button("KeyZ", energy < 100 ? "Eat" + cap("Z") : "You are not hungry", !!held && energy < 100, "main") : "";
  satchel.innerHTML = '<header><strong>' + (trading ? shopName() : "Pack") + "</strong><span>" + '<b class="purse">◈ ' + crowns + "</b> crowns</span>" + button("KeyI", "Close " + cap("I")) + "</header>" + body + '<main><div class="shelf">' + shelf + '</div><div class="detail"><div class="stage"></div><strong>' + itemTitle(i) + "</strong><p>" + words + "</p>" + bars + (goods_ ? '<span class="state">' + held + " in your pack</span>" : "") + (why ? '<span class="why">' + why + "</span>" : "") +
    (trading && goods_ ? '<div class="bulk">' + [1, 5, 10].map(q => '<button data-bulk="' + q + '" class="' + (q === bulk ? "focus" : "") + '">×' + q + "</button>").join("") + "</div>" : "") + '<div class="acts">' + main_ + (num ? button("KeyX", receipt.startsWith("Confirm") ? "Confirm discard" : (i > 4 && home ? "Drop" : "Discard") + cap("X"), !!held, "quiet") : "") + "</div></div></main>" + '<footer aria-live="polite"><b>' + (receipt || (trading ? "Pick an item, then buy or sell" : packTab ? "Showing what fits this place. Click it again to see everything" : "Click a numbered place to see what fits it")) + "</b><small>" + (/[1-9]/.test(mineLabel()) ? mineLabel() : "") + "</small></footer>";
  satchel.querySelector(".stage").append(showcase.show(i));
}
function tradeBulk(buy) {
  let done = 0, before = crowns, note; const n = selection < 4 ? bulk : 1; for (let k = 0; k < n; k++) { note = trade(selection, buy); if (!note || !/^(Bought|Sold)/.test(note)) break; done++; }
  if (done) foley.play("coins", { gain: .8 }); return done > 1 ? (buy ? "Bought " : "Sold ") + done + " × " + itemTitle(selection) + " for " + abs(crowns - before) + " crowns" : done ? note + (buy ? " for " : " for ") + abs(crowns - before) + " crowns" : note;
}
satchel.addEventListener("dblclick", e => {
  const b = e.target.closest("[data-index]"); if (!b) return; selection = isNaN(+b.dataset.index) ? b.dataset.index : +b.dataset.index; if (shop) packKey(heldCount(selection) && selection > 4 ? "KeyS" : "KeyB"); else packKey(selection === 0 ? "KeyZ" : "Enter");
});
satchel.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.bulk) { bulk = +button.dataset.bulk; return drawPack(); }
  if (button.dataset.tab) { packTab = packTab === button.dataset.tab ? "" : button.dataset.tab; const q = loadout.carried[button.dataset.tab]; if (packTab && q) selection = loadout.items[q].index ?? q; receipt = ""; return drawPack(); }
  if(button.dataset.winter)return alps.wear(button.dataset.winter);
  if (button.dataset.key) packKey(button.dataset.key);
  else if (button.dataset.index) {
    const next = isNaN(+button.dataset.index) ? button.dataset.index : +button.dataset.index;
    if (next === selection && !receipt) return; // keep the tile alive for a double-click
    selection = next;
    receipt = "";
    drawPack();
    satchel.querySelector('[data-index="' + next + '"]')?.focus({ preventScroll: true });
  }
});
