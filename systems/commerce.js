// One equipment ledger is shared by all realms. Resource stacks use the existing bag.
let crowns = 60,
  selection = 0,
  shop = null,
  receipt = "";
const capacity = 6,
  goods = ["Provisions", "Timber", "Stone", "Herbs"];
const prices = [6, 10, 7, 8, 0, 9, 6, 16, 24, 29, 39, 48];
function initOutfitters() {
  for (let [i, name] of [
    "Crown rifle",
    "Arc caster",
    "Pulse carbine",
  ].entries()) {
    tools.push(name);
    owned.push(false);
    box(0, -0.28, 0, 0.1, 0.76, 0.14, [0x724427, 0x263e5b, 0x354854][i]);
    ring(0, 0.39, 0, 0.041, 0.44, 0.038, 0x60687a, 8);
    box(0, 0.13, 0.08, 0.102, 0.21, 0.08, i ? 0x59e5ff : 0xc39c5d);
    gear.push(mesh());
  }
}
function merchant() {
  if (realm === "city") {
    const vendor = citizens.find((m) => m.position.distanceTo(groundPilot) < 5);
    if (vendor) return states[4 + zone(vendor.position.x, vendor.position.z)];
  }
  if (realm === "cabin") return states[4 + (landing % 4)];
  if (realm === "home" && !inside && !glide && !mounted && !swim) {
    for (let c of chunks.values())
      for (let o of [...c.actors, ...c.objects])
        if (
          ["Wayfarer", "Market"].includes(o.name) &&
          hypot(o.x - x, o.z - z) < 5 &&
          abs(o.y - y) < 4
        )
          return states[province(o.x, o.z)];
  }
  return null;
}
function price(i) {
  const scarcity = i < 4 ? max(0.67, 1.46 - shop.stock[i] * 0.05) : 1;
  return Math.ceil(
    prices[i] *
      scarcity *
      (conflict(shop.id) ? 1.35 : 1) *
      (1.12 - shop.wealth * 0.002),
  );
}
function shopName() {
  const names = [
    "Alder bazaar",
    "Skeld forge",
    "Isen wharf",
    "Saffron caravan",
    "Sky exchange",
    "Quayside depot",
    "Violet arcade",
    "Fern cooperative",
  ];
  return names[shop.id];
}
function stockList() {
  return [0, 1, 2, 3, 5, 6, 7, 8, 9, ...(shop.id < 4 ? [10] : [11, 12])].filter(
    (i) => i < 4 || i !== 5 + (shop.id % 3),
  );
}
function equipmentCount() {
  return owned.slice(1).filter(Boolean).length;
}
function trade(i, buy) {
  if (!shop || i === 4 || !prices[i]) return;
  const k = i - 4,
    supply = i < 4,
    amount = buy ? price(i) : max(1, floor(price(i) * 0.56));
  if (buy) {
    if (
      !stockList().includes(i) ||
      (supply && !shop.stock[i]) ||
      (!supply && (owned[k] || drops.some((d) => d.k === k)))
    )
      return "Unavailable";
    if (!supply && equipmentCount() >= capacity) return "Pack full";
    if (crowns < amount) return "Not enough crowns";
  } else if (supply ? !bag[goods[i]] : !owned[k]) return "Nothing to sell";
  const count = buy ? 1 : -1;
  crowns -= count * amount;
  shop.wealth = max(0, min(100, shop.wealth + count * amount * 0.1));
  if (supply) {
    bag[goods[i]] += count;
    shop.stock[i] -= count;
  } else {
    owned[k] = buy;
    if (!buy) {
      gear[k].removeFromParent();
      if (tool === k) tool = 0;
    }
  }
  return (buy ? "Bought " : "Sold ") + (supply ? goods[i] : tools[k]);
}
function drawPack() {
  let lines = "";
  for (let i = 0; i < prices.length; i++) {
    if (i === 4) continue;
    const item = i < 4 ? goods[i] : tools[i - 4],
      qty = i < 4 ? bag[item] : owned[i - 4] ? "✓" : "—";
    lines +=
      '<div class="' +
      (selection === i ? "focus" : "") +
      '"><span>' +
      item +
      (i === tool + 4 ? " ◆" : "") +
      "</span><span>" +
      qty +
      "</span><span>" +
      (shop && stockList().includes(i) && (i >= 4 || shop.stock[i])
        ? price(i)
        : "—") +
      "</span><span>" +
      (shop ? floor(price(i) * 0.56) : "—") +
      "</span></div>";
  }
  satchel.innerHTML =
    "<header>" +
    (shop ? shopName() : "Traveller’s pack") +
    "　·　" +
    crowns +
    " crowns　·　" +
    equipmentCount() +
    "/" +
    capacity +
    "</header><div><span>Item</span><span>Held</span><span>Buy</span><span>Sell</span></div>" +
    lines +
    "<p>" +
    (receipt || (shop ? "B Buy · S Sell" : "Approach a merchant to trade")) +
    "</p>↑ ↓ Select · Enter Equip · X Discard · I Close";
}
function packKey(k) {
  if (satchel.hidden) {
    if (k !== "KeyI" || !atlas.hidden) return false;
    shop = merchant();
    keys = {};
    receipt = "";
    book.hidden = guide.hidden = true;
    satchel.hidden = false;
  } else if (k === "KeyI" || k === "Escape") {
    satchel.hidden = true;
    return true;
  } else if (k === "ArrowUp" || k === "ArrowDown") {
    do {
      selection =
        (selection + (k === "ArrowUp" ? -1 : 1) + prices.length) %
        prices.length;
    } while (selection === 4);
    receipt = "";
  } else if (k === "KeyB" || k === "KeyS")
    receipt = trade(selection, k === "KeyB") || "Find a merchant";
  else if (k === "Enter" && selection > 4 && owned[selection - 4]) {
    tool = selection - 4;
    satchel.hidden = true;
    return true;
  } else if (k === "KeyX") {
    if (selection < 4)
      bag[goods[selection]] = max(0, bag[goods[selection]] - 1);
    else if (owned[selection - 4]) {
      if (
        realm === "home" &&
        !inside &&
        !mounted &&
        !glide &&
        !swim &&
        !climb &&
        !carried
      ) {
        tool = selection - 4;
        drop();
      } else if (receipt === "X again to discard permanently") {
        owned[selection - 4] = false;
        gear[selection - 4].removeFromParent();
        if (tool === selection - 4) tool = 0;
        receipt = "Discarded";
      } else receipt = "X again to discard permanently";
    }
  }
  drawPack();
  return true;
}
function awayAction() {
  if (realm === "city" && tool === 3 && owned[3]) cityAxe();
  else if (realm === "syntax") editLab();
  else if (realm === "space") attemptLanding();
  else if (realm === "city") cityTalk();
}
