// Every vessel has somewhere to be. A captain takes on an errand, picks the places it leads to
// from the whole map, chooses a height or depth and a pace that suit it, waits where there is
// something to wait for, and thinks again when the weather, a war or a bullet gives a reason.
// Nothing repeats: errands, places and hours are drawn anew each time.
const voyages = (() => {
  const rnd = (a = 0, b = 1) => a + Math.random() * (b - a), any = l => l[floor(Math.random() * l.length)], chance = p => Math.random() < p;
  // Places worth going to. Anywhere else will do as well: about half of all legs end in open country.
  const towns = [["the Alder Crown", 0, 30], ["Mirror Lake", -64, 64], ["the west cliffs", -260, -30], ["Saffron Flats", -300, 72], ["the Saffron Court", -176, 48], ["the southern bay", -90, 230], ["Long Meadow", 172, 172], ["the Grand Meridian", 162, -20], ["the foundry", 352, 112], ["Corvane", 262, 6], ["Skeld", 272, -16], ["the jungle", 120, 345], ["Tigerwater", 170, 260], ["the east bay", 520, 0], ["Isenreach", 656, 48], ["Reed Lake", 377, 56], ["Lianzhou", 16, -304], ["the north sea", -200, -430], ["the drowned coast", -520, -180], ["the great western sea", -560, 260], ["the far south", 40, 560], ["the salt islands", 480, 500], ["the eastern sea", 700, 220], ["the ice capes", 620, -390]];
  const near_ = (u, v) => { let best = null, d = 130; for (const p of towns) { const e = hypot(p[1] - u, p[2] - v); if (e < d) { d = e; best = p[0]; } } return best || (seaway.open(u, v) ? "open water" : "open country"); };
  const air = {
    mail: { say: "the mail", stops: [2, 4], alt: [58, 92], pace: [1, 1.18], call: [14, 34], low: .8 }, passengers: { say: "passengers", stops: [1, 3], alt: [64, 104], pace: [.92, 1.08], call: [25, 60], low: .7 },
    trade: { say: "freight", stops: [1, 2], alt: [52, 80], pace: [.72, .92], call: [40, 95], low: .85 }, sightseeing: { say: "sightseers", stops: [3, 6], alt: [42, 58], pace: [.5, .75], call: [6, 22], low: .2 },
    survey: { say: "surveyors", stops: [3, 5], alt: [88, 122], pace: [.55, .8], call: [20, 50], low: 0, sweep: true }, patrol: { say: "a patrol", stops: [3, 5], alt: [70, 112], pace: [.95, 1.2], call: [4, 14], low: 0, border: true }, smuggling: { say: "a cargo nobody will name", stops: [1, 2], alt: [40, 54], pace: [1.05, 1.2], call: [18, 40], low: 1, shy: true }
  };
  const under = { mail: { say: "mail", deep: [4, 8], pace: [.95, 1.15], up: .7 }, trade: { say: "freight", deep: [5, 11], pace: [.7, .9], up: .5 }, survey: { say: "surveyors", deep: [12, 26], pace: [.45, .7], up: .2 }, patrol: { say: "a patrol", deep: [3.4, 7], pace: [.8, 1.1], up: .35 }, sightseeing: { say: "guests", deep: [3, 9], pace: [.5, .75], up: .6 }, smuggling: { say: "a cargo nobody will name", deep: [9, 20], pace: [.9, 1.1], up: .1 } };
  const war = () => borders.some(e => e.mode === "war"), foulSky = () => weather.thunder > .5 || weather.gale > 13;
  function errand(book, c) { const w = Object.keys(book).map(k => [k, (k === "patrol" ? war() ? 2.2 : .5 : k === "smuggling" ? war() ? 1.3 : .4 + (hours > 20 || hours < 5) : k === "sightseeing" ? foulSky() ? .1 : 1.1 : 1) * (c.last === k ? .25 : 1) * rnd(.4, 1.4)]).sort((a, b) => b[1] - a[1]); return c.last = w[0][0]; }
  // ---- In the air ----
  // High ground is gone round, not over: peaks near the ceiling are walls to a gasbag.
  const ridge = (a, b) => { let h = 0; const d = hypot(b.x - a.x, b.z - a.z); for (let s = 0; s <= d; s += 13) { const k = s / max(1, d); h = max(h, ground(mix(a.x, b.x, k), mix(a.z, b.z, k))); } return h; };
  const fightAt = () => wars.battle && !wars.battle.over ? wars.battle : null, hot = (a, b) => { const f = fightAt(); if (!f) return false; const dx = b.x - a.x, dz = b.z - a.z, k = max(0, min(1, ((f.x - a.x) * dx + (f.z - a.z) * dz) / max(1, dx * dx + dz * dz))); return hypot(a.x + dx * k - f.x, a.z + dz * k - f.z) < 105; };
  function bend(a, b, top, deep = 0) { if (deep > 3 || ridge(a, b) < top && !hot(a, b)) return [b]; const dx = b.x - a.x, dz = b.z - a.z, d = hypot(dx, dz) || 1, s0 = chance(.5) ? 1 : -1; for (const off of [70, 140, 230, 340, 470]) for (const s of [s0, -s0]) { const m = { x: (a.x + b.x) / 2 - dz / d * off * s, z: (a.z + b.z) / 2 + dx / d * off * s }; if (ridge(a, m) < top && ridge(m, b) < top && !hot(a, m) && !hot(m, b)) return [{ ...m, through: true }, b]; } return null; }
  // Somewhere to go: a known place, a blank on the map, or, quite often, wherever you happen to be,
  // so the sky is never empty and never the same.
  function goal(u, v, o = {}) {
    const lo = o.lo ?? 90, hi = o.hi ?? 760; for (let i = 0; i < 26; i++) { let p; const r = Math.random(), here = hypot(x - u, z - v); if (r < .26 && here < hi + 250 && !o.shy) { const a = rnd(0, tau), d = rnd(20, 130); p = [x + d * sin(a), z + d * cos(a)]; } else if (r < .66) { const q = any(towns), a = rnd(0, tau), d = rnd(0, 55); p = [q[1] + d * sin(a), q[2] + d * cos(a)]; } else { const a = o.wind === undefined ? rnd(0, tau) : o.wind + rnd(-1.15, 1.15), d = rnd(lo, hi); p = o.wind === undefined ? [u + d * sin(a), v + d * cos(a)] : [u + d * cos(a), v + d * sin(a)]; }
      const d = hypot(p[0] - u, p[1] - v); if (d < lo || d > hi || abs(p[0]) > 880 || abs(p[1]) > 880 || ground(...p) > 74) continue; if (o.wind !== undefined && i < 18 && ((p[0] - u) * cos(o.wind) + (p[1] - v) * sin(o.wind)) / d < .15) continue; if (o.shy && here < 400 && hypot(p[0] - x, p[1] - z) < 90 && i < 14) continue; return { x: p[0], z: p[1] }; } return null;
  }
  function flight(c, from = c.g.position, kind) {
    const k = kind || errand(air, c), q = air[k]; let u = { x: from.x, z: from.z }; c.route = []; c.errand = k; c.trail = []; c.bound = null; const n = Math.round(rnd(...q.stops)), axis = rnd(0, tau);
    for (let j = 0, tries = 0; j < n && tries < 14; tries++) {
      // Surveyors fly strips; everybody else goes where the errand takes them.
      const p = q.sweep && j ? { x: u.x + sin(axis + (j % 2 ? 0 : 1.75)) * rnd(80, 190), z: u.z + cos(axis + (j % 2 ? 0 : 1.75)) * rnd(80, 190) } : goal(u.x, u.z, { lo: k === "sightseeing" ? 55 : 110, hi: k === "sightseeing" ? 330 : 820, shy: q.shy }); if (!p) continue; const leg = bend(u, p, 92); if (!leg) continue;
      const alt = rnd(...q.alt), pace = rnd(...q.pace); for (const w of leg) c.route.push({ ...w, alt, pace }); const last = c.route.at(-1); last.hold = rnd(...q.call); last.low = chance(q.low) ? rnd(40, 47) : 0; u = p; c.bound ??= near_(p.x, p.z); j++;
    }
    if (!c.route.length) { const p = goal(u.x, u.z, { lo: 40, hi: 200 }) || { x: 60, z: 10 }; c.route.push({ ...p, alt: 118, pace: .8, hold: 5 }); c.route.push({ x: p.x + 30, z: p.z + 30, alt: 118, pace: .8 }); }
    c.legAlt = c.altitude = c.route[0].alt; return c.route;
  }
  // ---- Under the water ----
  const gate = c => c === submarine ? { x: -61, z: -18.6 } : c.home;
  function dive(c, from = c.g.position, kind) {
    const k = kind || errand(under, c), q = under[k]; c.route = []; c.errand = k; c.bound = null; let u = { x: from.x, z: from.z }; if (c === submarine && abs(u.x + 30) < 2) { u = gate(c); c.route.push({ ...u, through: false, pace: .8, deep: 1.5 }); }
    const n = 2 + floor(rnd(0, 3)); for (let j = 0; j < n; j++) {
      const l = seaway.all(u.x, u.z, -2.9, k === "sightseeing" ? 500 : 1700); if (l.length < 6) break; const last = l.at(-1).far; let best = null, score = -1e9; for (let i = 0; i < 22; i++) { const o = any(l), d = hypot(o.x - u.x, o.z - u.z), s = min(d, 260) * rnd(.3, 1) + (c.route.some(r => hypot(r.x - o.x, r.z - o.z) < 30) ? -90 : 0) + (k === "survey" ? -seaway.shoal(o.i, o.j) * 3 : k === "smuggling" ? seaway.shoal(o.i, o.j) * 5 : 0) + (d < 24 ? -200 : 0); if (s > score) { score = s; best = o; } }
      if (!best) break; const p = seaway.way(best, -2.9), deep = rnd(...q.deep), pace = rnd(...q.pace); p.slice(p.length > 1 ? 1 : 0).forEach((w, i, a) => c.route.push({ ...w, deep, pace, through: i < a.length - 1 })); const e = c.route.at(-1); e.hold = rnd(6, 45); e.up = chance(q.up); c.bound ??= near_(e.x, e.z); u = best;
    }
    if (c.route.length < 2) { c.route.push({ ...gate(c), pace: .6, deep: 3 }); c.route.push({ x: gate(c).x, z: gate(c).z - 6, pace: .6, deep: 3 }); } return c.route;
  }
  function plan(c) { return c.air ? flight(c) : dive(c); }
  // Reaching a place: go on through it, or call there a while.
  function arrived(c) {
    const q = c.route[0]; if (!q) return; if (q.hold && !c.calling) { c.calling = t + q.hold; if (c.air && q.low) c.altitude = c.legAlt = q.low; return; } if (c.calling > t) return; c.calling = 0; c.route.shift(); const n = c.route[0]; if (n) { if (c.air) c.legAlt = c.altitude = n.alt; c.bound = near_(n.x, n.z); }
    // Minds change: a better offer, a rumour, a whim.
    if (c.route.length && chance(.14)) { const said = c.route.length; c.air ? flight(c) : dive(c); if (passageDeck?.c === c && said) say(c.name + " · Change of plan · Bound for " + c.bound); }
  }
  // ---- Balloons go where the air goes ----
  const windTo = (u, v, h) => { const w = weather.wind(u, v, h); return Math.atan2(w.z, w.x); };
  // Flat, dry, empty ground, looked at while it can be looked at.
  function field(u, v, r = 5) { if (!chunks.has(floor(u / 32) + "," + floor(v / 32))) return false; let lo = 1e9, hi = -1e9; for (let i = 0; i < 9; i++) { const a = i * tau / 8, h = ground(u + (i < 8 ? r * .5 * cos(a) : 0), v + (i < 8 ? r * .5 * sin(a) : 0)); lo = min(lo, h); hi = max(hi, h); } if (lo < .4 || hi - lo > .8 || lianzhou(u, v)) return false; if (airspace.top(u, v, r) > hi + 1) return false; if (roofed(u, v)) return false; for (const c of liners) if (hypot(c.home.x - u, c.home.z - v) < 34) return false; for (const b of airFleet) if (hypot(b.g.position.x - u, b.g.position.z - v) < 14 && b.g.position.x !== u) return false; return !terraces.some(p => abs(u - p.x) < p.a + 4 && abs(v - p.z) < p.b + 4) && hypot(u - x, v - z) > 7; }
  const roofed = (u, v) => abs(v - 16) < 9 || corvane.peak(u, v, 9) > 0 || onPlain(u, v, 2) && !!fightAt(), strips = airFleet.map(b => [b.u, b.v]);
  function drift(b) {
    const p = b.g.position, w = windTo(p.x, p.z, p.y); b.legs ??= 1 + floor(rnd(0, 4)); b.errand ??= any(["mail", "sightseeing", "passengers", "survey"]); const d = goal(p.x, p.z, { lo: 60, hi: 420, wind: w }) || goal(p.x, p.z, { lo: 40, hi: 420 }) || { x: b.u, z: b.v }, leg = bend(p, d, 84) || [d]; b.destination = leg[0]; b.next = leg[1] || null; b.cruise = rnd(34, 92); b.pace = rnd(2.6, 5.4); b.since = t; b.goal0 = hypot(b.destination.x - p.x, b.destination.z - p.z);
  }
  // Down again: a field below if one can be seen, otherwise one of the old strips.
  function alight(b) { const p = b.g.position; for (let i = 0; i < 22; i++) { const a = rnd(0, tau), d = rnd(0, 75), u = p.x + d * cos(a), v = p.z + d * sin(a); if (field(u, v)) { b.u = u; b.v = v; b.phase = 0; b.legs = null; b.next = null; return true; } } const free = strips.filter(s => !airFleet.some(o => o !== b && (hypot(o.g.position.x - s[0], o.g.position.z - s[1]) < 14 || o.phase === 0 && hypot(o.u - s[0], o.v - s[1]) < 4)) && hypot(s[0] - p.x, s[1] - p.z) < 260 && ridge(p, { x: s[0], z: s[1] }) < 84).sort((s, q) => hypot(s[0] - p.x, s[1] - p.z) - hypot(q[0] - p.x, q[1] - p.z)); if (!free.length || chance(.35)) return false; [b.u, b.v] = free[0]; b.phase = 0; b.legs = null; b.next = null; return true; }
  function floated(b) { // at the end of a leg
    if (b.next) { b.destination = b.next; b.next = null; b.since = t; return; } b.destination = null; if (--b.legs <= 0) { if (!alight(b)) { b.legs = 1 + floor(rnd(0, 2)); b.errand = null; } } }
  function minded(b) { // a leg against the wind is given up; a storm brings everyone down who can get down
    if (b.phase === 0 || !b.destination) return; const p = b.g.position; if (t - b.since > 45 + b.goal0 / 1.6) { b.destination = null; return; } if (foulSky() && !b.fled) { b.fled = true; if (!alight(b)) { b.destination = null; b.cruise = 40; } } else if (!foulSky()) b.fled = false; if (b.leak && !b.alarm) { b.alarm = true; const a = Math.atan2(p.x - x, p.z - z), d = { x: p.x + sin(a) * 200, z: p.z + cos(a) * 200 }; if (ridge(p, d) < 84) { b.destination = d; b.next = null; b.since = t; b.goal0 = 200; b.pace = 6; b.phase = 1; } } else if (!b.leak) b.alarm = false;
  }
  // ---- Out of sight ----
  // The seas of this country are joined by flooded passages far below. A boat may go in at one sea
  // and come out in another, but never where anybody could see it happen.
  const seas = []; let sounding = null;
  function* sound() { for (let n = 0; n < 420 && seas.length < 16; n++) { const u = rnd(-820, 860), v = rnd(-820, 820); if (ground(u, v) < -8 && !seas.some(s => hypot(s.x - u, s.z - v) < 150) && seaway.open(u, v) && seaway.depth(u, v) < -6) seas.push({ x: u, z: v }); if (n % 4 === 3) yield; } }
  const lonely = (p, d = 240) => hypot(p.x - x, p.z - z) > d, put = (c, p, h, r) => { c.g.position.set(p.x, h, p.z); c.g.rotation.set(0, r, 0, "YXZ"); c.speed = c.turn = c.lift = 0; };
  function passage(c) { const s = seas.filter(s => lonely(s, 200) && hypot(s.x - c.g.position.x, s.z - c.g.position.z) > 160), p = s.length && any(s); if (!p) return false; c.away ??= { trail: c.trail || [], x: c.g.position.x, z: c.g.position.z, r: c.g.rotation.y }; put(c, p, max(-14, seaway.depth(p.x, p.z) + 4), rnd(0, tau)); c.trail = []; dive(c); c.mode = "Outbound"; return true; }
  function comeBack(c) { const a = c.away; c.away = null; put(c, a, max(-8, seaway.depth(a.x, a.z) + 2), a.r); c.trail = a.trail; c.route = []; c.mode = "Returning"; }
  const dark = document.createElement("div"); dark.style.cssText = "position:absolute;inset:0;background:#01090c;opacity:0;transition:opacity .7s;pointer-events:none;z-index:4"; hud.append(dark); let dimmed = 0;
  // Watched for long, she takes another turn instead of lying there.
  // Home, for a boat that has been through the passages. With you aboard, the lamps go down for it.
  function homeward(c) { if (!c.away || c.trail?.length) return false; const aboard = passageDeck?.c === c; if (!aboard && (!lonely(c.g.position, 200) || !lonely(c.away, 200))) { c.idle ??= t; if (t - c.idle > 90) { c.idle = null; dive(c); c.mode = "Outbound"; } return true; } c.idle = null; if (aboard) { if (!dimmed) { dimmed = t + 1; dark.style.opacity = 1; say("Captain · Hold on to something · We take the drowned passage"); foley.play("creak", { gain: .8 }); return true; } if (t < dimmed) return true; comeBack(c); setTimeout(() => { dark.style.opacity = 0; }, 500); dimmed = 0; } else comeBack(c); return true; }
  // A boat's track home, with the loops cut out of it.
  function track(c, q) { const l = c.trail; for (let i = l.length - 6; i >= 0; i--) if (hypot(l[i].x - q.x, l[i].z - q.z) < 6) { l.length = i + 1; return; } l.push(q); }
  // ---- The world as you find it: most of them are already on their way ----
  let scattered = false;
  function scatter() {
    if (scattered) return; scattered = true;
    for (const c of liners) { if (c.mode !== "Moored" || c.manual || passageDeck?.c === c || chance(c === zeppelin ? .5 : .22)) { if (c.mode === "Moored") c.wait = t + rnd(15, 240); continue; }
      if (c.air) for (let i = 0; i < 12; i++) { const q = goal(c.home.x, c.home.z, { lo: 120, hi: 700 }); if (!q || hypot(q.x - x, q.z - z) < 150 || ridge(q, { x: q.x + 1, z: q.z }) > 60) continue; if (liners.some(o => o !== c && o.air && hypot(o.g.position.x - q.x, o.g.position.z - q.z) < 120)) continue; flight(c, q); const h = max(c.altitude, ground(q.x, q.z) + 30); put(c, q, h, Math.atan2(q.x - c.route[0].x, q.z - c.route[0].z)); c.mode = "Outbound"; break; }
      else { const g_ = gate(c), l = seaway.all(g_.x, g_.z, -2.9, 700); if (l.length < 20) continue; const o = any(l.slice(8)), w = seaway.way(o, -2.9), pts = [{ x: g_.x, z: g_.z }, ...w]; c.trail = []; if (c === submarine) for (let u = c.home.x - 4; u > g_.x; u -= 4) c.trail.push({ x: u, z: c.home.z, r: PI / 2 }); for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], d = hypot(b.x - a.x, b.z - a.z), r = Math.atan2(a.x - b.x, a.z - b.z); for (let s = 4; s <= d; s += 4) c.trail.push({ x: mix(a.x, b.x, s / d), z: mix(a.z, b.z, s / d), r }); } const e = c.trail.at(-1); if (!e || !lonely(e, 60)) { c.trail = []; c.wait = t + rnd(10, 90); continue; } put(c, e, max(-7, seaway.depth(e.x, e.z) + 2), e.r); dive(c, e); c.mode = "Outbound"; if (chance(.5) && seas.length) passage(c); } }
    airFleet.forEach((b, i) => { if (chance(.18) || balloonRide === b) return; for (let k = 0; k < 12; k++) { const p = goal(b.u, b.v, { lo: 30, hi: 560 }); if (!p || hypot(p.x - x, p.z - z) < 90 || ground(p.x, p.z) > 45 || airFleet.some(o => o !== b && hypot(o.g.position.x - p.x, o.g.position.z - p.z) < 60)) continue; b.g.position.set(p.x, max(0, ground(p.x, p.z)) + rnd(32, 70), p.z); b.wait = 0; b.phase = 1; b.destination = null; b.legs = null; break; } });
  }
  start.addEventListener("click", () => scatter(), { once: true });
  // ---- Keeping clear of each other ----
  // Whoever is higher climbs, whoever is lower holds still in height. Told early, that is enough.
  function apart() { const L = [...liners.filter(c => c.air).map(c => ({ c, p: c.g.position, r: 19, up: h => { c.altitude = min(130, max(c.altitude, h)); c.keep = t + 8; }, still: c.mode === "Moored" || c.mode === "Repairs" || c.manual })), ...airFleet.filter(b => !b.damage).map(b => ({ b, p: b.g.position, r: 6, up: h => { b.cruise = min(134, max(b.cruise || 0, h)); if (b.phase === 0) b.held = t + 5; }, still: b.manual || b.wait > t }))]; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], d = hypot(a.p.x - b.p.x, a.p.z - b.p.z); if (d > 95 + a.r + b.r || abs(a.p.y - b.p.y) > 27) continue; const hi = a.still ? b : b.still ? a : a.p.y >= b.p.y ? a : b, lo = hi === a ? b : a; if (!hi.still) hi.up(lo.p.y + 34); } }
  // The chart ahead is drawn a little at a time, so that setting a course costs nothing when it comes.
  function chart(c) { if (c.air || c.lost) return; const e = c.route?.at(-1) || (c.mode === "Moored" ? gate(c) : null); if (!e) return; if (c.charted !== e.x + e.z * 7) { c.charted = e.x + e.z * 7; c.chart = seaway.reach(e.x, e.z, -2.9, 1700); } if (c.chart?.next().done) c.chart = null; }
  // ---- Now and then ----
  let think = 0;
  function frame(dt) {
    if (!dt || realm !== "home") return; if (seas.length < 16 && sounding !== false) { sounding ??= sound(); if (sounding.next().done) sounding = false; } for (const c of liners) chart(c); if (t < think && think - t < 2) return; think = t + .5; apart(); for (const b of airFleet) if (!b.manual && !b.damage) minded(b);
    for (const c of liners) { if (c.manual || c.lost || c.damage) continue; const p = c.g.position;
      if (c.air) { if (c.mode === "Moored" && foulSky()) c.wait = max(c.wait, t + 25); if (["Outbound", "Returning"].includes(c.mode)) { const n = c.route?.[0]; if (foulSky() && !c.ran) { c.ran = true; const a = windAngle(), to = { x: p.x + cos(a) * rnd(180, 360), z: p.z + sin(a) * rnd(180, 360) }, leg = bend(p, to, 92); if (leg) { c.route = leg.map(q => ({ ...q, alt: rnd(96, 122), pace: 1.25 })); c.route.at(-1).hold = 30; c.legAlt = c.altitude = c.route[0].alt; c.errand = "weather"; c.mode = "Outbound"; c.calling = 0; if (passageDeck?.c === c) say("Captain · We run before the weather"); } } else if (!foulSky()) c.ran = false;
          if (c.leak && !c.shot) { c.shot = true; const a = Math.atan2(p.x - x, p.z - z), to = { x: p.x + sin(a) * 320, z: p.z + cos(a) * 320 }, leg = bend(p, to, 92); if (leg && passageDeck?.c !== c) { c.route = leg.map(q => ({ ...q, alt: 112, pace: 1.3 })); c.legAlt = c.altitude = 112; c.mode = "Outbound"; c.calling = 0; } } else if (!c.leak) c.shot = false; if (c.mode === "Outbound" && n && hot(p, n) && !c.turned) { c.turned = true; const leg = bend(p, n, 92); if (leg && leg.length > 1) c.route.splice(0, 1, { ...leg[0], alt: n.alt, pace: n.pace }, n); } else if (!fightAt()) c.turned = false; } }
      else if (c.mode === "Outbound" && passageDeck?.c !== c && lonely(p) && p.y < -4 && !c.calling && chance(c.away ? .003 : .005)) passage(c); }
  }
  const words = { mail: "carrying the mail", passengers: "with passengers", trade: "with freight in the hold", sightseeing: "showing people the view", survey: "making a chart", patrol: "on patrol", smuggling: "and nobody asks what is in the crates", weather: "running before the weather" };
  const line = c => !c.errand || c.mode === "Moored" ? "We lie over until the next errand comes in." : c.mode === "Returning" ? "Homeward bound, by the way we came." : "Bound for " + (c.bound || "open country") + ", " + words[c.errand] + ".";
  return { plan, flight, dive, arrived, drift, alight, floated, field, frame, scatter, track, homeward, passage, line, goal, bend, ridge, seas, near: near_, towns, apart };
})();
