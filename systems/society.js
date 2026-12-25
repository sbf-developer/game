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
function evolve(random=Math.random){kingdoms.advance(random);}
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
      owner = administration(id).id===8?id:administration(id).id;
    const friend = borders.find(
      (e) => e.a<4 && e.b<4 && e.mode === "alliance" && (e.a === id || e.b === id),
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
      distance > 0.08 && ground(nx, nz) > 0.16 && groundTravel.clear(p,nx,nz,groundTravel.foot);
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
      (realms[edge && side > 0 ? (edge.a === id ? edge.b : edge.a) : owner] ?? realms[id])[2],
    );
  }
}
