() => {
  // Hours of traffic for several seeds: every keel in the open sea, nobody through a hill, the tower
  // or each other, no two days alike, and sea battles that differ in kind, place and size.
  const check = (c, m) => { if (!c) throw Error(m); }, real = Math.random, report = {}, draw = renderer.render; renderer.render = () => {};
  const seedy = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let q = Math.imul(a ^ a >>> 15, 1 | a); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; };
  for (const c of liners) if (!c.air) check(seaway.open(c === submarine ? -61 : c.home.x, c.home.z), c.name + " is moored in a pond"); check(!seaway.open(-64, 64) && !seaway.open(184, -83), "a lake counts as sea");
  sanctuary = 1e12; keys = {}; active = true; hours = 11; x = 172; z = 182; y = ground(x, z); neighbourhood = [];
  const wet = (u, v) => [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8]].some(o => seaway.open(u + o[0], v + o[1])), subs = liners.filter(c => !c.air), ships = liners.filter(c => c.air), prints = []; let slow = 0, sum = 0, n = 0, low = [], near = [], pond = [], still = new Map(), landed = 0, called = 0, jumps = 0, regions = new Set();
  try {
    for (const seed of [11, 202, 3303]) {
      Math.random = seedy(seed); if (seed === 11) voyages.scatter(); else { for (const c of liners) { c.wait = 0; if (c.mode === "Outbound") voyages.plan(c); } for (const b of airFleet) if (b.phase) b.destination = null; }
      const seen = new Set(), was = new Map(liners.map(c => [c, c.g.position.clone()]));
      for (let i = 0; i < 36000; i++) {
        t += .06; if (i % 9000 === 4500) { const a = Math.random() * tau; x = 300 * Math.sin(a); z = 260 * Math.cos(a); y = max(0, ground(x, z)); } const s = performance.now(); fleetFrame(.06, []); for (const c of liners) serviceRoute(c, .06); airspace.frame(.06); voyages.frame(.06); const e = performance.now() - s; sum += e; n++; slow = max(slow, e); travelX = travelZ = 0;
        if (i % 50) continue;
        for (const c of liners) { const p = c.g.position; check([p.x, p.y, p.z].every(Number.isFinite), c.name + " is nowhere"); const d = was.get(c).distanceTo(p); if (d > 60) { jumps++; check(!c.air, "an airship jumped"); } if (d > .5) still.set(c, t); was.get(c).copy(p); seen.add(c.name + ":" + Math.round(p.x / 90) + "," + Math.round(p.z / 90)); regions.add(Math.round(p.x / 200) + "," + Math.round(p.z / 200)); if (c.calling > t) called++; if (c.mode !== "Moored") check(t - (still.get(c) ?? t) < 420, c.name + " is stuck, " + c.mode + " at " + p.x.toFixed(0) + "," + p.z.toFixed(0)); }
        for (const c of subs) { const p = c.g.position; if (c === submarine && p.x > -66 && abs(p.z + 18.6) < 4) continue; if (!wet(p.x, p.z)) pond.push(c.name + " " + p.x.toFixed(0) + "," + p.z.toFixed(0)); if (p.y < ground(p.x, p.z) - .2) low.push(c.name); }
        for (const c of ships) { const p = c.g.position; if (p.y < ground(p.x, p.z) - .1 && c.mode !== "Moored") low.push(c.name + " " + p.x.toFixed(0) + "," + p.z.toFixed(0)); if (corvane.peak(p.x, p.z, 3) > p.y - 1) low.push(c.name + " in the tower"); }
        for (const b of airFleet) { const p = b.g.position; if (p.y < ground(p.x, p.z) - .5) low.push("balloon"); if (corvane.peak(p.x, p.z, 2) > p.y - .5) low.push("balloon in the tower"); if (b.phase === 0) landed++; seen.add("b" + airFleet.indexOf(b) + ":" + Math.round(p.x / 90) + "," + Math.round(p.z / 90)); regions.add(Math.round(p.x / 200) + "," + Math.round(p.z / 200)); }
        const fly = [...ships.map(c => [c.name, c.g.position, 9, c.mode]), ...airFleet.map((b, i) => ["balloon " + i, b.g.position, 4, b.phase])]; for (let a = 0; a < fly.length; a++) for (let b = a + 1; b < fly.length; b++) { const p = fly[a][1], q = fly[b][1]; if (hypot(p.x - q.x, p.z - q.z) < fly[a][2] + fly[b][2] && abs(p.y - q.y) < 11) near.push(fly[a][0] + "/" + fly[b][0] + " " + fly[a][3] + " " + fly[b][3]); }
      }
      prints.push(seen); report["seed " + seed] = { cells: seen.size };
      check(seen.size > 60, "they hardly go anywhere " + seen.size);
    }
    const [A, B] = prints, shared = [...B].filter(k => A.has(k)).length / B.size; report.shared = +shared.toFixed(2); report.regions = regions.size; report.near = near.length; report.jumps = jumps; report.landed = landed; report.meanMs = +(sum / n).toFixed(3); report.worstMs = +slow.toFixed(1); report.seas = voyages.seas.length;
    check(!pond.length, "a submarine out of the sea " + pond.slice(0, 4).join(" | ")); check(!low.length, "through something solid " + [...new Set(low)].slice(0, 5).join(" | ")); check(near.length < 3, "they fly into each other " + near.length + " " + [...new Set(near)].slice(0, 5).join(" | ")); check(shared < .75, "one day is like the next " + shared); check(regions.size > 22, "always the same places " + regions.size); check(landed && called, "nobody lands or calls");
    globalThis.voyageReport = report;
    // ---- Sea battles ----
    const kinds = new Map(), places = [], sizes = new Set(), quiet = [], heard = []; const log = kingdoms.log; let sank = 0, struck = 0, helped = 0; liners.forEach(c => { c.wait = t + 1e6; });
    for (const seed of [5, 66, 707, 8088]) {
      Math.random = seedy(seed); for (const s of flotilla) scene.remove(s.g); flotilla.length = 0; borders.forEach((e, i) => { if (e.a < 4 && e.b < 4) Object.assign(e, { mode: "war", stake: ["food", "land", "grievance", "aid"][(i + seed) % 4], attacker: e.a, grudge: seed % 5 }); });
      for (const [u, v] of [[-70, -90], [-300, 250], [560, -60], [-110, 330]]) { x = u; z = v; y = 1; nextBattle = 0; let was = null, began = t, most = 0, got = false; for (let i = 0; i < 9000; i++) { t += .06; navalFrame(.06); gunnery.frame(.06); wrecks.frame(.06); disasters.frame(.06); energy = 100; const E = navy.now; if (E && !got) { got = true; began = t; kinds.set(E.kind, (kinds.get(E.kind) || 0) + 1); places.push(E.C.x.toFixed(0) + "," + E.C.z.toFixed(0)); check(flotilla.every(s => wet(s.g.position.x, s.g.position.z)), "a warship in a pond " + E.kind + JSON.stringify(flotilla.map(s => [s.g.position.x.toFixed(0), s.g.position.z.toFixed(0), ground(s.g.position.x, s.g.position.z).toFixed(1), seaway.depth(s.g.position.x, s.g.position.z), wet(s.g.position.x, s.g.position.z)]))); } most = max(most, flotilla.filter(s => s.hp > 0).length); struck += flotilla.filter(s => s.struck && !s.told && (s.told = 1)).length; sank += flotilla.filter(s => s.hp <= 0 && !s.gone && (s.gone = 1)).length; if (i % 100 === 0) for (const s of flotilla) { const p = s.g.position; check(Number.isFinite(p.x) && (s.hp <= 0 || ground(p.x, p.z) < -.6), "a ship ashore " + ground(p.x, p.z)); } if (got && !flotilla.length) { navalFrame(.06); quiet.push(Math.round(nextBattle - t)); break; } } if (got) sizes.add(most); }
    }
    report.kinds = Object.fromEntries(kinds); report.places = places.length; report.sizes = [...sizes].sort().join(); report.sank = sank; report.struck = struck; report.quiet = quiet.join(); report.news = kingdoms.history.slice(0, 6);
    check(kinds.size >= 5, "always the same battle " + JSON.stringify(report.kinds)); check(sizes.size >= 3, "always as many ships"); check(struck > 1 && sank > 1, "nobody strikes or nobody sinks " + struck + " " + sank); check(quiet.some(q => q > 200) && Math.min(...quiet) >= 20, "no quiet between " + quiet); check(sank + struck > 2, "nobody ever loses"); check(new Set(places).size > places.length * .7, "always in the same place");
    // A ship that has given up is not shot at, and peace ends it.
    borders.forEach(e => { e.mode = "peace"; e.stake = null; }); navalFrame(.04); check(flotilla.every(s => !s.volley), "they fight on in peace");
  } finally { Math.random = real; renderer.render = draw; for (const s of flotilla) scene.remove(s.g); flotilla.length = 0; }
  console.warn("VOYAGES " + JSON.stringify(report)); globalThis.voyageReport = report; return "PASS";
}
