() => {
  // The real keys and the real swing, not the functions behind them.
  const check = (c, m) => { if (!c) throw Error(m); };
  let n = performance.now(); const draw = renderer.render; renderer.render = () => {}; const st = (k, ms = 33) => { for (let i = 0; i < k; i++) { n += ms; energy = 100; frame(n); } };
  const press = c => { onkeydown({ code: c, key: c, preventDefault() {}, repeat: false, target: document.body }); onkeyup?.({ code: c, key: c, preventDefault() {}, target: document.body }); };
  st(4); sanctuary = t + 1e6; third = false; hours = 11;
  // A warship answers its tiller.
  borders.forEach(e => e.mode = "war"); for (let j = 0; j < 90 && !flotilla.length; j++) { x = -70 - j * 22; z = -75; y = 1; t += 6; nextBattle = 0; navalFrame(.04); }
  check(flotilla.length, "no warships"); const s = flotilla[0]; borders.forEach(e => e.mode = "peace"); swim = glide = falling = false; mounted = climb = null; sailing = false;
  const board = () => { s.g.updateMatrixWorld(true); const p = s.g.localToWorld(new Vec(0, 2.03, 2.66)); x = p.x; y = p.y; z = p.z; vy = travelX = travelZ = 0; }; board(); st(1); board();
  check(/helm/i.test(deckAction(false)), "no helm offered: " + deckAction(false)); deckAction(true); check(helm.active && helm.ship === s, "helm not taken");
  const from = s.g.position.clone(), r0 = s.g.rotation.y; keys = { KeyW: true, KeyA: true }; st(150); keys = {}; const went = s.g.position.distanceTo(from); check(went > 3, "ship does not sail " + went.toFixed(2)); check(abs(s.g.rotation.y - r0) > .3, "ship does not turn"); check(hypot(x - s.g.position.x, z - s.g.position.z) < 4 * s.g.scale.x, "left behind"); deckAction(true); check(!helm.active, "helm not released"); st(3); check(hypot(x - s.g.position.x, z - s.g.position.z) < 5 * s.g.scale.x && y > .8, "fell off after letting go");
  // Three swings of the axe at the mast of the skiff.
  const g = vessel; g.visible = true; let swings = 0; owned[3] = true; tool = 3; pickEquipped = false; aiming = false; const stand = () => { g.updateMatrixWorld(true); standInSkiff(g, 0, .75); st(1); const m = g.localToWorld(new Vec(0, 1.55, -.6)), dx = m.x - x, dz = m.z - z; yaw = Math.atan2(-dx, -dz); pitch = Math.atan2(m.y - (y + 1.6), hypot(dx, dz)); };
  for (let i = 0; i < 8 && !g.userData.dismasted; i++) { stand(); action(); swings++; for (let k = 0; k < 45; k++) st(1); } check(g.userData.dismasted, "mast stands after " + swings + " swings, cut " + g.userData.mastCut); check(swings >= 3, "too easy"); skiffRide = null;
  // Rent, sleep, eat and bathe at the hotel.
  const H = hotelPlot; hotel.raise(); crowns = 50; tool = 0; const at = (a, b, h) => { x = H.x + a; z = H.z + b; y = H.h + h; vy = 0; keys = {}; st(3); };
  at(3.6, -1.0, .05); check(/room/i.test(hotel.hint()), "no reception: " + hotel.hint()); press("KeyE"); check(hotel.rented >= 0 && crowns === 40, "room not rented " + hotel.rented + " " + crowns);
  renderer.render = draw;
}
