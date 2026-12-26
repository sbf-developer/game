// What a resident does next. Each person keeps a few needs that grow with the hours since
// they were last met, weighs them against trade, temper, the hour and the sky, and goes to
// the best place within reach. Someone who comes into view is already part-way through the
// day: the same choice is made for the hour and they are simply standing where it leads.
const agenda = (() => {
  const now = () => day * 24 + hours, foul = () => min(1, weather.rain * 1.4 + max(0, windPower.value - 1.3) * .4);
  // Hours a need takes to come round again.
  const period = { food: 5.5, rest: 15, work: 4, faith: 26, company: 7, air: 5 };
  const bent = { Farmer: { work: 1.7 }, Clansfolk: { work: 1.3, company: 1.2 }, Brewer: { work: 1.2, food: 1.2 }, Monk: { faith: 5, company: .7 }, Bard: { company: 1.8, air: 1.2 }, Innkeeper: { food: 1.3 }, Princess: { air: 1.6, faith: 1.2, work: 0 }, Wizard: { air: 1.5, company: .5, work: .3 }, Beggar: { food: 1.6, work: 0 }, Traveller: { air: 1.5, food: 1.2 }, Knight: { work: .4 } };
  const bell = (h, c, w) => Math.exp(-(((h - c + 36) % 24 - 12) ** 2) / (w * w));
  const hour = { food: h => .25 + bell(h, 8, 1.3) + bell(h, 12.5, 1.4) + 1.2 * bell(h, 18.5, 1.8), rest: h => h >= 20 || h < 7 ? 4 : .12, work: h => h > 7 && h < 17.5 ? 1 : .05, faith: h => .35 + bell(h, 9, 1.6) + bell(h, 17.5, 1.2), company: h => .5 + bell(h, 17, 2.8), air: h => h > 8 && h < 19 ? .7 : .1 };
  function mind(o) { return o.mind ??= Object.fromEntries(Object.keys(period).map((k, i) => [k, { met: now() - period[k] * hash(o.ox * 3 + i, o.oz + 7), keen: (.7 + .6 * hash(o.ox + i * 5, o.oz - 3)) * (bent[o.role]?.[k] ?? 1) }])); }
  const inn = p => p.name === "Market" || p.name.includes("market") || p.name.includes("inn");
  function sites(o, c) { const all = c.objects; return { food: all.filter(inn), rest: o.home ? [o.home] : [], work: all.some(p => p.crop && !p.gone) || o.role === "Farmer" ? (o.home ? [o.home] : []) : [], faith: all.filter(p => sacred(p.name)), company: [], air: [null] }; }
  const PLAN = { food: "Shopping", rest: "Home", work: "Tending crops", faith: "Worship", company: "Stroll", air: "Stroll" };
  function weigh(o, c) {
    const m = mind(o), wet = foul(), S = sites(o, c), L = []; const mate = c.actors.find(p => p !== o && p.id === o.companion && !p.down && !p.gone && !p.visit); if (mate) S.company.push(null);
    for (const k in period) for (const site of S[k]) { const far = site ? hypot(site.x - o.x, site.z - o.z) : 6, out = k === "work" || k === "air" || k === "company"; L.push({ k, site, score: m[k].keen * min(2.2, (now() - m[k].met) / period[k]) * hour[k](hours) * (out ? 1 - .92 * wet : 1) - far / 90 }); }
    if ((hours >= 20.5 || hours < 6.5) && o.home) L.push({ k: "rest", site: o.home, score: 9 });
    if (wet > .35 && o.home) L.push({ k: "rest", site: o.home, score: .55 + wet * .6, shelter: true }); return L.sort((a, b) => b.score - a.score);
  }
  function choose(o, c) { const w = weigh(o, c)[0] ?? { k: "air", site: null }; o.need = w.k; return { site: w.site, plan: w.k === "rest" && w.shelter ? "Out of the rain" : w.k === "rest" && hours >= 7 && hours < 20 ? "Resting" : PLAN[w.k], need: w.k }; }
  function met(o) { if (o.mind && o.need) o.mind[o.need].met = now(); }
  // Not everybody rests indoors: some sweep the step, lean by the door or read, and in the
  // wet some only stand close under the eaves until it slackens.
  function doorstep(o) { const h = o.destination; o.body.userData.dry = false; if (!h?.open || h.hall || h !== o.home) { return; } const roll = hash(o.ox + floor(now() * 3), o.oz + 5), k = o.plan === "Out of the rain" ? roll < .45 ? "eaves" : null : o.plan === "Resting" ? roll < .28 ? "sweep" : roll < .5 ? "lean" : roll < .72 ? "read" : null : null; if (!k) return; const side = hash(o.oz, o.ox) < .5 ? -1 : 1; o.step = k; o.destination = null; o.goalX = h.x + (k === "sweep" ? .35 * side : 1.35 * side); o.goalZ = h.z + (k === "sweep" ? 3.0 : 2.44); o.plan = { sweep: "Sweeping the step", lean: "Taking the air", read: "Reading the Chronicle", eaves: "Out of the rain" }[k]; }
  function linger(o, dt) { if (o.wait > t || o.peer) return; if (o.basket) { o.basket = false; manners.carry(o, null); } o.body.userData.dry = o.step === "eaves"; faceTraveller(o, 0, o.step === "sweep" ? -1 : 1, dt); if (o.step !== "eaves" && t > (o.stepAt || 0)) { o.stepAt = t + .4; manners.act(o, o.step, 1); } }
  // First sight of someone: put them where the hour has them, if nobody can see it happen.
  function arrive(o) { if (hypot(o.x - x, o.z - z) < 26 || o.home?.hall || abs(o.y - ground(o.x, o.z)) > .1) return false; const p = { x: o.goalX, z: o.goalZ }; if (hypot(p.x - o.x, p.z - o.z) > 40 || !groundTravel.supported(p, groundTravel.foot) || abs(ground(p.x, p.z) - o.y) > 2.5) return false; o.x = p.x; o.z = p.z; o.y = ground(p.x, p.z); o.body.position.set(o.x, o.y, o.z); return true; }
  return { doorstep, linger, choose, weigh, met, arrive, mind, period };
})();
