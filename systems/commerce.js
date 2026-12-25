// One equipment ledger is shared by all realms. Resource stacks use the existing bag.
let crowns = 60,
  selection = 10,
  shop = null,
  receipt = "";
const capacity = 8,
  goods = ["Provisions", "Timber", "Stone", "Herbs"];
const prices = [6, 10, 7, 8, 0, 9, 6, 16, 24, 29, 39, 48, 52, 54, 32];
function initOutfitters() {
  for (let [i, name] of [
    "Crown rifle",
    "Arc caster",
    "Pulse carbine",
    "Starfall sniper",
    "Ash crossbow",
  ].entries()) {
    tools.push(name);
    owned.push(i === 0 || i === 3);
    box(
      0,
      -0.28,
      0,
      0.1,
      0.76,
      0.14,
      [0x724427, 0x263e5b, 0x354854, 0x293f58, 0x85451d][i],
    );
    ring(0, 0.39, 0, 0.041, 0.44, 0.038, 0x60687a, 8);
    box(0, 0.13, 0.08, 0.102, 0.21, 0.08, i ? 0x59e5ff : 0xc39c5d);
    if (i === 3) {
      round(0, 0.27, 0.12, 0.068, 0.25, 0.068, 0x293f58);
      ring(0, 0.5, 0.12, 0.06, 0.02, 0.06, 0x81d0dd);
    }
    if (i === 4) {
      for (const s of [-1, 1])
        ring(0, 0.32, 0, 0.048, 0.16, 0.017, 0x915831, 8, 1, s * 0.43);
    }
    gear.push(mesh());
  }
}
function shopInterior() {
  return (
    realm === "home" &&
    ["Cloth market", "Guild armoury"].includes(shelter?.name)
  );
}
function merchant() {
  if (realm === "home" && !inside && dockMarket()) return states[0];
  if (shopInterior()) return staffed(shelter) ? states[shelter.region] : null;
  if (realm === "home" && deckAction(false) === "E Trade with crew")
    return states[0];
  if (tower) return besideClerk() ? states[4 + zone(tower.u, tower.v)] : null;
  if (realm === "city") {
    const vendor = citizens.find((m) => m.position.distanceTo(groundPilot) < 5);
    if (vendor) return states[4 + zone(vendor.position.x, vendor.position.z)];
  }
  if (realm === "cabin") return states[4 + (landing % 4)];
  if (realm === "home" && !inside && !glide && !mounted && !swim) {
    for (let c of chunks.values())
      for (let o of [...c.actors, ...c.objects])
        if (
          !o.down &&
          !o.gone &&
          !(o.hostile > t) &&
          ["Wayfarer", "Market"].includes(o.name) &&
          hypot(o.x - x, o.z - z) < 5 &&
          abs(o.y - y) < 4
        )
          return states[o.kingdom??kingdoms.local(o.x,o.z)];
  }
  return null;
}
function price(i) {
  const scarcity = i < 4 ? max(0.67, 1.46 - shop.stock[i] * 0.05) : 1;
  return Math.ceil(
    prices[i] *
      (shopInterior() && (shelter.name === "Guild armoury" ? i >= 8 : i < 4)
        ? 0.8
        : 1) *
      ([...ties.values()].some((r) => r.pledge && r.region === shop.id)
        ? 0.85
        : 1) *
      scarcity *
      (conflict(shop.id) ? 1.35 : 1) *
      (1.12 - shop.wealth * 0.002),
  );
}
function shopName() {
  if (shopInterior()) return shelter.name;
  const names = [
    "Alder bazaar",
    "Skeld forge",
    "Isen wharf",
    "Saffron caravan",
    "Sky exchange",
    "Quayside depot",
    "Violet arcade",
    "Fern cooperative",
    "Lianzhou market",
  ];
  return names[shop.id];
}
function stockList() {
  return [
    0,
    1,
    2,
    3,
    5,
    6,
    7,
    8,
    9,
    ...(shop.id < 4 || shop.id===8
      ? [10, ...(shelter?.name === "Guild armoury" ? [13, 14] : [])]
      : [11, 12, 13]),
  ].filter((i) => i < 4 || i !== 5 + (shop.id % 3));
}
function equipmentCount() {
  return owned.slice(1).filter(Boolean).length;
}
function trade(i, buy) {
  if (!shop || i === 4 || !prices[i]) return;
  const k = i - 4,
    supply = i < 4,
    amount = buy ? price(i) : max(1, floor(price(i) * 0.56));
  if(!buy&&i===0&&shop.stock[0]>=shop.capacity)return "Granary full";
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
    if(!buy && pickSlot===k){pickSlot=null;pickEquipped=false;}
    if (!buy) {
      gear[k].removeFromParent();
      if (tool === k) tool = 0;
    }
  }
  if (realm === "home") { trade.done = (trade.done || 0) + 1; if (trade.done % 4 === 0) banner.favour(province(x, z), 1, "good trade"); }
  return (buy ? "Bought " : "Sold ") + (supply ? goods[i] : tools[k]);
}
function packKey(k) {
  if (satchel.hidden) {
    if (k !== "KeyI" || !atlas.hidden) return false;
    shop = merchant(); packTab = ""; if (shop && typeof selection === "string") selection = 10;
    keys = {};
    receipt = "";
    book.hidden = guide.hidden = true;
    satchel.hidden = false;
    if (document.pointerLockElement) document.exitPointerLock();
  } else if (k === "KeyI" || k === "Escape") {
    closePack();
    return true;
  } else if (k === "KeyZ" && selection === 0) {
    eat();
    receipt = "Health · " + Math.round(energy) + "%";
  } else if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(k)) {
    const order = [...satchel.querySelectorAll("[data-index]")].map(b => isNaN(+b.dataset.index) ? b.dataset.index : +b.dataset.index), at = max(0, order.indexOf(selection));
    selection = order[(at + (k === "ArrowUp" || k === "ArrowLeft" ? -1 : 1) + order.length) % order.length];
    receipt = "";
  } else if (k === "KeyB" || k === "KeyS")
    receipt = tradeBulk(k === "KeyB") || "Find a merchant";
  else if (k === "Enter") {
    const id = typeof selection === "string" ? selection : selection > 4 && loadout.idOf(selection - 4);
    if (!id || !loadout.has(id)) return true;
    loadout.carry(id);
    closePack();
    return true;
  } else if (k === "KeyX") {
    if (typeof selection === "string") return true;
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
      } else if (receipt === "Confirm to discard permanently") {
        owned[selection - 4] = false;
        gear[selection - 4].removeFromParent();
        if (tool === selection - 4) tool = 0;
        receipt = "Discarded";
      } else receipt = "Confirm to discard permanently";
    }
  }
  drawPack();
  return true;
}
function awayAction() {
  if (tower) return towerAction();
  if (realm === "city" && tool === 3 && owned[3]) cityAxe();
  else if (realm === "syntax") editLab();
  else if (realm === "space") attemptLanding();
  else if (realm === "city") cityTalk();
}
