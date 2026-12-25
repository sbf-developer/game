// First steps. One short tip at a time, shown when it is useful, gone for good once you have done it.
const firstSteps = (() => {
  const box = document.createElement("div"); box.id = "lesson"; box.hidden = true; hud.append(box);
  let known = {}; try { known = JSON.parse(localStorage.getItem("evermere.learned")) || {}; } catch {}
  let now = null, since = 0, played = 0, gap = 2, done = 0, turned = 0, was = null; const foot = () => realm === "home" && !inside && !swim && !glide && !mounted && !sailing && !railway.aboard && !passageDeck && !helm.active && !drone.watching, threat = () => neighbourhood.some(c => c.actors.some(o => o.hostile > t && hypot(o.x - x, o.z - z) < 30));
  const L = [
    ["move", "W A S D", "to walk. The mouse looks around", () => foot(), () => hypot(travelX, travelZ) > 2],
    ["run", "Shift", "to run", () => foot() && hypot(travelX, travelZ) > 2, () => hypot(travelX, travelZ) > 6.2],
    ["draw", "1 – 5", "draws what you carry. The same number puts it away", () => foot() && played > 14, () => tool || pickEquipped],
    ["shoot", "Right mouse", "to aim, left mouse to fire", () => tool >= 5 && foot(), () => aiming],
    ["guard", "Right mouse", "to guard, just before the blow lands", () => (tool === 4 || tool === 3) && threat(), () => aiming || gesture.guard || keys.guard],
    ["crouch", "Hold C", "to crouch. Tap it twice to lie down", () => foot() && (threat() || played > 100), () => feel.crouched],
    ["pack", "I", "opens your pack. Click a number there to change what it draws", () => foot() && played > 45, () => !satchel.hidden],
    ["glide", "G", "opens your glider", () => falling || foot() && vy < -4, () => glide],
    ["wire", "Hold F", "throws a wire at whatever you look at", () => foot() && played > 150, () => wristLine.active],
    ["map", "M", "for the map", () => foot() && played > 75, () => !atlas.hidden],
    ["guide", "H", "shows every key", () => foot() && played > 210, () => !guide.hidden] ];
  const keep = () => { try { localStorage.setItem("evermere.learned", JSON.stringify(known)); } catch {} };
  function frame(dt) {
    if (!active || !dt) return; played += dt; for (const l of L) if (!known[l[0]] && l[4]()) { known[l[0]] = 1; keep(); if (now === l) done = t; }
    if (!prefs.tips) { box.hidden = true; now = null; return; } if (now) { if (done ? t > done + .7 : t - since > 16 || !now[3]() && t - since > 5) { if (!done && t - since > 16) { known[now[0]] = (known[now[0]] || 0) + .5; if (known[now[0]] >= 1) keep(); else delete known[now[0]]; } now = null; done = 0; gap = t + 5; box.classList.remove("on"); setTimeout(() => { if (!now) box.hidden = true; }, 220); } else box.classList.toggle("done", !!done); return; }
    if (t < gap || dialogue.busy && played > 20) return; now = L.find(l => !known[l[0]] && l[3]()) || null; if (now) { since = t; box.innerHTML = now[1].split(" ").length > 2 && !/–/.test(now[1]) ? now[1].split(" ").map(k => "<kbd>" + k + "</kbd>").join("") : "<kbd>" + now[1] + "</kbd>"; box.append(" " + now[2]); box.hidden = false; box.classList.remove("done"); requestAnimationFrame(() => box.classList.add("on")); }
  }
  return { frame, L, get known() { return known; }, get now() { return now?.[0]; }, reset() { known = {}; played = 0; now = null; keep(); } };
})();
