// People take up room. Every controller still walks its own path; this file sees all of
// them, shifts each a little so that shoulders never meet, and takes the shift back
// before the next step. Also the shared walk for residents, guards and waiters.
const manners = (() => {
  const REACH = .62, HARD = .5, LOOK = 1.5, FAR = 38, state = new WeakMap(), here = [], cells = new Map(), w3 = new Vec(), turnQ = new T.Quaternion(), eul = new T.Euler(), size3 = new Vec();
  const still = new Set(["sit", "lie", "swim", "ski", "stoke"]);
  let tick = 0, sum = 0;
  function solid(u, v, h) { return annex.wall(u, v, h) || foundry.wall(u, v, h) || works.wall(u, v, h) || spans.wall(u, v, h) || railway.wall(u, v, h) || shipWall(u, v) || obstructed(u, v, h + .7) || solidPiece(u, v); }
  // A side step must end on the same floor, clear of walls. Known-bad base points may stay.
  function free(s, u, v) { if (solid(u, v, s.y)) return false; if (!s.host && abs(ground(s.bx, s.bz) - s.y) < .12) { const g = ground(u, v); if (g < .12 || abs(g - s.y) > .34) return false; } return true; }
  function begin() { for (const s of here) if (s.on) { s.on = false; if (s.b.parent === s.parent) { s.b.position.x -= s.lx; s.b.position.z -= s.lz; } s.b.rotation.y -= s.dy; } }
  function shown(b) { let o = b; while (o.parent) { if (!o.visible) return false; o = o.parent; } return o === scene; }
  function gather(dt) {
    here.length = 0; cells.clear(); if (!figures.loaded) return;
    for (const b of figures.bodies) {
      if (!b.visible || !b.parent) continue; const u = b.userData; if (u.limp || u.defeated || u.act || u.pose === "ski" || b.material?.userData?.motion === "Sky rider") continue;
      const host = b.parent !== scene; if (host) { if (!shown(b)) continue; b.getWorldPosition(w3); } else w3.copy(b.position);
      if (abs(w3.x - x) > FAR || abs(w3.z - z) > FAR || abs(w3.y - y) > 14) continue;
      let s = state.get(b); if (!s) state.set(b, s = { b, ox: 0, oz: 0, dy: 0, vx: 0, vz: 0, lx: 0, lz: 0, tick: -9, mate: null, side: 1, until: 0 });
      s.host = host; if (host) { b.parent.getWorldQuaternion(turnQ); s.hy = eul.setFromQuaternion(turnQ, "YXZ").y; s.hk = b.parent.getWorldScale(size3).x || 1; } else { s.hy = 0; s.hk = 1; }
      let vx = 0, vz = 0; if (s.tick === tick - 1 && s.parent === b.parent && dt > 0) { const a = (b.position.x - s.px) * s.hk / dt, c = (b.position.z - s.pz) * s.hk / dt; if (a * a + c * c < 36) { const k = cos(s.hy), q = sin(s.hy); vx = a * k + c * q; vz = c * k - a * q; } } else { s.ox = s.oz = s.dy = s.vx = s.vz = 0; }
      const e = 1 - Math.exp(-dt * 10); s.vx += (vx - s.vx) * e; s.vz += (vz - s.vz) * e; s.speed = hypot(s.vx, s.vz); s.px = b.position.x; s.pz = b.position.z; s.parent = b.parent; s.tick = tick;
      s.bx = w3.x; s.bz = w3.z; s.y = w3.y; s.posed = still.has(u.pose); s.set = s.posed || !!u.grip; s.tx = s.tz = 0; s.keep = false; s.n = here.length; here.push(s);
      const key = floor(s.bx / 3) * 4099 + floor(s.bz / 3); const l = cells.get(key); l ? l.push(s) : cells.set(key, [s]);
    }
  }
  // How far a walker must lean out to miss someone, and to which hand. People keep right.
  function miss(s, bx, bz, vx, vz, share, who, reach = REACH) {
    const rx = bx - s.bx, rz = bz - s.bz, ux = vx - s.vx, uz = vz - s.vz, k = ux * ux + uz * uz, tc = k > .01 ? min(LOOK, max(0, -(rx * ux + rz * uz) / k)) : 0, mx = rx + ux * tc, mz = rz + uz * tc, d = hypot(mx, mz); if (d >= reach) return;
    if (s.speed > .2) { const px = -s.vz / s.speed, pz = s.vx / s.speed; if (s.mate !== who || t > s.until) { const lean = mx * px + mz * pz; s.side = lean < -.08 ? 1 : lean > .08 ? -1 : 1; s.mate = who; } s.until = t + .8;
      const lat = (mx * px + mz * pz) * s.side, need = max(0, reach + lat) * share * smooth(min(1, (LOOK - tc) * 1.6)); s.tx += px * s.side * need; s.tz += pz * s.side * need; }
    else if (!s.set && tc < .5) s.keep = true;
  }
  function pairs(run) { for (const s of here) { const a = floor(s.bx / 3), b = floor(s.bz / 3); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const l = cells.get((a + i) * 4099 + b + j); if (l) for (const q of l) if (q.n > s.n && abs(q.y - s.y) < 1.2) run(s, q); } } }
  function meet(a, b) { if (abs(a.bx - b.bx) > 5 || abs(a.bz - b.bz) > 5) return; const A = a.speed > .2, B = b.speed > .2; if (!A && !B) { return; } const share = A && B ? .55 : 1; if (A) miss(a, b.bx + (B ? 0 : b.ox), b.bz + (B ? 0 : b.oz), b.vx, b.vz, share, b); if (B) miss(b, a.bx + (A ? 0 : a.ox), a.bz + (A ? 0 : a.oz), a.vx, a.vz, share, a); }
  function nudge(s, u, v) { const a = s.ox + u, b = s.oz + v, d = hypot(a, b), k = d > 1.15 ? 1.15 / d : 1; if (!free(s, s.bx + a * k, s.bz + b * k)) return false; s.ox = a * k; s.oz = b * k; return true; }
  function part(a, b) { const dx = b.bx + b.ox - a.bx - a.ox, dz = b.bz + b.oz - a.bz - a.oz, d = hypot(dx, dz), room_ = a.posed || b.posed ? .42 : HARD; if (d >= room_) return; const nx = d > .01 ? dx / d : 1, nz = d > .01 ? dz / d : 0, deep = (room_ - d) * min(1, step * 11), wa = a.set ? .02 : 1, wb = b.set ? .02 : 1; let k = wa / (wa + wb); if (!a.posed && !nudge(a, -nx * deep * k, -nz * deep * k)) k = 0; a.keep ||= !a.speed; if (!b.posed) nudge(b, nx * deep * (1 - k), nz * deep * (1 - k)); b.keep ||= !b.speed; }
  let step = 0;
  function player(dt) {
    const base = (mounted ? .85 : .30) + .27, into_ = hypot(travelX, travelZ);
    for (const s of here) { if (abs(s.y - y) > 1.3) continue; const reach = s.posed ? .46 : base, X = s.bx + s.ox, Z = s.bz + s.oz, dx = X - x, dz = Z - z, d = hypot(dx, dz); if (hypot(s.bx - x, s.bz - z) < reach + .1) s.keep = true; if (d >= reach || d < 1e-4) continue;
      const nx = dx / d, nz = dz / d, deep = reach - d, into = travelX * nx + travelZ * nz, gives = !s.posed && nudge(s, nx * deep * (mounted ? 1 : s.set ? .25 : .55), nz * deep * (mounted ? 1 : s.set ? .25 : .55)), mine = mounted ? 0 : gives ? s.set ? .75 : .45 : 1;
      if (mine) { const u = x - nx * deep * mine, v = z - nz * deep * mine; if (railway.aboard) railway.shove(u - x, v - z); else if (!solid(u, v, y)) { x = u; z = v; } else if (!solid(u, z, y)) x = u; else if (!solid(x, v, y)) z = v; if (into > 0) { travelX -= nx * into * .8; travelZ -= nz * into * .8; } }
      if (into > .5 || mounted && into_ > .5) touch.shoved(touch.who(s.b), s.b, nx, nz, into); }
  }
  function apply(dt) {
    if (realm !== "home" || inside) { begin(); here.length = 0; return; } if (!dt) { put(0); return; }
    const from = performance.now(); tick++; step = dt; gather(dt); pairs(meet);
    const mine = touch.solidPlayer() || railway.aboard && !railway.cab && !mounted; for (const s of here) if (mine && s.speed > .2 && abs(s.y - y) < 1.3 && abs(s.bx - x) < 5 && abs(s.bz - z) < 5) miss(s, x, z, travelX, travelZ, 1, hero, mounted ? .95 : .68);
    for (const s of here) { const W = manners.want?.(s); s.face = W ? W.face : null; if (W && !s.posed) { if (W.x || W.z || W.face !== null) { s.tx += s.speed < .35 ? s.ox + W.x : W.x; s.tz += s.speed < .35 ? s.oz + W.z : W.z; } }
      if (s.posed || s.keep && !s.tx && !s.tz) { s.dvx = s.dvz = 0; continue; } const T_ = hypot(s.tx, s.tz), k = T_ > .85 ? .85 / T_ : 1; let u = (s.tx * k - s.ox) * 5, v = (s.tz * k - s.oz) * 5; const q = hypot(u, v), top = .35 + .7 * min(1, max(s.speed, T_ * 2)); if (q > top) { u *= top / q; v *= top / q; } if (q < .004) { s.dvx = s.dvz = 0; continue; } const a = s.ox, b = s.oz; if (!nudge(s, u * dt, v * dt)) { if (!nudge(s, u * dt, 0)) nudge(s, 0, v * dt); if (hypot(s.ox, s.oz) > .02 && !free(s, s.bx + s.ox, s.bz + s.oz)) { s.ox -= s.ox * min(1, dt * 8); s.oz -= s.oz * min(1, dt * 8); } } s.dvx = (s.ox - a) / dt; s.dvz = (s.oz - b) / dt; }
    pairs(part); if (mine) player(dt); put(dt); sum += (performance.now() - from - sum) * .05;
  }
  function put(dt) { for (const s of here) { if (!s.b.parent) continue; let e = 0; if (s.speed > .3) { const a = Math.atan2(s.vx, s.vz); e = Math.atan2(s.vx + (s.dvx || 0), s.vz + (s.dvz || 0)) - a; e = max(-.6, min(.6, Math.atan2(sin(e), cos(e)))); } if (s.face !== null && s.face !== undefined && s.speed < .35) { e = PI + s.face - s.b.rotation.y; e = Math.atan2(sin(e), cos(e)); if (abs(e) > 2.7 && s.dy * e < 0) e = s.dy; } s.dy += (e - s.dy) * (1 - Math.exp(-dt * (s.face != null ? 4 : 6))); if (abs(s.dy) < 1e-4) s.dy = 0; const k = cos(s.hy), q = sin(s.hy); s.lx = (s.ox * k - s.oz * q) / s.hk; s.lz = (s.oz * k + s.ox * q) / s.hk; s.b.position.x += s.lx; s.b.position.z += s.lz; s.b.rotation.y += s.dy; s.on = true; } }
  // Someone stands in the way within arm's reach: worth waiting for, at a door or a stair.
  function blocked(b, dx, dz, reach = .85) { const s = state.get(b); if (!s || s.tick !== tick) return null; const d = hypot(dx, dz) || 1; const ahead = (u, v) => { const a = u - s.bx, c = v - s.bz, along = (a * dx + c * dz) / d, off = abs(a * dz - c * dx) / d; return along > .05 && along < reach && off < .42; }; for (const q of here) if (q !== s && !q.posed && abs(q.y - s.y) < 1 && ahead(q.bx + q.ox, q.bz + q.oz)) return q.b; return touch.solidPlayer() && abs(y - s.y) < 1 && ahead(x, z) ? hero : null; }
  // The common walk: ease in and out, turn at a human rate, feel for obstacles ahead and
  // commit to one side of them instead of choosing again every frame.
  const tries = [0, .5, -.5, 1, -1, 1.57, -1.57, 2.1, -2.1];
  function walk(o, gx, gz, dt, top = 1.1, clear = groundTravel.clear) {
    const s = o.gait ??= { v: 0, a: PI + o.body.rotation.y, bias: 0, until: 0 }, dx = gx - o.x, dz = gz - o.z, d = hypot(dx, dz); if (d < .05 || !dt) { s.v = 0; return false; }
    const want = min(top, .22 + 1.5 * d), aim = Math.atan2(dx, dz), feel_ = min(.45, d); s.v += max(-3.2 * dt, min(2.2 * dt, want - s.v));
    if (!(t < s.until && look(s.bias))) { let k = null; const hand = o.phase < PI ? 1 : -1; for (const q of tries) if (look(q * hand)) { k = q * hand; break; } if (k === null) { s.v = 0; return false; } if (k !== s.bias) { s.bias = k; } s.until = t + (k ? .55 : .12); }
    function look(q) { return clear(o, o.x + sin(aim + q) * feel_, o.z + cos(aim + q) * feel_, groundTravel.foot); }
    let e = aim + s.bias - s.a; e = Math.atan2(sin(e), cos(e)); const rate = (d < .6 ? 9 : 5.5) * dt; s.a += max(-rate, min(rate, e)); if (abs(e) > 1.1) s.v = min(s.v, .45);
    const go = min(d, s.v * dt); let u = o.x + sin(s.a) * go, v = o.z + cos(s.a) * go; if (!clear(o, u, v, groundTravel.foot)) { u = o.x + sin(aim + s.bias) * go; v = o.z + cos(aim + s.bias) * go; if (!clear(o, u, v, groundTravel.foot)) { s.v = 0; return false; } s.a = aim + s.bias; }
    o.x = u; o.z = v; let r = PI + s.a - o.body.rotation.y; o.body.rotation.y += Math.atan2(sin(r), cos(r)) * (1 - Math.exp(-dt * 12)); return true;
  }
  function halt(o) { if (o.gait) { o.gait.v = 0; o.gait.a = o.body.rotation.y - PI; } }
  // Do they stop for the player? Only when he stands before them and looks at them.
  function met(o, reach = 2.1) { if (o.wait > t) return true; const dx = o.x - x, dz = o.z - z, d = hypot(dx, dz); return d < reach && abs(o.y - y) < 1.6 && hypot(travelX, travelZ) < .5 && !glide && -(dx * sin(yaw) + dz * cos(yaw)) / (d || 1) > .72; }
  return { begin, apply, walk, halt, met, blocked, solid, here, at: b => state.get(b), get cost() { return sum; } };
})();
