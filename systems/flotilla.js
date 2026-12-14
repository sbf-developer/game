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
    g.userData.allegiance = id;
    g.scale.setScalar(large ? 1.74 : 1.04);
    if (large) {
      ring(0,1.24,-2.36,0.083,4.35,0.051,oakHull);
      tri([0,5.6,-2.36],[0,2.1,-2.36],[0,1.45,-5.24],cloth);
      const rails = [];
      for (const side of [-1,1]) {
        box(side*1.25,1.21,-0.43,0.09,0.29,4.2,cloth);
        rails.push(mesh());
        const guard = villager((id+1)%4);
        guard.position.set(side*0.91,1.23,-0.87);
        guard.rotation.y = -side*PI/2;
        guard.material = restingCloth(id);
        guard.userData.allegiance = id;
        g.add(guard);
      }
      g.add(...rails);
    }
    fleetModels.set(key, g);
  }
  return fleetModels.get(key).clone();
}
const fleetShot = new T.Mesh(new T.IcosahedronGeometry(0.19,1),new T.MeshBasicMaterial({color:0xffae51}));
let nextBattle = 3;
function navalFrame(dt) {
  if (!dt) return;
  if (!flotilla.length) {
    if (t < nextBattle) return;
    nextBattle = t + 5;
    const edge = conflict(province(x, z)) || borders.slice(0,4).find(e=>e.mode==="war");
    if (!edge || y > 38 || y < -2) return;
    // Search for a clear patch offshore, away from docks and river mouths.
    for (let i = 0; i < 72; i++) {
      const a = -PI/2 + i*2.4,
        radius = 38 + 12*(i%5),
        u = x + radius*sin(a), v = z + radius*cos(a);
      if (ground(u,v)>-1) continue;
      let clear = true;
      for (const side of [-1,1]) {
        const px = u+side*11;
        for (const offset of [0,-17,17]) {
          const pz = v+offset;
          // Check full keel length, leaving the approaches to civilian boats clear.
          if (hypot(px-x,pz-z)<14 ||
              hypot(px-vessel.position.x,pz-vessel.position.z)<14 ||
              hypot(px-brig.position.x,pz-brig.position.z)<19 ||
              [-7,0,7].some(d=>hullBlocked(null,px,pz+d,0))) clear=false;
          for (const dz of [-8,-4,0,4,8])
            for (const dx of [-3,0,3])
              if (ground(px+dx,pz+dz)>-1.15) clear=false;
          if (!clear) break;
        }
        if (!clear) break;
      }
      if (!clear) continue;
      for (const id of [edge.a, edge.b]) {
        const count = states[id].wealth >= 45 ? 3 : 2;
        for (let j = 0; j < count; j++) {
          const g = escort(id, j === 0);
          g.position.set(
            u + (id === edge.a ? -11 : 11),
            0,
            v + [0, -17, 17][j],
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
      say(states[edge.a].name+" vs "+states[edge.b].name+" · Fleet "+Math.round(abs(u-x))+(u<x?" W":" E")+" "+Math.round(abs(v-z))+(v<z?" N":" S"));
      break;
    }
  }
  for (const s of flotilla) {
    const g = s.g,
      p = g.position;
    if (s.volley) {
      const f = min(1,1-(s.volley.due-t)/0.53);
      const q = s.volley.foe.g.position;
      s.shot.position.set(mix(p.x,q.x,f),1.6+7*f*(1-f),mix(p.z,q.z,f));
      s.shot.visible = f<1;
    }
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
    if (!s.shot) { s.shot = fleetShot.clone(); scene.add(s.shot); }
    s.volley = { foe, hit: Math.random() < 0.66, due: t + 0.53 };
  }
  for (let i = flotilla.length - 1; i >= 0; i--) {
    const s = flotilla[i],
      p = s.g.position;
    if (p.y < -10 || hypot(p.x - x, p.z - z) > 130 ||
        (s.edge.mode !== "war" && hypot(p.x-x,p.z-z)>85)) {
      if (s.shot) scene.remove(s.shot);
      scene.remove(s.g);
      flotilla.splice(i, 1);
      nextBattle = t + 90;
    }
  }
}
