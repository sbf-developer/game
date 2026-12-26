// Nothing wasted. From thirty metres the bevel on a window frame is smaller than a pixel, yet it
// costs as much to draw as the wall. Heavy models get lighter drawings for the distance: corners
// that fall in the same small cell share one point and triangles that vanish are left out. They
// are swapped in only while the picture is drawn; shots, feet and everything that breaks still meet the full model.
const thrift = (() => {
  const STEPS = [[26, .016], [64, .042], [150, .105]], LEAST = 9000, known = new WeakMap(), queue = []; let heavy = [], sweepAt = 0, job = null, on = true, saved = 0;
  const count = g => (g.index ? g.index.count : g.attributes.position?.count || 0);
  const box = new T.Sphere(), size = new T.Vector3();
  function* reduce(e, level) {
    const g = e.g, p = g.attributes.position, n = p.count, cell = STEPS[level][1] / e.scale, N = g.attributes.normal, A = g.attributes.aux, C = g.attributes.dye || g.attributes.color, U = g.attributes.uv, ix = g.index, spots = new Map(), looks = new Map(), at = new Uint32Array(n), rep = new Uint32Array(n), first = [], q = v => Math.round(v / cell) + 32768, side = v => v > .5 ? 1 : v < -.5 ? 2 : 0;
    for (let i = 0; i < n; i++) {
      const s = (q(p.getX(i)) * 65536 + q(p.getY(i))) * 65536 + q(p.getZ(i)); let w = spots.get(s); if (w === undefined) { spots.set(s, w = spots.size); first.push(i); } at[i] = w;
      // Corners in one cell share a place, and share a look only if they face, wear and map alike.
      const l = (((w * 32 + (N ? side(N.getX(i)) * 9 + side(N.getY(i)) * 3 + side(N.getZ(i)) : 0)) * 512 + ((A ? A.getX(i) * 31 : 0) + (C ? Math.round(C.getX(i) * 6) * 49 + Math.round(C.getY(i) * 6) * 7 + Math.round(C.getZ(i) * 6) : 0)) % 512) * 1024) + (U ? (Math.round(U.getX(i) * 6) & 31) * 32 + (Math.round(U.getY(i) * 6) & 31) : 0), r = looks.get(l); if (r === undefined) { looks.set(l, i); rep[i] = i; } else rep[i] = r;
      if ((i & 4095) === 4095) yield;
    }
    const m = count(g) - count(g) % 3, out = [], fresh = new Map(), from = [], put = v => { const r = rep[v]; let k = fresh.get(r); if (k === undefined) { fresh.set(r, k = from.length); from.push(r); } out.push(k); };
    for (let i = 0; i < m; i += 3) { const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, c = ix ? ix.getX(i + 2) : i + 2; if (at[a] === at[b] || at[b] === at[c] || at[a] === at[c]) continue; put(a); put(b); put(c); if ((i & 16383) === 16380) yield; }
    if (out.length > m * .75) { e.lods[level] = level ? e.lods[level - 1] || null : null; return; }
    const o = new T.BufferGeometry(); for (const k in g.attributes) { const a = g.attributes[k]; if (a.isInstancedBufferAttribute) { o.setAttribute(k, a); continue; } const w = a.itemSize, src = a.array, arr = new src.constructor(from.length * w); for (let i = 0; i < from.length; i++) { const v = k === "position" ? first[at[from[i]]] : from[i]; for (let c = 0; c < w; c++) arr[i * w + c] = src[v * w + c]; } o.setAttribute(k, new T.BufferAttribute(arr, w, a.normalized)); yield; }
    o.setIndex(new T.BufferAttribute(from.length > 65535 ? new Uint32Array(out) : new Uint16Array(out), 1)); if (!g.boundingSphere) g.computeBoundingSphere(); o.boundingSphere = g.boundingSphere; o.boundingBox = g.boundingBox; o.userData = g.userData; e.lods[level] = o; saved += m - out.length;
  }
  const shed = e => { for (const o of new Set(e.lods)) o?.dispose(); e.lods = []; e.asked = -1; };
  function enter(m) {
    const g = m.geometry; let e = known.get(g); const v = g.attributes.position.version; if (e) { if (e.v !== v) { e.v = v; if (++e.moved > 2) e.never = true; shed(e); } return e; }
    m.matrixWorld.decompose(size, new T.Quaternion(), size); g.addEventListener("dispose", () => { shed(e); known.delete(g); }); known.set(g, e = { g, v, moved: 0, lods: [], asked: -1, scale: Math.max(.05, Math.abs(size.x)) }); e.count = count(g); return e;
  }
  const fit = m => { const g = m.geometry, k = m.material; return !!g?.attributes?.position && !g.isInstancedBufferGeometry && !g.attributes.position.isInterleavedBufferAttribute && !g.groups.length && !g.morphAttributes.position && !m.isSkinnedMesh && !Array.isArray(k) && !k.transparent && !k.wireframe && !k.isShaderMaterial && g.drawRange.count === Infinity && count(g) >= (m.isInstancedMesh ? 300 : LEAST * 3); };
  function sweep() { heavy = []; const land = new Set([...chunks.values()].map(c => c.land)); scene.traverseVisible(m => { if ((m.isMesh || m.isInstancedMesh) && !land.has(m) && fit(m) && (!m.isInstancedMesh || m.count * count(m.geometry) > LEAST * 3)) heavy.push(m); }); }
  // How far off its nearest part is, as the eye sees it: a telescope brings it closer.
  function away(m) { if (m.isInstancedMesh) { if (!m.boundingSphere) m.computeBoundingSphere(); box.copy(m.boundingSphere); } else { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); box.copy(m.geometry.boundingSphere); } box.applyMatrix4(m.matrixWorld); return Math.max(0, box.center.distanceTo(cam.position) - box.radius) * Math.tan(cam.fov * Math.PI / 360) / .77; }
  function frame() {
    if (!on) return; if (t > sweepAt || t < sweepAt - 5) { sweepAt = t + 1.1; sweep(); }
    if (job) { const end = performance.now() + 1.2; try { while (performance.now() < end) if (job.next().done) { job = null; break; } } catch (err) { console.error("A distant drawing failed", err); job = null; } } else if (queue.length) { const [e, l] = queue.shift(); if (!e.never) job = reduce(e, l); }
  }
  const swapped = [];
  function lighten() {
    for (const m of heavy) { if (!m.visible || !m.parent || !fit(m)) continue; const e = enter(m); if (e.never) continue; const d = away(m); let l = -1; while (l < STEPS.length - 1 && d > STEPS[l + 1][0]) l++; if (l < 0) continue; if (e.asked < l) { for (let i = e.asked + 1; i <= l; i++) queue.push([e, i]); e.asked = l; } let o = null; for (let i = l; i >= 0 && !o; i--) o = e.lods[i]; if (o) { swapped.push(m, m.geometry); m.geometry = o; } }
  }
  const draw = renderer.render; renderer.render = function (s, c) { if (s !== scene || !on || c !== cam) return draw.call(this, s, c); lighten(); try { return draw.call(this, s, c); } finally { while (swapped.length) { const g = swapped.pop(); swapped.pop().geometry = g; } } };
  // Painted textures live on the graphics card. Their copy in memory goes once they are there, and
  // is painted again only if the card ever forgets them.
  const lean_ = []; function lean(tex, again) { tex.onUpdate = () => { tex.onUpdate = null; if (tex.image?.data) { tex.image = { width: tex.image.width, height: tex.image.height, data: null }; lean_.push([tex, again]); } }; return tex; }
  renderer.domElement.addEventListener("webglcontextrestored", () => { for (const [tex, again] of lean_.splice(0)) { const fresh = again(); tex.image = fresh.image; tex.needsUpdate = true; lean(tex, again); } });
  return { frame, lean, reduce, get heavy() { return heavy; }, get saved() { return saved; }, get idle() { return !job && !queue.length; }, set on(v) { on = v; }, get on() { return on; } };
})();
