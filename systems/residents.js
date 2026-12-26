// Costumes share geometry across streamed towns.
const costumes = new Map();
const greetings = {
  Innkeeper: "Come to the counter if you’re hungry. Supper’s still warm.",
  Bard: "Give me a story, and I’ll give you a song.",
  Brewer: "I put the last barrel away before the frost.",
  Traveller: "Have you tried the ferry? You can see the whole bay.",
  Clerk: "We open at eight and close at seven.",
  Clansfolk: "The fire belongs to everyone who keeps it burning.",
  Monk: "Beyond the altar, the old road still runs beneath the hills.",
  Courier: "I came over the ridge on the morning wind.",
  Farmer: "The granary is full. Let the rain come.",
  Knight: "Keep the market road clear, traveller.",
  Princess: "Have you seen the valley from the battlements?",
  Wizard: "Even the stars have tides.",
  Dwarf: "That stone came from the northern cuts.",
  Beggar: "Spare a crust, friend?",
};
function dressResident(o, role) {
  o.role = role;
  if (role === "Dwarf") o.body.scale.multiply(new Vec(1.13, 0.77, 1.14));
  const outfitKey = role === "Clansfolk" ? role + o.region : role;
  if (!costumes.has(outfitKey)) {
    const gold = 0xf2bc59,
      metal = 0x65768a;
    if (role === "Clansfolk") {
      const dye = [0x3e7353, 0x703e2b, 0x466384, 0xeae0bb][o.region];
      ring(0, 1.16, 0, 0.4, 0.24, 0.18, dye, 12, 0.76);
      if (o.region === 2) {
        round(0, 1.58, 0.058, 0.214, 0.232, 0.16, dye, 10);
        ring(0, 1.33, 0, 0.29, 0.12, 0.19, 0xf2e5cf, 14);
        ring(0, 0.56, 0, 0.325, 0.69, 0.27, dye, 12, 0.78);
      } else if (o.region === 3) {
        ring(0, 1.68, 0, 0.2, 0.14, 0.164, dye, 14);
        ring(0, 1.716, 0, 0.207, 0.04, 0.203, 0x305373, 14);
        box(0, 1.49, 0.166, 0.34, 0.45, 0.07, dye);
        ring(0, 0.31, 0, 0.309, 0.93, 0.231, 0x285673, 12, 0.81);
      } else {
        box(0, 1.04, 0.23, 0.39, 0.42, 0.27, 0x794626);
        ring(0, 1.22, 0.21, 0.23, 0.07, 0.224, 0xd29b48, 10);
      }
      round(0, 1.32, -0.21, 0.061, 0.063, 0.029, 0xe68c47);
    } else if (role === "Monk") {
      ring(0, 0.12, 0, 0.32, 1.14, 0.24, 0x684431, 14, 0.86);
      ring(0, 1.23, 0, 0.36, 0.19, 0.167, 0x503225, 14, 0.81);
      ring(0, 0.91, 0, 0.27, 0.034, 0.27, 0xd4b478, 12, 0.87);
    } else if (role === "Knight") {
      ring(0, 1.02, 0, 0.225, 0.31, 0.303, metal, 12, 0.82);
      ring(0, 1.32, 0, 0.31, 0.032, 0.29, gold, 12, 0.8);
      for (const s of [-1, 1])
        round(0.306 * s, 1.3, 0, 0.131, 0.118, 0.168, metal);
      ring(0, 1.61, 0, 0.178, 0.16, 0.154, metal, 12);
      ring(0, 1.77, 0, 0.155, 0.101, 0.038, metal, 12);
      box(0, 1.86, 0.015, 0.045, 0.112, 0.227, 0x972d30);
      box(0, 1.64, -0.174, 0.21, 0.03, 0.016, 0x1d2331);
    } else if (role === "Princess") {
      ring(0, 1.734, 0, 0.158, 0.066, 0.167, gold, 12);
      for (let i = 0; i < 8; i++)
        ring(
          0.147 * sin((i * PI) / 4),
          1.8,
          0.147 * cos((i * PI) / 4),
          0.036,
          0.09,
          0.003,
          gold,
        );
    } else if (role === "Beggar") {
      ring(0, 1.24, 0, 0.385, 0.186, 0.155, 0x796443, 10, 0.81);
      round(0, 1.66, 0.067, 0.196, 0.183, 0.16, 0x796443);
    } else if (role === "Dwarf") {
      ring(0, 1.19, -0.165, 0.025, 0.365, 0.13, 0x8c4a24, 10, 0.57);
      ring(0, 1.29, -0.165, 0.066, 0.031, 0.072, gold);
    } else {
      const magic = role === "Wizard",
        color = magic ? 0x39376e : 0xd9a450;
      ring(0, 1.702, 0, 0.324, 0.044, 0.273, color, 16);
      ring(
        0,
        1.74,
        0,
        0.185,
        magic ? 0.461 : 0.138,
        magic ? 0.01 : 0.137,
        color,
        14,
        1,
        magic ? 0.124 : 0,
      );
      ring(0, 1.75, 0, 0.186, 0.036, 0.175, magic ? gold : 0x895238, 14);
    }
    costumes.set(outfitKey, mesh());
  }
  figures.known(o);
  // Mail and habits belong to the detailed figure and its distant copy.
  if (["Knight", "Monk"].includes(role) && figures.loaded) o.body.geometry = figures.cast[role.toLowerCase()].far;
  else {
    const worn = costumes.get(outfitKey).clone();
    worn.userData.costume = true;
    o.body.add(worn);
  }
}
function residentPatrol(o, c) {
  if (o.role !== "Knight") return;
  const realmId = administration(o.region).id;
  if (o.loyalty !== realmId) {
    o.loyalty = realmId;
    regionalCloth(realmId, o.body.material);
    const tie = ties.get(o.id);
    if (tie && tie.region !== realmId) {
      tie.region = realmId;
      tie.pledge = false;
    }
  }
  if (!o.onDuty) return;
  const post = floor(hours / 2) % 3;
  o.goalX = o.ox + (post - 1) * 1.45;
  o.goalZ = o.oz + (post === 1 ? 1.7 : 0);
  o.plan = "Standing watch";
  o.next = t + 0.12;
  const d = hypot(x - o.x, y - o.y, z - o.z);
  if (
    d < 10 &&
    t > (o.clank || 0) &&
    hypot(o.x - o.goalX, o.z - o.goalZ) > 0.18
  ) {
    o.clank = t + 0.48 + o.phase * 0.012;
    foley.play("mallet", { at: o.body?.position || o, gain: .3 });
  }
}

// Plans advance with the world clock. A shared pause lets two walkers
// actually meet before either moves on to their next errand.
function routine(o, c, dt) {
  if (o.rod) o.rod.visible = false;
  if (o.hearth && !o.peer && campTask(o, c, dt)) {
    if (o.rod && o.plan === "Fishing") {
      o.rod.visible = true;
      o.rod.rotation.x = 0.06 * sin(t * 1.7);
    }
    o.body.position.set(o.x, o.y, o.z);
    return true;
  }
  if (o.pub) {
    o.plan = o.role === "Innkeeper" ? "Serving supper" : "Sharing stories";
    faceTraveller(
      o,
      hypot(o.x - x, o.z - z) < 2.6 ? x - o.x : o.pub.x - o.x,
      hypot(o.x - x, o.z - z) < 2.6
        ? z - o.z
        : o.pub.z - o.z + 0.4 + 0.23 * sin(t + o.phase),
      dt,
    );
    return true;
  }
  if (o.work) return clerkRoutine(o, dt);
  o.interest ??= [
    "Wild iris",
    "Market",
    "Berry bush",
    "Silver fir",
    "Sun chapel",
    "Royal library",
  ][floor(hash(o.ox - 91, o.oz) * 6)];
  if (o.role === "Knight") {
    const guards = c.actors.filter(
      (p) => p.role === "Knight" && !p.down && !p.gone,
    );
    const shift = floor((hours + 2) / 6) + day * 4;
    const duty =
      !!conflict(o.region) ||
      (guards.length > 1
        ? guards[shift % guards.length] === o
        : hours > 6 && hours < 18);
    if (o.onDuty && !duty && o.home) {
      o.plan = "Home";
      o.planDay = day;
      o.destination = o.home;
      o.goalX = o.home.x;
      o.goalZ = o.home.z + 4.24;
      o.next = t + 55;
      o.completed = false;
    }
    o.onDuty = duty;
    if (o.onDuty && !o.visit) {
      o.plan = null;
      return false;
    }
  }
  if (o.peer) {
    const p = o.peer;
    if (t < o.chatEnd && !p.down && !p.gone && !(p.hostile > t)) {
      faceTraveller(o, p.x - o.x, p.z - o.z, dt);
      o.body.position.set(o.x, o.y, o.z);
      return true;
    }
    o.peer = null;
  }
  if (o.visit) return visitHouse(o, dt);
  if (o.residence) o.home = o.residence;
  const supper =
    hours >= 18 &&
    hours < 20 &&
    o.familyHome &&
    o.kin &&
    !o.kin.down &&
    !o.kin.gone;
  if (supper && o.supperDay !== day) {
    o.supperDay = day;
    o.planDay = day;
    o.plan = "Family visit";
    o.next = t + (20 - hours) * 25;
    o.destination = null;
    o.goalX = o.familyHome.x + (o.familyHome === o.home ? -0.68 : 0.68);
    o.goalZ = o.familyHome.z + 4.4;
    o.socialAt = t;
  }
  if (t >= (o.socialAt || 0)) {
    o.socialAt = t + 2;
    const p = c.actors.find(
      (p) =>
        p !== o &&
        p.name === "Wayfarer" &&
        p.role !== "Knight" &&
        !p.visit &&
        !p.down &&
        !p.gone &&
        !p.peer &&
        !(p.hostile > t) &&
        !(p.wait > t) &&
        !(p.socialAt > t + 2) &&
        hypot(p.x - o.x, p.z - o.z, p.y - o.y) < 2.7,
    );
    if (p) {
      for (const [a, b] of [
        [p, o],
        [o, p],
      ]) {
        a.peer = b;
        a.companion = b.id;
        a.chatEnd = t + (a.kin === b ? 6.5 : 3.4);
        a.socialAt = t + 24;
        a.familiar = (a.familiar || 0) + 1;
      }
      dialogue.chat(o,p);
      return true;
    }
  }
  if (!o.plan || t >= o.next || day !== o.planDay) {
    const first = o.planDay === undefined;
    const { site, plan } = agenda.choose(o, c);
    o.planDay = day;
    o.next = t + 19 + Math.random() * 12;
    o.completed = false;
    o.plan = plan;
    o.destination = site;
    o.goalX = site ? site.x : o.ox + Math.random() * 6 - 3;
    o.goalZ = site
      ? site.z + (site.open ? 4.24 : site.r + 1)
      : o.oz + Math.random() * 2;
    o.step = null;
    manners.carry(o, o.basket && plan !== "Shopping" ? "basket" : plan === "Tending crops" && !first ? (o.phase % 1 < 0.5 ? "yoke" : "sack") : null);
    agenda.doorstep(o);
    if (first) agenda.arrive(o);
    if (o.plan === "Tending crops") {
      const rows = c.objects.filter((p) => p.crop && !p.gone);
      const row = rows[floor(Math.random() * rows.length)];
      if (row) {
        o.goalX = row.x;
        o.goalZ = row.z - 1.6;
      } else o.goalX += Math.random() * 5 - 2.5;
    }
  }
  if (o.plan === "Stroll" && o.outing !== o.next) {
    o.outing = o.next;
    personalPlan(o, c);
  }
  if (o.plan === "At the fire")
    faceTraveller(o, o.hearth.x - o.x, o.hearth.z - o.z, dt);
  if (hypot(o.x - o.goalX, o.z - o.goalZ) < 0.24) {
    if (!o.completed) {
      const supply = administration(o.region).stock;
      if (o.plan === "Tending crops" && o.harvestDay !== day) {
        supply[0] = min(30, supply[0] + 2);
        o.harvestDay = day;
      }
      if (o.plan === "Shopping" && supply[0] > 0 && o.shoppingDay !== day) {
        supply[0]--;
        o.shoppingDay = day;
      }
      o.completed = true;
      agenda.met(o);
      if (o.plan === "Shopping" && !o.destination?.open) {
        manners.series(o, [["look-over", 3.4], ["point", 1.5], ["look-over", 1.6], ["pay", 1.7], ["take", 1.6]]);
        o.next = max(o.next, t + 13);
        o.basket = true;
        o.packAt = t + 9;
      }
      if (o.plan === "Tending crops") manners.carry(o, null);
    }
    if (o.basket && o.packAt && t > o.packAt) { o.packAt = 0; manners.carry(o, "basket"); }
    if (o.plan === "Shopping" && o.destination) faceTraveller(o, o.destination.x - o.x, o.destination.z - o.z, dt);
    if (o.step) agenda.linger(o, dt);
    if (o.destination?.open && o.plan !== "Tending crops") {
      o.residence ??= o.home;
      o.home = o.destination;
      o.basket = false;
      manners.carry(o, null);
      o.visitAt = t;
      o.destination = null;
      o.next = t + 15;
      return visitHouse(o, dt);
    }
    if (o.plan === "Tending crops")
      o.body.rotation.x = 0.24 + 0.23 * sin(t * 2.7);
  }
  return false;
}

const skyRiderMaterial = characterMaterial(animatedMaterial("Sky rider"));
function pilotMotion(n, dt, u, v) {
  const g = n.group,
    p = g.position;
  const ahead = ground(u - 7 * sin(n.angle), v - 7 * cos(n.angle));
  const h = ground(u, v);
  const landingTile = chunks.get([floor(u / 32), floor(v / 32)].join());
  const flat =
    landingTile &&
    !landingTile.actors.some((o) => o.courier) &&
    !landingTile.objects.some(
      (o) => o.r && hypot(o.x - u, o.z - v) < o.r + 1,
    ) &&
    h > 0.6 &&
    abs(h - ahead) < 1.9 &&
    !obstructed(u, v, h + 0.6);
  n.phase ??= n.angle;
  if (!n.landAt) n.landAt = t + 9 + Math.random() * 14;
  const approach = t > n.landAt && flat;
  n.bank = mix(n.bank || 0, approach ? 0 : 0.34*sin(t*0.4+n.phase),1-Math.exp(-dt*3));
  const turn = n.bank;
  n.angle += dt * turn;
  const target = approach ? h : max(h, ahead, 0) + 10 + 3 * sin(t * 0.4);
  n.lift = mix(
    n.lift || 0,
    max(-4, min(9, (target - p.y) * 1.6 - 0.42)),
    1 - Math.exp(-dt * 3),
  );
  p.set(u, max(h + 0.03, p.y + n.lift * dt), v);
  g.rotation.set(Math.atan2(n.lift, 10), n.angle, turn * 0.85, "YXZ");
  const rider = g.children[0],
    canopy = g.children[1];
  const gust = sin(t * 2.35 + n.phase);
  canopy.rotation.z = 0.055 * gust - turn * 0.3;
  canopy.rotation.x = 0.034 * sin(t * 1.6 + n.phase);
  rider.rotation.set(
    mix(-0.24 + 0.055*gust,0,approach ? max(0,1-(p.y-h)/3) : 0),
    PI,
    -turn * 0.71 + 0.04 * gust,
    "YXZ",
  );
  rider.position.set(-turn * 0.32, 0.045 + 0.04 * gust, approach ? 0 : 0.18);
  rider.material = approach && p.y-h < 0.65 ? restingCloth(province(u, v)) : skyRiderMaterial;
  if (!approach || p.y > h + 0.28) return;
  const c = landingTile;
  const k = province(u, v);
  const body = g.children[0].clone();
  body.position.set(u, h, v);
  body.rotation.set(0, n.angle + PI, 0, "YXZ");
  body.material = regionalCloth(k, walkingPassenger);
  scene.add(body);
  c.actors.push({
    body,
    x: u,
    y: h,
    z: v,
    ox: u,
    oz: v,
    region: k,
    name: "Wayfarer",
    role: "Courier",
    courier: true,
    id: c.a + "," + c.b + ":courier",
    phase: n.phase,
  });
  g.visible = n.ready = false;
  n.delay = t + 44;
}
