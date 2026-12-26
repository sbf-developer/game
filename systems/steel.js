// Steel on steel. Whether a blow lands, is turned, or beats a guard down, and what that sounds,
// looks and feels like. Real sparks are shavings torn off by a hard, glancing edge: a tap rings,
// a full cut throws a few, an axe on a bracing sword throws a shower. Wood and fists throw none.
const steel = (() => {
  const V = (...a) => new Vec(...a), rnd = (a, b) => a + (b - a) * Math.random();
  const hard = { sword: 1, axe: .95, pick: .95, knife: .6, spade: .7, rifle: .75, shotgun: .75, sniper: .75, revolver: .6, butt: 0, fist: 0 }, mass = { sword: 1, axe: 1.45, pick: 1.4, knife: .45, spade: 1.1, rifle: 1.2, shotgun: 1.25, revolver: .6, fist: .3, butt: 1.2 };
  const skill = { Knight: .62, "Royal guard": .62, Captain: .55, Guard: .46, Marine: .42, Mercenary: .48, Noble: .40 };
  let rang = -9;
  // force: about 1 for a full swing, 1.6 for one with the whole body behind it.
  function clash(p, back, force, a, b, o = {}) {
    const h = min(hard[a] ?? .8, hard[b] ?? .8), k = force * h; if (t - rang > .03 || t < rang) { rang = t; if (h > .3) { foley.play(k > .75 ? "block" : "clang", { at: p, gain: min(1.1, .30 + .55 * force), rate: rnd(1.12, 1.24) - .16 * force * (mass[a] ?? 1) }); if (k > 1.1) foley.play("clang", { at: p, gain: .35, rate: rnd(.78, .9), delay: .012 }); } else foley.play("wood", { at: p, gain: min(1, .35 + .5 * force), rate: rnd(.9, 1.1) }); }
    if (k > .55 && Math.random() < (k - .45) * 1.5) { impacts.spark(p, back, floor(3 + 15 * (k - .4) ** 1.6 * rnd(.6, 1.3)), 0xffd9a0, 4 + 4 * k); if (k > 1.05) feel.glint?.(p, min(16, 9 * k)); return true; } return false;
  }
  // What an opponent does about the stroke now coming at him. Asked once for each stroke.
  function read(o, f, d) {
    if (f.read === blow.n || !gesture.pending || !(tool === 3 || tool === 4) || pickEquipped || f.id === "fist" || d > 3) return false; f.read = blow.n; f.same = f.saw === blow.move ? (f.same || 0) + 1 : 0; f.saw = blow.move;
    const front = Math.cos(Math.atan2(x - o.x, z - o.z) - o.body.rotation.y + PI); if (front < .3) return false; return Math.random() < min(.85, ((skill[o.role] ?? .2) + .10 * f.same + (blow.heavy ? .12 : 0)) * (.55 + .6 * f.nerve) * (f.kit.gun ? .5 : 1));
  }
  // The player's edge arrives. Returns true if it met metal and not the man.
  function meet(o, h, w, dir) {
    const f = combat.fights.get(o.body); if (!f || !bladeName() || f.id === "fist" || !(o.hostile > t) || o.down) return false; const front = Math.cos(Math.atan2(x - o.x, z - o.z) - o.body.rotation.y + PI); if (front < .2) return false;
    const age = t - f.at, guard = f.state === "block", cross = !f.kit.gun && (f.state === "strike" && !f.hitDone || f.state === "wind" && age > f.kit.wind * .6) && blow.move !== "thrust" && Math.random() < .55; if (!guard && !cross) return false;
    const mine = (mass[w.id] ?? 1) * (blow.heavy ? 1.7 : 1), his = (mass[f.id] ?? 1) * (cross ? 1.05 : 1.15), p = h.point.clone().addScaledVector(dir, -.28); p.y = max(p.y, o.y + 1.15); const force = (blow.heavy ? 1.55 : .95) * (cross ? 1.15 : 1), back = V(-dir.x * .5, .7, -dir.z * .5); clash(p, back, force, w.id, f.id); f.push = dir.clone();
    if (mine > his * 1.18) { f.state = "stagger"; f.at = t; f.hitDone = false; f.stun = .75 + .3 * (mine / his); f.open = t + f.stun + .2; feel.stop(.09, .22); give(.45); }
    else { feel.stop(.06, .15); give(1); f.state = "rebound"; f.at = t; f.hitDone = false; f.answer = guard && Math.random() < .35 + .4 * f.nerve; } return true;
  }
  // The blade comes back the way it went: 1 for a clean stop, less when it was only slowed.
  function give(k) { if (k >= 1) blow.back = 1.5; else blow.drag = k; }
  // Wood holds an edge for a moment, stone and iron throw it back.
  function strikeThing(kind, w) { if (!bladeName()) return; if (kind === "stone" || kind === "metal") { feel.stop(.045, .16); give(1); } else if (kind === "wood" && w.id !== "axe") { feel.stop(.075, .09); blow.back = .95; } }
  return { clash, read, meet, give, strikeThing, hard, mass };
})();
