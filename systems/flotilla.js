// A coastal encounter is local to one active war. Reuse hulls between battles.
const flotilla = [];
const fleetModels = new Map();
function escort(id, large) {
  const key = id * 2 + Number(large);
  if (!fleetModels.has(key)) {
    const cloth = realms[id][2];
    const fine = typeof shipwright !== "undefined";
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
    let g = rigCanvas(mesh(),"escort");
    if (fine) g = shipwright.warship(id, cloth, large);
    g.userData.escort = true;
    g.userData.allegiance = id;
    g.scale.setScalar(large ? 1.74 : 1.04);
    // Painted battery deck and paired animated broadsides.
    for(const side of [-1,1]){
      for(let j=-2;j<=2;j++){
        const d=j*.875,w=Math.sqrt(1-(d/4.7)**2)*1.76;
        box(side*w,.84,d,.14,.35,.82,cloth);
        box(side*w,1.16,d,.18,.07,.87,giltEdge);
        box(side*w,.81,d,.18,.04,.86,giltEdge);
        round(side*(w+.07),1.01,d,.16,.135,.17,0x231e21,10);
        round(side*(w+.26),1.01,d,.32,.086,.093,0x474346,10);
        round(side*(w+.55),1.01,d,.05,.101,.109,0x302a29,10);
      }
      const battery=mesh();battery.userData.battery=side;if(fine)craft.refinish(battery);g.add(battery);
      for(const d of [-3.6,-2.8,2.8,3.6]){
        const w=Math.sqrt(1-(d/4.7)**2)*1.68;
        box(side*w,1.19,d,.08,.37,.09,giltEdge);
      }
      ring(0,1.26,-3.86,.026,5.62,.023,oakHull,5,1,0,3.86);
      ring(side*1.38,1.24,2.11,.023,5.37,.024,oakHull,5,1,-side*1.38,-2.11);
      box(side*.86,1.21,2.62,.12,.87,1.71,oakHull);
      for(let j=0;j<3;j++)box(side*.943,1.6,2.09+j*.51,.047,.31,.32,0xffdb94);
      const extras=mesh();if(fine)extras.geometry.dispose();else g.add(extras);
    }
    if (large) {
      ring(0,1.24,-2.36,0.083,4.35,0.051,oakHull);
      tri([0,5.6,-2.36],[0,2.1,-2.36],[0,1.45,-5.24],cloth);
      if(fine){pos=[];colors=[];}
      const rails = [];
      for (const side of [-1,1]) {
        box(side*1.25,1.21,-0.43,0.09,0.29,4.2,cloth);
        rails.push(mesh());
        const guard = villager((id+1)%4);
        guard.userData.job = "Marine";
        guard.position.set(side*0.91,1.23,-0.87);
        guard.rotation.set(0,-side*PI/2,0,"YXZ");
        guard.scale.multiplyScalar(.65);
        ring(0,1.66,0,.24,.085,.16,cloth,10);
        ring(0,1.63,0,.21,.03,.22,giltEdge,10);
        guard.add(mesh());
        box(0,0,0,.063,.87,.039,0xd3dadb);
        box(0,-.045,0,.29,.059,.069,giltEdge);
        const blade=mesh();blade.position.set(.35,.91,-.21);
        blade.userData.sabre=true;guard.add(blade);
        guard.material = restingCloth(id);
        guard.userData.allegiance = id;
        g.add(guard);
      }
      g.add(...rails);
    }
    if(!large){
      const sailor=villager(2);sailor.userData.job="Sailor";sailor.material=restingCloth(id);
      sailor.rotation.set(0,PI,0,"YXZ");sailor.position.set(.52,1.24,-.84);
      sailor.userData.allegiance=id;g.add(sailor);
    }
    fleetModels.set(key, g);
  }
  return fleetModels.get(key).clone();
}
const later = [];
const fleetShot = new T.Mesh(new T.IcosahedronGeometry(0.19,1),new T.MeshBasicMaterial({color:0xffae51}));
let nextBattle = 40 + Math.random() * 200;
// ---- What brings ships together ----
// A meeting at sea has a reason in the books of the two kingdoms, a plan that follows from the
// reason and from who commands, and an end that goes back into the books. In between it is quiet.
const navy = (() => {
  const rnd = (a = 0, b = 1) => a + Math.random() * (b - a), any = l => l[floor(Math.random() * l.length)], wrap = a => Math.atan2(sin(a), cos(a));
  // How a captain fights: when he runs, how close he goes, whether he boards, whether he takes a surrender.
  const tempers = { bold: { run: .12, gap: 15, board: .5, mercy: .8, press: 1.15 }, careful: { run: .5, gap: 34, board: .08, mercy: .9, press: .9 }, gallant: { run: .28, gap: 22, board: .3, mercy: 1, press: 1 }, ruthless: { run: .2, gap: 18, board: .22, mercy: .15, press: 1.1 }, green: { run: .62, gap: 40, board: .04, mercy: .8, press: .8 } };
  let E = null, far = 0;
  const strong = s => s.wealth * .5 + s.power + s.mercenaries;
  // The quarrel decides the plan more often than not.
  function choose(edge, war) {
    if (!war) return any(edge.mode === "alliance" ? ["exercise", "exercise", "convoy", "visit"] : ["convoy", "convoy", "patrol", "visit", "survey"]);
    const night = hours > 20.5 || hours < 5, w = { line: .8, chase: 1, raid: .8, ambush: .8, blockade: .7, boarding: .6, melee: .8, night: night ? 2.4 : 0 };
    if (edge.stake === "food") { w.ambush += 1.6; w.blockade += 1.3; w.line -= .6; } if (edge.stake === "land") { w.raid += 1.2; w.line += .8; } if (edge.stake === "aid") w.line += 1.2; if (edge.grudge > 2) { w.boarding += .9; w.melee += .8; } if (weather.fog > .4) { w.ambush += 1; w.chase -= .6; }
    if (E_last) w[E_last] = (w[E_last] || 0) * .2; const l = Object.entries(w).map(([k, v]) => [k, max(0, v) * rnd(.2, 1)]).sort((a, b) => b[1] - a[1]); return l[0][0];
  }
  let E_last = null;
  const motive = (e, a, d) => { const A = states[a], D = states[d]; return e.stake === "food" ? A.shortage ? A.name + " is hungry and wants " + D.name + "'s grain ships" : "both want the grain road by sea" : e.grudge > 2 ? A.name + " has an old score with " + D.name : e.stake === "aid" ? A.name + " keeps its word to an ally" : A.wealth < 14 ? A.name + " needs prizes to pay its men" : A.name + " wants this coast"; };
  // A stretch of open sea somewhere around, not always the nearest and never a lake.
  function water() { const a0 = Math.random() * tau; for (let i = 0; i < 46; i++) { const a = a0 + i * 2.399, d = rnd(44, 118), u = x + d * sin(a), v = z + d * cos(a); if (seaway.depth(u, v) > -1.9 || !seaway.open(u, v) || hypot(u - brig.position.x, v - brig.position.z) < 24 || hypot(u - vessel.position.x, v - vessel.position.z) < 14) continue; const l = seaway.all(u, v, -1.9, 620); if (l.length > 45) return { x: u, z: v, l }; } return null; }
  const looking = (u, v) => { const d = cam.getWorldDirection(new Vec()), k = hypot(u - cam.position.x, v - cam.position.z) || 1; return ((u - cam.position.x) * d.x + (v - cam.position.z) * d.z) / k > .55; };
  // Ships come in from where you are not looking, from as far off as the water allows.
  function entry(C, shun) { let best = null, score = -1e9; for (let i = 0; i < 26; i++) { const o = any(C.l), d = hypot(o.x - x, o.z - z), s = min(d, 170) + (looking(o.x, o.z) && d < 190 ? -60 : 0) + rnd(0, 30) + (shun ? min(120, hypot(o.x - shun.x, o.z - shun.z)) * .8 : 0) + (d < 34 ? -300 : 0) + min(60, hypot(o.x - C.x, o.z - C.z)) * .5; if (s > score) { score = s; best = o; } } return best; }
  function launch(side, o, n, large, merchant) {
    const out = []; for (let j = 0; j < n; j++) { let spot = null; for (const q of E.C.l) { const d = hypot(q.x - o.x, q.z - o.z); if (d > 44) continue; if (hypot(q.x - x, q.z - z) < 20 || flotilla.some(s => hypot(s.g.position.x - q.x, s.g.position.z - q.z) < 15)) continue; const r = Math.atan2(q.x - E.C.x, q.z - E.C.z); if (hullBlocked(null, q.x, q.z, r)) continue; const g = escort(side.id, large && j === 0); if (!escortClear(g, q.x, q.z, r)) continue; if (!spot || d < spot.d) spot = { q, d, g, r }; if (d < 6) break; } if (!spot) continue;
      const { q, g, r } = spot; g.position.set(q.x, 0, q.z); g.rotation.y = r; scene.add(g); const s = { g, id: side.id, edge: E.edge, hp: merchant ? 5 : large && j === 0 ? 11 : 7 + (side.temper.press > 1.1 ? 1 : 0), next: t + 1 + Math.random() * 5, side_: side, merchant, k: side.ships.length, gait: rnd(.88, 1.14), born: t }; s.full = s.hp; side.ships.push(s); flotilla.push(s); out.push(s); } return out;
  }
  const say_ = line => { if (E.C && hypot(E.C.x - x, E.C.z - z) < 210) say(line); }, whither = p => { const dx = p.x - x, dz = p.z - z, a = Math.atan2(dx, -dz); return ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"][((Math.round(a / (PI / 4)) % 8) + 8) % 8]; };
  function begin(edge, plan) {
    const C = water(); if (!C) return false; const war = edge.mode === "war", a = edge.attacker === edge.b || edge.attacker == null && Math.random() < .5 ? edge.b : edge.a, d = a === edge.a ? edge.b : edge.a, kind = plan || choose(edge, war);
    E = { edge, C, kind, war, at: t, axis: rnd(0, tau), run: 1, over: 0, sides: [a, d].map((id, i) => ({ id, i, ships: [], lost: 0, taken: 0, temperName: any(Object.keys(tempers)), heart: 1 })), tide: rnd(45, 160) }; E_last = war ? kind : E_last; for (const s of E.sides) s.temper = tempers[s.temperName];
    const [A, D] = E.sides, size = id => { const s = strong(states[id]); return max(1, min(4, Math.round(.7 + s / 48 + rnd(-.8, .9)))); };
    // Who is there, how many, and who is there first.
    let na = size(a), nd = size(d); if (kind === "ambush") { nd = max(2, nd); A.wait = true; } if (kind === "raid") { nd = min(nd, 2); D.late = rnd(18, 60); } if (kind === "chase") { nd = max(1, floor(nd / 2)); na = max(1, na - 1); } if (kind === "blockade") nd = max(1, nd - 1);
    if (!war) { na = kind === "exercise" ? 2 : kind === "visit" ? 1 : max(1, min(3, na)); nd = kind === "exercise" ? 2 : kind === "convoy" ? 1 : kind === "visit" ? 1 : rnd() < .4 ? 1 : 0; }
    const pa = kind === "ambush" ? any(C.l.slice(0, 30)) : entry(C), pd = entry(C, pa); if (!pa || !pd) { E = null; return false; } const freight = kind === "ambush" || kind === "convoy" || kind === "blockade";
    A.from = pa; D.from = pd; launch(A, pa, na, kind !== "chase" && Math.random() < .75, kind === "convoy"); if (!D.late) { launch(D, pd, nd, kind !== "chase" && Math.random() < .7 && kind !== "ambush", kind === "ambush" || kind === "blockade" && Math.random() < .6); if (kind === "ambush" && nd > 2) for (const s of D.ships.slice(-1)) s.merchant = false; }
    if (!flotilla.length) { E = null; return false; } if (!A.ships.length || war && !D.late && !D.ships.length) { for (const s of flotilla) scene.remove(s.g); flotilla.length = 0; E = null; return false; }
    // Help may be on its way. Nobody on either side can be sure of it.
    if (war && Math.random() < .3) E.relief = { side: any(E.sides), at: t + rnd(35, 95) };
    E.why = war ? motive(edge, a, d) : ""; const N = i => states[E.sides[i].id].name, w = whither(C);
    const first = { line: "Sails to the ", chase: "A ship is running for it to the ", raid: N(0) + " ships standing in to the shore to the ", blockade: N(0) + " holds the water to the ", boarding: "Two sails closing to the ", melee: "Sails to the ", night: "Lanterns out on the water to the ", convoy: "A trading convoy to the ", exercise: "Warships at drill to the ", visit: "A " + states[a].name + " ship calls to the ", patrol: "A patrol to the ", survey: "A ship is taking soundings to the " }[kind]; if (first) say_(first + w); if (war && kind !== "ambush") E.told = true; return true;
  }
  const afloat = s => s.hp > 0 && !s.struck && s.g.parent, foes = S => E.sides[1 - S.i].ships.filter(afloat), mean = l => { const p = { x: 0, z: 0 }; for (const s of l) { p.x += s.g.position.x / l.length; p.z += s.g.position.z / l.length; } return p; };
  const away = (S, from) => { let best = null, score = -1e9; for (let i = 0; i < 24; i++) { const o = any(E.C.l), v = min(200, hypot(o.x - from.x, o.z - from.z)) + min(170, hypot(o.x - x, o.z - z)) * .8; if (v > score) { score = v; best = o; } } return best; };
  // Steering toward a place through whatever water lies between.
  function sail(s, p, pace) { const q = s.g.position; if (!s.way || hypot(s.way.x - p.x, s.way.z - p.z) > 26 || t > s.wayAt) { s.way = { x: p.x, z: p.z }; s.wayAt = t + 14; s.legs = null; if (!seaway.clear(q, p, -1.9)) { const l = E.C.l, near = u => { let b = null, d = 1e9; for (const o of l) { const e = hypot(o.x - u.x, o.z - u.z); if (e < d) { d = e; b = o; } } return b; }, a = near(q), b = near(p); if (a && b) { const up = o => { const r = []; for (let k = o; k; k = k.from) r.push(k); return r; }, A = up(a), B = new Map(up(b).map((o, i) => [o, i])); let k = A.findIndex(o => B.has(o)); const join = A[k], down = up(b).slice(0, B.get(join)).reverse(), path = [...A.slice(0, k + 1), ...down], out = []; for (let i = 0; i < path.length; i++) if (i % 3 === 2 || i === path.length - 1) out.push(path[i]); s.legs = out; } } }
    if (s.legs?.length && hypot(s.legs[0].x - q.x, s.legs[0].z - q.z) < 11) s.legs.shift(); const g = s.legs?.[0] || p; s.aim = Math.atan2(q.x - g.x, q.z - g.z); s.pace = pace * s.gait * (s.g.userData.dismasted ? .35 : 1) * (weather.gale > 11 ? 1.15 : 1); }
  const quit = (S, why) => { if (S.leaving) return; S.leaving = why; for (const s of S.ships) { s.goal = away(S, mean(foes(S).length ? foes(S) : S.ships)); s.way = null; } };
  function orders(S) {
    const mine = S.ships.filter(afloat), them = foes(S), T_ = S.temper; if (!mine.length) return; const m = mean(mine), f = them.length ? mean(them) : null, gap = f ? hypot(m.x - f.x, m.z - f.z) : 1e9, age = t - E.at; if (E.war && !E.met && (gap < 75 || mine.some(s => them.some(o => hypot(s.g.position.x - o.g.position.x, s.g.position.z - o.g.position.z) < 72)))) E.met = t;
    // How the day looks from this deck.
    const hurt = 1 - mine.reduce((k, s) => k + s.hp / s.full, 0) / max(1, S.ships.length), odds = mine.length / max(1, them.length); S.heart = 1 - hurt - .16 * S.lost + .12 * (odds - 1);
    if (E.war && them.length && E.met && !S.leaving && (hurt > 1 - T_.run && odds < 1.3 || hurt > .3 && odds < .5 && T_.run > .2)) { quit(S, "beaten"); say_(states[S.id].name + " turns away"); }
    if (S.leaving) { for (const s of mine) sail(s, s.goal || E.C, 3.4); return; }
    mine.forEach((s, i) => { const p = s.g.position, foe = them.length ? them.slice().sort((a, b) => hypot(a.g.position.x - p.x, a.g.position.z - p.z) - hypot(b.g.position.x - p.x, b.g.position.z - p.z))[0] : null, ax = sin(E.axis), az = cos(E.axis), hand = S.i ? 1 : -1, lane = (off, along) => ({ x: E.C.x + az * off + ax * along, z: E.C.z - ax * off + az * along });
      // A ship shot to pieces, or a trader with nothing to win, hauls her flag down to anyone who will honour it.
      if (E.war && E.met && foe && !s.hook && hypot(foe.g.position.x - p.x, foe.g.position.z - p.z) < 60) { const k = s.hp / s.full, brink = s.merchant ? .8 : .36 + .4 * T_.run; if (k < brink && Math.random() < (.14 + .5 * (1 - k / brink)) * foe.side_.temper.mercy * (mine.length > 1 ? .6 : 1.3)) { strike(s, foe.side_); return; } }
      if (s.hook) { s.pace = 0; return; } const close = foe ? hypot(foe.g.position.x - p.x, foe.g.position.z - p.z) : 1e9;
      const beam = (o, d) => { const r = o.g.rotation.y, k = Math.sign((p.x - o.g.position.x) * cos(r) - (p.z - o.g.position.z) * sin(r)) || 1; return { x: o.g.position.x + cos(r) * d * k - sin(r) * 9, z: o.g.position.z - sin(r) * d * k - cos(r) * 9 }; };
      const grapple = () => { if (!foe || foe.hook || foe.merchant && Math.random() < .5) return false; if (close < 15) { s.hook = foe; foe.hook = s; s.hookAt = foe.hookAt = t + rnd(9, 24); say_(states[S.id].name + " grapples and boards"); foley.play("timberFall", { at: p, gain: .8, rate: .8 }); foley.play("warCry", { at: p, gain: .8 }); return true; } sail(s, { x: foe.g.position.x, z: foe.g.position.z }, 3.7); return true; };
      if (!E.war) { if (E.kind === "convoy" || E.kind === "patrol" || E.kind === "visit") { s.goal ??= away(S, S.from); const lead = mine[0]; if (i && hypot(lead.g.position.x - p.x, lead.g.position.z - p.z) > 15) sail(s, { x: lead.g.position.x + sin(lead.g.rotation.y) * 13 * i, z: lead.g.position.z + cos(lead.g.rotation.y) * 13 * i }, 2.4); else if (E.kind === "visit" && age < 90 && hypot(p.x - E.C.x, p.z - E.C.z) < 16) s.pace = .1; else sail(s, E.kind === "visit" && age < 90 ? E.C : s.goal, S.i ? 2.5 : 1.9); if (hypot(s.goal.x - p.x, s.goal.z - p.z) < 18) quit(S, "done"); } else if (E.kind === "survey") sail(s, lane(((floor(age / 22) % 5) - 2) * 14, floor(age / 22) % 2 ? 32 : -32), 1.3); else sail(s, lane(hand * 13, ((age * 2.1 + i * 16) % 90) - 45), 2.4); return; }
      if (S.wait && !E.sprung) { s.pace = .05; if (close < 46 || hurt > 0) { E.sprung = true; say_("Ambush · " + states[S.id].name + " ships break cover"); foley.play("warHorn", { at: p, gain: .9, reach: 400 }); } return; }
      if (!foe) { sail(s, E.kind === "raid" && !S.i ? E.shore || E.C : E.C, 2.1); return; }
      if (s.merchant) { s.goal ??= away(S, foe.g.position); sail(s, s.goal, E.sprung || close < 60 ? 3 : 1.8); if (hypot(s.goal.x - p.x, s.goal.z - p.z) < 16) s.goal = null; return; }
      switch (E.kind) {
        case "line": sail(s, lane(hand * T_.gap * .62, E.run * (((age * 2.2) % 120) - 60) - i * 17), 2.7 * T_.press); return;
        case "chase": if (S.i) { s.goal ??= away(S, foe.g.position); sail(s, s.goal, 3.3); if (hypot(s.goal.x - p.x, s.goal.z - p.z) < 16) s.goal = away(S, foe.g.position); } else sail(s, beam(foe, close > 34 ? 4 : 13), 3.55); return;
        case "blockade": if (!S.i) { if (close < 58) sail(s, beam(foe, T_.gap), 3); else sail(s, lane(0, ((i % 2 ? 1 : -1) * 34) * sin(age * .06 + i)), 1.6); } else { s.goal ??= away(S, S.from); sail(s, s.goal, 3.4); if (hypot(s.goal.x - p.x, s.goal.z - p.z) < 16) quit(S, "through"); } return;
        case "raid": if (!S.i) { if (!E.shore) E.shore = shoreBy(E.C); if (close < 52) sail(s, beam(foe, T_.gap), 2.8); else if (E.shore) sail(s, E.shore, 2.3); else sail(s, E.C, 2.2); } else sail(s, beam(foe, T_.gap), 3.2); return;
        case "boarding": if (!grapple()) sail(s, beam(foe, 16), 3); return;
        default: if (T_.board > .25 && close < 30 && foe.hp < foe.full * .7 && Math.random() < T_.board && grapple()) return; sail(s, beam(foe, E.kind === "night" ? 12 : T_.gap), 2.9 * T_.press);
      } });
  }
  // The nearest bit of land with water enough beside it to bombard.
  function shoreBy(C) { let best = null, d = 1e9; for (const o of C.l) { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = o.x + a * 24, v = o.z + b * 24, g = ground(u, v); if (g > .8 && g < 14 && hypot(u - x, v - z) > 22) { const e = hypot(o.x - C.x, o.z - C.z) + rnd(0, 40); if (e < d) { d = e; best = { x: o.x, z: o.z, u, v, h: g }; } } } } return best; }
  // Hand to hand across the rails: numbers, nerve and luck.
  function melee(s, dt) { const o = s.hook; if (!o || !o.g.parent || o.hp <= 0 || s.hp <= 0) { if (o) o.hook = null; s.hook = null; return; }
    // The lines are hauled in until the rails touch, bow beside bow.
    { const p = s.g.position, q = o.g.position, d = hypot(q.x - p.x, q.z - p.z), k = min(dt * .8, .1), want = 1.72 * (s.g.scale.x + o.g.scale.x) + .5, r = s.g.rotation.y; let turn = wrap(o.g.rotation.y - r); if (abs(turn) > PI / 2) turn = wrap(turn + PI); s.g.rotation.y = r + max(-.12 * dt, min(.12 * dt, turn)); s.course = s.g.rotation.y; if (d > want && d > .1) { const u = p.x + (q.x - p.x) / d * k, v = p.z + (q.z - p.z) / d * k; if (ground(u, v) < -1.6) { p.x = u; p.z = v; } } }
    if (t > (s.din || 0)) { s.din = t + rnd(.5, 1.4); foley.play(Math.random() < .6 ? "clang" : "block", { at: s.g.position, gain: rnd(.3, .6), rate: rnd(.85, 1.2) }); } if (t < s.hookAt) return; const S = s.side_, O = o.side_, k = s.hp / s.full * S.temper.press * rnd(.6, 1.4) - o.hp / o.full * O.temper.press * rnd(.6, 1.4), W = k > 0 ? s : o, L = W === s ? o : s; s.hook = o.hook = null; if (Math.random() < W.side_.temper.mercy) strike(L, W.side_); else { L.hp = 0; say_("No quarter · " + states[L.id].name + "'s ship is holed and left to sink"); } }
  function strike(s, W) { if (s.struck) return; s.struck = W; s.volley = null; s.hp = max(s.hp, 2); const hull = disasters.hulls.get(s.g); if (hull) { hull.holes = 0; hull.water = min(hull.water, .7); } W.taken++; const mate = W.ships.find(afloat); s.follow = mate; say_(states[s.id].name + " strikes her colours to " + states[W.id].name); foley.play("warCry", { at: s.g.position, gain: .6, rate: .9 }); }
  // What it was for goes back into the books.
  function reckon() {
    const [A, D] = E.sides; E.over = t; for (const S of E.sides) quit(S, "over"); if (!E.war) return; const score = S => E.sides[1 - S.i].lost * 2 + E.sides[1 - S.i].ships.filter(s => s.struck).length * 2.4 + (E.sides[1 - S.i].leaving === "beaten" ? 1.4 : 0) + (S.leaving === "through" ? 2 : 0), a = score(A), d = score(D), W = a === d ? null : a > d ? A : D, L = W && E.sides[1 - W.i];
    for (const S of E.sides) { const s = states[S.id], k = S.lost + S.ships.filter(q => q.struck).length; s.wealth = max(0, s.wealth - 3 * k); s.power = max(5, s.power - 1.6 * k); s.fatigue += k; }
    if (!E.met && !E.fired) { kingdoms.log(states[A.id], any(["Ships of " + states[D.id].name + " were sighted and lost in the haze.", "The squadron came home without a shot fired.", "Two fleets looked at each other all afternoon and went home."])); return; }
    if (!W) { kingdoms.log(states[A.id], "An indecisive action off the coast against " + states[D.id].name + ". Both sides claim it."); return; } const w = states[W.id], l = states[L.id], n = L.lost, k = L.ships.filter(q => q.struck).length; w.wealth = min(140, w.wealth + 5 * k); const grain = E.edge.stake === "food" || ["ambush", "blockade"].includes(E.kind) ? min(4, l.stock[0], w.capacity - w.stock[0]) : 0; if (grain > 0 && W === A) { l.stock[0] -= grain; w.stock[0] += grain; } if (E.kind === "raid" && W === A) { l.wealth = max(0, l.wealth - 7); l.unrest += 2; } if (n + k > 1) E.edge.grudge = (E.edge.grudge || 0) + 1;
    const cost = [n && n + (n > 1 ? " ships" : " ship") + " sunk", k && k + " taken", grain > 0 && W === A && grain + " loads of grain seized"].filter(Boolean).join(", "), how = { line: "in line of battle", chase: "after a long chase", raid: W === A ? "raiding the coast" : "driving raiders off the coast", blockade: W === A ? "closing the sea road" : "running the blockade", ambush: W === A ? "from ambush" : "in spite of an ambush", boarding: "at the rail, sword in hand", night: "in a night action", melee: "in a confused fight at close range" }[E.kind]; kingdoms.log(w, "Beat " + l.name + " at sea " + how + (cost ? ": " + cost : "") + ".");
  }
  // Far from here the war at sea goes on, and only the news of it arrives.
  function distant() { const l = borders.filter(e => e.a < 4 && e.b < 4 && e.mode === "war" && states[e.a].owner === e.a && states[e.b].owner === e.b); if (!l.length) return; const e = any(l), a = Math.random() < .5 ? e.a : e.b, A = states[a], D = states[a === e.a ? e.b : e.a], r = Math.random() * strong(A) > Math.random() * strong(D), W = r ? A : D, L = r ? D : A; const c = any([() => { const g = min(3, L.stock[0]); L.stock[0] -= g; W.stock[0] = min(W.capacity, W.stock[0] + g); return "Privateers brought in a grain ship of " + L.name + "."; }, () => { L.wealth = max(0, L.wealth - 4); return "Raiders burned the boathouses on " + L.name + "'s shore."; }, () => { W.wealth = max(0, W.wealth - 2); L.wealth = max(0, L.wealth - 2); return "A squadron waited nine days off " + L.name + " and saw nothing but gulls."; }, () => { L.power = max(5, L.power - 2); W.wealth = min(140, W.wealth + 3); return "Took a frigate of " + L.name + " that had run aground in fog."; }, () => { L.power = max(5, L.power - 1.5); W.power = max(5, W.power - 1.5); return "A night fight with " + L.name + " ended when nobody could tell friend from foe."; }]); kingdoms.log(W, c()); }
  let thinkAt = 0;
  function frame(dt) {
    if (t > far || far - t > 1200) { if (far) distant(); far = t + rnd(170, 620); } if (!E) return; if (E.edge.mode !== "war" && E.war) { E.war = false; E.kind = "patrol"; for (const s of flotilla) s.volley = null, s.goal = null, s.hook = null; say_("Peace · The ships part"); } else if (E.edge.mode === "war" && !E.war && !E.over) { E.war = true; E.kind = "melee"; }
    for (const s of flotilla) if (s.hook) melee(s, dt); if (t < thinkAt && thinkAt - t < 2) return; thinkAt = t + .6; const [A, D] = E.sides;
    if (D.late && t - E.at > D.late) { D.late = 0; const p = entry(E.C, A.ships.length ? mean(A.ships) : null), n = max(1, min(3, Math.round(strong(states[D.id]) / 45 + rnd(-.3, 1)))); if (p && launch(D, p, n, Math.random() < .6).length) say_(states[D.id].name + " puts out to meet them"); }
    if (E.relief && t > E.relief.at && E.met && !E.over) { const S = E.relief.side; E.relief = null; const p = entry(E.C, mean(flotilla)); if (p && !S.leaving && launch(S, p, 1 + (Math.random() < .4), Math.random() < .4).length) { say_("More sails · " + states[S.id].name + " is reinforced"); S.heart += .3; } }
    for (const S of E.sides) orders(S); for (const s of flotilla) if (s.struck && s.hp > 0) { const m = s.follow; if (m && m.hp > 0 && m.g.parent) sail(s, { x: m.g.position.x + sin(m.g.rotation.y) * 17, z: m.g.position.z + cos(m.g.rotation.y) * 17 }, 2.6); else s.pace = .1; }
    // Raiders fire on the shore while nobody stops them.
    if (E.kind === "raid" && E.war && E.shore && !A.leaving) for (const s of A.ships.filter(afloat)) if (t > s.next && hypot(s.g.position.x - E.shore.x, s.g.position.z - E.shore.z) < 30) { s.next = t + rnd(4, 9); const q = { x: E.shore.u + rnd(-7, 7), z: E.shore.v + rnd(-7, 7) }, to = new Vec(q.x, ground(q.x, q.z), q.z); s.side = Math.sign(s.g.worldToLocal(to.clone()).x) || 1; s.flash = t; E.fired = true; const m = s.g.localToWorld(new Vec(s.side * 2.5, 1.02, rnd(-.9, .9))); gunnery.fire(m, gunnery.lay(m, to, 58), s.g, { small: true }); }
    const done = S => !S.ships.some(afloat) && !S.late, idle = t - E.at; if (!E.over && (E.war ? done(A) || done(D) || A.leaving && D.leaving || E.met && (A.leaving || D.leaving) && t - E.met > 25 || idle > 420 || !E.met && idle > E.tide + 90 : A.leaving || idle > 260)) reckon();
  }
  // Sunk, or gone from sight.
  const lost = s => { if (s.side_) s.side_.lost++; }, close = () => { if (!E) return; if (!E.over) reckon(); const war = E.war; E = null; nextBattle = t + (Math.random() < .2 ? rnd(25, 70) : (war ? 90 : 170) - Math.log(1 - Math.random() * .97) * (war ? 170 : 260)); };
  const holdsFire = (s, f) => !E || s.merchant || s.struck || s.hook || f.struck || f.hook || E.kind === "boarding" && s.g.position.distanceTo(f.g.position) < 27 || s.side_?.leaving === "over" || s.side_?.wait && !E.sprung || E.kind === "night" && s.g.position.distanceTo(f.g.position) > 34;
  return { begin, frame, lost, close, holdsFire, tempers, get now() { return E; }, looking, distant };
})();
function navalFrame(dt) {
  if (!dt) return;
  if (!flotilla.length) {
    navy.close();
    if (t < nextBattle) { navy.frame(dt); return; }
    nextBattle = t + 20;
    if (y > 38 || y < -2) return;
    const region = province(x, z), all = borders.filter(e => e.a < 4 && e.b < 4), wars_ = all.filter(e => e.mode === "war"), near = wars_.filter(e => e.a === region || e.b === region);
    const pick = near.length && Math.random() < .55 ? near : wars_.length && Math.random() < .5 ? wars_ : all.filter(e => e.a === region || e.b === region).concat(all[floor(Math.random() * all.length)]);
    const edge = pick[floor(Math.random() * pick.length)];
    if (!edge || !navy.begin(edge)) return;
  }
  navy.frame(dt);
  for (const s of flotilla) {
    const g = s.g,
      p = g.position;
    const war=s.edge.mode==="war";
    if(s.volley&&(!war||t>=s.volley.due))s.volley=null;
    for(const child of g.children){
      if(child.userData.battery){
        const kick=max(0,1-(t-(s.flash??-2))*3.4);
        child.position.x=child.userData.battery===s.side?-s.side*.21*kick:0;
      }
      if(child.userData.allegiance!==undefined){
        const blade=child.children.find(m=>m.userData.sabre);
        if(blade)blade.rotation.x=war?-.97+.61*sin((s.hook?9:4)*t+s.id):-.33;
      }
    }
    if (s.hp <= 0) {
      // Lost: a hole at the waterline does the rest.
      if (!s.lost) { disasters.breach({ object: g, point: g.localToWorld(new Vec(1.5, 0.3, -1.4)), kind: "wood" }, { id: "cannon", heat: 1 }, new Vec(-1, 0, 0)); const w = disasters.hulls.get(g); if (w) w.water = 1.2; }
      continue;
    }
    moveEscort(s,dt);
    if (t < s.next || !war) continue;
    const foes = flotilla.filter((f) => f.edge===s.edge && f.id !== s.id && f.hp > 0 && f.g.position.distanceTo(p)<74 && !navy.holdsFire(s, f));
    if (!foes.length) continue;
    // Guns bear to the sides; a foe dead ahead has to wait for the turn.
    const bears = foes.filter(f => { const q = g.worldToLocal(f.g.position.clone()); return abs(q.x) > abs(q.z) * .55; }), foe = (bears.length ? bears : foes)[floor(Math.random() * (bears.length || foes.length))],
      q = foe.g.position;
    if (!bears.length && Math.random() < .93) { s.next = t + .4; continue; }
    s.next = t + 4 + Math.random() * 5;
    if (navy.now) navy.now.fired = true;
    s.side=Math.sign(g.worldToLocal(q.clone()).x)||1;s.flash=t;
    s.volley = { foe, due: t + 1.2 };
    // Three guns fire in turn. Range error decides who is hit, not a dice roll.
    for (let i = -1; i <= 1; i++) {
      const m = g.localToWorld(new Vec(s.side * 2.5, 1.02, i * 0.89)), aim = q.clone().setY(q.y + 0.6 + Math.random() * 1.6), far = m.distanceTo(q);
      aim.x += (Math.random() - 0.5) * far * 0.11;
      aim.z += (Math.random() - 0.5) * far * 0.11;
      later.push({ at: t + (i + 1) * 0.35 + Math.random() * 0.2, f: () => s.hp > 0 && gunnery.fire(m, gunnery.lay(m, aim, 58), g, { small: true }) });
    }
  }
  for (let i = later.length - 1; i >= 0; i--) if (t >= later[i].at) later.splice(i, 1)[0].f();
  for (let i = flotilla.length - 1; i >= 0; i--) {
    const s = flotilla[i],
      p = s.g.position, d = hypot(p.x - x, p.z - z);
    // The wreck stays where it lies; only the ship leaves the fleet.
    if (s.lost) { navy.lost(s); flotilla.splice(i, 1); continue; }
    if (helm.ship === s && helm.active) continue;
    // Over the horizon, or done here and out of your sight.
    if (p.y < -10 || d > 260 || navy.now?.over && d > 95 && (!navy.looking(p.x, p.z) || d > 170)) {
      scene.remove(s.g);
      flotilla.splice(i, 1);
    }
  }
}
