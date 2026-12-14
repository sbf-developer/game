// A coastal encounter is local to one active war. Reuse hulls between battles.
const flotilla = [];
const fleetModels = new Map();
function escort(id, large) {
  const key = id * 2 + Number(large);
  if (!fleetModels.has(key)) {
    const cloth = realms[id][2];
    ring(0, -0.8, 0, 1.15, 1.68, 1.78, oakHull, 16, 2.65);
    ring(0, 0.88, 0, 1.78, 0.29, 1.83, gunwale, 16, 2.65);
    ring(0, 1.17, 0, 1.83, 0.07, 0, giltEdge, 16, 2.65);
    box(0, 1.57, 2.66, 1.9, 0.68, 1.51, oakHull);
    box(0, 1.94, 2.66, 2.13, 0.09, 1.68, cloth);
    for (const s of [-1, 1])
      for (let i = -2; i <= 2; i++)
        box(s * 1.73, 0.86, i * 0.84, 0.28, 0.24, 0.31, 0x201e22);
    ring(0, 1, 0, 0.12, 7, 0.065, oakHull);
    tri([0, 8, 0], [0, 7.24, 0], [0, 7.4, 2.4], cloth);
    if (id === 3) {
      tri([-2, 2, 0], [2, 2, 0], [1.6, 7, 0], 0xffdea6);
      tri([-2, 2, 0], [1.6, 7, 0], [-2, 3, 0], cloth);
    } else {
      squareSail(0, 2.56, 2.11, 4.27);
      for (let j = 0; j < (id === 2 ? 6 : 1); j++)
        box(0, 6.6 - j * 0.68, -0.1, 4.11, 0.1, 0.18, cloth);
    }
    const g = mesh();
    g.userData.escort = true;
    g.scale.setScalar(large ? 1.32 : 0.74);
    fleetModels.set(key, g);
  }
  return fleetModels.get(key).clone();
}
let nextBattle = 0;
function navalFrame(dt) {
  if (!dt) return;
  if (!flotilla.length) {
    if (t < nextBattle) return;
    nextBattle = t + 5;
    const edge = conflict(province(x, z));
    if (!edge || y > 38 || y < -2) return;
    // Search for a clear patch offshore, away from docks and river mouths.
    for (let i = 0; i < 10; i++) {
      const a = t * 0.2 + i * 2.4,
        u = x + 55 * sin(a),
        v = z + 55 * cos(a);
      if (waveExposure(u, v) < 0.7) continue;
      let clear = true;
      for (let j = -2; j <= 2; j++)
        for (let k = -2; k <= 2; k++)
          if (ground(u + j * 9, v + k * 9) > -2.6) clear = false;
      if (!clear) continue;
      for (const id of [edge.a, edge.b]) {
        const count = states[id].wealth >= 45 ? 3 : 2;
        for (let j = 0; j < count; j++) {
          const g = escort(id, j === 0);
          g.position.set(
            u + (id === edge.a ? -12 : 12),
            0,
            v + [0, -16, 16][j],
          );
          g.rotation.y = id === edge.a ? 0 : PI;
          scene.add(g);
          flotilla.push({
            g,
            id,
            edge,
            hp: j === 0 ? 6 : 3,
            next: t + 1 + Math.random() * 5,
          });
        }
      }
      break;
    }
  }
  for (const s of flotilla) {
    const g = s.g,
      p = g.position;
    if (s.volley && t >= s.volley.due) {
      const { foe, hit } = s.volley;
      s.volley = null;
      const q = foe.g.position;
      if (hit && foe.hp > 0) foe.hp--;
      strokeEffects.burst(
        q.x + (hit ? 0 : 4),
        hit ? 1.6 : 0,
        q.z,
        hit ? 0xff7533 : 0xe1ffff,
        19,
        true,
      );
    }
    if (s.hp <= 0) {
      p.y -= dt * 1.3;
      g.rotation.z += dt * 0.32;
      continue;
    }
    floatHull(g);
    const v = p.z - dt * cos(g.rotation.y) * 0.65;
    if (
      ground(p.x, v + Math.sign(v - p.z) * 6) < -2 &&
      !hullBlocked(g, p.x, v, g.rotation.y)
    )
      p.z = v;
    if (t < s.next || s.edge.mode !== "war") continue;
    const foes = flotilla.filter((f) => f.id !== s.id && f.hp > 0);
    if (!foes.length) continue;
    const foe = foes[floor(Math.random() * foes.length)],
      q = foe.g.position;
    s.next = t + 4 + Math.random() * 5;
    strokeEffects.burst(
      p.x + Math.sign(q.x - p.x) * 1.9,
      1.2,
      p.z,
      0xffbb55,
      14,
    );
    soundscape?.event(
      96,
      31,
      0.13 * max(0, 1 - hypot(p.x - x, p.z - z) / 100),
      0.48,
    );
    s.volley = { foe, hit: Math.random() < 0.66, due: t + 0.53 };
  }
  for (let i = flotilla.length - 1; i >= 0; i--) {
    const s = flotilla[i],
      p = s.g.position;
    if (p.y < -10 || hypot(p.x - x, p.z - z) > 130) {
      scene.remove(s.g);
      flotilla.splice(i, 1);
      nextBattle = t + 90;
    }
  }
}
