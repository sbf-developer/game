// People and packs that fight as one. A few press the attack while the rest close the ring;
// shooters pick cover, take turns to lean out, and keep heads down when rounds come close.
const squad = (() => {
  const orders = new WeakMap(); let next = 0, members = [], beasts = []; const tau_ = PI * 2, H = (a, b) => hypot(a, b);
  const order = o => orders.get(o.body) || null, wrap = a => Math.atan2(sin(a), cos(a));
  // A spot from which something solid stands between a shooter and the traveller.
  function covers(o, f, taken) {
    let best = null, low = 1e9; const ideal = (f.kit.near + f.kit.far) * .42;
    for (const c of neighbourhood) for (const q of c.objects) {
      if (q.gone || !q.r || q.portal || q.name === "Moonstone") continue; const wide = q.open || q.door || q.r > 2.4, r = q.hall ? 0 : wide ? 0 : q.r; if (!r || r < .28) continue; const d = H(q.x - x, q.z - z), mine = H(q.x - o.x, q.z - o.z); if (d < f.kit.near * .8 || d > f.kit.far + 4 || mine > 17) continue;
      const du = (q.x - x) / d, dv = (q.z - z) / d, u = q.x + du * (r + .52), v = q.z + dv * (r + .52), g = ground(u, v); if (g < .1 || abs(g - o.y) > 3 || obstructed(u, v, g + .6) || taken.some(p => H(p.u - u, p.v - v) < 1.3)) continue; const tall = (q.h || q.wallHeight || r * 1.3) > 1.55, cost = mine * .55 + abs(d - ideal) * .5 + (r < .45 ? 3 : 0) - (o.coverAt === q ? 4 : 0);
      if (cost < low) { const s = f.side || 1, w = r + .62, pu = u - dv * s * w, pv = v + du * s * w, ok = !obstructed(pu, pv, ground(pu, pv) + .6); low = cost; best = { q, u, v, tall, pu: ok ? pu : u + dv * s * w, pv: ok ? pv : v - du * s * w }; }
    }
    if (best) { o.coverAt = best.q; taken.push(best); } return best;
  }
  function think() {
    members = []; beasts = []; for (const b of combat.foes) { const f = combat.fights.get(b), o = f?.o; if (!o || o.down || o.gone || !(o.hostile > t)) continue; (f.kit ? members : beasts).push([o, f]); }
    const live = members.filter(([, f]) => f.state !== "flee"), blades = live.filter(([, f]) => !f.kit.gun), guns = live.filter(([, f]) => f.kit.gun);
    // Blades: whoever is best placed and has waited longest goes in; the others spread round.
    const room = blades.length > 5 ? 3 : blades.length > 1 ? 2 : 1, busy = blades.filter(([, f]) => ["wind", "strike"].includes(f.state)).length;
    blades.sort(([a, p], [b, q]) => (H(a.x - x, a.z - z) - min(6, t - (p.went ?? t - 6)) * .5) - (H(b.x - x, b.z - z) - min(6, t - (q.went ?? t - 6)) * .5)); const base = blades[0] ? Math.atan2(blades[0][0].x - x, blades[0][0].z - z) : 0; const ring = blades.map(([o]) => ({ o, a: wrap(Math.atan2(o.x - x, o.z - z) - base) })).sort((p, q) => p.a - q.a), arc = min(tau_, .9 * blades.length); ring.forEach((p, i) => { p.want = base + (blades.length > 1 ? -arc / 2 + arc * (i + .5) / blades.length : 0); });
    blades.forEach(([o, f], i) => orders.set(o.body, { token: i < room || ["wind", "strike"].includes(f.state), ring: ring.find(p => p.o === o).want, far: 3.1 + .7 * hash(o.body.id, 41), alone: blades.length === 1 }));
    // Guns: cover for each, half of them firing at any moment.
    const taken = [], turns = max(1, Math.ceil(guns.length / 2)), beat = floor(t / 1.9); guns.sort(([a], [b]) => a.body.id - b.body.id); guns.forEach(([o, f], i) => { const c = o.noCover > t || o.crew || o.home?.hall && inHall(o.home, o.x, o.z) ? null : covers(o, f, taken); orders.set(o.body, { cover: c, fire: guns.length === 1 || (i + beat) % guns.length < turns, mates: guns.length }); });
    // A pack never leaps all at once.
    beasts.sort(([a, p], [b, q]) => H(a.x - x, a.z - z) - H(b.x - x, b.z - z)); beasts.forEach(([o, f], i) => orders.set(o.body, { token: i < (beasts.length > 3 ? 2 : 1) || ["wind", "strike"].includes(f.state), ring: Math.atan2(o.x - x, o.z - z), side: i % 2 ? 1 : -1 }));
  }
  // Nobody fights standing inside a friend.
  function apart() { for (let i = 0; i < members.length; i++) for (let j = i + 1; j < members.length; j++) { const a = members[i][0], b = members[j][0]; if (a.down || b.down || a.crew || b.crew) continue; const u = b.x - a.x, v = b.z - a.z, d = H(u, v) || .01; if (d > .95) continue; const k = (.95 - d) * .5 / d * .3; for (const [o, s] of [[a, -1], [b, 1]]) { const p = o.x + u * k * s, q = o.z + v * k * s; if (!obstructed(p, q, o.y + .6) && ground(p, q) > .05 && abs(ground(p, q) - o.y) < .5) { o.x = p; o.z = q; } } } }
  function frame() { if (members.length > 1) apart(); if (t < next) return; next = t + .22; if (combat.foes.size) think(); else members = beasts = []; }
  // Rounds passing close pin a shooter down for a moment.
  function heard(a, dir, length) { for (const b of combat.foes) { const f = combat.fights.get(b), o = f?.o; if (!o || o.down) continue; const u = o.x - a.x, w = o.y + 1.2 - a.y, v = o.z - a.z, l = u * dir.x + w * dir.y + v * dir.z; if (l < 1 || l > length + 2) continue; const m = hypot(u - dir.x * l, w - dir.y * l, v - dir.z * l); if (m < 1.9) { f.pinned = t + (.7 + .9 * (1 - (f.nerve || .5))) * (1 - m / 2.6); if (f.nerve) f.nerve = max(.1, f.nerve - .02); } } }
  // Seeing a friend fall costs nerve; losing most of the group breaks it.
  function lost(o) { let left = 0; for (const [q, f] of members) { if (q === o || q.down) continue; left++; if (H(q.x - o.x, q.z - o.z) < 16) f.nerve = max(.08, f.nerve - .16); } if (members.length > 2 && left <= members.length / 3) for (const [q, f] of members) if (!q.down && f.nerve < .55 && f.state !== "flee") { f.state = "flee"; f.at = t; foley.play("grunt", { at: q, gain: .6, rate: 1.1 }); } }
  return { frame, order, heard, lost, get members() { return members.length; }, get pack() { return beasts.length; } };
})();
