() => {
  // A day in the hotel: guests keep to doors and stairs, dress for what they do, and end up where they meant to go.
  const check = (c, m) => { if (!c) throw Error(m); };
  let n = performance.now(); const draw = renderer.render; renderer.render = () => {}; const st = (k, ms = 33) => { for (let i = 0; i < k; i++) { n += ms; energy = 100; frame(n); } };
  const H = hotelPlot; sanctuary = t + 1e6; third = false; tool = 0; keys = {}; hotel.raise(); const at = (a, b, h = .05) => { x = H.x + a; z = H.z + b; y = H.h + h; vy = travelX = travelZ = 0; keys = {}; st(3); };
  at(0, 6); const folk = hotel.guests.filter(w => !w.staff); check(folk.length >= 5, "too few guests"); check(new Set(folk.map(w => w.room)).size === folk.length, "two guests in one room");
  const worn = new Set(), acts = new Set(), was = new Map(folk.map(w => [w, [w.wear, w.a, w.b]])); let stuck = 0, changes = 0, shut = 0;
  // Nobody changes in the open, and nobody goes through a shut door.
  const watch = () => { for (const w of folk) { const [wear, a, b] = was.get(w), zone = hotel.zoneOf(w.a, w.b, w.h); if (hypot(w.a - a, w.b - b) < 2) { if (wear !== w.wear) { changes++; check(zone && hotel.doors[zone].open < .05, "guest " + w.i + " changed in the open at " + w.a.toFixed(1) + "," + w.b.toFixed(1)); check(!w.wear || w.wear !== "swim" || zone === (w.fem ? "womenD" : "menD"), "bathing dress put on outside the changing room"); } if (hotel.zoneOf(a, b, w.h) !== zone) { shut++; const o = hotel.doors[zone || hotel.zoneOf(a, b, w.h)]; check(o.open > .6, "guest " + w.i + " went through a shut door " + [o.k, o.open.toFixed(2), o.want, o.user === w, w.a.toFixed(2), w.b.toFixed(2), a.toFixed(2), b.toFixed(2), hours, w.way.slice(0, 4), w.door?.k, w.v.toFixed(2)].join(" ")); } } if (w.wear === "night") check(zone === "r" + hotel.rooms[w.room].n + "d", "nightwear outside the bedroom"); was.set(w, [w.wear, w.a, w.b]); } };
  for (const h of [8, 10, 12, 15, 17, 20, 2]) {
    hours = h; const from = folk.map(w => [w.a, w.b]);
    for (let i = 0; i < 3400; i++) { hours = h; st(1, 45); watch(); if (i % 6 === 0) for (const w of folk) if (w.way.length && w.v > .3 && hotel.wall(H.x + w.a, H.z + w.b, H.h + w.h + .1)) stuck++; if (i > 200 && folk.every(w => !w.way.length)) break; }
    for (const w of folk) { check(!w.way.length, "guest " + w.i + " never arrived at " + h + " o'clock, still to walk " + w.way.join(">")); if (w.act.act !== "stand") check((w.wear || null) === (w.act.wear || null), "guest " + w.i + " at " + h + " wears " + w.wear + " for " + w.act.wear); worn.add(w.body.userData.attire); acts.add(w.pose || "stand"); check(!(w.wear === "swim" && w.act.wear !== "swim"), "swimwear outside the baths"); }
  }
  check(stuck < 25, "guests brush through walls " + stuck); check(changes >= folk.length * 3 && shut > 12, "too little change " + changes + " " + shut); for (const s of ["suit", "gown", "swimM", "swimF", "nightM", "nightF"]) check(worn.has(s), "nobody wore " + s); for (const s of ["swim", "sit", "sleep"]) check(acts.has(s), "nobody did " + s);
  // Sleep until morning, supper, and the warmth of the pool.
  crowns = 50; hours = 21; at(3.6, -1.0); hotel.use(); check(hotel.rented >= 0 && crowns === 40, "no room"); const r = hotel.rooms[hotel.rented]; at(r.bedside[0], r.bedside[1], 4.25); check(/Sleep/.test(hotel.hint()), "no bed: " + hotel.hint()); hotel.use(); check(abs(hours - 7) < .1, "did not wake at seven"); at(12, -4.2); check(/supper/i.test(hotel.hint()), "no supper: " + hotel.hint()); energy = 50; hotel.use(); check(crowns === 37 && energy > 80, "supper did nothing"); at(-11.6, 0, .05); energy = 40; const e = energy; for (let i = 0; i < 30; i++) { n += 33; frame(n); } check(energy > e + 5, "the spring does nothing");
  renderer.render = draw;
}
