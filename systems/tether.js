// The wrist line: a barbed dart on braided steel, with a winch at the cuff.
// What it meets decides what happens. Stone, timber and turf hold and pull you.
// Sand and snow plough and let go. Cloth and gas cells tear. Glass breaks.
// Loose things skid to you. A living thing is hooked, bleeds and fights the line.
const wristLine = (() => {
  const V = (...a) => new Vec(...a), hand = V(), delta = V(), axis = V(0, 1, 0), point = V(), tip = V(), dir = V(), side = V(), lift = V(), tmp = V(), REACH = 54;
  let mode = null, age = 0, duration = 0, hanging = false, hit = null, host = null, local = V(), held = null, load = 0, twang = 0, twangAt = 0, nextReel = 0, nextCry = 0, slackFrom = 0, bitten = false, wound_ = 0, slip = 0, trail = null, was = 0;
  const pulling = () => mode === "anchor";
  // ---- The line itself ----
  const N = 44, S = 7, NODES = 24; let wire = null, dart = null, barbs = []; const nodes = Array.from({ length: NODES }, () => ({ p: V(), q: V() }));
  function build() {
    if (wire) return; const g = new T.BufferGeometry(), pos = new Float32Array(N * S * 3), nor = new Float32Array(N * S * 3), uv = new Float32Array(N * S * 2), idx = [];
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < S - 1; j++) { const a = i * S + j, b = a + S; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("normal", new T.BufferAttribute(nor, 3)); g.setAttribute("uv", new T.BufferAttribute(uv, 2)); g.setIndex(idx);
    // Six strands laid round a core, drawn once and repeated along the line.
    const c = document.createElement("canvas"); c.width = c.height = 128; const k = c.getContext("2d"), d = k.createImageData(128, 128), bump = k.createImageData(128, 128); for (let v = 0; v < 128; v++) for (let u = 0; u < 128; u++) { const s = ((u + v) / 128 * 6) % 1, f = ((u * 4 + v * -3) / 128 * 6 + 40) % 1, h = sin(PI * s) ** .6 * (.78 + .22 * sin(PI * f)), i = (v * 128 + u) * 4, grime = .88 + .12 * hash(u * .7 + 3, v * 1.3 + 9); for (let n = 0; n < 3; n++) { d.data[i + n] = 255 * (.20 + .72 * h) * grime * [1, 1.01, 1.04][n]; bump.data[i + n] = 255 * h; } d.data[i + 3] = bump.data[i + 3] = 255; }
    k.putImageData(d, 0, 0); const map = new T.CanvasTexture(c), c2 = document.createElement("canvas"); c2.width = c2.height = 128; c2.getContext("2d").putImageData(bump, 0, 0); const bm = new T.CanvasTexture(c2); for (const m of [map, bm]) { m.wrapS = m.wrapT = T.RepeatWrapping; m.anisotropy = 8; } map.colorSpace = T.SRGBColorSpace;
    wire = new T.Mesh(g, new T.MeshStandardMaterial({ map, bumpMap: bm, bumpScale: 1.2, metalness: .55, roughness: .38, color: 0xdfe4e8 })); wire.frustumCulled = false; wire.castShadow = true; wire.raycast = () => {};
    const steel = new T.MeshStandardMaterial({ color: 0x9aa1a8, metalness: .9, roughness: .3 }), dark = new T.MeshStandardMaterial({ color: 0x34363a, metalness: .85, roughness: .45 }), brass = new T.MeshStandardMaterial({ color: 0xb08a48, metalness: .9, roughness: .35 }); dart = new T.Group(); const add = (geo, m, p = dart) => { const q = new T.Mesh(geo, m); q.castShadow = true; q.raycast = () => {}; p.add(q); return q; };
    add(new T.LatheGeometry([[0, .125], [.004, .108], [.0085, .078], [.0095, .064], [.0068, .058], [.0068, -.03], [.0092, -.034], [.0092, -.052], [.005, -.060], [0, -.060]].map(p => new T.Vector2(...p)).reverse(), 14), steel); add(new T.CylinderGeometry(.0112, .0112, .014, 14).translate(0, .035, 0), brass); add(new T.TorusGeometry(.0085, .0024, 6, 14).translate(0, -.068, 0), dark);
    barbs = [0, 1, 2].map(i => { const h = new T.Group(), q = new T.Group(); q.position.set(.009, .038, 0); const s = new T.Shape(); s.moveTo(0, .004); s.quadraticCurveTo(.030, .000, .046, -.030); s.lineTo(.050, -.052); s.lineTo(.038, -.032); s.quadraticCurveTo(.024, -.010, 0, -.006); add(new T.ExtrudeGeometry(s, { depth: .0032, bevelEnabled: true, bevelSize: .0008, bevelThickness: .0008, bevelSegments: 1 }).translate(0, 0, -.0016), dark, q); h.rotation.y = i * tau / 3; h.add(q); dart.add(h); return q; });
    scene.add(wire, dart); wire.visible = dart.visible = false;
  }
  function cuffPoint(out) { if (hero.visible) { const r = figures.loaded && figures.traveller.rig; if (r) return r.root.localToWorld(out.copy(r.at(figures.ix.handL, tmp))); limbs[1].children[0].localToWorld(out.set(0, -.3, 0)); return out; } cam.updateWorldMatrix(true, false); return cam.localToWorld(out.set(-.150, -.150, -.44)); }
  // Tube along a curve. The line never thins below a pixel, so it stays a line far off.
  const at = V(), next = V(), tan = V();
  function lay(curve, len) { const p = wire.geometry.attributes.position, n = wire.geometry.attributes.normal, u = wire.geometry.attributes.uv; const eye = cam.getWorldPosition(tmp).clone(); curve(0, at); for (let i = 0; i < N; i++) { const s = i / (N - 1); curve(min(1, s + 1 / (N - 1)), next); if (i < N - 1) tan.copy(next).sub(at).normalize(); side.set(-tan.z, 0, tan.x); if (side.lengthSq() < 1e-5) side.set(1, 0, 0); side.normalize(); lift.crossVectors(tan, side); const r = max(.0052, at.distanceTo(eye) * .00115); for (let j = 0; j < S; j++) { const a = j / (S - 1) * tau, c = cos(a), d = sin(a), k = i * S + j; n.setXYZ(k, side.x * c + lift.x * d, side.y * c + lift.y * d, side.z * c + lift.z * d); p.setXYZ(k, at.x + n.getX(k) * r, at.y + n.getY(k) * r, at.z + n.getZ(k) * r); u.setXY(k, j / (S - 1), s * len / .055); } at.copy(next); } p.needsUpdate = n.needsUpdate = u.needsUpdate = true; }
  const chord = (a, b, bend) => (s, out) => { out.copy(a).lerp(b, s); bend?.(s, out); return out; };
  // ---- Loosing it ----
  const blocked = () => !active || pulling() || wyrm.riding || realm !== "home" || inside || ascend || sailing || helm.active || mounted || carried || heldProp || swim || design || !atlas.hidden || !satchel.hidden;
  function hook() {
    if (blocked()) return; if (mode && mode !== "slack") return; build(); cam.updateWorldMatrix(true, false); const from = cam.getWorldPosition(V()); dir.set(0, 0, -1).transformDirection(cam.matrixWorld); const near = max(.25, third ? from.distanceTo(V(x, y + 1.4, z)) - .2 : .25); let after = near; hit = null; trail = [];
    // Leaves and netting part; the dart goes on to whatever is behind them.
    for (let i = 0; i < 4; i++) { const h = impacts.trace(from, dir, REACH, { after }); if (!h) break; if (h.kind === "leaf") { trail.push(h); after = h.dist + .7; continue; } hit = h; break; }
    const wall = new T.Ray(from, dir).intersectBox(yardWall, V()); if (wall && wall.distanceTo(from) < (hit?.dist ?? REACH) && wall.distanceTo(from) > near) hit = { point: wall, dist: wall.distanceTo(from), normal: V(0, 0, 1), kind: "stone", tint: 0x9a938a };
    const doll = corpse(from, dir, hit?.dist ?? REACH); if (doll) hit = doll; if (!hit && trail.length) { hit = { ...trail.pop(), branch: true }; }
    if (hit?.point.y < -.1 && hit.kind !== "water" && !hit.actor) hit = { ...hit, kind: "water" };
    cuffPoint(hand); if (hit && hit.point.distanceTo(hand.set(x, y + 1, z)) < (hit.actor || hit.prop || hit.doll ? .8 : 2.35)) return say("Too close for the line");
    if (hit) point.copy(hit.point); else point.copy(from).addScaledVector(dir, REACH); const d = point.distanceTo(hand.set(x, y + 1, z)); duration = min(.30, .05 + d / 210); age = 0; bitten = hanging = false; held = host = null; load = slip = 0; wound_ = 0; foley.play("wireFire", { gain: .9 }); foley.play("wirePay", { gain: .5, delay: .01 });
    if (hit && grips(hit)) { rise(); mode = "anchor"; anchorTo(hit); resetGesture(); focusView(false); return; }
    mode = "flight"; if (!hit) say("Nothing in reach");
  }
  const solid = o => o && o !== scene && !(o.isMesh && [...chunks.values()].some(c => c.land === o)) && !plants.some(p => p.m === o);
  const grips = h => !h.actor && !h.doll && !h.prop && !h.balloon && !h.airship && !loose(h) && (h.branch || ["stone", "wood", "metal", "earth", "sand", "snow", "scale"].includes(h.kind));
  const loose = h => h.object && (dynamics.bodies.get(h.object) || h.object.parent && dynamics.bodies.get(h.object.parent)) || null;
  function anchorTo(h) { host = solid(h.object) ? h.object : null; if (host) { host.updateWorldMatrix(true, false); host.worldToLocal(local.copy(h.point)); } }
  function rise() { if (falling) return; if (glide) freeDrop(airspeed * cos(pitch), vertical); else { freeDrop(0, max(vy, 5.6)); driftX = travelX; driftZ = travelZ; } }
  function corpse(o, d, far) { if (!figures.loaded) return null; let best = null; for (const [body, D] of ragdoll.dolls) D.p.forEach((q, i) => { const k = tmp.copy(q).sub(o).dot(d); if (k < .5 || k > far) return; if (tmp.copy(o).addScaledVector(d, k).distanceTo(q) < .24 && (!best || k < best.dist)) best = { dist: k, point: q.clone(), doll: D, joint: i, body, normal: d.clone().negate(), kind: "flesh", tint: 0x6d1210 }; }); return best; }
  // ---- What the dart does when it lands ----
  const spec_ = { id: "barb", dmg: 1, push: 1.4, hole: .012, speed: 1 };
  function strike() {
    if (bitten) return; bitten = true; for (const l of trail || []) impacts.respond(l, { id: "knife", push: 1 }, dir); if (!hit) return drop();
    const p = hit.point, k = hit.kind;
    if (hit.doll) { impacts.respond(hit, spec_, dir); hit.doll.asleep = false; hit.doll.rest = 0; mode = "doll"; bite(.5); return; }
    if (hit.actor) { const o = hit.actor; impacts.respond(hit, spec_, dir); impacts.wounds(hit, spec_, dir); if (o.body === wyrm.model || k === "scale") { say("The barbs skate off its scales"); return drop(); } if (o.body.userData.sea && (o.name === "Blue whale")) { say("Far too heavy to turn"); return drop(); } held = o; o.body.updateWorldMatrix(true, false); o.body.worldToLocal(local.copy(p)); mode = "drag"; bite(.8); cry(o, 1); return; }
    if (hit.balloon || hit.airship) return tear();
    const cloth = hit.object?.material?.userData?.cloth || ["cloth", "leather"].includes(k); if (cloth && mode !== "anchor") return tear();
    if (k === "glass") { impacts.respond(hit, { ...spec_, hole: .05 }, dir); foley.play("glass", { at: p, gain: 1 }); say("The pane gives way"); return drop(); }
    if (k === "water") { impacts.splash(p, .5); return drop(); }
    const b = loose(hit); if (hit.prop || b) { impacts.respond(hit, spec_, dir); held = hit.prop || b.m || hit.object; mode = "body"; if (hit.prop && yard.props.includes(hit.prop)) hit.prop.userData.pulled = t + .29; bite(.6); return; }
    if (mode === "anchor") { impacts.respond(hit, { ...spec_, id: k === "stone" ? "pick" : "barb" }, dir); bite(1); if (k === "leaf") foley.play("leaves", { at: p, gain: .8 }); return; } drop();
  }
  function bite(k) { twang = .05 + .10 * k; twangAt = age; foley.play("wireBite", { at: point, gain: .5 + .5 * k }); foley.play("wireTaut", { gain: .35 + .3 * k, delay: .03 }); }
  // Silk cannot carry the load: the barbs open a slit and come away.
  function tear() { const h = hit, q = h.point.clone(), w = { id: "barb", hole: .035, push: 2 }; foley.play("clothRip", { at: q, gain: 1 }); if (h.balloon) { impacts.hitBalloon(h.balloon, h, w); for (let i = 1; i < 5; i++) impacts.puncture(h.balloon.cloth, V(q.x, q.y - i * .16, q.z).addScaledVector(dir, .02 * i), .10 + .02 * i); say("The barbs rip through the silk"); } else if (h.airship) { impacts.hitAirship(h.airship, h, w); for (let i = 1; i < 5; i++) impacts.puncture(h.airship.skin, V(q.x, q.y - i * .2, q.z), .12); } else { impacts.respond(h, { id: "knife", push: 2, hole: .04 }, dir); if (h.object?.material?.userData?.cloth) for (let i = 1; i < 5; i++) impacts.puncture(h.object, V(q.x, q.y - i * .13, q.z), .09); say("The cloth tears"); } drop(); }
  function drop() { mode = "slack"; slackFrom = age; load = 0; held = host = null; tip.copy(point); cuffPoint(hand); const L = hand.distanceTo(tip); nodes.forEach((n, i) => { n.p.copy(hand).lerp(tip, i / (NODES - 1)); n.q.copy(n.p); n.q.y += .01 * sin(PI * i / (NODES - 1)); }); nodes.len = L; foley.play("wireWhip", { gain: .55 }); }
  function let_() { const o = held; if (mode === "drag" && o && !o.down) { o.hooked = 0; o.escape = Math.atan2(o.x - x, o.z - z); if (o.name === "Horse") { o.startled = t + 3; o.boltAt = t; } else if (!["Wayfarer", "Tiger", "Wolf", "Bear", "Snow tiger"].includes(o.name)) o.flee = t + 5; else o.hostile = t + 12; if (!["Wayfarer"].includes(o.name)) { o.bleeding = min(1, (o.bleeding || 0) + .4); } impacts.bleed(o.body.position.clone().setY(o.y + .8), V(), .5); foley.play("flesh", { at: o.body.position, gain: .8 }); } }
  function release() {
    if (!mode || mode === "slack") { hanging = false; return; } if (mode === "flight" && !bitten) { point.copy(tip); hanging = false; return drop(); } let_(); const show_ = active && realm === "home" && wire?.visible; hanging = false; if (show_) drop(); else { mode = null; held = host = null; if (wire) wire.visible = dart.visible = false; }
  }
  // ---- Being pulled ----
  function latch() { if (!pulling()) return; if (!hanging) { foley.play("wireTaut", { gain: .5, rate: .8 }); twang = .06; twangAt = age; } hanging = true; vy = driftX = driftZ = 0; }
  function pull(dt) {
    if (!pulling()) return; age += dt; if (host) { if (!host.parent) return release(); host.updateWorldMatrix(true, false); const last = tmp.copy(point); host.localToWorld(point.copy(local)); if (hanging) { x += point.x - last.x; y += point.y - last.y; z += point.z - last.z; } }
    if (hanging) return;
    if (age < duration) { if (y > ground(x, z) + .1) { vy -= dt * 12; y += dt * vy; x += dt * driftX; z += dt * driftZ; } return; }
    strike(); if (!pulling()) return;
    delta.copy(point).sub(hand.set(x, y + .72, z)); const distance = delta.length(); if (distance < 1.38) return latch(); if (distance > 72) return release();
    // Loose ground ploughs under the load before it lets go.
    if (["sand", "snow"].includes(hit.kind) && distance > 9 && y < point.y + 2) { slip += dt; const k = dt * (2 + slip * 5); point.x -= delta.x / distance * k; point.z -= delta.z / distance * k; point.y = ground(point.x, point.z) + .02; if (Math.random() < dt * 34) impacts.puff(point.clone(), V(0, 1, 0), 2, hit.kind === "snow" ? 0xffffff : 0xe2cf9f, .3, 1.2); if (slip > 1.15) { impacts.puff(point.clone(), V(0, 1, 0), 9, hit.kind === "snow" ? 0xffffff : 0xe2cf9f, .6, 1.8); foley.play("earth", { at: point, gain: 1 }); say(hit.kind === "snow" ? "The snow lets go" : "The sand lets go"); return release(); } }
    reel(min(1, distance / 30)); const gain = 1 - Math.exp(-dt * 8), strafe = (+!!keys.KeyD - !!keys.KeyA) * 6; delta.multiplyScalar(min(32, 5 * distance) / distance); driftX = mix(driftX, delta.x + strafe * cos(yaw), gain); driftZ = mix(driftZ, delta.z - strafe * sin(yaw), gain); vy = mix(vy, delta.y + min(6, distance * .3), gain); x += dt * driftX; z += dt * driftZ; y += dt * vy;
    if (y <= ground(x, z) + .03) { y = ground(x, z) + .05; if (distance < 2.6) latch(); }
  }
  function reel(k) { if (t < nextReel) return; nextReel = t + .30; foley.play("wireReel", { gain: .22 + .25 * k, rate: .9 + .25 * k }); }
  // ---- Hauling a living thing in ----
  const might = { Horse: 3.1, Stag: 4.3, "Dune oryx": 4.0, "Alpine ibex": 4.6, Wolf: 5.0, Tiger: 3.6, "Snow tiger": 3.6, Bear: 1.9, Wayfarer: 4.4, "Pack camel": 2.4, "Frost seal": 3.6 }, winged = o => o.name === "Gull" || raptors.includes(o.name) || o.name === "Butterfly" || o.name === "Reef fish" || pelagic.includes(o.name) && o.name !== "Blue whale";
  function cry(o, k = .8) { nextCry = t + .9 + Math.random() * .9; if (o.down) return; const n = o.name, voice = n === "Horse" ? "neigh" : ["Wolf", "Tiger", "Snow tiger", "Bear"].includes(n) ? "growl" : n === "Wayfarer" ? Math.random() < .6 ? "grunt" : "scream" : winged(o) ? null : "bleat"; if (voice) foley.play(voice, { at: o.body.position, gain: .75 * k, rate: (n === "Wayfarer" && o.body.userData.feminine ? 1.25 : 1.05) + Math.random() * .2 }); if (n === "Horse" || n === "Stag") foley.play("breath", { at: o.body.position, gain: .6 }); }
  const free = (o, u, v) => ground(u, v) > -.3 && abs(ground(u, v) - o.y) < 1.5 && !obstructed(u, v, o.y + .6);
  function drag(dt) {
    const o = held; if (!o || o.gone || !o.body) return drop(); const dx = x - o.x, dz = z - o.z, d = hypot(dx, dz) || 1e-3, a = Math.atan2(dx, dz); if (d > 75) return drop();
    if (winged(o)) { // light enough to come in on the line
      if (!o.down) wound(o, 99); const p = o.body.position, k = min(1, dt * 16 / max(.5, p.distanceTo(hand))); p.lerp(tmp.set(x - sin(yaw) * .9, max(ground(x, z) + .1, y + .5), z - cos(yaw) * .9), k); const r = remains.get(o.id); if (r) { r.x = p.x; r.y = p.y; r.z = p.z; r.at = t; } o.x = p.x; o.z = p.z; o.y = p.y; o.body.rotation.z += dt * 9 * (d > 2); reel(.5); if (d < 1.6) { say("E · Take " + o.name.toLowerCase()); return release(); } return; }
    const C = figures.loaded && ragdoll.carcasses.get(o), D = o.body.userData.limp; if (D) { hit = { ...hit, doll: D, joint: 1, body: o.body }; held = null; mode = "doll"; return; }
    // It braces, gives, and braces again; a wounded leg gives sooner.
    const heave = .5 + .5 * sin(t * 5.1 + o.phase) * sin(t * 1.9 + 2), v = d > 2.5 ? (might[o.name] || 3) * (o.down ? .7 : .35 + 1.0 * heave) * min(1, load * 2) : 0; load = min(1, load + dt * 1.6); const u = o.x + dx / d * v * dt, w = o.z + dz / d * v * dt;
    if (o.down) { if (C) { C.x += dx / d * v * dt; C.z += dz / d * v * dt; const r = remains.get(o.id); if (r) { r.x = C.x; r.z = C.z; } } } else {
      o.hooked = t + .15; o.flee = 0; o.hostile = 0; o.startled = 0; o.haul = v; if (free(o, u, w)) { o.x = u; o.z = w; o.y = o.home?.hall && inHall(o.home, u, w) ? o.y : ground(u, w); } if (o.name !== "Wayfarer") { const b = o.body.rotation, want = a + .55 * sin(t * 3.7 + o.phase) * (d > 3 ? 1 : .5), e = Math.atan2(sin(want - b.y), cos(want - b.y)); b.y += e * (1 - Math.exp(-dt * 4)); } else if (figures.loaded && t > (o.yank || 0)) { o.yank = t + .5; combat.struck(o, { part: hit.part || "body", dir: V(dx / d, 0, dz / d), push: 1.2, point: tip.clone() }, 1); }
      if (o.name !== "Wayfarer") { o.sore ??= local.z > 0 ? (local.x > 0 ? 1 : 2) : local.x > 0 ? 3 : 4; o.limp = max(o.limp || 0, .55); o.jolt = t - .10 - .22 * (1 - heave); } o.bleeding = max(o.bleeding || 0, .7); wound_ += dt * (v > .3 ? 1 : .3); if (wound_ > 2.6) { wound_ = 0; wound(o, 1); o.flee = 0; }
      if (t > nextCry) cry(o); if (v > 1 && Math.random() < dt * 9) impacts.puff(V(o.x, o.y + .06, o.z), V(-dx / d * .4, .6, -dz / d * .4), 1, 0xa89a80, .3, .7); }
    if (prefs.blood && Math.random() < dt * (v > .5 ? 9 : 3)) impacts.chip(tip.clone(), V(dx / d * .3, -.2, dz / d * .3), 2, 0x5c0d0c, { size: .008, speed: .7, bounce: 0, life: 1.2 }); if (v > .3) reel(.8); twang = max(twang, .02 + .04 * (1 - heave)); twangAt = age;
  }
  function haulDoll(dt) { const D = hit.doll; if (!D || !ragdoll.dolls.has(D.body)) return drop(); D.asleep = false; D.rest = 0; const q = D.p[hit.joint], d = hypot(x - q.x, z - q.z); if (d > 1.5) { load = min(1, load + dt * 2); tmp.set(x - q.x, y + .9 - q.y, z - q.z).normalize(); const v = D.v[hit.joint], k = 1 - Math.exp(-dt * 9); v.x = mix(v.x, tmp.x * 4.6, k); v.z = mix(v.z, tmp.z * 4.6, k); v.y = max(v.y, tmp.y * 1.4); for (const n of [0, 1]) if (n !== hit.joint) { D.v[n].x = mix(D.v[n].x, tmp.x * 3.4, k * .6); D.v[n].z = mix(D.v[n].z, tmp.z * 3.4, k * .6); } reel(.7); if (prefs.blood && Math.random() < dt * 3) impacts.bleed(q.clone(), V(), .1); } tip.copy(q); }
  function haulBody(dt) { const m = held; if (!m?.parent) return drop(); const o = dynamics.bodies.get(m); const p = m.getWorldPosition(tip), d = p.distanceTo(hand); if (m.userData.pulled !== undefined && yard.props.includes(m)) { if (d < 3 || age > 6) return drop(); m.userData.pulled = t + .12; reel(.5); return; } if (!o) return drop(); if (d < 1.9) { say("It skids to your feet"); return drop(); } o.body.wakeUp(); const v = o.body.linvel(), k = min(1, 60 / o.mass); tmp.copy(hand).sub(p).normalize(); const want = 7.5 * min(1, d / 5); for (const [i, c] of [["x", tmp.x], ["y", tmp.y * .7 + .10], ["z", tmp.z]]) v[i] = mix(v[i], c * want, (1 - Math.exp(-dt * 9)) * (.35 + .65 * k)); o.body.setLinvel(v, true); reel(.7); twang = max(twang, .015); twangAt = age; }
  // ---- Every frame ----
  function show() {
    const dt = max(0, min(.05, t - (was || t))); was = t; if (!mode) return; if (pulling() && !falling) release(); if (!mode) return; build(); cuffPoint(hand); if (finish.architecture?.envMap && wire.material.envMap !== finish.architecture.envMap) for (const m of new Set([wire.material, ...dart.children.map(c => c.material).filter(Boolean), ...barbs.map(b => b.children[0].material)])) { m.envMap = finish.architecture.envMap; m.envMapIntensity = 1.1; m.needsUpdate = true; } if (!pulling()) age += dt; wire.visible = dart.visible = true;
    if (mode === "flight") { if (age >= duration) strike(); }
    if (mode === "drag") { drag(dt); if (mode === "drag") { held.body.updateWorldMatrix(true, false); tip.copy(local).applyMatrix4(held.body.matrixWorld); } } else if (mode === "doll") haulDoll(dt); else if (mode === "body") haulBody(dt);
    const go = duration ? min(1, age / duration) : 1; let L, open = bitten ? 1 : 0;
    if (mode === "anchor" || mode === "flight") tip.copy(hand).lerp(point, go);
    if (mode === "slack") { // the dart falls, the winch takes up the loose line and it snakes home
      nodes.len = max(0, nodes.len - dt * (14 + 46 * min(1, (age - slackFrom) * 1.6))); const seg = nodes.len / (NODES - 1); if (nodes.len < .35) { mode = null; wire.visible = dart.visible = false; foley.play("wireBite", { gain: .3, rate: 1.5 }); return; } const steps = max(1, Math.ceil(dt / .012)), h = dt / steps; for (let s = 0; s < steps && h; s++) { for (const n of nodes) { tmp.copy(n.p).sub(n.q).multiplyScalar(.985); n.q.copy(n.p); n.p.add(tmp); n.p.y -= 9.81 * h * h; } for (let k = 0; k < 14; k++) { nodes[0].p.copy(hand); for (let i = 0; i < NODES - 1; i++) { const a = nodes[i].p, b = nodes[i + 1].p; tmp.copy(b).sub(a); const l = tmp.length() || 1e-5; if (l > seg) { tmp.multiplyScalar((l - seg) / l * (i ? .5 : 1)); if (i) a.add(tmp); b.sub(tmp); } } } for (const n of nodes) { const g = ground(n.p.x, n.p.z) + .015; if (n.p.y < g) { n.p.y = g; n.q.x = mix(n.q.x, n.p.x, .25); n.q.z = mix(n.q.z, n.p.z, .25); } } }
      lay((s, out) => { const f = s * (NODES - 1), i = min(NODES - 2, floor(f)); return out.copy(nodes[i].p).lerp(nodes[i + 1].p, f - i); }, nodes.len); tip.copy(nodes[NODES - 1].p); delta.copy(tip).sub(nodes[NODES - 3].p); open = 1; reel(.4);
    } else {
      L = hand.distanceTo(tip); delta.copy(tip).sub(hand); const flying = go < 1 ? 1 - go * .7 : 0, u = age - twangAt, vib = twang * Math.exp(-u * 3.4) * min(1, L / 8), sag = hanging ? .012 * L : (mode === "drag" || mode === "body" || mode === "doll") ? .010 * L : .004 * L, f0 = min(26, 190 / max(6, L)) * tau; const s1 = V(-delta.z, 0, delta.x).normalize(), s2 = V().crossVectors(delta, s1).normalize();
      lay(chord(hand, tip, (s, out) => { const e = sin(PI * s); out.y -= sag * e; if (flying) { const w = flying * min(.30, .02 * L) * e, b = s * L * 1.1 - age * 60; out.addScaledVector(s1, w * cos(b)).addScaledVector(s2, w * sin(b)); } if (vib > .0008) out.addScaledVector(s2, vib * (e * cos(f0 * u) + .5 * sin(2 * PI * s) * cos(2.02 * f0 * u) + .25 * sin(3 * PI * s) * cos(3.05 * f0 * u))); }), L);
    }
    const far = cam.getWorldPosition(tmp).distanceTo(tip); dart.position.copy(tip); if (delta.lengthSq() > 1e-6) dart.quaternion.setFromUnitVectors(axis, delta.normalize()); dart.scale.setScalar(max(1.25, min(4, far * .10))); const sink = mode === "anchor" && bitten || mode === "drag" || mode === "doll" ? .03 : 0; dart.position.addScaledVector(delta, sink); for (const b of barbs) b.rotation.z = mix(b.rotation.z, open ? .55 : -1.05, 1 - Math.exp(-dt * 30));
    if (third && pulling()) { const hang = hanging ? 1 : 0; hero.rotation.x = mix(hero.rotation.x, -.16 + .046 * sin(t * 3), hang); hero.position.y -= hang * .91 * fallBlend; hero.rotation.z += .13 * sin(age * 7) * (hanging ? .28 : 1); for (const i of [0, 2]) { limbs[i].rotation.x += hang * (i ? .54 : .17); limbs[i].children[0].rotation.x -= hang * .35; } }
  }
  // Where the left arm should point, in either view.
  function aim() { return mode && mode !== "slack" ? tip : null; }
  return { hook, release, pull, show, latch, aim, get mode() { return mode; }, get held() { return held; }, get point() { return point; }, get out() { return !!mode; }, get hanging() { return hanging; }, get active() { return pulling(); } };
})();
