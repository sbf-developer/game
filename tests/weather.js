() => {
  // Regimes are all reachable and ease into each other, the wind stays in bounds, roofs keep fog out, and thunder comes as late as it is far.
  const check = (c, m) => { if (!c) throw Error(m); };
  let n = performance.now(); const draw = renderer.render, was = prefs.weather; renderer.render = () => {}; const st = (k, ms = 33) => { for (let i = 0; i < k; i++) { n += ms; energy = 100; frame(n); } };
  const at = (a, b, h) => { x = a; z = b; y = h ?? max(0, ground(a, b)); vy = travelX = travelZ = 0; keys = {}; };
  sanctuary = t + 1e6; third = false; tool = 0; day = 1; hours = 13; prefs.weather = "natural"; at(12, -9); stream(true); st(30);
  // Every kind can be reached, and settles on its own numbers without a jump.
  const keys_ = ["cover", "gloom", "rain", "fog", "mist", "wind", "thunder"], top = { fog: .06, wind: 2.5 };
  for (const k of ["breezy", "overcast", "drizzle", "rain", "downpour", "storm", "mist", "fog", "clear"]) {
    check(weather.set(k), "no regime " + k); let old = { ...weather.air };
    for (let i = 0; i < 900; i++) { st(1, 66); for (const q of keys_) { check(isFinite(weather.air[q]), k + " " + q + " not a number"); check(abs(weather.air[q] - old[q]) < .05 * (top[q] || 1), k + " jumps in " + q + " by " + abs(weather.air[q] - old[q])); } old = { ...weather.air }; }
    check(weather.kind === k, "asked " + k + " got " + weather.kind); for (const q of ["cover", "rain", "fog"]) check(abs(weather.air[q] - weather.regimes[k][q]) < .06 * (top[q] || 1), k + " never settles: " + q + " " + weather.air[q]);
    check(windPower.value >= .05 && windPower.value <= 3.2, "wind power " + windPower.value); check(weather.sight >= 10 && weather.sight <= 300, "sight " + weather.sight); check(rainAmount.value >= 0 && rainAmount.value <= 1 && dampGround.value >= 0 && dampGround.value <= 1, "wetness");
    if (k === "fog") check(weather.sight < 70, "sees far in fog " + weather.sight); if (k === "clear") check(weather.sight > 180, "blind on a clear day " + weather.sight); if (k === "rain") check(weather.wet > .6 && weather.pools > .1, "stays dry"); if (k === "drizzle") check(weather.rain < .4 && weather.air.size < .2, "drizzle too heavy"); if (k === "downpour") check(weather.rain > .9 && weather.air.size > .85, "downpour too light");
  }
  // On its own the weather changes, and never repeats itself at once.
  const seen = new Set(); for (let i = 0; i < 400; i++) { nextRegime(); check(regimes[regimeNow], "unknown regime"); seen.add(regimeNow); } check(seen.size >= 7, "little variety " + [...seen]);
  // Wind.
  const w = new Vec(); weather.set("storm", true); st(10); let most = 0, turned = new Set(); for (let i = 0; i < 1500; i++) { weather.wind(Math.random() * 900 - 100, Math.random() * 500 - 200, Math.random() < .5 ? undefined : Math.random() * 90, w); check(isFinite(w.x + w.y + w.z), "wind not a number"); most = max(most, w.length()); } check(most < 30 && most > 6, "wind out of bounds " + most);
  const t0 = t; for (let i = 0; i < 60; i++) { t = t0 + i * 20; turned.add(floor(weather.angle * 3)); } t = t0; check(turned.size > 3, "wind never turns");
  // Thunder.
  const s = lightning.strike(686); check(abs(s.heard - s.at - 2) < 1e-9, "sound travels at " + 686 / (s.heard - s.at)); let rolled = null; const box = soundscape; soundscape = { thunder: () => { rolled = t; }, mixWorld() {}, near() {}, ctx: null }; const near0 = weather.strikes.filter(q => q !== s && !q.done); near0.forEach(q => q.done = true); for (let i = 0; i < 90 && !s.done; i++) lightning.frame(0), t += .05; soundscape = box; check(rolled !== null && abs(rolled - s.heard) < .06, "thunder at the wrong time"); t = max(t, t0);
  // Lightning lights the land for an instant.
  st(60); lightning.strike(200); n += 33; frame(n); check(boltGlow.value.w > .2, "no flash"); weather.thunder = 0; weather.set("overcast", true); st(60); check(boltGlow.value.w === 0, "flash stays");
  // Under a roof.
  hotel.raise(); at(hotelPlot.x, hotelPlot.z + 6, hotelPlot.h + .05); stream(true); weather.set("fog", true); st(120); check(annex.within > .8, "not in the hotel"); check(airFog[1] === 0 || airFog[1] > 25, "radius"); check(airWant[1] > 25, "fog in the hall " + airWant[1]); check(!shower.visible, "rain in the hall"); check(scene.fog.density < .02, "air too thick indoors " + scene.fog.density);
  at(12, -9); stream(true); st(150); check(airWant[1] < 1, "fog keeps away outside"); check(scene.fog.density > .006, "no fog outside"); inside = {}; scene.onBeforeRender(); inside = null; check(airFog[0] === 0 && airFog[2] === 0, "fog follows into rooms"); scene.onBeforeRender(); check(airFog[0] > .03, "fog lost");
  // The land decides what a storm is.
  prefs.weather = "natural"; at(460, 180); stream(true); weather.set("storm", true); st(20); check(weather.kind === "blizzard" && snowfall.value === 1 && weather.rain === 0 && rainAmount.value > .8, "no blizzard " + weather.kind); at(740, 75); stream(true); weather.set("storm", true); st(20); check(weather.kind === "dust" && weather.rain < .1 && weather.dust > .8, "no dust " + weather.kind);
  // A place can ask for its own.
  const mine = weather.region((u, v) => hypot(u - 12, v + 9) < 30 ? { ...weather.tropic(1), mist: .77 } : null); at(12, -9); stream(true); weather.set("clear", true); st(5); check(abs(weather.air.mist - .77) < .1, "the place is not heard"); regionsOfAir.splice(regionsOfAir.indexOf(mine), 1);
  // The settings players already have.
  hours = 13; prefs.weather = "clear"; st(700, 66); check(weather.rain < .01 && weather.air.fog < .001 && weather.cover < .05, "always clear is not clear"); prefs.weather = "rain"; st(500, 66); check(weather.rain > .8, "rain setting gives " + weather.rain); check(shower.visible, "no drops"); prefs.weather = "natural"; weather.set("clear", true); st(5);
  prefs.weather = was; renderer.render = draw;
}
