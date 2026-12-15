// Store only stable identities and coordinates, never streamed meshes.
const ties = new Map();
let followed = null;
function personalName(o) {
  if(o.localName)return o.localName;
  const first = [
    "Aster",
    "Bryn",
    "Celyn",
    "Dara",
    "Eira",
    "Florian",
    "Galen",
    "Hale",
    "Isla",
    "Jori",
    "Kestrel",
    "Linden",
    "Mira",
    "Nell",
    "Orin",
    "Runa",
  ];
  const last = [
    "Ashford",
    "Vale",
    "Grey",
    "Flint",
    "Frost",
    "Reed",
    "Fox",
    "Marlow",
    "Oak",
    "Hearth",
    "Moss",
    "Brook",
    "Thorne",
    "Snow",
    "Dale",
    "Rowan",
  ];
  return (
    first[floor(hash(o.ox + 8, o.oz) * 16)] +
    " " +
    last[floor(hash(o.oz, o.ox - 23) * 16)]
  );
}
function bondLabel(r) {
  if (r.lost) return "Lost";
  if (r.trust < 0) return "Estranged";
  if (r.partner) return "Partner";
  if (r.pledge) return "Ally";
  return r.trust >= 3 ? "Friend" : "Acquaintance";
}
function remember(o) {
  let r = ties.get(o.id);
  if (!r) {
    r = {
      id: o.id,
      name: personalName(o),
      role: o.role || "Traveller",
      region: o.region,
      trust: 0,
      next: 0,
    };
    ties.set(o.id, r);
  }
  r.x = o.x;
  r.z = o.z;
  r.region = o.loyalty ?? o.region;
  if (t >= r.next) {
    r.next = t + 12;
    r.trust = min(6, r.trust + 1);
    if (r.trust >= 3 && r.meal !== day) {
      r.meal = day;
      bag.Provisions += r.partner ? 3 : 1;
      journal();
    }
  }
  return r;
}
function locateFriend(r) {
  const c = chunks.get(r.id.split(":")[0]);
  const o = c?.actors.find((a) => a.id === r.id);
  if (o && o.body.visible && !o.down && !o.gone) {
    r.x = o.x;
    r.z = o.z;
    return o;
  }
}
function bondAction(r, action) {
  const o = locateFriend(r);
  if (!o || hypot(o.x - x, o.y - y, o.z - z) > 3.6 || o.hostile > t)
    return say("Meet them in person first");
  if (action === "gift" && bag.Provisions && r.gift !== day) {
    bag.Provisions--;
    r.gift = day;
    r.trust = min(6, r.trust + 1);
  } else if (action === "pledge" && r.trust >= 3 && r.role === "Knight") {
    r.pledge = true;
  } else if (action === "court" && r.trust >= 4 && r.role === "Princess") {
    r.partner = true;
  }
  journal();
}
function renderTies() {
  const section = document.createElement("div");
  section.className = "ties";
  const label = document.createElement("h3");
  label.textContent = "People · " + ties.size;
  section.append(label);
  if (!ties.size) section.append("Speak to a resident with E to meet them.");
  for (const r of ties.values()) {
    const row = document.createElement("div"),
      o = locateFriend(r);
    const button = (name, fn) => {
      const b = document.createElement("button");
      b.textContent = name;
      b.onclick = fn;
      row.append(b);
    };
    if (!r.lost)
      button((followed === r ? "◆ " : "◇ ") + r.name, () => {
        followed = followed === r ? null : r;
        toggleJournal();
      });
    else row.append(r.name);
    const details = document.createElement("small");
    details.textContent = [
      r.role,
      bondLabel(r),
      o?.plan,
      states[r.region]?.name,
      r.lost
        ? ""
        : (o ? "" : "Last seen · ") +
          Math.round(hypot(r.x - x, r.z - z)) +
          " m",
    ]
      .filter(Boolean)
      .join(" · ");
    row.append(details);
    if (o && hypot(x - o.x, y - o.y, z - o.z) < 3.6) {
      if (r.gift !== day && bag.Provisions)
        button("Share food", () => bondAction(r, "gift"));
      if (r.role === "Knight" && r.trust >= 3 && !r.pledge)
        button("Swear allegiance", () => bondAction(r, "pledge"));
      if (r.role === "Princess" && r.trust >= 4 && !r.partner)
        button("Court", () => bondAction(r, "court"));
    }
    section.append(row);
  }
  const note = document.createElement("small");
  note.textContent =
    "Select a name to track · Meet again to build trust · J close";
  section.append(note, courtLedger());
  section.querySelector("summary").title = "Rulers, alliances and wars";
  book.prepend(section);
}
function toggleJournal() {
  book.hidden = !book.hidden;
  if (!book.hidden) {
    journal();
    book.scrollTop = 0;
    wristLine.release();
    focusView(false);
  }
  cursorMode(!book.hidden);
}
function trackMark(g, scale, w, h) {
  if (!followed || realm !== "home") return;
  const live = locateFriend(followed);
  const dx = (followed.x - x) * scale,
    dz = (followed.z - z) * scale;
  const k =
    w === h ? max(1, hypot(dx, dz) / w) : max(1, abs(dx) / w, abs(dz) / h);
  g.save();
  g.translate(dx / k, dz / k);
  g.rotate(PI / 4);
  g.strokeStyle = "#291c32";
  g.lineWidth = 3;
  g.fillStyle = live ? "#ff8bdf" : "#ffdd9b";
  g.strokeRect(-5, -5, 10, 10);
  g.fillRect(-5, -5, 10, 10);
  g.restore();
}

const dynasties = realms.map((_, i) => ({
  ruler: ["Queen Aveline", "King Leif", "Queen Inga", "King Samir"][i],
  pretender: ["Lord Tor", "Lady Siv", "Lord Erik", "Lady Noor"][i],
  last: -1,
}));
function succession(random = Math.random) {
  for (let i = 0; i < 4; i++) {
    const house = dynasties[i],
      state = states[i];
    if (state.owner !== i || house.last === day) continue;
    house.last = day;
    if (random() < (state.wealth < 35 || conflict(i) ? 0.21 : 0.025)) {
      [house.ruler, house.pretender] = [house.pretender, house.ruler];
      state.power = max(20, state.power - 12);
      state.wealth = max(0, state.wealth - 7);
    }
  }
}
function courtLedger() {
  const list = document.createElement("details");
  const title = document.createElement("summary");
  title.textContent = "Crowns & alliances";
  list.append(title);
  for (const [i, s] of states.slice(0, 4).entries()) {
    const line = document.createElement("p");
    const relations = borders
      .filter((e) => e.mode !== "peace" && (e.a === i || e.b === i))
      .map(
        (e) =>
          (e.mode === "war" ? "At war with " : "Allied with ") +
          states[e.a === i ? e.b : e.a].name,
      );
    line.textContent =
      s.name +
      " · " +
      dynasties[s.owner].ruler +
      " — " +
      (s.owner !== i
        ? "Under " + states[s.owner].name
        : relations.join(" · ") || "At peace");
    list.append(line);
  }
  return list;
}
function personalPlan(o, c) {
  if (o.hearth && (hours > 17 || hours < 7)) {
    o.goalX = o.ox;
    o.goalZ = o.oz;
    o.plan = "At the fire";
    return;
  }
  if (o.plan !== "Stroll") return;
  const friend = c.actors.find(
    (p) => p.id === o.companion && !p.down && !p.gone,
  );
  if (friend && !friend.visit && Math.random() < 0.54) {
    o.goalX = friend.x + 1;
    o.goalZ = friend.z + 0.45;
    o.plan = "Visit " + personalName(friend);
    return;
  }
  const sight = c.objects.find((p) => p.name === o.interest && !p.gone);
  if (sight) {
    o.goalX = sight.x;
    o.goalZ = sight.z + (sight.r || 0) + 1.4;
  } else {
    o.goalX = c.a * 32 + 4 + Math.random() * 24;
    o.goalZ = c.b * 32 + 4 + Math.random() * 24;
  }
}
