// Close view of the hands and equipped weapon. Drawn after the world so the
// near plane and temporal history never clip or smear the fingers and sights.
const arms = (() => {
  const stage = new T.Scene(), eye = new T.PerspectiveCamera(62, 1, .015, 8), V = armory.V, Q = T.Quaternion;
  const key = new T.DirectionalLight(0xffe6c6, 2.2), sky_ = new T.HemisphereLight(0xfffaff, 0x8f8272, 1.5), spark = new T.PointLight(0xffb45e, 0, 3);
  key.position.set(-2, 4, 1); stage.add(key, sky_, spark);
  const models = new Map(), worn = new Map(); let rig, flash, last = null, lastId = null, drawn = 0, sight = 0, lagX = 0, lagY = 0, yawWas = 0, pitchWas = 0, roll = 0, shown = 0, age0 = 9, shotSeed = 0, breathing = 0, stowed = 0, bombShown = null;
  const euler = (x, y, z) => new Q().setFromEuler(new T.Euler(x, y, z, "YXZ")), { ramp, hump } = armory;
  // Only the sleeves, bracers and hands are needed, not the torso behind the lens.
  function limbsOnly(g, bare = false) {
    const keep = new Set(); for (const s of ["L", "R"]) for (const n of ["arm", "fore", "twist", "hand"]) keep.add(figures.ix[n + s]); for (const n in figures.ix) if (/^f\d\d[LR]$/.test(n)) keep.add(figures.ix[n]);
    const bone = g.attributes.skinIndex, w = g.attributes.skinWeight, order = g.index.array, out = [], near_ = new Set([...keep].filter(k => !["armL", "armR", "foreL", "foreR"].some(n => figures.ix[n] === k))), ok = i => { let s = 0, q = 0; for (let k = 0; k < 4; k++) { const b = bone.array[i * 4 + k], v = w.array[i * 4 + k]; if (keep.has(b)) s += v; if (near_.has(b)) q += v; } return s > 200 && (!bare || q > 0); };
    for (let i = 0; i < order.length; i += 3) if (ok(order[i]) && ok(order[i + 1]) && ok(order[i + 2])) out.push(order[i], order[i + 1], order[i + 2]);
    const c = g.clone(); c.setIndex(out); return c;
  }
  function prepare() {
    const c = figures.cast.ranger; rig = new figures.Rig(c, [[limbsOnly(c.cloth), figures.cloth], [limbsOnly(c.skin, true), c.skinMat]]); stage.add(rig.root);
    rig.free = true; rig.meshes.forEach(m => m.frustumCulled = false); const s = c.scale, e = c.rest[figures.ix.eyeL]; rig.root.scale.setScalar(s); rig.root.position.set(0, -e.y * s - .04, e.z * s - .06);
    const cv = document.createElement("canvas"); cv.width = cv.height = 128; const g = cv.getContext("2d"); g.translate(64, 64); g.globalCompositeOperation = "lighter";
    for (let i = 0; i < 11; i++) { const L = 26 + 36 * hash(i, 3), a = i / 11 * tau + hash(i, 9), r = g.createLinearGradient(0, 0, L, 0); r.addColorStop(0, "rgba(255,240,200,.9)"); r.addColorStop(.4, "rgba(255,170,70,.5)"); r.addColorStop(1, "rgba(255,90,20,0)"); g.save(); g.rotate(a); g.fillStyle = r; g.beginPath(); g.moveTo(0, -5); g.quadraticCurveTo(L * .5, -4, L, 0); g.quadraticCurveTo(L * .5, 4, 0, 5); g.fill(); g.restore(); }
    const r = g.createRadialGradient(0, 0, 0, 0, 0, 30); r.addColorStop(0, "rgba(255,255,245,1)"); r.addColorStop(.4, "rgba(255,205,120,.8)"); r.addColorStop(1, "rgba(255,120,30,0)"); g.fillStyle = r; g.fillRect(-64, -64, 128, 128);
    flash = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(cv), blending: T.AdditiveBlending, transparent: true, depthWrite: false })); flash.visible = false; stage.add(flash);
  }
  const hidden = () => !active || drone.watching || inside && !inside.mine && !inside.cave && !inside.crypt || hero.visible && !aiming || heldProp || carried || swim || climb || glide || helm.active || sailing || alps.ride || alps.kit || ascend || passageDeck?.c.manual || balloonRide?.manual || civic.sitting;
  // Eye space: x right, y up, -z ahead. [time, grip, blade, edge]
  const cuts = {
    sword: [[0, [.215, -.175, -.47], [-.16, .90, -.40], [-.45, -.12, -.9]], [.17, [.33, -.05, -.34], [.52, .80, .22], [-.3, .3, -1]], [.33, [.12, -.09, -.56], [-.10, .62, -.78], [-.92, -.30, -.2]], [.48, [-.18, -.25, -.55], [-.80, .06, -.60], [-.65, -.72, .2]], [.68, [-.20, -.36, -.42], [-.92, -.28, -.20], [-.3, -.9, .3]], [1, [.215, -.175, -.47], [-.16, .90, -.40], [-.45, -.12, -.9]]],
    back: [[0, [.10, -.19, -.48], [-.45, .80, -.36], [.4, -.2, -.9]], [.18, [-.22, -.07, -.38], [-.86, .42, .10], [.2, .2, -1]], [.36, [.02, -.10, -.58], [.02, .46, -.89], [.95, -.20, -.1]], [.52, [.30, -.14, -.50], [.84, .30, -.42], [.5, -.4, -.7]], [.70, [.32, -.26, -.40], [.80, .15, -.30], [.2, -.8, -.4]], [1, [.215, -.175, -.47], [-.16, .90, -.40], [-.45, -.12, -.9]]],
    thrust: [[0, [.20, -.18, -.44], [-.12, .75, -.62], [-.2, -.6, -.7]], [.20, [.26, -.20, -.24], [-.02, .30, -.95], [0, -.95, -.3]], [.38, [.045, -.115, -.70], [-.045, .06, -1], [0, -1, -.05]], [.52, [.05, -.12, -.67], [-.05, .08, -1], [0, -1, -.05]], [1, [.215, -.175, -.47], [-.16, .90, -.40], [-.45, -.12, -.9]]],
    over: [[0, [.215, -.175, -.47], [-.16, .90, -.40], [-.45, -.12, -.9]], [.25, [.16, .10, -.34], [.05, .72, .70], [0, .7, -.7]], [.36, [.07, -.06, -.58], [-.05, .42, -.90], [0, -.9, -.42]], [.46, [.02, -.30, -.58], [-.08, -.42, -.90], [0, -.9, .42]], [.68, [.02, -.33, -.52], [-.08, -.35, -.93], [0, -.9, .3]], [1, [.215, -.175, -.47], [-.16, .90, -.40], [-.45, -.12, -.9]]],
    sweep: [[0, [.19, -.165, -.50], [-.22, .90, -.34], [-.35, -.1, -1]], [.32, [.34, -.10, -.34], [.86, .42, .28], [0, .2, -1]], [.54, [.08, -.15, -.58], [.22, .16, -.96], [-1, -.05, -.2]], [.66, [-.16, -.20, -.52], [-.72, .05, -.69], [-.7, -.1, .7]], [.80, [-.18, -.26, -.46], [-.88, .10, -.45], [-.4, -.4, .8]], [1, [.19, -.165, -.50], [-.22, .90, -.34], [-.35, -.1, -1]]],
    knife: [[0, [.19, -.165, -.43], [-.20, .72, -.66], [-.1, -.7, -.7]], [.22, [.27, -.20, -.30], [-.05, .60, -.80], [0, -.8, -.6]], [.46, [.03, -.13, -.62], [-.14, .20, -.97], [0, -1, -.2]], [.62, [.04, -.14, -.58], [-.14, .22, -.97], [0, -1, -.2]], [1, [.19, -.165, -.43], [-.20, .72, -.66], [-.1, -.7, -.7]]],
    haft: [[0, [.19, -.165, -.50], [-.22, .90, -.34], [-.35, -.1, -1]], [.30, [.24, .02, -.32], [.18, .88, .42], [-.1, .4, -1]], [.50, [.08, -.10, -.56], [-.06, .55, -.84], [-.05, -.85, -.5]], [.60, [.05, -.24, -.60], [-.04, .02, -1], [0, -1, -.05]], [.74, [.05, -.23, -.58], [-.05, .08, -1], [0, -1, -.05]], [1, [.19, -.165, -.50], [-.22, .90, -.34], [-.35, -.1, -1]]],
    spade: [[0, [.20, -.20, -.44], [-.30, .60, -.72], [.95, .1, -.3]], [.25, [.22, -.06, -.38], [-.20, -.20, -.95], [1, 0, -.2]], [.50, [.10, -.30, -.58], [-.05, -.80, -.62], [1, 0, 0]], [.75, [.12, -.20, -.52], [-.10, -.10, -1], [1, .1, 0]], [1, [.20, -.20, -.44], [-.30, .60, -.72], [.95, .1, -.3]]]
  };
  // How near the nearest solid thing is along the view: 1 is nose to the wall.
  let wallAt = 9, wallNext = 0, crowd = 0, palm = 0; const eyeDir = V(); function walls(dt, reach) {
    if (t > wallNext || t < wallNext - 1) { wallNext = t + (hypot(travelX, travelZ) > .1 ? .045 : .12); cam.getWorldDirection(eyeDir); const h = impacts.trace(cam.position, eyeDir, 1.25, { after: 0 }); wallAt = h && !h.actor && !["leaf", "water", "flesh"].includes(h.kind) ? h.dist : 9; }
    crowd = mix(crowd, max(0, min(1, (reach - wallAt) / (reach - .30))), 1 - Math.exp(-dt * 14)); return crowd;
  }
  function render(dt) {
    if (!figures.loaded || realm !== "home") return;
    armory.debris(dt); if (hidden()) { lastId = null; return; }
    const id = armory.slotModel(); if (!id || tool && !pickEquipped && !owned[tool]) return;
    if (gear[tool]) gear[tool].visible = false; glove.visible = false; if (pickEquipped) rockPick.visible = false;
    if (tool === 9 && aiming) return;
    if (!rig) prepare();
    if (lastId !== id) { if (last) last.visible = false; last = null; if (id !== "empty") { if (!models.has(id)) { const m = armory.build(id); m.traverse(o => { o.frustumCulled = false; }); models.set(id, m); stage.add(m); } last = models.get(id); last.visible = true; } if (lastId !== null || id !== "empty") foley.play(["sword", "knife"].includes(id) ? "drawBlade" : id === "empty" ? "cloth" : "shoulder", { gain: .5 }); drawn = 0; lastId = id; rig.fresh = true; }
    drawn = min(1, drawn + dt / .42); const up = 1 - (1 - drawn) ** 3;
    const { age, load, c } = armory.timing(), d = last?.userData, move_ = min(1, hypot(travelX, travelZ) / 6), run = keys.ShiftLeft ? move_ : 0, step = sin(strideClock);
    const near_ = walls(dt, d?.kind === "gun" ? d.long ? 1.12 : .82 : d?.kind === "bow" ? .80 : d ? id === "knife" ? .62 : .92 : .74);
    sight = mix(sight, +!!(aiming && load < 0) * (1 - min(1, near_ * 1.6)), 1 - Math.exp(-dt * 15)); const free = 1 - sight * .92;
    // Weight: the weapon trails the view and settles back.
    const dy = Math.atan2(sin(yaw - yawWas), cos(yaw - yawWas)), dp = pitch - pitchWas; yawWas = yaw; pitchWas = pitch;
    lagX = mix(lagX + max(-.12, min(.12, dy)) * .55, 0, 1 - Math.exp(-dt * 9)); lagY = mix(lagY + max(-.12, min(.12, dp)) * .5, 0, 1 - Math.exp(-dt * 9)); roll = mix(roll, -sidePace * .010, 1 - Math.exp(-dt * 7)); breathing += dt * (1.2 + 1.4 * (1 - min(1, energy / 100)) + run);
    const bobX = step * .011 * move_ * free * (1 + run * .7), bobY = -abs(cos(strideClock)) * .013 * move_ * free * (1 + run * .6) + sin(breathing) * .0024 * (free + .12), low = (stowed = mix(stowed, powder.hand || drone.posing() ? 1 : 0, 1 - Math.exp(-dt * (powder.hand || drone.posing() ? 20 : 9)))) * .46 + (1 - up) * .34 + (vy ? max(-.03, min(.03, -vy * .006)) : 0);
    const G = { p: V(), q: new Q() }, narrow = min(1, cam.aspect / 1.35); let bow = false, cue = 0, pull = 0;
    for (const q of rig.goal) q.identity(); rig.hips.set(0, 0, 0); rig.settle(dt, 1e3);
    if (d?.kind === "gun") {
      const kick = load < 0 && age < 1 ? Math.exp(-age * 12) * min(1, age * 70) : 0, slow = load < 0 && age < 1.2 ? Math.exp(-age * 4.5) * min(1, age * 40) : 0, power = { shotgun: 2.1, revolver: 1.5, rifle: 1.05, sniper: 1.3, caster: .7, carbine: .45, crossbow: .5 }[id], jitter = hash(shotSeed, 5) - .5;
      if (age < age0) shotSeed++; age0 = age;
      const hip = d.long ? V(.118 * narrow, -.150, -.345) : V(.135 * narrow, -.150, -.43), ads = d.long ? V(0, -d.sight.y, (id === "rifle" ? -.44 : id === "shotgun" ? -.50 : -.36) - d.sight.z) : V(0, -d.sight.y, -.46);
      G.p.copy(hip).lerp(ads, sight); let rx = .035 * (1 - sight), ry = .075 * (1 - sight), rz = (d.long ? -.05 : -.03) * (1 - sight);
      if (run > .3 && sight < .2 && age > .6 && load < 0) { const s = run * (1 - sight); ry += .62 * s; rx -= .30 * s; G.p.x -= .02 * s; G.p.y -= .03 * s; }
      // Too close to a wall to point: the muzzle comes up and the stock draws in.
      if (near_ > .01) { rx += (d.long ? 1.12 : .80) * near_; ry += .12 * near_; G.p.y -= (d.long ? .10 : .06) * near_; G.p.z += (d.long ? .16 : .12) * near_; }
      // Working the bolt tips the rifle against the support hand.
      const cyc = d.cycle && load < 0 ? hump(d.cycle[0] - .06, d.cycle[0] + .08, d.cycle[1] - .1, d.cycle[1] + .06, age) : 0; rz -= .20 * cyc * (1 - sight * .7); rx += .05 * cyc; G.p.y -= .018 * cyc;
      if (d.pump && load < 0) { const s = hump(.16, .32, .42, .60, age), jerk = hump(.30, .35, .37, .44, age) - hump(.54, .58, .60, .70, age); rz -= .16 * s * (1 - sight * .6); rx += .055 * s + .035 * jerk; G.p.z += .020 * jerk; G.p.y -= .014 * s; }
      const rl = load >= 0 ? hump(0, .10, .88, 1, load) : 0; if (rl) { if (d.pump) { const e = d.feed >= 0 ? hump(.38, .52, .62, .80, d.feed) : 0; rz -= .95 * rl; rx += .42 * rl; ry += .42 * rl; G.p.x -= .045 * rl; G.p.y += .125 * rl + .008 * e; G.p.z -= .10 * rl + .012 * e; } else if (d.drum) { rx += .52 * rl; rz += .50 * rl; ry += .20 * rl; G.p.y += .035 * rl; G.p.x -= .05 * rl; const dump = hump(.22, .29, .37, .46, load); rx += .75 * dump; } else if (d.cross) { rx -= .45 * rl; G.p.y -= .05 * rl; } else { rz -= .42 * rl; rx += .26 * rl; ry += .18 * rl; G.p.y -= .025 * rl; } }
      G.p.z += (.052 * kick + .012 * slow) * power * (1 - .35 * sight); G.p.y += .010 * slow * power; rx += (.085 * kick + .05 * slow) * power * (1 - .45 * sight); ry += jitter * .05 * slow * power; rz += jitter * .09 * kick;
      G.p.add(V(bobX + lagX * free * .5, bobY - low - lagY * free * .4, 0)); G.q.copy(euler(rx + lagY * free * .8, ry + lagX * free * 1.1, rz + roll * free));
      last.quaternion.copy(G.q); last.position.copy(G.p); last.updateMatrixWorld(true);
      armory.operate(last, age, load, d.cross ? (load >= 0 ? ramp(.15, .55, load) : age < .04 ? 0 : charges[tool] ? 1 : 0) : 0, d.cross ? (load > .7 || load < 0 && charges[tool] > 0) : true, charges[tool]);
      last.updateMatrixWorld(true);
      flash.visible = load < 0 && age < .055 && !d.cross; if (flash.visible) { const m = d.muzzle.clone().applyMatrix4(last.matrixWorld); flash.position.copy(m); flash.scale.setScalar(({ shotgun: .52, caster: .20, carbine: .15, revolver: .30 }[id] || .34) * (1 - age * 7)); flash.material.rotation = shotSeed * 2.4; flash.material.color.set(id === "caster" ? 0x9df4ff : id === "carbine" ? 0xd0a0ff : 0xffffff); spark.position.copy(m).add(V(0, .05, .12)); spark.color.set(id === "caster" ? 0x7feaff : id === "carbine" ? 0xb884ff : 0xffb45e); }
      spark.intensity = flash.visible ? 2.6 : 0;
    } else if (d?.kind === "bow") {
      flash.visible = false; spark.intensity = 0; bow = true; cue = c.cue; pull = age < cue ? ramp(.05, cue * .9, age) : aiming && age > cue + .35 ? .22 : 0; const hold_ = age < cue ? ramp(.0, .2, age) : max(sight, 1 - ramp(cue + .1, cue + .4, age)), loose = age > cue && age < cue + .3 ? Math.exp(-(age - cue) * 16) : 0, sway = pull * sin(t * 6.4) * .0022;
      G.p.set(mix(-.16, .040, hold_) * narrow + bobX + lagX * .5, mix(-.20, -.085, hold_) + bobY - low + sway - .012 * loose, mix(-.52, -.60, hold_) - .02 * loose); G.q.copy(euler(mix(-.25, 0, hold_) + lagY * .6, mix(-.35, .115, hold_) + lagX, mix(.62, .20, hold_) + roll)); last.quaternion.copy(G.q); last.position.copy(G.p); last.updateMatrixWorld(true);
      armory.operate(last, age - cue, -1, pull, age < cue || age > cue + .34); last.updateMatrixWorld(true);
    } else if (d) {
      flash.visible = false; spark.intensity = 0; const kind = !pickEquipped && bladeName() && (id === "sword" && blow.move !== "cut" || id === "axe" && blow.move === "sweep" || blow.heavy && id !== "axe") && cuts[blow.move] || cuts[id] || cuts.haft, u = pickEquipped ? min(1, max(0, (t - swingAt) / .39)) : age < (c?.length || .5) ? age / (c?.length || .5) : 1, K = d.kind === "pouch" ? [V(.18, -.20, -.40), V(-.1, 1, -.1), V(-1, 0, -.4)] : armory.keyed(kind, u);
      if (near_ > .01) { K[0].z += .20 * near_; K[0].y -= .03 * near_; K[1].lerp(V(-.10, 1, .22), .8 * near_).normalize(); } K[0].x *= narrow; K[0].add(V(bobX + lagX * .6, bobY - low - lagY * .5, 0)); if (run > .3 && u >= 1) K[0].add(V(.02, -.03, .05 * step)); if (u < 1) K[0].y += .02 * sin(u * PI * 9) * Math.exp(-u * 6) * 0; last.quaternion.copy(euler(lagY, lagX * 1.3, roll).multiply(armory.frameOf(K[1], K[2]))); last.position.copy(K[0]).sub(d.main.p.clone().applyQuaternion(last.quaternion)); last.updateMatrixWorld(true);
      if (blow.charge && !blow.let) { last.position.x += .0022 * sin(t * 47); last.position.y += .02 * min(1, blow.charge * 2) + .0022 * sin(t * 53); last.updateMatrixWorld(true); }
      ribbon(d, bladeName() && !pickEquipped && u > .20 && u < .68);
    } else { flash.visible = false; spark.intensity = 0; } if (!d || d.kind === "gun" || d.kind === "bow") ribbon(null, false);
    hands(dt, d, { age, load, bow, cue, pull, bobX, bobY, low, move_, run, step });
    const day_ = inside ? .35 : .35 + sunLevel.value; sky_.intensity = .35 + 1.2 * sunLevel.value * (inside ? .3 : 1); key.intensity = .5 + 2.1 * sunLevel.value * (inside || shelter ? .3 : 1); key.position.copy(sun.position).sub(sun.target.position).applyQuaternion(cam.quaternion.clone().invert()).normalize().multiplyScalar(4);
    eye.aspect = cam.aspect; eye.updateProjectionMatrix();
    const clear = renderer.autoClear; renderer.autoClear = false; try { renderer.clearDepth(); renderer.render(stage, eye); } finally { renderer.autoClear = clear; }
  }
  // The edge leaves a pale smear in the air that is gone in a twentieth of a second.
  let trail_ = null; const past = []; function ribbon(d, on) {
    if (!trail_) { const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(24 * 3), 3)); g.setAttribute("color", new T.BufferAttribute(new Float32Array(24 * 4), 4)); const ix = []; for (let i = 0; i < 11; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix); trail_ = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })); trail_.frustumCulled = false; stage.add(trail_); }
    if (on && last) { const L = lastId === "sword" ? .86 : lastId === "knife" ? .26 : .62, base = lastId === "axe" ? .44 : L * .35; past.unshift([V(lastId === "axe" ? .10 : 0, base, 0).applyMatrix4(last.matrixWorld), V(lastId === "axe" ? .12 : 0, L, 0).applyMatrix4(last.matrixWorld)]); } else past.pop(); past.length = min(past.length, 12); trail_.visible = past.length > 2; if (!trail_.visible) return;
    const P = trail_.geometry.attributes.position, C = trail_.geometry.attributes.color, s = .20 * (blow.heavy ? 1.6 : 1); for (let i = 0; i < 12; i++) { const q = past[min(i, past.length - 1)], k = max(0, 1 - i / min(9, past.length)); P.setXYZ(i * 2, q[0].x, q[0].y, q[0].z); P.setXYZ(i * 2 + 1, q[1].x, q[1].y, q[1].z); C.setXYZW(i * 2, 1, 1, 1, .1 * s * k); C.setXYZW(i * 2 + 1, 1, .98, .94, s * k * k); } P.needsUpdate = C.needsUpdate = true;
  }
  function hands(dt, d, k) {
    rig.root.updateMatrixWorld(true); const turnBack = rig.root.quaternion.clone().invert(), to = p => rig.root.worldToLocal(p), dir = v => v.applyQuaternion(turnBack), M = last?.matrixWorld, q = last?.quaternion;
    const take = (s, g, w = 1, pole) => rig.grasp(s, to(g.p.clone().applyMatrix4(M)), dir(g.axis.clone().applyQuaternion(q)), dir(g.face.clone().applyQuaternion(q)), dir(pole || V(s === "R" ? .55 : -.6, -1, .45)), w);
    const place = (s, p, axis, face, w = 1) => rig.grasp(s, to(p), dir(axis), dir(face), dir(V(s === "R" ? .55 : -.6, -1, .4)), w); let R = figures.hold, L = figures.hold, wR = 0, wL = 0; const C = rig.cast, GR = d && clasp.of(last, C, "R"), GL = d && clasp.of(last, C, "L");
    if (d?.kind === "gun") {
      R = figures.trigger.slice(); R[1] = .42 + .42 * hump(-.01, .01, .1, .2, k.age); let main = GR; wR = 1;
      if (d.bolt) {
        // The firing hand leaves the grip, turns the handle, draws and returns.
        const [a, b] = d.cycle, u = (k.age - a) / (b - a), w = k.load < 0 ? hump(-.10, .06, .94, 1.12, u) : hump(.02, .08, .20, .26, k.load) + hump(.76, .81, .90, .96, k.load);
        if (w > .001) { const knob = V(.053, -.031, .008).applyAxisAngle(V(0, 0, 1), d.bolt.rotation.z).add(d.bolt.position); wR = 1 - w; main = { p: GR.p.clone().lerp(knob.add(V(.004, 0, .012)), w), axis: d.main.axis.clone().lerp(V(-.25, .55, -.75), w).normalize(), face: d.main.face.clone().lerp(V(-.75, -.25, -.55), w).normalize() }; R = [.5, .85, .95, 1.1, 1.2].map((v, i) => mix(figures.trigger[i], v, w)); }
      }
      take("R", main);
      const l = k.load; let off = d.pump ? { ...GL, p: GL.p.clone().add(V(0, 0, d.slide)) } : GL; wL = 1;
      if (l >= 0 && d.pump) {
        // The left hand leaves the slide, feeds shell after shell with the thumb, then goes back.
        const s = l * trenchGun.refill, away = ramp(.05, .34, s) * (1 - ramp(trenchGun.refill - trenchGun.close - .10, trenchGun.refill - trenchGun.close + .04, s)), u = d.feed, p = u >= 0 ? V(-.018, -.052, .024).add(u < .74 ? d.shell.position : V(-.05 * ramp(.74, 1, u), mix(.014, -.20, ramp(.74, 1, u)), mix(-.10, .10, ramp(.74, 1, u)))) : V(-.06, -.20, .10);
        wL = 1 - away; off = { p: GL.p.clone().add(V(0, 0, d.slide)).lerp(p, away), axis: d.off.axis.clone().lerp(V(.25, .75, -.60), away).normalize(), face: d.off.face.clone().lerp(V(.72, .62, .1), away).normalize() }; L = [.55, .72, .95, 1.15, 1.25];
      } else if (l >= 0) {
        const away = hump(.04, .16, .82, .95, l), spots = d.drum ? [V(-.055, .02, -.01), V(-.075, .03, .055)] : d.cross ? [V(.0, .075, -.12), V(0, .06, .06)] : d.cell ? [V(0, -.085, -.08), V(-.03, -.24, .02)] : [V(-.005, .10, -.035), V(-.03, -.12, .06)];
        const dip = d.cross ? ramp(.15, .55, l) : hump(.24, .40, .44, .60, l), p = spots[0].clone().lerp(spots[1], dip); wL = 1 - away; off = { p: GL.p.clone().lerp(p, away), axis: d.off.axis.clone().lerp(d.cross ? V(1, .1, 0) : V(.2, .6, -.7), away).normalize(), face: d.off.face.clone().lerp(d.cross ? V(0, -1, 0) : V(.8, -.5, .1), away).normalize() }; L = [.55, .9, 1, 1.1, 1.2];
      }
      take("L", off);
    } else if (k.bow) {
      wL = 1; take("L", GL, 1, V(-1, -.7, .2)); const nock = d.nock.clone().applyMatrix4(M), rest = V(.22, -.34 + k.bobY, -.34), w = k.age < k.cue + .02 ? ramp(0, .10, k.age) : k.age < k.cue + .34 ? 0 : max(ramp(k.cue + .34, k.cue + .55, k.age) * .9, 0), p = rest.lerp(nock.add(V(.012, 0, .012)), w); if (k.age > k.cue && k.age < k.cue + .3) p.add(V(.05, .02, .07).multiplyScalar(1 - ramp(k.cue + .1, k.cue + .3, k.age)));
      place("R", p, V(-.30, 1, -.05), V(-1, .02, .25)); R = k.age < k.cue ? [.25, 1.0, 1.05, 1.1, 1.3] : k.age < k.cue + .3 ? [.2, .25, .3, .4, .5] : [.3, .9, .95, 1.0, 1.2]; L = [.7, 1.1, 1.15, 1.2, 1.2];
    } else if (d) {
      wR = 1; take("R", GR); const u = pickEquipped ? min(1, max(0, (t - swingAt) / .39)) : k.age < 1 ? 0 : 1;
      if (d.kind === "haft") { wL = 1; take("L", GL, 1); } else place("L", V(-.30 - k.bobX, -.52 - k.low + k.bobY, -.22), V(.2, .5, -.8), V(1, 0, 0)); if (d.kind !== "haft") L = figures.relaxed;
    } else {
      // Bare hands: loose at the edge of view, a straight punch, or a push.
      // At rest they hang out of sight. Walking brings each one up at the front of its swing, running more so.
      const punch = sin(PI * min(1, max(0, (yard.punch - t) / .34))), stride = .30 * k.move_ + .70 * k.run; shown = mix(shown, max(punch > .02 ? 1 : 0, stride), 1 - Math.exp(-dt * (punch > .02 ? 30 : 6)));
      const swing_ = k.step * (.05 + .10 * k.run) * k.move_, sink = side => .19 * (1 - shown) + .05 * k.move_ * max(0, side * k.step); k = { ...k, low: k.low + sink(1) }; const lowL = k.low - sink(1) + sink(-1);
      // Walking into a wall with empty hands, a palm goes up and rests on it.
      palm = mix(palm, wallAt < .66 && punch < .02 && !inside?.mine ? 1 : 0, 1 - Math.exp(-dt * 9)); if (palm > .01) { const e = smooth(palm), far = min(.62, max(.24, wallAt)) - .030; for (const [s, g] of [["R", 1], ["L", -1]]) { const w = s === "R" ? e : e * smooth(max(0, min(1, (.52 - wallAt) / .12))), rest = V(g * .215, -.42, -.36); if (w < .02) { place(s, rest, V(-g * .5, .72, -.45), V(-g * .75, -.35, .1)); continue; } place(s, rest.lerp(V(g * .165 + k.bobX * .3, -.125 - (s === "L" ? .03 : 0) + sin(breathing) * .002, -far), w), V(-g * .5, .72, -.45).lerp(V(-g, .16, 0), w).normalize(), V(-g * .75, -.35, .1).lerp(V(0, 0, -1), w).normalize()); } const O = [.10, .10, .06, .09, .14].map((v, i) => mix([.35, .55, .62, .7, .78][i], v, e)); R = O; L = O; } else
      { place("R", V(.215 - .18 * punch, -.215 - k.low + k.bobY + .12 * punch, -.40 - swing_ - .30 * punch), V(-.50, .72, -.45), V(-.75, -.35, .1)); place("L", V(-.215, -.225 - lowL + k.bobY, -.39 + swing_), V(.50, .72, -.45), V(.75, -.35, .1)); R = punch > .02 ? figures.fist : [.35, .55, .62, .7, .78]; L = [.35, .52, .6, .68, .76]; }
    }
    if (wristLine.aim() && !(d && wL > .5)) { wL = 0; place("L", V(-.160, -.158, -.36), V(.10, .16, -1), V(.72, -.62, .1)); L = figures.fist; }
    { const f = banner.closeHand((s_, p, a, f_) => { wR = 0; place(s_, p, a, f_); }, stage); if (f) R = f; }
    const E = drone.closeHands((s, p, a, f, c) => { if (s === "R") { wR = 0; R = c; } else { wL = 0; L = c; } place(s, p, a, f); }); if (E) { if (E.goggles.parent !== stage) stage.add(E.goggles); E.goggles.visible = E.show; E.goggles.position.copy(E.p); E.goggles.quaternion.identity(); }
    const B = powder.hand; if (bombShown && bombShown !== B?.m) { bombShown.removeFromParent(); bombShown = null; } if (B) {
      // Fetch, arm with the other hand, wait beside the ear, then the whole arm goes through.
      if (!bombShown) { bombShown = B.m; stage.add(B.m); B.m.traverse(o => { o.frustumCulled = false; }); } const a = t - B.at, o_ = B.out >= 0 ? t - B.out : -1, D = B.m.userData, S = D.size, get = ramp(0, .20, a), pull = ramp(.20, .32, a), back = ramp(.28, .42, a), go = o_ >= 0 ? ramp(0, .13, o_) : 0, away = o_ >= 0 ? ramp(.13, .40, o_) : 0, wait = o_ < 0 ? .004 * sin(t * 3.1) : 0;
      const P = V(.20, -.42, -.30).lerp(V(.055, -.135, -.37), get).lerp(V(.235, .015 + wait, -.27), back).lerp(V(.075, .075, -.60), go).lerp(V(-.02, -.46, -.42), away), axis = V(-.25, .92, -.30).lerp(V(.10, .80, .60), back).lerp(V(-.12, .55, -.83), go).lerp(V(-.5, -.1, -.86), away), face = V(-.80, .05, -.60).lerp(V(-.35, -.25, -.90), back).lerp(V(-.10, -.78, -.62), go);
      wR = 0; place("R", P.clone(), axis.clone(), face.clone()); const F = face.clone().normalize(), A = axis.clone().normalize(); B.m.position.copy(P).addScaledVector(F, S + .006).addScaledVector(A, .012); B.m.quaternion.setFromUnitVectors(V(0, 1, 0), A.clone().lerp(V(0, 1, 0), .25).normalize()); B.m.rotateY(.9); R = B.gone ? [.15, .22, .28, .34, .4] : S > .05 ? [.35, .62, .68, .74, .8] : [.55, .88, .95, 1.0, 1.05];
      const top = V(.012, S > .05 ? .10 : D.pin ? D.pin.userData.rest.y + (B.kind === "frag" ? .059 : .070) : .07, 0).applyQuaternion(B.m.quaternion).add(B.m.position), tug = { frag: V(-.26, -.03, .06), fire: V(-.16, .16, .10), smoke: V(-.10, .22, .02), powder: V(-.22, -.10, .04) }[B.kind], LP = V(-.24, -.50, -.30).lerp(top.clone().add(V(-.030, .004, .018)), get).add(tug.multiplyScalar(pull)).lerp(V(-.17, -.20, -.46), back).lerp(V(-.27, -.40, -.30), max(go * .7, away));
      wL = 0; place("L", LP, V(.55, .60, -.55), V(.80, -.15, .45)); L = pull > .02 && back < .6 ? [.55, .95, 1.1, 1.3, 1.35] : back >= .6 ? [.2, .28, .32, .38, .44] : [.35, .60, 1.0, 1.25, 1.3];
      if (D.pin) { D.pin.visible = pull < .98 && !B.gone; D.pin.position.x = D.pin.userData.rest.x + .05 * pull; }
    }
    for (const [s, pose_] of [["R", R], ["L", L]]) { rig.curl(s, pose_, dt); for (let i = 1; i < 6; i++) for (let j = 1; j < 4; j++) { const n = figures.ix["f" + i + j + s]; rig.bones[n].quaternion.copy(rig.goal[n]); } }
    clasp.wrap(rig, "R", GR, wR); clasp.wrap(rig, "L", GL, wL);
    if (d?.kind === "gun" && wR > .5) { const s = .34 * hump(-.01, .01, .09, .18, k.age); if (s) rig.bones[figures.ix.f22R].quaternion.multiply(new Q().setFromAxisAngle(C.hand.R.curls.f22, s)); }
  }
  // World-space muzzle and ejection port, for smoke and brass in either view.
  function outlet(which) {
    const close = last && lastId && !hidden(), m = close ? last : armory.held; if (!m) return null; m.updateWorldMatrix(true, false); const p = (which === "muzzle" ? m.userData.muzzle : m.userData.case?.port)?.clone(); if (!p) return null; p.applyMatrix4(m.matrixWorld); if (close) p.applyMatrix4(cam.matrixWorld);
    const q = close ? cam.quaternion.clone().multiply(m.quaternion) : m.getWorldQuaternion(new Q()); return { p, right: V(1, 0, 0).applyQuaternion(q), up: V(0, 1, 0).applyQuaternion(q), ahead: V(0, 0, -1).applyQuaternion(q), kind: m.userData.case };
  }
  // Held in third person or lying on the ground, the same model is used.
  function fit(slot) {
    if (!figures.loaded || !slot || !gear[slot]) return;
    const id = ["", "spade", "seeds", "axe", bladeAlt ? "knife" : "sword", "bow", gunName(), "caster", "carbine", "sniper", "crossbow"][slot], host = gear[slot]; if (host.userData.fitted === id) return;
    if (host.userData.fitted) worn.get(host.userData.fitted).removeFromParent(); if (!worn.has(id)) { const m = armory.build(id); if (m.userData.kind === "gun") m.rotation.x = PI / 2; armory.operate(m, 9, -1, 0, false); worn.set(id, m); }
    host.geometry.setDrawRange(0, 0); host.add(worn.get(id)); host.userData.fitted = id;
  }
  return { render, fit, outlet, get model() { return last; }, get rig() { return rig; }, stage };
})();
