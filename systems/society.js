// Strategic simulation is independent of loaded chunks. Each edge represents
// the relationship between neighbouring states on the repeating world map.
const states = [
  ...realms.map((r) => r[0]),
  "Solace",
  "Helix",
  "Nova",
  "Verdant",
].map((name, id) => ({
  id,
  name,
  owner: id,
  wealth: 50,
  stock: [12, 8, 7, 10],
  power: 60,
  occupation: 0,
}));
const borders = states.map(({ id }) => ({
  a: id,
  b: id - (id % 4) + ((id + 1) % 4),
  mode: id === 3 ? "war" : id % 4 === 0 ? "alliance" : "peace",
  age: 0,
}));
function evolve(random = Math.random) {
  for (let s of states) {
    if (random() < 0.4) {
      const k = floor(random() * 4);
      s.stock[k] = min(30, s.stock[k] + 1);
    }
    s.stock[s.id % 4] = min(30, s.stock[s.id % 4] + 2);
    s.wealth = min(100, s.wealth + 1);
    s.power = min(95, s.power + s.wealth * 0.04);
    if (s.owner !== s.id && ++s.occupation > 7 && random() < 0.17) {
      s.owner = s.id;
      s.power = 50;
    }
  }
  for (let edge of borders) {
    let a = states[edge.a],
      b = states[edge.b];
    edge.age++;
    if (a.owner !== a.id || b.owner !== b.id) {
      edge.mode = "peace";
      edge.age = 0;
      continue;
    }
    if (edge.mode === "war") {
      for (let ally of borders)
        if (ally.mode === "alliance") {
          for (let s of [a, b])
            if (ally.a === s.id || ally.b === s.id) {
              const patron = states[ally.a === s.id ? ally.b : ally.a];
              if (patron.wealth > 10) {
                patron.wealth -= 2;
                s.power += 2;
              }
            }
        }
      for (let s of [a, b]) {
        s.wealth = max(0, s.wealth - 6);
        s.power -= random() * 21 + 3;
        s.stock[0] = max(0, s.stock[0] - 1);
      }
      if (min(a.power, b.power) < 15) {
        let [loser, winner] = a.power < b.power ? [a, b] : [b, a];
        for (let s of states)
          if (s.owner === loser.id) {
            s.owner = winner.id;
            s.occupation = 0;
          }
        winner.wealth = min(100, winner.wealth + 12);
        loser.power = 25;
        edge.mode = "peace";
        edge.age = 0;
      } else if (edge.age > 3 && random() < 0.13) {
        edge.mode = "peace";
        edge.age = 0;
      }
    } else if (edge.mode === "alliance") {
      for (let s of [a, b]) {
        s.wealth = min(100, s.wealth + 2);
        const other = s === a ? b : a,
          k = s.id % 4;
        if (s.stock[k] > other.stock[k] + 1) {
          s.stock[k]--;
          other.stock[k]++;
        }
      }
      if (edge.age > 4 && random() < 0.16) {
        edge.mode = "peace";
        edge.age = 0;
      }
    } else if (edge.age > 1) {
      const roll = random();
      if (roll < 0.09 + abs(a.wealth - b.wealth) * 0.001) {
        edge.mode = "war";
        edge.age = 0;
      } else if (roll < 0.24) {
        edge.mode = "alliance";
        edge.age = 0;
      }
    }
  }
}
function conflict(id) {
  return borders.find((e) => e.mode === "war" && (e.a === id || e.b === id));
}
function administration(id) {
  return states[states[id].owner];
}
let nextTurn = 15,
  patrol = [];
function societyFrame(dt) {
  if (t >= nextTurn) {
    evolve();
    succession();
    nextTurn = t + 15;
  }
  if (realm !== "home") return;
  if (!patrol.length) {
    for (let i = 0; i < 6; i++) {
      const actor = villager((i % 4) + 1),
        banner = new T.Mesh(
          new T.BoxGeometry(0.61, 0.39, 0.042),
          new T.MeshLambertMaterial(),
        );
      actor.add(banner);
      banner.position.set(0.56, 2, 0);
      const pole = new T.Mesh(
        new T.CylinderGeometry(0.025, 0.025, 1.9, 5),
        new T.MeshBasicMaterial({ color: 0x684433 }),
      );
      actor.add(pole);
      pole.position.set(0.3, 1.32, 0);
      scene.add(actor);
      patrol.push({ actor, banner });
    }
  }
  let market = null,
    d = 78;
  for (let c of chunks.values()) {
    if (hypot(x - c.a * 32, z - c.b * 32) > 125) continue;
    for (let o of c.objects)
      if (o.name === "Market" && hypot(x - o.x, z - o.z) < d) {
        market = o;
        d = hypot(x - o.x, z - o.z);
      }
  }
  for (let [i, { actor, banner }] of patrol.entries()) {
    actor.visible = false;
    if (!market) continue;
    let id = province(market.x, market.z),
      edge = conflict(id),
      owner = administration(id).id;
    const friend = borders.find(
      (e) => e.mode === "alliance" && (e.a === id || e.b === id),
    );
    if (!edge && i > 1) continue;
    if (!edge && friend && i === 1)
      owner = friend.a === id ? friend.b : friend.a;
    const side = i % 2 ? 1 : -1,
      unit = patrol[i],
      p = actor.position;
    const shift = floor(hours / 6),
      watch = (shift + i) % 2 === 0;
    const u = market.x + side * (watch ? 2.45 : 5.1),
      v = market.z + (watch ? 2.3 : 4.7) + floor(i / 2) * 1.46;
    if (unit.market !== market) {
      unit.market = market;
      p.set(u, ground(u, v), v);
      actor.rotation.set(0, PI, 0, "YXZ");
      unit.walk = actor.material;
    }
    const distance = hypot(u - p.x, v - p.z);
    const step = min(distance, dt * 1.24);
    const nx = mix(p.x, u, step / max(0.001, distance)),
      nz = mix(p.z, v, step / max(0.001, distance));
    const moving =
      distance > 0.08 && ground(nx, nz) > 0.16 && !animalWall(nx, nz);
    if (moving) {
      actor.rotation.y = Math.atan2(p.x - u, p.z - v);
      p.set(nx, ground(nx, nz), nz);
    } else
      actor.rotation.y =
        (watch ? PI : (side * PI) / 2) + 0.16 * sin(t * 0.71 + i);
    actor.userData.realm=owner;
    actor.material = moving ? unit.walk : restingCloth(owner);
    actor.visible = p.y > 0.1 && !animalWall(p.x, p.z);
    banner.rotation.y = 0.23 * sin(t * 3 + i) * windPower.value;
    banner.material.color.set(
      realms[edge && side > 0 ? (edge.a === id ? edge.b : edge.a) : owner][2],
    );
  }
}
