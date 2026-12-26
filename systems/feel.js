// What the body feels: recoil that climbs and settles, blasts that shake the view,
// bullets that crack past, blades that bite, and a body that can crouch, slide and dodge.
const feel = (() => {
  const V = (...a) => new Vec(...a), wob = (s, k) => sin(t * s + k) * .6 + sin(t * s * 1.73 + k * 2.1) * .4;
  const kick = { p: 0, y: 0, r: 0, vp: 0, vy: 0, vr: 0 }; let trauma = 0, rumble = 0, stress = 0, freeze = 0, slack = 0, breath = 1, hold = 0, run_ = 0, tilt = 0, dip = 0;
  // ---- Stance ----
  let crouched = false, prone = false, lie = 0, tapAt = -9, held = false, low = 0, slide = null, dash = null, dashAt = -9, lastTap = {}, sprintAt = -9;
  const afoot = () => active && realm === "home" && !inside && !swim && !glide && !falling && !climb && !mounted && !sailing && !balloonRide && !helm.active && !civic.sitting && !wyrm.riding && !wyrm.walking && !alps.ride && !alps.kit && !carried && !ascend && !passageDeck && !combat.fallen && !wristLine.active;
  function key(k) {
    if (!afoot()) return false; const speed = hypot(travelX, travelZ);
    if (k === "KeyC") { if (speed > 6.4 && vy === 0 && !railway.aboard) { slide = { u: travelX / speed, v: travelZ / speed, s: min(12, speed + 3.2), at: t, next: 0 }; focusView(false); foley.play("cloth", { gain: .9, rate: .8 }); foley.step(foley.ground(), 1.4); shake(.10); } else if (prone) { prone = false; crouched = true; held = true; tapAt = -9; foley.play("cloth", { gain: .6 }); } else if (t - tapAt < .34 && vy === 0 && !railway.aboard) { prone = true; crouched = true; held = false; tapAt = -9; foley.play("cloth", { gain: .9, rate: .75 }); foley.step(foley.ground(), .9); } else { tapAt = t; if (prefs.holdCrouch) { crouched = true; held = true; } else crouched = !crouched; } return true; }
    if (k === "KeyA" || k === "KeyD" || k === "KeyS") { const fresh = t - (lastTap[k] ?? -9) < .27; lastTap[k] = t; if (fresh && t - dashAt > .75 && vy === 0 && !railway.aboard && energy > 5) { const s = k === "KeyD" ? 1 : k === "KeyA" ? -1 : 0, f = k === "KeyS" ? -1 : 0; dash = { u: s * cos(yaw) - f * sin(yaw), v: -f * cos(yaw) - s * sin(yaw), at: t, s, f }; dashAt = t; lastTap[k] = -9; crouched = prone = false; foley.play("cloth", { gain: 1, rate: 1.1 }); foley.play("whoosh", { gain: .18, rate: .8 }); foley.step(foley.ground(), 1.2); } }
    if (k === "Space" && (crouched || slide)) { const was = slide; crouched = prone = held = false; slide = null; return !was; }
    return false;
  }
  // Walking speed by stance; sliding and dodging set the motion themselves.
  const pace_ = base => prone ? min(base, keys.ShiftLeft ? 1.5 : .95) : crouched ? min(base, keys.ShiftLeft ? 3.4 : 2.3) : aiming && base > 3.2 ? 3.2 : base;
  function drive(dt) {
    if (slide) {
      const g = 1.1, fall = (ground(x - slide.u * .6, z - slide.v * .6) - ground(x + slide.u * .6, z + slide.v * .6)) / 1.2, wet = weather.wet || 0, ice = foley.ground() === "stepSnow" ? .55 : 1;
      slide.s += dt * (fall * 9.8 * g - (6.2 + slide.s * .32) * ice * (1 - .3 * wet)); const st = (+!!keys.KeyD - !!keys.KeyA) * dt * 1.1, a = Math.atan2(slide.u, slide.v) - st; slide.u = sin(a); slide.v = cos(a);
      if (t > slide.next) { slide.next = t + .07; const G = foley.ground(), tint = { stepSnow: 0xf4f8ff, stepSand: 0xdcc79a, stepStone: 0x9a948c, stepGravel: 0x8d867c }[G] || 0x6d5a3e; if (G !== "stepWood") impacts.puff(V(x - slide.u * .3, y + .06, z - slide.v * .3), V(-slide.u * .5, .8, -slide.v * .5), 2, tint, .24, .8); if (floor(t * 5) % 2) foley.step(G, .5); }
      if (slide.s < 2.6 || t - slide.at > 2.6 || !afoot() || vy > 0) { crouched = held = !!keys.KeyC; if (!prefs.holdCrouch) crouched = keys.KeyC || slide.s < 2.6; slide = null; return false; } travelX = slide.u * slide.s; travelZ = slide.v * slide.s; return true;
    }
    if (dash) { const u = (t - dash.at) / .24; if (u >= 1 || !afoot()) { dash = null; travelX *= .45; travelZ *= .45; return false; } const s = 12.5 * (1 - u * u * .75); travelX = dash.u * s; travelZ = dash.v * s; return true; }
    return false;
  }
  // ---- Things that hit the view ----
  function shake(k, d = 0, reach = 20) { trauma = min(1, trauma + k * Math.exp(-d / reach)); }
  const climb_ = { 6: [2.6, .55, .7], 7: [1.1, .4, .3], 8: [.75, .5, .25], 9: [4.6, .7, 1.1], 10: [.9, .3, .4] };
  function recoil() {
    const heavy = tool === 6 && gunAlt === 2, c = heavy ? [6.4, 1.0, 1.7] : climb_[tool]; if (!c) return; fired(); if (heavy) { shake(.22); if (vy === 0 && !crouched) { travelX += sin(yaw) * .9; travelZ += cos(yaw) * .9; } } const g = (prefs.shake / 100) * (aiming ? .72 : 1) * (1 - .32 * low) * (tool === 6 && gunAlt && gunAlt !== 2 ? 1.25 : 1), side = Math.random() < .62 ? 1 : -1; kick.vp += c[0] * g; kick.vy += c[1] * side * g * (.5 + Math.random()); kick.vr += c[2] * side * g;
    pitch = min(1.5, pitch + c[0] * .0026 * g); if (tool !== 10) { const p = arms.outlet?.("muzzle")?.p || V(x - sin(yaw) * .8, y + 1.4, z - cos(yaw) * .8); lamp.position.copy(p); lamp.color.set(tool === 7 ? 0x7fe6ff : tool === 8 ? 0xc79bff : 0xffb766); lamp.intensity = tool === 9 ? 60 : 38; if (tool === 6 || tool === 9) shake(tool === 9 ? .16 : .09); }
  }
  // Shots in a hurry spread, running shakes the aim, and a hot barrel trails smoke when it rests.
  let heat = 0, firedAt = -9, wisp = 0; function fired() { heat = min(1, heat + ({ 6: gunAlt === 2 ? .30 : gunAlt ? .24 : .20, 7: .16, 8: .10, 9: .34 }[tool] || 0)); firedAt = t; }
  const bloom_ = () => min(1, heat * .75 + .30 * min(1, hypot(travelX, travelZ) / 8) + .25 * stress + (vy ? .3 : 0)) * (1 - .4 * min(1, low));
  function barrel(dt) { heat = max(0, heat - dt * .55); if (heat > .22 && t - firedAt > .22 && t > wisp && tool >= 6 && tool !== 10 && !gesture.loading) { wisp = t + .05; const p = arms.outlet?.("muzzle")?.p; if (p) blaze.puff(p, V(rnd_(.12), .28, rnd_(.12)), { from: .02, to: .20 + .15 * heat, life: 1.0, alpha: .22 * heat + .06, rise: .32, drag: 1.4, drift: .5, tint: 0xd6d4cf }); } }
  const rnd_ = k => (Math.random() - .5) * 2 * k;
  const lamp = new T.PointLight(0xffb766, 0, 16, 1.5); scene.add(lamp);
  // A round that misses by an arm's length cracks, and nerves take a moment to settle.
  function whip(miss, side) { const k = max(0, 1 - miss / 2.6); if (k <= 0) return; foley.play("crack", { at: V(x + cos(yaw) * side * 1.2, y + 1.6, z - sin(yaw) * side * 1.2), gain: .35 + .55 * k, vary: .16 }); stress = min(1, stress + .16 + .30 * k); shake(.05 + .10 * k); kick.vr += side * .5 * k; }
  const mark = document.createElement("div"); mark.id = "hitMark"; mark.innerHTML = "<i></i><i></i><i></i><i></i>"; document.body.append(mark); let markAt = -9, markKind = "";
  function hit(o, blow, killed) { const blade = !["rifle", "revolver", "shotgun", "pellet", "splinter", "sniper", "caster", "carbine", "bow", "crossbow", "arrow", "bolt"].includes(blow?.id); markAt = t; markKind = killed ? "kill" : blow?.part === "head" ? "head" : ""; mark.className = markKind; if (blade) { freeze = killed ? .11 : .065; shake(killed ? .22 : .13); kick.vr += (gesture.age ? 1 : -1) * .5; } }
  function stop(s_, jolt_) { freeze = max(freeze, s_); shake(jolt_); kick.vp += jolt_ * 2.2; kick.vr += (Math.random() - .5) * jolt_ * 5; }
  function glint(p, power) { lamp.position.copy(p); lamp.color.set(0xffdca0); lamp.intensity = power; }
  function parry(id = "sword") { freeze = .13; shake(.30); kick.vp += .9; const p = V(x - sin(yaw) * .75, y + 1.4, z - cos(yaw) * .75); steel.clash(p, V(sin(yaw) * .3, .8, cos(yaw) * .3), 1.6, tool === 3 ? "axe" : bladeAlt ? "knife" : "sword", id); }
  // Being hit: the head snaps with the blow, the knees give, and the breath takes a moment to come back.
  function struck(dir, n, cause) { const k = min(1.7, n / 13) * prefs.shake / 100, side = dir ? dir.x * cos(yaw) - dir.z * sin(yaw) : 0, ahead = dir ? -(dir.x * sin(yaw) + dir.z * cos(yaw)) : 0; kick.vr += side * 5.2 * k; kick.vy += side * 2.4 * k; kick.vp += (ahead > 0 ? -2.2 : 1.6) * k; trauma = min(1, trauma + .30 * k); stress = min(1, stress + .30 * k); buckle = min(1, buckle + .55 * k); if (n > 14) freeze = max(freeze, .05); if (energy < 34 && t > gasp) { gasp = t + 2.6; foley.play("breath", { gain: .5, rate: .9 }); } }
  let buckle = 0, gasp = 0;
  // The instant of contact holds for a few hundredths, so a blow has weight.
  function time(dt) { if (freeze > 0) { freeze -= dt; return dt * .07; } return dt; }
  function camera(dt) {
    barrel(dt);
    const S = prefs.shake / 100, B = prefs.bob / 100, speed = hypot(forwardPace, sidePace), foot = afoot(), k9 = 1 - Math.exp(-dt * 9);
    if (held && !keys.KeyC) { held = false; if (!prone) crouched = false; } if (prone && (!foot || vy > 0)) prone = false; lie = mix(lie, prone ? 1 : 0, 1 - Math.exp(-dt * 6.5)); if (lie < .002) lie = 0; low = mix(low, slide ? 1.35 : crouched && foot ? 1 : 0, 1 - Math.exp(-dt * (slide ? 13 : 10))); if (!foot) { crouched = prone = held = false; slide = dash = null; }
    // Spring: the shoulder throws the view up, muscle brings it back a little low, then level.
    for (let n = 0, h = min(dt, .05) / 3; n < 3; n++) for (const [a, w, c] of [["p", 15, .62], ["y", 13, .7], ["r", 17, .55]]) { const v = "v" + a; kick[v] += (-w * w * kick[a] - 2 * c * w * kick[v]) * h; kick[a] += kick[v] * h; }
    let near_ = 0; for (const c of railway.trains) { const q = c.cars[0].g.position, d = hypot(q.x - x, q.z - z, q.y - y); if (d < 26 && !railway.aboard) near_ = max(near_, (1 - d / 26) * min(1, abs(c.speed) / 12) * .34); } rumble = mix(rumble, near_, k9);
    const tr = min(1, trauma * trauma + rumble * rumble) * S; trauma = max(0, trauma - dt * 1.7); stress = max(0, stress - dt * .42);
    const first = !third || aiming, run = max(0, min(1, (speed - 5.4) / 3)), aim_ = aiming && tool >= 5, steady = aim_ && keys.ShiftLeft && breath > .02; breath = steady ? max(0, breath - dt * .22) : min(1, breath + dt * .16); hold = mix(hold, steady ? 1 : 0, 1 - Math.exp(-dt * 6));
    const sway = aim_ ? (tool === 9 ? .0052 : .0030) * (1 - .45 * low) * (1 - .5 * lie) * (1 - .88 * hold) * (1 + 1.6 * stress + .9 * min(1, speed / 3) + (energy < 35 ? .8 : 0)) : 0; tilt = mix(tilt, foot && first ? -sidePace * .0052 : 0, 1 - Math.exp(-dt * 7)); run_ = mix(run_, foot && first ? run : 0, 1 - Math.exp(-dt * 6)); dip = mix(dip, slide ? 1 : 0, k9);
    cam.rotation.x += kick.p * .1 + tr * .050 * wob(31, 1) + sway * wob(1.15, 4) + run_ * B * .0075 * sin(strideClock * 2 + .6);
    cam.rotation.y += kick.y * .1 + tr * .045 * wob(27, 2) + sway * wob(.83, 7) + run_ * B * .0085 * sin(strideClock);
    cam.rotation.z += kick.r * .06 + tr * .050 * wob(23, 3) + tilt + run_ * B * .0095 * sin(strideClock) + dip * .055 + (dash ? -dash.s * .075 * sin(PI * min(1, (t - dash.at) / .24)) : 0);
    buckle *= Math.exp(-dt * 3.2); if (first) { cam.position.y -= .20 * buckle * sin(PI * min(1, buckle * 1.4)) + .020 * stress * abs(wob(9, 5)); if (dash) cam.position.y -= .16 * sin(PI * min(1, (t - dash.at) / .24)); }
    if (!aiming) { const want = run_ * 5 + dip * 9 + (dash ? 5 : 0); slack = mix(slack, want, 1 - Math.exp(-dt * 7)); } else slack = 0; if (slack > .05) { cam.fov += slack * (1 - Math.exp(-dt * 4)); cam.updateProjectionMatrix(); }
    lamp.intensity *= Math.exp(-dt * 26); const u = t - markAt; mark.style.opacity = u < .22 ? (1 - max(0, u - .08) / .14).toFixed(2) : 0; mark.style.setProperty("--gap", (7 + 6 * min(1, u * 9)).toFixed(1) + "px");
    veil.style.opacity = min(.85, stress * .75 + (steady ? .18 : 0)).toFixed(3);
  }
  const veil = document.createElement("div"); veil.id = "stressVeil"; document.body.append(veil);
  // The traveller's own body, seen from outside.
  function pose(r) {
    if (lie > .01) { // Flat on the belly, propped on the elbows; one knee drawn up at a time to crawl.
      const k = smooth(min(1, lie)), c = hypot(travelX, travelZ) > .15 ? sin(strideClock * 1.0) : 0; r.hips.y -= .82 * k; r.hips.z -= .35 * k; r.turn("hips", 1.50 * k, 0, 0); r.turn("spine", -.16 * k, 0, .05 * c * k); r.turn("chest", -.34 * k, 0, .06 * c * k); r.turn("neck", -.42 * k, 0, 0); r.turn("head", -.40 * k, 0, 0); for (const [s, g] of [["L", 1], ["R", -1]]) { const u = max(0, c * g); r.turn("thigh" + s, (-.05 - .35 * u) * k, 0, g * (.16 + .55 * u) * k); r.turn("shin" + s, (.10 + 1.0 * u) * k, 0, 0); r.turn("foot" + s, .75 * k, 0, 0); } return; }
    if (low > .01) { const k = min(1, low), s = max(0, low - 1) / .35; r.hips.y -= .40 * k + .22 * s; r.turn("spine", .34 * k - .75 * s, 0, 0); r.turn("chest", .16 * k, 0, 0); r.turn("neck", -.32 * k + .3 * s, 0, 0); r.turn("thighL", -1.15 * k - .25 * s, 0, .10 * k); r.turn("shinL", 1.75 * k - 1.35 * s, 0, 0); r.turn("footL", -.35 * k, 0, 0); r.turn("thighR", -.62 * k - .75 * s, 0, -.12 * k); r.turn("shinR", 1.55 * k + .35 * s, 0, 0); r.turn("footR", -.25 * k, 0, 0); if (s) { r.turn("armR", .5 * s, 0, -.6 * s); r.turn("armL", -.5 * s, 0, .4 * s); } }
    if (dash) { const u = sin(PI * min(1, (t - dash.at) / .24)); r.hips.y -= .20 * u; r.turn("hips", dash.f * -.30 * u, 0, dash.s * .34 * u); r.turn("thighL", -.5 * u, 0, .25 * u * (dash.s < 0 ? 1.6 : .6)); r.turn("thighR", -.5 * u, 0, -.25 * u * (dash.s > 0 ? 1.6 : .6)); r.turn("shinL", .8 * u, 0, 0); r.turn("shinR", .8 * u, 0, 0); }
  }
  return { get bloom() { return bloom_(); }, struck, stop, glint, key, pace: pace_, drive, shake, recoil, whip, hit, parry, time, camera, pose, get low() { return low; }, get drop() { return .58 * min(1, low) + .75 * max(0, low - 1) + .68 * lie; }, get prone() { return prone; }, get lie() { return lie; }, get dodging() { return !!dash || t - dashAt < .28; }, get sliding() { return !!slide; }, get crouched() { return crouched; }, get stress() { return stress; }, reset() { crouched = prone = held = false; lie = 0; slide = dash = null; trauma = stress = freeze = 0; } };
})();
