// Everything the world can show is shown once behind the title page. Shaders are
// built, textures sent and shapes stored before the first step is taken, so the
// first shot, the first drawn sword and the first fire arrive without a pause.
const rehearsal = (() => {
  const wings = new T.Group(), props = []; let state = "waiting", share = 0; wings.name = "wings"; wings.visible = false; scene.add(wings);
  // Something made on the spot in play leaves a stand-in here, so its shader is never let go.
  function keep(o) { o.traverse?.(q => { q.frustumCulled = false; q.raycast = () => {}; }); wings.add(o); return o; }
  const call = f => props.push(f);
  const tri = new T.PlaneGeometry(.01, .01);
  call(() => { for (const o of [drone.build().root, ...Object.values(drone.kit())]) o.traverse(m => { if (m.isMesh) keep(new T.Mesh(m.geometry, m.material)); }); });
  call(() => { for (const id of ["rifle", "sniper", "revolver", "shotgun", "caster", "carbine", "crossbow", "bow", "axe", "spade", "pick", "sword", "knife", "seeds", "frag", "firepot", "smokepot", "powderball"]) try { const m = armory.build(id); m.traverse(o => { if (o.isMesh) keep(new T.Mesh(o.geometry, o.material)); }); } catch {} });
  call(() => { for (const n of ["Stag", "Wolf", "Horse", "Bear", "Tiger", "Rabbit", "Fox", "Alpine ibex", "Snow tiger"]) try { const q = new T.Vector4(), m = animatedMaterial(n, q), src = [...chunks.values()].flatMap(c => c.actors).find(a => a.name === n)?.body.geometry; const o = new T.Mesh(src || horse(0x935237).geometry || tri, m); o.customDepthMaterial = m.userData.shade; o.castShadow = o.receiveShadow = true; keep(o); } catch {} });
  call(() => { const m = o => keep(new T.Mesh(tri, o)), S = o => { const s = new T.Sprite(o); keep(s); }, map = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); map.needsUpdate = true;
    for (const blend of [T.NormalBlending, T.AdditiveBlending]) for (const tex of [null, map]) for (const fog of [true, false]) for (const tone of [true, false]) { const o = { transparent: true, depthWrite: false, blending: blend, fog, toneMapped: tone, ...(tex ? { map: tex } : {}) }; if (tone || blend === T.AdditiveBlending) { m(new T.MeshBasicMaterial(o)); m(new T.MeshBasicMaterial({ ...o, side: T.DoubleSide })); m(new T.MeshBasicMaterial({ ...o, vertexColors: true })); S(new T.SpriteMaterial(o)); } }
    m(new T.MeshBasicMaterial()); m(new T.MeshBasicMaterial({ side: T.DoubleSide })); for (const side of [T.FrontSide, T.DoubleSide]) for (const flatShading of [true, false]) { m(new T.MeshStandardMaterial({ side, flatShading })); m(new T.MeshStandardMaterial({ side, flatShading, vertexColors: true })); m(new T.MeshLambertMaterial({ side, flatShading })); m(new T.MeshLambertMaterial({ side, flatShading, vertexColors: true })); m(new T.MeshStandardMaterial({ side, flatShading, transparent: true })); } });
  // Two passes: ask for every shader at once and let the driver work in parallel, then
  // draw a small frame with nothing hidden, which stores shapes and textures too.
  async function run() {
    if (state !== "waiting") return; state = "building"; const note = document.createElement("small"), tell = s => { note.textContent = s; }; note.id = "getReady"; note.style.cssText = "display:block;margin-top:10px;opacity:.85"; start.after(note); tell("Preparing the world");
    const begun = performance.now(), enough = () => active || performance.now() - begun > 30e3;
    try {
      await Promise.all([finish.ready, dynamics.ready, figures.ready, fauna.ready, craft.ready, typeof legion !== "undefined" && legion.ready]); for (const o of [foundry, ...annex.list]) if (!active) { try { o.raise?.(); } catch (e) { console.warn("Rehearsal", e); } await new Promise(r => setTimeout(r, 0)); }
      for (const f of props) try { f(); } catch (e) { console.warn("Rehearsal", e); }
      const drawn = renderer.info.render.frame, since = performance.now(); redraw = true; while (renderer.info.render.frame < drawn + 2 && performance.now() - since < 2500 && !active) { redraw = true; await new Promise(r => setTimeout(r, 30)); } lamps.frame(); const hidden = [], size = renderer.getSize(new T.Vector2()), ratio = renderer.getPixelRatio();
      const open_ = () => scene.traverse(o => { if (o.isLight) return; if (!o.visible) { hidden.push(o); o.visible = true; } }), shut = () => { for (const o of hidden) o.visible = false; hidden.length = 0; };
      const mats = filmPass.compile(); let n = mats.size; const left = new Set(mats); while (left.size && !enough()) { for (const m of left) if (renderer.properties.get(m).currentProgram?.isReady?.() !== false) left.delete(m); share = 1 - left.size / n; tell("Preparing the world " + Math.round(share * 80) + "% · wait for the smoothest start"); if (left.size) await new Promise(r => setTimeout(r, 30)); }
      // Drawn in slices, so the page stays alive.
      const veil = document.createElement("canvas"); veil.width = canvas.width; veil.height = canvas.height; lamps.frame(); filmPass.render(); veil.getContext("2d").drawImage(canvas, 0, 0); veil.style.cssText = "position:fixed;inset:0;width:100%;height:100%"; canvas.after(veil);
      const loose = []; scene.traverse(o => { if (o.frustumCulled && (o.isMesh || o.isPoints || o.isSprite)) { o.frustumCulled = false; loose.push(o); } }); open_(); const wanted = []; scene.traverse(o => { if (o.isMesh || o.isPoints || o.isSprite) wanted.push([o, o.layers.mask]); }); const step = 90;
      for (let i = 0; i < wanted.length && !enough(); i += step) { for (let k = 0; k < wanted.length; k++) wanted[k][0].layers.set(k >= i && k < i + step ? 0 : 30); renderer.shadowMap.needsUpdate = true; filmPass.peek(); tell("Preparing the world " + Math.round(80 + 20 * i / wanted.length) + "% · wait for the smoothest start"); await new Promise(r => setTimeout(r, 0)); }
      for (const [o, m] of wanted) o.layers.mask = m; veil.remove(); for (const o of loose) o.frustumCulled = true; shut(); wings.visible = false;
    } catch (e) { console.warn("Rehearsal ended early", e); }
    state = "ready"; note.remove(); redraw = true;
  }
  // A new quality level draws to a different place and needs its own set. Ask for all of them together.
  function switched() { if (state === "building") return; if (!active) { state = "waiting"; run(); } else try { filmPass.compile(); } catch {} }
  return { run, switched, keep, call, wings, get state() { return state; }, get share() { return share; } };
})();
