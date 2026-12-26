// Nothing wasted. A bevel smaller than a pixel costs as much to draw as the wall it sits on. So
// every heavy model gets lighter drawings, and the one is used whose smallest corner is about one
// pixel where it stands: corners in the same small cell share a point, triangles that vanish are
// left out. They are swapped in only while the picture is drawn; shots, feet and everything that
// breaks still meet the full model. A governor watches the pace and, on a small graphics chip,
// lets the cells grow, then the picture shrink, until the game runs evenly again.
const thrift = (() => {
  const CELLS = [.006, .016, .040, .100, .25, .60, 1.4], LEAST = 400, known = new WeakMap(), seen = new WeakMap(), queue = []; let heavy = [], minor = [], sweepAt = 0, job = null, on = true, saved = 0;
  const count = g => (g.index ? g.index.count : g.attributes.position?.count || 0), box = new T.Sphere(), size = new T.Vector3(), turn = new T.Quaternion(), spot = new T.Vector3();
  // A flat hash table: numbers in, small numbers out, no garbage.
  function table(n) { let m = 16; while (m < n * 2) m *= 2; const K = new Float64Array(m).fill(-1), W = new Int32Array(m); let used = 0; return { find(k) { let i = ((k % 4294967296) * 2654435761 >>> 0 ^ (k / 4294967296 * 40503 | 0)) & m - 1; while (K[i] !== k && K[i] !== -1) i = i + 1 & m - 1; return i; }, K, W, put(i, k, v) { K[i] = k; W[i] = v; used++; }, get size() { return used; } }; }
  function* reduce(e, level) {
    const g = e.g, A = g.attributes, p = A.position, n = p.count, cell = CELLS[level] / e.scale, P = p.array, N = A.normal, X = A.aux, C = A.dye || A.color, U = A.uv, B = A.built, ix = g.index, spots = table(n), looks = table(n), at = new Uint32Array(n), rep = new Uint32Array(n), first = [], side = v => v > .5 ? 1 : v < -.5 ? 2 : 0; if (!g.boundingBox) g.computeBoundingBox(); const lo = g.boundingBox.min, hi = g.boundingBox.max, w3 = p.itemSize;
    for (let i = 0; i < n; i++) {
      const edge = e.edge && (P[i * w3] - lo.x < .02 || hi.x - P[i * w3] < .02 || P[i * w3 + 2] - lo.z < .02 || hi.z - P[i * w3 + 2] < .02); // neighbours must still meet
      const s = edge ? 4e14 + Math.round((P[i * w3] - lo.x) * 50) * 1e6 + Math.round((P[i * w3 + 2] - lo.z) * 50) * 3000 + (Math.round((P[i * w3 + 1] - lo.y) * 20) % 3000) : (Math.round((P[i * w3] - lo.x) / cell) * 65536 + Math.round((P[i * w3 + 1] - lo.y) / cell)) * 65536 + Math.round((P[i * w3 + 2] - lo.z) / cell); let k = spots.find(s), w; if (spots.K[k] === -1) { w = first.length; spots.put(k, s, w); first.push(i); } else w = spots.W[k]; at[i] = w;
      // Corners in one cell share a place, and share a look only if they face, wear and map alike.
      const l = ((w * 32 + (N ? side(N.getX(i)) * 9 + side(N.getY(i)) * 3 + side(N.getZ(i)) : 0)) * 512 + ((X ? X.getX(i) * 31 : 0) + (B ? Math.round(B.getX(i) * 3) * 91 : 0) + (C ? Math.round(C.getX(i) * 6) * 49 + Math.round(C.getY(i) * 6) * 7 + Math.round(C.getZ(i) * 6) : 0)) % 512) * 1024 + (U ? (Math.round(U.getX(i) * (level > 2 ? 2 : 6)) & 31) * 32 + (Math.round(U.getY(i) * (level > 2 ? 2 : 6)) & 31) : 0); k = looks.find(l); if (looks.K[k] === -1) { looks.put(k, l, i); rep[i] = i; } else rep[i] = looks.W[k];
      if ((i & 2047) === 2047) yield;
    }
    // Window bars, ropes and rails are thinner than a cell but far longer: they stay, on their own corners.
    const span = (cell * 5) ** 2, far2 = (a, b) => (P[a * w3] - P[b * w3]) ** 2 + (P[a * w3 + 1] - P[b * w3 + 1]) ** 2 + (P[a * w3 + 2] - P[b * w3 + 2]) ** 2, long = (a, b, c) => far2(a, b) > span || far2(b, c) > span || far2(a, c) > span, own = new Map(), raw = [], keep = v => { let k = own.get(v); if (k === undefined) { own.set(v, k = from.length); raw[k] = 1; from.push(v); } out.push(k); };
    const m = count(g) - count(g) % 3, cut = e.cut < m ? e.cut : 0, parts = g.groups.length ? g.groups : cut ? [{ start: 0, count: cut }, { start: cut, count: m - cut }] : [{ start: 0, count: m }], groups = []; let total = 0; const out = [], fresh = new Int32Array(n).fill(-1), from = [], put = v => { const r = rep[v]; let k = fresh[r]; if (k < 0) { fresh[r] = k = from.length; from.push(r); } out.push(k); };
    for (const part of parts) { const start = out.length, end = Math.min(m, part.start + part.count); for (let i = part.start; i + 2 < end; i += 3) { total += 3; const a = ix ? ix.array[i] : i, b = ix ? ix.array[i + 1] : i + 1, c = ix ? ix.array[i + 2] : i + 2; if (at[a] === at[b] || at[b] === at[c] || at[a] === at[c]) { if (long(a, b, c)) { keep(a); keep(b); keep(c); } continue; } put(a); put(b); put(c); if ((total & 16383) < 3) yield; } groups.push([start, out.length - start, part.materialIndex]); }
    if (out.length > total * .92 || !out.length) { e.lods[level] = null; return; }
    const o = new T.BufferGeometry(); for (const k in A) { const a = A[k]; if (a.isInstancedBufferAttribute) { o.setAttribute(k, a); continue; } const w = a.itemSize, src = a.array, arr = new src.constructor(from.length * w), place = k === "position" || k === "skinIndex" || k === "skinWeight"; for (let i = 0; i < from.length; i++) { const v = place && !raw[i] ? first[at[from[i]]] : from[i]; for (let c = 0; c < w; c++) arr[i * w + c] = src[v * w + c]; } const q = new T.BufferAttribute(arr, w, a.normalized); q.gpuType = a.gpuType; o.setAttribute(k, q); yield; }
    if (g.groups.length) for (const q of groups) if (q[1]) o.addGroup(...q); o.setIndex(new T.BufferAttribute(from.length > 65535 ? new Uint32Array(out) : new Uint16Array(out), 1)); if (!g.boundingSphere) g.computeBoundingSphere(); o.boundingSphere = g.boundingSphere; o.boundingBox = g.boundingBox; o.userData = g.userData; if (cut) o.mark = groups[0][1]; e.lods[level] = o; saved += m - out.length;
  }
  const shed = e => { for (const o of new Set(e.lods)) o?.dispose(); e.lods = []; e.asked = new Set(); };
  function enter(m) {
    const g = m.geometry; let e = known.get(g); const v = g.attributes.position.version + (g.index?.version || 0) * 1e4; if (e) { if (e.v !== v) { e.v = v; if (++e.moved > 6) e.never = true; shed(e); } return e; }
    m.matrixWorld.decompose(spot, turn, size); g.addEventListener("dispose", () => { shed(e); known.delete(g); }); known.set(g, e = { g, v, moved: 0, lods: [], asked: new Set(), scale: Math.max(.05, Math.abs(size.x)), count: count(g), edge: grounds.has(m), cut: cuts.get(m) }); return e;
  }
  const fit = m => { const g = m.geometry, k = m.material, p = g?.attributes?.position; return !!p && !g.isInstancedBufferGeometry && !p.isInterleavedBufferAttribute && !g.morphAttributes.position && (Array.isArray(k) ? g.groups.length > 0 : !g.groups.length && !k.transparent && !k.wireframe && !k.isShaderMaterial) && (g.drawRange.count === Infinity || grounds.has(m)) && !g.attributes.wound; };
  let grounds = new Set(), cuts = new Map(); function sweep() {
    heavy = []; minor = []; if (typeof airFleet !== "undefined") for (const b of airFleet) if (b.g?.cloth) b.g.cloth.userData.fine = true; // painted cloth keeps its pattern
    grounds = new Set(); cuts = new Map(); for (const c of chunks.values()) { grounds.add(c.land); if (!c.land.geometry.groups.length) cuts.set(c.land, c.detailStart); } scene.traverseVisible(m => { if (!m.isMesh || m.userData.whole) return; const n = m.geometry ? count(m.geometry) / 3 * (m.isInstancedMesh ? m.count : 1) : 0; if (n > LEAST && fit(m) && (!m.isInstancedMesh || count(m.geometry) > 90)) heavy.push(m); else if (n > 40 && !m.isInstancedMesh && !m.isSkinnedMesh && !grounds.has(m) && m.geometry.attributes?.position && !m.children.length && m.renderOrder === 0) minor.push(m); });
  }
  // How far off its nearest part is, as the eye sees it: a telescope brings it closer.
  let lens = 1; function away(m) { const s = m.isInstancedMesh ? (m.boundingSphere || (m.computeBoundingSphere(), m.boundingSphere)) : (m.geometry.boundingSphere || (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere)); box.copy(s).applyMatrix4(m.matrixWorld); return Math.max(0, box.center.distanceTo(cam.position) - box.radius) * lens; }
  function work(ms) { const end = performance.now() + ms; while (performance.now() < end) { if (!job) { if (!queue.length) return false; const [e, l] = queue.shift(); if (e.never) continue; job = reduce(e, l); } try { if (job.next().done) job = null; } catch (err) { console.error("A distant drawing failed", err); job = null; } } return true; }
  // ---- The governor ----
  // coarse: how many pixels a cell may cover. Quality sets where it starts, the pace decides the rest.
  const start_ = [2.2, 1.35, .9], most = [5.5, 5, 4.6], least = [.50, .52, .56]; let coarse = start_[prefs.quality] ?? 1.35, level_ = prefs.quality, spent = 0, frames = 0, calm = 0, triangles = 0, rest = 0;
  const chip = (() => { try { const g = renderer.getContext(), e = g.getExtension("WEBGL_debug_renderer_info"); return String(e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)); } catch { return ""; } })(), small = /Intel(?!.*Arc)|SwiftShader|llvmpipe|Basic Render|Mali|Adreno|PowerVR|Vega (?:[2-9]|1[01])\b|Radeon\(TM\) Graphics|GeForce (?:MX|9[14]0M|8\d0M)/i.test(chip);
  // seconds: true time since the last frame. Two slow spells in a row lower the load, a long easy one raises it.
  function pace(seconds) {
    if (level_ !== qualityIndex) { level_ = qualityIndex; begin(level_); resize(); rest = 3; } if (!prefs.auto || !active || document.hidden || seconds > .4) { spent = frames = 0; return; } if ((rest -= seconds) > 0) return; spent += seconds; frames++; if (spent < 1.6) return; const fps = frames / spent; spent = frames = 0; const c_ = coarse, want = prefs.fps && prefs.fps < 45 ? prefs.fps - 3 : 34, was = resolutionFactor;
    if (fps < want) { calm = 0; const far = fps < want * .6; if (coarse < most[level_]) coarse = min(most[level_], coarse * (far ? 1.6 : 1.25)); if (far || coarse >= most[level_] * .7) resolutionFactor = max(least[level_], resolutionFactor - (far ? .16 : .09)); rest = .8; }
    else if (fps > 54 || prefs.fps && fps > prefs.fps - 2) { if (++calm > 9) { calm = 6; if (resolutionFactor < 1) resolutionFactor = min(1, resolutionFactor + .06); else coarse = max(start_[level_], coarse / 1.12); } } else calm = 0;
    if (was !== resolutionFactor || c_ !== coarse) learn(); if (was !== resolutionFactor) { if (filmPass.high()) redraw = true; else resize(); }
  }
  function frame() { if (!on) return; if (t > sweepAt || t < sweepAt - 5) { sweepAt = t + .9; sweep(); } work(coarse > 1.5 ? 2.4 : 1.4); }
  const swapped = [], hidden_ = [], back = () => { while (swapped.length) { const g = swapped.pop(); swapped.pop().geometry = g; } while (hidden_.length) hidden_.pop().visible = true; };
  // The drawing for one level, or the nearest finer one that is ready.
  function drawing(e, l) { if (!e.asked.has(l)) { e.asked.add(l); queue.push([e, l]); } let o = e.lods[l]; for (let i = l - 1; !o && i >= 0; i--) o = e.lods[i]; return o; }
  function lighten() {
    lens = Math.tan(cam.fov * Math.PI / 360) / .77; const h = Math.max(200, drawnHeight()), pixel = 2 * .77 / h * coarse; // metres per pixel at one metre, times what we allow
    for (const m of heavy) {
      if (!m.visible || !m.parent || !fit(m)) continue; const e = enter(m); if (e.never) continue; const land = grounds.has(m), d = m.isSkinnedMesh ? Math.max(.5, spot.setFromMatrixPosition(m.matrixWorld).distanceTo(cam.position) - .6) * lens : away(m), cell = d * pixel, top = m.isSkinnedMesh ? 3 : land ? 6 : m.userData.fine ? 2 : 5; let l = -1; while (l < top && cell > CELLS[l + 1]) l++; e.level = l; seen.set(m, e); if (l < 0 || land && l < 2) continue;
      const o = drawing(e, l); if (o) { if (land) { const far = m.geometry.drawRange.count !== Infinity; if (far && !o.mark && !o.groups.length) continue; o.setDrawRange(0, far && o.mark ? o.mark : Infinity); } swapped.push(m, m.geometry); m.geometry = o; }
    }
    // Things that would cover less than a speck are not sent at all.
    for (const m of minor) if (m.visible && m.parent) { const s = m.geometry.boundingSphere || (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere); box.copy(s).applyMatrix4(m.matrixWorld); const d = box.center.distanceTo(cam.position) * lens; if (box.radius < d * pixel * .9) { m.visible = false; hidden_.push(m); } }
  }
  const draw = renderer.render; renderer.render = function (s, c) { if (s !== scene || !on || c !== cam) return draw.call(this, s, c); lighten(); try { const r = draw.call(this, s, c); triangles = renderer.info.render.triangles; return r; } finally { back(); } };
  // A shadow is no sharper than its own grid, some five centimetres, so it can be cast by a lighter
  // drawing than the one seen. The picture has already chosen its models when this runs.
  const cast = renderer.shadowMap.render; renderer.shadowMap.render = function (l, s, c) { if (s !== scene || !on || c !== cam || !this.needsUpdate) return cast.call(this, l, s, c); const was = []; for (const m of heavy) { if (!m.castShadow || m.isSkinnedMesh || grounds.has(m)) continue; const e = seen.get(m); if (!e || e.never) continue; const q = e.level >= 2 ? e.level : 2, o = e.lods[q] || drawing(e, q); if (o && o !== m.geometry) { was.push(m, m.geometry); m.geometry = o; } } try { return cast.call(this, l, s, c); } finally { while (was.length) { const g = was.pop(); was.pop().geometry = g; } } };
  // While the world is being prepared there is time to make all of the first view's drawings.
  async function ready(ms = 4000) { const end = performance.now() + ms; sweep(); lighten(); back(); while (performance.now() < end && !active && work(14)) await new Promise(r => setTimeout(r, 0)); }
  // Painted textures live on the graphics card. Their copy in memory goes once they are there, and
  // is painted again only if the card ever forgets them.
  const lean_ = []; function lean(tex, again) { tex.onUpdate = () => { tex.onUpdate = null; if (tex.image?.data) { tex.image = { width: tex.image.width, height: tex.image.height, data: null }; lean_.push([tex, again]); } }; return tex; }
  renderer.domElement.addEventListener("webglcontextrestored", () => { for (const [tex, again] of lean_.splice(0)) { const fresh = again(); tex.image = fresh.image; tex.needsUpdate = true; lean(tex, again); } });
  // A small chip starts with larger cells and a slightly smaller picture, on whatever setting the
  // player chose: the look of the setting stays, and what a small screen cannot show is left out.
  const learned = (() => { try { const l = JSON.parse(localStorage.getItem("evermere.pace")); return l && l.chip === chip ? l.q : {}; } catch { return {}; } })();
  const begin = q => { const l = learned[q]; coarse = l ? min(most[q], max(start_[q], l[0])) : small ? 2.4 : start_[q]; resolutionFactor = l ? min(1, max(least[q], l[1])) : small ? .8 : 1; };
  // What ran evenly last time is where the next visit starts.
  function learn() { learned[level_] = [+coarse.toFixed(2), +resolutionFactor.toFixed(2)]; try { localStorage.setItem("evermere.pace", JSON.stringify({ chip, q: learned })); } catch {} } begin(prefs.quality);
  return { frame, pace, about: m => seen.get(m), lean, reduce, ready, chip, small, CELLS, get heavy() { return heavy; }, get minor() { return minor; }, get saved() { return saved; }, get triangles() { return triangles; }, get coarse() { return coarse; }, set coarse(v) { coarse = v; }, get idle() { return !job && !queue.length; }, set on(v) { on = v; }, get on() { return on; } };
})();
