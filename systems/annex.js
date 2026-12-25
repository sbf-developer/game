// New places plug in here instead of touching the game loop. A place is an object with
// any of: frame(dt), surface(u, v, h), wall(u, v, h), use(), hint(), key(k), crew, on.
const annex = (() => {
  const list = [], safe = (o, f, d, ...a) => { if (!o[f] || o.broken) return d; try { return o[f](...a) ?? d; } catch (e) { o.broken = true; console.error("Place switched off", e); return d; } };
  return { list, add(o) { list.push(o); return o; }, frame(dt) { for (const o of list) safe(o, "frame", 0, dt); }, surface(u, v, h) { let b = -Infinity; for (const o of list) b = max(b, safe(o, "surface", -Infinity, u, v, h ?? y)); return b; }, wall(u, v, h) { return list.some(o => safe(o, "wall", false, u, v, h ?? y)); }, use() { return list.some(o => safe(o, "use", false)); }, key(k) { return list.some(o => safe(o, "key", false, k)); }, hint() { for (const o of list) { const s = safe(o, "hint", ""); if (s) return s; } return ""; }, get crew() { return list.flatMap(o => o.broken ? [] : o.crew || []); }, get on() { for (const o of list) if (!o.broken && o.on) return o.on; return false; }, get within() { let w = 0; for (const o of list) if (!o.broken) w = max(w, o.within || 0); return w; } };
})();
annex.add({ name: "Glass", frame: dt => panes.frame(dt) });
