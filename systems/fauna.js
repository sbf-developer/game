// Sculpted animals replace the simple meshes in place. Every clone shares the
// original geometry object, so gait shaders, pivots, tack points and AI remain.
const fauna = (() => {
  let loaded = false; const wild = {}, horses = {};
  const coats = new Map([[0xf3e7d0, "grey"], [0x935237, "bay"], [0x523731, "dark"], [0xe8ddc8, "cream"], [0x9c5e37, "chestnut"]]);
  const swap = (g, d) => { for (const k of ["position", "normal", "color"]) g.setAttribute(k, d[k]); if (g.attributes.uv) g.deleteAttribute("uv"); g.setIndex(d.index); g.setDrawRange(0, Infinity); g.boundingBox = g.boundingSphere = null; g.computeBoundingSphere(); g.dispose(); };
  function unpack(raw) {
    const types = { "<i2": Int16Array, "<u2": Uint16Array, "|i1": Int8Array, "|u1": Uint8Array }, read = ([o, n, k]) => new types[k](raw, o, n), tone = new Float32Array(256).map((_, i) => { const c = i / 255; return c < .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
    const model = d => { const p = Float32Array.from(read(d.p), v => v / 32767 * d.s), c = Float32Array.from(read(d.c), v => tone[v]); return { position: new T.BufferAttribute(p, 3), normal: new T.BufferAttribute(Float32Array.from(read(d.n), v => v / 127), 3), color: new T.BufferAttribute(c, 3), index: new T.BufferAttribute(read(d.i), 1) }; };
    for (const [k, d] of Object.entries(faunaPack.meta.wild)) wild[k] = model(d);
    for (const [k, h] of Object.entries(faunaPack.meta.horse)) { horses[k] = {}; for (const [n, d] of Object.entries(h)) horses[k][n] = model(d); }
  }
  // Short hair lies back along the body: fine strands, dapples and a soft sunlit edge.
  let hide_; function hide() {
    if (hide_) return hide_; const m = hide_ = new T.MeshStandardMaterial({ vertexColors: true, roughness: .74, side: T.DoubleSide }); m.customProgramCacheKey = () => "horsehide";
    m.onBeforeCompile = s => {
      s.uniforms.grain = { value: grain }; s.vertexShader = "varying vec3 hairAt,hairEye;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nhairAt=position;").replace("#include <project_vertex>", "#include <project_vertex>\nhairEye=-mvPosition.xyz;");
      s.fragmentShader = field + "varying vec3 hairAt,hairEye;\n" + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
        vec2 lay=vec2(hairAt.z*.9-hairAt.y*.35,hairAt.y+hairAt.z*.42+hairAt.x*.6);
        float nearBy=1.-smoothstep(4.,13.,length(hairEye)),lash=n(hairAt.zy*vec2(420.,90.)+hairAt.x*60.)*.62+n(hairAt.zy*vec2(200.,46.)+7.)*.38,dapple=fb(lay*8.5+hairAt.x*5.);
        float dark=dot(diffuseColor.rgb,vec3(.3,.6,.1));
        diffuseColor.rgb*=1.+nearBy*(lash-.5)*.09;
        diffuseColor.rgb*=mix(1.,.80+.40*dapple,smoothstep(.03,.4,dark));`)
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor=clamp(roughness-.30*(1.-smoothstep(.0,.028,dark))+.12*(lash-.5),.12,1.);if(dark<.004)roughnessFactor=.12;")
        .replace("#include <normal_fragment_maps>", `vec3 dpx=dFdx(hairEye),dpy=dFdy(hairEye);float hx=dFdx(lash),hy=dFdy(lash);vec3 r1=cross(dpy,normal),r2=cross(normal,dpx);float dtm=dot(dpx,r1);
          normal=normalize(abs(dtm)*normal-.00030*nearBy*sign(dtm)*(hx*r1+hy*r2)*step(.004,dark));`)
        .replace("#include <opaque_fragment>", `float skim=pow(1.-clamp(abs(dot(normal,normalize(hairEye))),0.,1.),2.6);
          outgoingLight+=diffuseColor.rgb*skim*.55*(reflectedLight.indirectDiffuse+reflectedLight.directDiffuse+.02);
          #include <opaque_fragment>`);
    }; return m;
  }
  function fitHorse(coat, g) {
    g.traverse(o => { if (o.isMesh) { o.material = hide(); o.receiveShadow = true; } });
    const h = horses[coats.get(coat)]; if (!h) return; const [torso, tail, ...legs] = g.children;
    swap(torso.geometry, h.torso); swap(torso.children[0].geometry, h.neck); h.neckAt ??= h.neck.position.clone();
    // Neck vertices are stored about the group origin; its pivot sits at the withers.
    if (!torso.children[0].userData.moved) { torso.children[0].geometry.translate(0, -1.37, -.59); torso.children[0].userData.moved = true; }
    swap(tail.geometry, h.tail); legs.forEach((leg, i) => { swap(leg.geometry, i % 2 ? h.fore : h.hind); swap(leg.children[0].geometry, h.shin); });
  }
  function fitWild(name, m) { const d = wild[name === "Snow tiger" ? "Tiger" : name]; if (d) swap(m.geometry, d); }
  const ready = (async () => {
    const b = atob(faunaPack.data), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
    const raw = await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    if (document.readyState !== "complete") await new Promise(done => addEventListener("load", done, { once: true }));
    unpack(raw); faunaPack.data = null; loaded = true; for (const [c, g] of horseParts) fitHorse(c, g); for (const n in models) if (models[n]) fitWild(n, models[n]); redraw = true;
  })().catch(e => console.warn("Detailed wildlife unavailable, keeping simple animals", e));
  const env = () => { const e = finish.architecture.envMap; if (hide_ && e && hide_.envMap !== e) { hide_.envMap = e; hide_.envMapIntensity = .5; hide_.needsUpdate = true; } };
  return { ready, env, fitHorse, fitWild, get loaded() { return loaded; } };
})();
