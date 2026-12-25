// Whose side you are on. You begin as a freeman of Alder Crown. Soldiers of a realm at
// war with yours attack on sight, your own come to your aid, and either can change:
// kneel to a knight of another realm to join it, or betray your own and be outlawed.
const banner = (() => {
  const swords = new Set(["Guard", "Knight", "Captain", "Marine", "Royal guard"]), standing = [12, 0, 0, 0]; let side = 0, outlaw = false, next = 0, last = -1, asked = 0, shown = "";
  const box = document.createElement("div"); box.id = "banner"; box.innerHTML = "<i></i><b></b><span></span>"; document.getElementById("supply").append(box);
  const css = document.createElement("style"); css.textContent = "#banner{display:flex;align-items:center;gap:7px;margin-top:6px;font-size:12px;letter-spacing:.02em;text-shadow:0 1px 3px #000a}#banner i{width:11px;height:15px;clip-path:polygon(0 0,100% 0,100% 100%,50% 76%,0 100%);display:block}#banner b{font-weight:600}#banner span{opacity:.82}#banner.danger span{color:#ffb39a;opacity:1}"; document.head.append(css);
  const atWar = (a, b) => a !== b && borders.some(e => e.mode === "war" && (e.a === a && e.b === b || e.a === b && e.b === a));
  const regionOf = o => o.loyalty ?? o.region ?? province(o.x, o.z), foe = o => { const r = regionOf(o); return r < 4 && (r === side ? outlaw : atWar(r, side) || standing[r] <= -6); };
  function wronged(o, dead) { // called when the player hurts someone
    const r = regionOf(o); if (!(r < 4)) return; if (o.hostile > t && atWar(r, side)) { if (dead) { standing[side] = min(40, standing[side] + 2); } return; }
    if (o.wasFoe) return; standing[r] -= dead ? 5 : 1; if (r === side && standing[r] <= -4 && !outlaw) { outlaw = true; say("Outlawed by " + realms[r][0] + " · Swear to another realm or pay the fine at court"); }
  }
  function join(r) { if (r === side && !outlaw) return; const was = side; standing[was] = min(standing[was], -2); side = r; outlaw = false; standing[r] = max(8, standing[r]); foley.play("drawBlade", { gain: .5 }); say("Sworn to " + realms[r][0] + (atWar(was, r) ? " · " + realms[was][0] + " will hunt you" : "")); civic.news?.("A wanderer has sworn to " + realms[r][0]); }
  // A knight in arm's reach who is not of your side, or your own if you must make peace.
  function lord() { if (shelter && !inside || glide || swim || mounted) return null; let best = null, far = 3; for (const c of neighbourhood) for (const o of c.actors) if (o.name === "Wayfarer" && !o.down && !o.gone && (o.role === "Knight" || o.role === "Captain") && !(o.hostile > t)) { const d = hypot(o.x - x, o.y - y, o.z - z); if (d < far && (regionOf(o) !== side || outlaw)) { far = d; best = o; } } return best; }
  function hint() { const o = lord(); if (!o) return ""; const r = regionOf(o); return r === side ? "O · Pay 40 crowns and be pardoned" : "O · Swear to " + realms[r][0]; }
  function key(k) { if (k !== "KeyO" || y > 140) return false; const o = lord(); if (!o) return false; const r = regionOf(o); if (r === side) { if (crowns < 40) say("The fine is 40 crowns"); else { crowns -= 40; outlaw = false; standing[r] = 4; say("Pardoned by " + realms[r][0]); } return true; } if (asked !== r + 1 || t > (key.until || 0)) { asked = r + 1; key.until = t + 6; say("Leave " + realms[side][0] + " for " + realms[r][0] + "? Press O again"); } else { asked = 0; join(r); } return true; }
  function frame() {
    if (realm !== "home" || t < next) return; next = t + .5; const here = province(x, z), danger = here === side ? outlaw : atWar(here, side) || standing[here] <= -6;
    if (here !== last) { if (last >= 0 && here < 4) say(realms[here][0] + (here === side ? outlaw ? " · You are outlawed here" : " · Your own people" : danger ? " · At war with " + realms[side][0] + ". Soldiers will attack" : " · At peace with " + realms[side][0])); last = here; }
    const text = realms[side][0] + "|" + (outlaw ? "Outlaw" : here === side ? "Home ground" : (danger ? "Enemy ground: " : "Neutral ground: ") + realms[here][0]); if (text !== shown) { shown = text; const [a, b] = text.split("|"); box.children[0].style.background = "#" + realms[side][2].toString(16).padStart(6, "0"); box.children[1].textContent = a; box.children[2].textContent = b; box.classList.toggle("danger", danger); }
    if (prefs.temper === "calm" || t < sanctuary || inside || glide) return; let fighting = 0; for (const c of neighbourhood) for (const o of c.actors) if (o.hostile > t) fighting++;
    // They have to see you, and a crouching stranger is seen later.
    for (const c of neighbourhood) for (const o of c.actors) { if (o.name !== "Wayfarer" || o.down || o.gone || !swords.has(o.role) || o.hostile > t || !foe(o) || fighting > 5) continue; const d = hypot(o.x - x, o.z - z), sight = feel.crouched ? 7 : 17; if (d > sight || abs(o.y - y) > 7) continue; const a = Math.atan2(x - o.x, z - o.z), ahead = cos(a - o.body.rotation.y + PI); if (ahead < -.2 && d > 5) continue; o.hostile = t + 22; o.wasFoe = true; fighting++; if (!(frame.cry > t)) { frame.cry = t + 14; foley.play("grunt", { at: o, gain: .7 }); say(realms[regionOf(o)][0] + " " + (o.role || "soldier").toLowerCase() + " · " + (regionOf(o) === side ? "Outlaw! Take them!" : "Enemy! To arms!")); } }
  }
  return { frame, key, hint, wronged, join, foe, atWar, standing, get side() { return side; }, get outlaw() { return outlaw; } };
})();
