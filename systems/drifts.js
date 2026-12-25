// Snow with depth. A fine sheet lies over the ground round the traveller and keeps
// what is pressed into it: boots, hooves, bodies, shot and the melt round a fire.
// Heights and marks live in two wrapping textures, so moving on costs only the new rows.
const drifts = (() => {
  const V = (...a) => new Vec(...a), N = 160, CELL = .16, SPAN = N * CELL, M = 512, PX = SPAN / M, DEEP = .24, STEP = 8, mod = (a, n) => ((a % n) + n) % n;
  const land = new Float32Array(N * N * 4), marks = new Uint8Array(M * M).fill(128), landT = new T.DataTexture(land, N, N, T.RGBAFormat, T.FloatType), markT = new T.DataTexture(marks, M, M, T.RedFormat);
  for (const q of [landT, markT]) { q.wrapS = q.wrapT = T.RepeatWrapping; q.needsUpdate = true; } markT.magFilter = markT.minFilter = T.LinearFilter; markT.unpackAlignment = 1;
  const own = { landT: { value: landT }, markT: { value: markT }, midpoint: { value: V() }, lie: { value: 0 }, clock: time }; let ci = null, cj = null, dirty = false, refill = 0;
  const geo = new T.BufferGeometry(); { const p = new Float32Array(N * N * 3), n = new Float32Array(N * N * 3), I = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { p.set([i * CELL, 0, j * CELL], (j * N + i) * 3); n[(j * N + i) * 3 + 1] = 1; if (i < N - 1 && j < N - 1) { const a = j * N + i; I.push(a, a + N, a + 1, a + 1, a + N, a + N + 1); } } geo.setAttribute("position", new T.BufferAttribute(p, 3)); geo.setAttribute("normal", new T.BufferAttribute(n, 3)); geo.setIndex(I); }
  const mat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .82, metalness: 0 }); mat.customProgramCacheKey = () => "drifts";
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, own); const share = `uniform sampler2D landT,markT;uniform vec3 midpoint;uniform float lie,clock;varying vec3 vS;varying float vC;
      float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
      vec2 landAt(vec2 w){return texture2D(landT,(floor(w/${CELL}+.5)+.5)/${N.toFixed(1)}).rg;}float mark(vec2 w){return (texture2D(markT,w/${SPAN.toFixed(3)}).r-.50196)*2.;}
      float cover(vec2 w,float c){vec2 d=abs(w-midpoint.xz);return c*lie*(1.-smoothstep(${(SPAN / 2 - 3.2).toFixed(2)},${(SPAN / 2 - .5).toFixed(2)},max(d.x,d.y)));}
      float depthAt(vec2 w,float c){float m=mark(w);return ${DEEP}*c*(.72+.42*n1(w*.42)+.14*n1(w*1.9))*(1.-max(0.,m)*.93)+max(0.,-m)*.11*c;}\n`;
    s.vertexShader = share + s.vertexShader.replace("#include <beginnormal_vertex>", `vec2 w_=(modelMatrix*vec4(position,1.)).xz;vec2 L=landAt(w_);{float q=0.;for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++)q+=landAt(w_+vec2(float(i),float(j))*${(CELL).toFixed(2)}).y;q/=25.;L.y=smoothstep(.34,.92,q+.22*(n1(w_*2.3)-.5)*step(q,.97));}float e=${CELL.toFixed(2)};vec3 objectNormal=normalize(vec3(landAt(w_-vec2(e*3.,0.)).x-landAt(w_+vec2(e*3.,0.)).x,e*6.,landAt(w_-vec2(0.,e*3.)).x-landAt(w_+vec2(0.,e*3.)).x));`)
      .replace("#include <begin_vertex>", "float c_=cover(w_,L.y);vC=c_;vec3 transformed=vec3(position.x,L.x+depthAt(w_,c_)-.045*(1.-smoothstep(0.,.25,c_)),position.z);vS=vec3(w_.x,transformed.y,w_.y);");
    s.fragmentShader = share + s.fragmentShader.replace("#include <color_fragment>", `if(vC<.05+.10*n1(vS.xz*9.))discard;float m0=mark(vS.xz),press_=max(0.,m0);float grain_=n1(vS.xz*31.)*.5+n1(vS.xz*73.)*.5;
        diffuseColor.rgb=mix(vec3(.90,.93,.985),vec3(.62,.73,.90),press_*.75)*(.93+.10*grain_);diffuseColor.rgb*=1.-.40*press_*smoothstep(.25,1.,press_);diffuseColor.rgb*=1.+.10*max(0.,-m0);`)
      .replace("#include <normal_fragment_maps>", `{float e=${(PX * 1.1).toFixed(4)},far=length(vS-cameraPosition),k=1.-smoothstep(9.,16.,far);vec2 g_=vec2(depthAt(vS.xz-vec2(e,0.),vC)-depthAt(vS.xz+vec2(e,0.),vC),depthAt(vS.xz-vec2(0.,e),vC)-depthAt(vS.xz+vec2(0.,e),vC))/(2.*e);
        g_+=k*.10*vec2(n1(vS.xz*17.+3.)-.5,n1(vS.xz*17.+41.)-.5)+.05*k*vec2(cos(vS.z*9.+vS.x*2.+3.*n1(vS.xz)),0.);vec3 wn=inverseTransformDirection(normal,viewMatrix);wn=normalize(wn+vec3(g_.x,0.,g_.y));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`)
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
        {float far=length(vS-cameraPosition);vec3 v_=normalize(cameraPosition-vS),wn=inverseTransformDirection(normal,viewMatrix);
         // Light scatters through the grains: shadows stay blue, and crystals flash as the eye moves.
         reflectedLight.indirectDiffuse*=vec3(.94,1.,1.10)*(1.-.38*max(0.,mark(vS.xz)));
         #if NUM_DIR_LIGHTS>0
         // The wall on the sunny side throws its shadow into the hole.
         if(far<13.){vec3 s_=inverseTransformDirection(directionalLights[0].direction,viewMatrix);vec2 to_=s_.xz/max(.05,length(s_.xz));float h0=depthAt(vS.xz,vC),block=0.;for(int i=1;i<5;i++){float d_=float(i)*.055;block=max(block,depthAt(vS.xz+to_*d_,vC)-h0-d_*s_.y/max(.05,length(s_.xz)));}reflectedLight.directDiffuse*=1.-.80*smoothstep(.004,.05,block);}
         #endif
         #if NUM_DIR_LIGHTS>0
         vec2 cell=floor(vS.xz*95.);float r=h1(cell);vec3 facet=normalize(wn+.9*(vec3(h1(cell+3.),h1(cell+7.),h1(cell+11.))-.5));vec3 l_=inverseTransformDirection(directionalLights[0].direction,viewMatrix);float glint=step(.93,r)*pow(max(0.,dot(facet,normalize(l_+v_))),90.);
         reflectedLight.directSpecular+=directionalLights[0].color*glint*2.6*(1.-smoothstep(5.,13.,far));
         #endif
        }`);
  };
  const sheet = new T.Mesh(geo, mat); sheet.frustumCulled = false; sheet.receiveShadow = true; sheet.raycast = () => {}; sheet.visible = false; scene.add(sheet);
  // Where it can lie: open, not too steep, off the rails, floors, water and boulders.
  const snowy = (u, v, h) => { const p = province(u, v); if (p === 3 || jungleness(u, v) > .15) return 0; if (day % 4 === 3) return 1; if (h > 26) return min(1, (h - 26) / 3); if (p !== 2) return 0; let q = ((u + 144 + 24 * sin(v / 70)) / 288) % 1; q -= floor(q); return min(1, min(q, 1 - q) * 20); };
  function lies(u, v, h) { if (h < .55 || scarDrop && scars.bowlAt(u, v, .5)) return 0; const full = snowy(u, v, h); if (full <= .02) return 0; const sx = ground(u + .5, v) - ground(u - .5, v), sz = ground(u, v + .5) - ground(u, v - .5), g = hypot(sx, sz); let c = 1 - smooth(max(0, min(1, (g - .62) / .5))); if (c <= 0) return 0; if (terraces.some(p => p.near(u, v, .3)) || civic.paved?.(u, v)) return 0; const q = railPath.near(u, v, spot_); if (q && q.d < 5.6) return 0; if (benchTop(u, v) > h || wharf(u, v) > h || spans.surface(u, v, h + 1) > h + .1 || works.surface(u, v, h + 1) > h + .1) return 0;
    for (const o of near_) { const d = hypot(o.x - u, o.z - v), r = o.solid ? 0 : o.hall ? 0 : o.r || 0; if (o.solid && abs(u - o.x) < o.solid.a + .2 && abs(v - o.z) < o.solid.b + .2) return 0; if ((o.open || o.door || o.keep) && d < 7) { if (o.hall ? abs(u - o.x) < (o.hall.width || 4) + .5 && v > o.z - (o.hall.back || 4) - .5 && v < o.z + 3.4 : d < (o.keep ? 6.4 : 3.2)) return 0; } if (r && d < r + .5) c *= .35 + .65 * min(1, max(0, (d - r) / .5)); } return c * full; }
  const spot_ = {}; let near_ = [];
  function cell(i, j) { const u = i * CELL, v = j * CELL, h = ground(u, v), k = (mod(j, N) * N + mod(i, N)) * 4; land[k] = h; land[k + 1] = lies(u, v, h); }
  function wipe(u0, u1, v0, v1) { for (let b = floor(v0 / PX); b < v1 / PX; b++) for (let a = floor(u0 / PX); a < u1 / PX; a++) marks[mod(b, M) * M + mod(a, M)] = 128; }
  function follow() {
    const ni = floor(x / CELL / STEP) * STEP - N / 2, nj = floor(z / CELL / STEP) * STEP - N / 2; if (ni === ci && nj === cj) return; near_ = neighbourhood.flatMap(c => c.objects.filter(o => !o.gone && abs(o.x - x) < 24 && abs(o.z - z) < 24 && (o.r > .25 || o.solid || o.open || o.door || o.keep)));
    const all = ci === null || abs(ni - ci) >= N || abs(nj - cj) >= N; if (all) { marks.fill(128); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) cell(ni + i, nj + j); }
    else { if (ni !== ci) { const a = ni > ci ? ci + N : ni, b = ni > ci ? ni + N : ci; for (let i = a; i < b; i++) for (let j = 0; j < N; j++) cell(i, nj + j); wipe(a * CELL, b * CELL, nj * CELL, (nj + N) * CELL); } if (nj !== cj) { const a = nj > cj ? cj + N : nj, b = nj > cj ? nj + N : cj; for (let j = a; j < b; j++) for (let i = 0; i < N; i++) cell(ni + i, j); wipe(ni * CELL, (ni + N) * CELL, a * CELL, b * CELL); } }
    ci = ni; cj = nj; sheet.position.set(ni * CELL, 0, nj * CELL); own.midpoint.value.set((ni + N / 2) * CELL, 0, (nj + N / 2) * CELL); landT.needsUpdate = true; dirty = true;
  }
  // After a blast the sheet is laid again over the new shape of the ground.
  function refresh(u, v, r) { if (ci === null) return; for (let j = max(cj, floor((v - r) / CELL)); j <= min(cj + N - 1, (v + r) / CELL); j++) for (let i = max(ci, floor((u - r) / CELL)); i <= min(ci + N - 1, (u + r) / CELL); i++) cell(i, j); landT.needsUpdate = true; }
  const coverAt = (u, v) => { if (!sheet.visible || abs(u - own.midpoint.value.x) > SPAN / 2 - 1 || abs(v - own.midpoint.value.z) > SPAN / 2 - 1) return 0; return land[(mod(Math.round(v / CELL), N) * N + mod(Math.round(u / CELL), N)) * 4 + 1] * own.lie.value; };
  // Press an oval into the snow. What is pushed out stands up as a rim round it.
  function stamp(u, v, rx, rz, turn = 0, deep = 1, rim = .5) {
    if (coverAt(u, v) < .05) return false; const c = cos(turn), s = sin(turn), R = max(rx, rz) * 1.55 + PX, a0 = floor((u - R) / PX), a1 = Math.ceil((u + R) / PX), b0 = floor((v - R) / PX), b1 = Math.ceil((v + R) / PX);
    for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) { const dx = (a + .5) * PX - u, dz = (b + .5) * PX - v, p = (dx * c - dz * s) / rx, q = (dx * s + dz * c) / rz, d = hypot(p, q) + .10 * (hash(a, b) - .5); if (d > 1.5) continue; const k = mod(b, M) * M + mod(a, M), was = marks[k]; if (d < 1) { const m = 128 + 127 * deep * min(1, (1 - d) * 3.2); if (m > was) marks[k] = m; } else if (was <= 140) marks[k] = min(was, 128 - 105 * rim * deep * (1 - (d - 1) / .5) * (d - .98 > 0 ? 1 : 0)); }
    dirty = true; return true;
  }
  // Everyone who walks leaves a line of steps, set down by distance and not by time.
  const gait = new WeakMap(); function walker(key, u, v, h, kind) { if (abs(ground(u, v) - h) > .3) return; const g = gait.get(key); if (!g) { gait.set(key, { u, v, s: 1, d: 0 }); return; } const dx = u - g.u, dz = v - g.v, d = hypot(dx, dz), stride = { person: .68, big: .52, small: .30 }[kind]; if (d > 4) { g.u = u; g.v = v; return; } if (d < stride) return; g.u = u; g.v = v; g.s = -g.s; const a = Math.atan2(dx, dz), w = { person: .10, big: .17, small: .08 }[kind], r = { person: [.062, .150], big: [.075, .085], small: [.036, .044] }[kind];
    for (const [f, s] of kind === "person" ? [[0, g.s]] : [[.45, g.s], [-.45, -g.s]]) stamp(u + sin(a) * f + cos(a) * w * s, v + cos(a) * f - sin(a) * w * s, r[0], r[1], a, kind === "small" ? .8 : 1, .45); }
  function frame(dt) {
    const want = (snowfall.value || ground(x, z) > 26) && qualityIndex > 0 && realm === "home" && !inside && !swim && y - ground(x, z) < 30; own.lie.value = mix(own.lie.value, want ? 1 : 0, 1 - Math.exp(-(dt || .016) * 1.2)); sheet.visible = own.lie.value > .02 && realm === "home" && !inside; if (!sheet.visible) { ci = null; return; } if (frame.day !== day) { frame.day = day; ci = null; } follow(); if (!dt) return;
    const g0 = ground(x, z); if (feel.sliding && y - g0 < .3) stamp(x, z, .26, .42, Math.atan2(travelX, travelZ), .9, .8);
    if (mounted) walker(mounted, x, z, y, "big"); for (const o of touch.near()) if (o !== mounted) walker(o, o.x, o.z, o.y, o.name === "Wayfarer" ? "person" : ["Horse", "Stag", "Bear", "Dune oryx", "Alpine ibex", "Tiger", "Snow tiger"].includes(o.name) ? "big" : "small");
    for (const D of ragdoll.dolls.values()) { if (D.asleep && D.printed) continue; if (hypot(D.p[0].x - x, D.p[0].z - z) > 11) continue; D.printed = D.asleep; for (const [i, r] of [[0, .20], [1, .22], [2, .12], [9, .10], [10, .08], [12, .10], [13, .08], [5, .06], [8, .06]]) { const p = D.p[i]; if (p.y - ground(p.x, p.z) < .30) stamp(p.x, p.z, r, r, 0, .95, .55); } }
    for (const f of blaze.lit) { const o = f.o; if (hypot(o.x - x, o.z - z) < 11) { const r = (o.r || .5) + min(1.3, f.age * .06); stamp(o.x, o.z, r, r, 0, min(1, f.age * .12), 0); } } for (const f of fires) if (hypot(f.o.x - x, f.o.z - z) < 11) stamp(f.o.x, f.o.z, .5 + min(.9, f.age * .05), .5 + min(.9, f.age * .05), 0, min(1, f.age * .15), 0);
    // Falling and drifting snow slowly closes the marks again.
    refill += dt * M * M / 260; if (refill > 4096) { let n = floor(refill); refill = 0; for (; n > 0; n--) { const k = frame.at = ((frame.at || 0) + 97) % (M * M), m = marks[k]; if (m > 128) marks[k] = max(128, m - 3); else if (m < 128) marks[k] = min(128, m + 3); } }
    if (dirty) { markT.needsUpdate = true; dirty = false; }
  }
  // A boot of the traveller's own, called from the stride. Powder jumps from the toe.
  function boot(u, v, turn, fast) { if (!stamp(u, v, .068, .165, turn, 1, .55)) return false; if (typeof blaze !== "undefined" && fast > 2.5) for (let i = 0; i < 2; i++) blaze.puff(V(u, ground(u, v) + .16, v), V(-sin(yaw) * fast * .22 + (Math.random() - .5) * .5, .7 + Math.random() * .5, -cos(yaw) * fast * .22 + (Math.random() - .5) * .5), { from: .05, to: .32, life: .55, alpha: .5, rise: -1.6, drag: 2.2, tint: 0xf4f8ff, drift: .3 }); return true; }
  // Shot and falling things punch a hole and throw powder.
  function hit(p, size = .06) { if (!stamp(p.x, p.z, size, size, 0, 1, .7)) return false; { const n = min(9, 2 + floor(size * 16)); impacts.chip(p, V(0, 1, 0), n, 0xeef4fb, { size: .018 + size * .05, speed: 2 + size * 5, spread: .9, bounce: 0, life: 5 }); for (let i = 0; i < n; i++) { const a = Math.random() * tau, d = size * (1.6 + 2.4 * Math.random()); stamp(p.x + cos(a) * d, p.z + sin(a) * d, .02 + size * .05, .02 + size * .05, a, .35, .4); } } for (let i = 0; i < 4 + size * 40; i++) blaze.puff(p, V((Math.random() - .5) * 3 * (1 + size * 4), 1 + Math.random() * 3 * (1 + size * 2), (Math.random() - .5) * 3 * (1 + size * 4)), { from: .05 + size * .5, to: .3 + size * 2.4, life: .5 + Math.random() * .6, alpha: .7, rise: -2.2, drag: 2.4, tint: 0xf4f8ff, drift: .4 }); return true; }
  return { refresh, frame, stamp, boot, hit, coverAt, sheet, marks, get lying() { return own.lie.value; }, depth: DEEP };
})();
