// Modelling kit and shared surface shader for built things: ships, airships,
// halls, furniture and range props. The texture set is baked in assets/craft.js.
const craft = (() => {
  const L = { PLANK: 0, TIMBER: 1, SAIL: 2, METAL: 3, PLATE: 4, ROPE: 5, WICKER: 6, PAINT: 7, SILK: 8, SHINGLE: 9, TILE: 10, GLASS: 11 };
  // Metres covered by one repeat of each layer.
  const span = [1.35, .9, 1.9, 1, 3, .16, .52, 1.25, 2.2, 1.8, 1.55, 1.0];
  const sheet = { value: null }, wet = dampGround, evening = { value: 0 }, noHoles = Array.from({ length: 10 }, () => new T.Vector4(0, 0, 0, 0));
  const blank = new T.DataArrayTexture(new Uint8Array(12 * 4).fill(150), 1, 1, 12); blank.needsUpdate = true; sheet.value = blank;
  function surface(cloth = false) {
    const m = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 1, metalness: 1 });
    const own = m.userData.cloth = { holes: { value: cloth ? Array.from({ length: 10 }, () => new T.Vector4()) : noHoles }, limp: { value: 0 }, burn: { value: new T.Vector4(0, 0, 0, 0) }, sagAt: { value: new T.Vector2(4.5, 8.2) } };
    m.customProgramCacheKey = () => "crafted";
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { sheet, dampness: wet, evening, breeze: time, pressure: windPower, grain: { value: grain }, holes: own.holes, limp: own.limp, burn: own.burn, sagAt: own.sagAt });
      s.vertexShader = `attribute vec3 dye;attribute vec4 aux;varying vec3 vDye,vAt,vEyeAt;varying vec4 vAux;varying vec2 vMap;
        uniform float breeze,pressure,limp;uniform vec2 sagAt;\n` + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
        vDye=dye;vAux=aux;vAt=position;vMap=uv;
        if(aux.z>0.)transformed.z-=pressure*aux.z*(.075*sin(breeze*2.7+position.y*1.61)+.026*sin(7.*breeze+position.x*5.));
        else if(aux.z<0.){float f=-aux.z,w=breeze*(5.+4.*pressure)-f*4.2;transformed.x+=f*(.10+.05*pressure)*sin(w);transformed.y-=f*f*.07*(1.3-min(1.,pressure))-f*.03*cos(w*.8);}
        if(limp>0.){float q=clamp((position.y-sagAt.x)/sagAt.y,0.,1.),a=atan(position.x,position.z);
          float fold=sin(a*9.+position.y*1.3)*.5+sin(a*17.-position.y*2.1+breeze*3.)*.3+.35*sin(position.z*1.7+position.y*3.+breeze*4.);
          transformed.xz*=1.-limp*(.42*(1.-q)+.07)+limp*.13*fold*(1.-.5*q);transformed.y-=limp*(.6+.3*fold)*q;}`)
        .replace("#include <project_vertex>", "#include <project_vertex>\nvEyeAt=-mvPosition.xyz;");
      s.fragmentShader = `precision highp sampler2DArray;uniform sampler2DArray sheet;uniform float dampness,evening,limp;uniform vec4 holes[10];uniform vec4 burn;
        varying vec3 vDye,vAt,vEyeAt;varying vec4 vAux;varying vec2 vMap;\n` + field + "\n" + s.fragmentShader
        .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
          float char_=0.,ember=0.;
          for(int i=0;i<10;i++){if(holes[i].w<=0.)continue;float d=distance(vAt,holes[i].xyz);if(d<holes[i].w*2.2){float rag=holes[i].w*(.74+.5*n(vAt.xy*31.+vAt.z*23.+float(i)*7.));if(d<rag)discard;char_=max(char_,1.-smoothstep(rag,rag*1.7,d));}}
          if(burn.w>0.){float d=distance(vAt,burn.xyz)+1.5*fb(vAt.xy*.9+vAt.z*.8)+.35*n(vAt.zy*7.);if(d<burn.w)discard;float rim=d-burn.w;ember=1.-smoothstep(.0,.34,rim);char_=max(char_,1.-smoothstep(.1,1.5,rim));}`)
        .replace("#include <color_fragment>", `float slot=floor(vAux.x+.5),metalPart=vAux.y;vec3 tap=texture(sheet,vec3(vMap,slot)).xyz;
          vec3 body=vDye;float relief=slot<1.5?1.25:slot==6.?1.5:slot>8.5&&slot<10.5?1.5:1.;
          float crisp=1.-smoothstep(28.,90.,length(vEyeAt));body*=1.+relief*(tap.z-.6)*1.5*crisp;
          if(slot==7.)body=mix(body,vec3(.13,.085,.05),(1.-smoothstep(.36,.44,tap.z))*.4);
          if(slot==11.)body=mix(vec3(.035,.036,.04),body,smoothstep(.2,.4,tap.z));
          float soak=dampness*(1.-metalPart)*.32;body*=1.-soak;body=mix(body,vec3(.012,.009,.007),char_*.93);
          diffuseColor.rgb=max(body,vec3(0.));`)
        .replace("#include <roughnessmap_fragment>", `float roughnessFactor=slot==0.?.72-.3*(tap.z-.6):slot==1.?.66-.3*(tap.z-.6):slot==3.?.30-.45*(tap.z-.6):slot==4.?.46-.4*(tap.z-.6):slot==7.?.42:slot==8.?.58:slot==10.?.62:slot==11.?mix(.5,.08,smoothstep(.2,.4,tap.z)):.92;
          roughnessFactor=clamp(roughnessFactor-.3*dampness+char_*.4,.07,1.);`)
        .replace("#include <metalnessmap_fragment>", "float metalnessFactor=metalPart*.92*(1.-char_);")
        .replace("#include <normal_fragment_maps>", `{vec3 q0=dFdx(-vEyeAt),q1=dFdy(-vEyeAt);vec2 s0=dFdx(vMap),s1=dFdy(vMap);vec3 a1=cross(q1,normal),a0=cross(normal,q0);
          vec3 U=a1*s0.x+a0*s1.x,V=a1*s0.y+a0*s1.y;float big=max(dot(U,U),dot(V,V)),sc=big==0.?0.:faceDirection*inversesqrt(big);
          vec2 b=(tap.xy*2.-1.)*(1.-smoothstep(14.,45.,length(vEyeAt)))*(slot==8.?.55:slot==3.?.5:.95);normal=normalize(U*b.x*sc+V*b.y*sc+normal);}`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          totalEmissiveRadiance+=vDye*vAux.w*(.12+evening*2.1)*(slot==11.?smoothstep(.2,.4,tap.z)*(.8+.5*tap.z):1.);
          totalEmissiveRadiance+=vec3(3.4,1.05,.16)*ember*(.55+.45*n(vAt.xy*9.+vAt.z*5.));`)
        .replace("#include <opaque_fragment>", `if(slot==2.||slot==8.)outgoingLight+=diffuseColor.rgb*.30*(reflectedLight.indirectDiffuse+reflectedLight.directDiffuse)+diffuseColor.rgb*.05;
          #include <opaque_fragment>`);
    };
    skins.add(m); return m;
  }
  const skins = new Set(), mat_ = surface(), glassMat = new T.MeshPhysicalMaterial({ color: 0xbfe0e8, transparent: true, opacity: .22, roughness: .04, metalness: 0, side: T.DoubleSide, depthWrite: false }); skins.add(glassMat);
  const ready = new Promise((done, fail) => { const i = new Image(); i.onload = () => done(i); i.onerror = fail; i.src = craftSheet; }).then(i => {
    const c = document.createElement("canvas"); c.width = 512; c.height = 6144; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(i, 0, 0);
    const a = new T.DataArrayTexture(new Uint8Array(g.getImageData(0, 0, 512, 6144).data.buffer), 512, 512, 12);
    a.wrapS = a.wrapT = T.RepeatWrapping; a.magFilter = T.LinearFilter; a.minFilter = T.LinearMipmapLinearFilter; a.generateMipmaps = true; a.anisotropy = min(8, renderer.capabilities.getMaxAnisotropy()); a.needsUpdate = true; sheet.value = a; redraw = true;
  }).catch(e => console.warn("Detailed craft surfaces unavailable", e));

  const V = (...a) => new Vec(...a), tone = new T.Color(), up = V(0, 1, 0);
  class Kit {
    constructor() { this.p = []; this.n = []; this.c = []; this.a = []; this.u = []; this.i = []; this.m = new T.Matrix4(); this.stack = []; this.sway = 0; this.glow = 0; }
    at(x_, y_, z_, rx = 0, ry = 0, rz = 0, s = 1, order = "XYZ") { this.stack.push(this.m.clone()); this.m.multiply(new T.Matrix4().compose(V(x_, y_, z_), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, order)), Array.isArray(s) ? V(...s) : V(s, s, s))); return this; }
    pop() { this.m = this.stack.pop(); return this; }
    // Append an indexed patch. Normals are given or derived from the patch.
    patch(pts, idx, uv, layer, col, metal = 0, normals = null, sway = null, glow = this.glow) {
      const base = this.p.length / 3, q = V(), N = normals || derive(pts, idx), nm = new T.Matrix3().getNormalMatrix(this.m);
      for (let k = 0; k < pts.length; k++) {
        q.set(...pts[k]).applyMatrix4(this.m); this.p.push(q.x, q.y, q.z); q.set(...N[k]).applyMatrix3(nm).normalize(); this.n.push(q.x, q.y, q.z);
        tone.set(Array.isArray(col) ? col[k] : col); this.c.push(tone.r, tone.g, tone.b); this.a.push(layer, metal, sway ? sway[k] : this.sway, glow); this.u.push(uv[k][0] / span[layer], uv[k][1] / span[layer]);
      }
      for (const k of idx) this.i.push(base + k); return this;
    }
    // f(u,v) for u,v in 0..1. Wrapping edges share their normals.
    grid(f, nu, nv, layer, col, o = {}) {
      const pts = [], uv = [], cs = [], sw = o.sway ? [] : null, idx = []; let lu = 0;
      const S = []; for (let j = 0; j <= nv; j++) { const row = []; for (let i = 0; i <= nu; i++) row.push(f(i / nu, j / nv)); S.push(row); }
      const mid = S[nv >> 1], su = [0], sv = [0]; for (let i = 1; i <= nu; i++) su.push(su[i - 1] + dist(mid[i], mid[i - 1])); const mu = nu >> 1; for (let j = 1; j <= nv; j++) sv.push(sv[j - 1] + dist(S[j][mu], S[j - 1][mu]));
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        pts.push(S[j][i]); const a = su[i] * (o.su || 1), b = sv[j] * (o.sv || 1); uv.push(o.uv ? o.uv(i / nu, j / nv, S[j][i]) : o.turn ? [b, a] : [a, b]); cs.push(typeof col === "function" ? col(i / nu, j / nv, S[j][i]) : col); sw?.push(o.sway(i / nu, j / nv, S[j][i]));
        if (i < nu && j < nv && !(o.skip && o.skip(i, j))) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; o.flip ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
      }
      const N = derive(pts, idx); if (o.wrap) for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, m = [0, 1, 2].map(k => N[a][k] + N[b][k]); N[a] = N[b] = m; }
      return this.patch(pts, idx, uv, layer, cs, o.metal || 0, N, sw, o.glow ?? this.glow);
    }
    // Chamfered block; faces stay flat while the bevel catches light.
    box(x_, y_, z_, w, h, d, layer, col, o = {}) {
      const b = o.bevel ?? min(.018, .16 * min(w, h, d)), H = [w / 2, h / 2, d / 2], pts = [], N = [], uv = [], idx = [], at = {}, long = o.along ?? (w >= h && w >= d ? 0 : h >= d ? 1 : 2);
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) for (let f = 0; f < 3; f++) {
        const s = [sx, sy, sz], q = s.map((v, k) => v * (k === f ? H[k] : H[k] - b)); at[sx + "," + sy + "," + sz + "," + f] = pts.length; const M = [0, 0, 0]; M[f] = s[f]; N.push(M);
        const e = [0, 1, 2].filter(k => k !== f), g = e.includes(long) ? long : e[0], c = e.find(k => k !== g); uv.push([q[g] + x_ * .37 + z_ * .71 + y_ * .3, q[c] + y_ * .53 + x_ * .9 + f * .31]); pts.push([q[0] + x_, q[1] + y_, q[2] + z_]);
      }
      const I = (s, f) => at[s.join() + "," + f], face = (a, b_, c, d_, want) => { const A = pts[a], B = pts[b_], C = pts[c], nx = (B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), ny = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), nz = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); nx * want[0] + ny * want[1] + nz * want[2] > 0 ? idx.push(a, b_, c, a, c, d_) : idx.push(a, c, b_, a, d_, c); };
      for (let f = 0; f < 3; f++) for (const s of [-1, 1]) { const [g, c] = [0, 1, 2].filter(k => k !== f), q = (i, j) => { const v = []; v[f] = s; v[g] = i; v[c] = j; return I(v, f); }, w_ = [0, 0, 0]; w_[f] = s; face(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), w_); }
      if (b) for (let e = 0; e < 3; e++) { const [f, g] = [0, 1, 2].filter(k => k !== e); for (const s of [-1, 1]) for (const r of [-1, 1]) { const q = (l, k) => { const v = []; v[e] = l; v[f] = s; v[g] = r; return I(v, k); }, w_ = [0, 0, 0]; w_[f] = s; w_[g] = r; face(q(-1, f), q(1, f), q(1, g), q(-1, g), w_); } }
      if (b) for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) { const a = I([sx, sy, sz], 0), b_ = I([sx, sy, sz], 1), c = I([sx, sy, sz], 2); sx * sy * sz > 0 ? idx.push(a, b_, c) : idx.push(a, c, b_); }
      return this.patch(pts, idx, uv, layer, col, o.metal ?? +(layer === L.METAL), N);
    }
    // Round section along a smoothed path. Radius may vary with 0..1 progress.
    tube(path, r, layer, col, o = {}) {
      const curve = path.length > 2 ? new T.CatmullRomCurve3(path.map(p => V(...p)), !!o.closed) : new T.LineCurve3(V(...path[0]), V(...path[1])), seg = o.seg ?? (path.length > 2 ? path.length * 4 : 1), n = o.n ?? 9, F = curve.computeFrenetFrames(seg, !!o.closed), R = typeof r === "function" ? r : () => r, size = curve.getLength(), e = o.flat ?? 1;
      const C = Array.from({ length: seg + 1 }, (_, i) => curve.getPointAt(i / seg)), first = this.i.length;
      this.grid((u, v) => { const i = Math.round(v * seg), a = u * tau, q = C[i], k = R(v), A = F.normals[i], B = F.binormals[i], c = k * cos(a), s = k * sin(a) * e; return [q.x + A.x * c + B.x * s, q.y + A.y * c + B.y * s, q.z + A.z * c + B.z * s]; }, n, seg, layer, col, { wrap: true, metal: o.metal ?? +(layer === L.METAL), uv: (u, v) => layer === L.ROPE ? [u * span[5] / 2, v * size] : [v * size, u * tau * max(.02, R(.5))], sway: o.sway, glow: o.glow });
      if (o.cap !== false && !o.closed) for (const v of [0, 1]) if (R(v) > .012) { const i = v * seg, q = C[i], d = F.tangents[i], s = v ? 1 : -1, pts = [[q.x, q.y, q.z]], idx = [], N = [[d.x * s, d.y * s, d.z * s]]; for (let j = 0; j < n; j++) { const a = j / n * tau, k = R(v), c = k * cos(a), w = k * sin(a) * e; pts.push([q.x + F.normals[i].x * c + F.binormals[i].x * w, q.y + F.normals[i].y * c + F.binormals[i].y * w, q.z + F.normals[i].z * c + F.binormals[i].z * w]); N.push(N[0]); v ? idx.push(0, 1 + j, 1 + (j + 1) % n) : idx.push(0, 1 + (j + 1) % n, 1 + j); } this.patch(pts, idx, pts.map(p => [p[0], p[2] + p[1]]), layer, col, o.metal ?? +(layer === L.METAL), N); }
      // Lines worth cutting are remembered; see ropes.js.
      if (layer === L.ROPE && size > .7 && !o.closed && !o.sway && R(.5) < .05) { const m = this.m; (this.ropes ??= []).push({ from: first, to: this.i.length, path: C.map(q => q.clone().applyMatrix4(m)), r: R(.5), col: Array.isArray(col) || typeof col === "function" ? 0xb39a68 : col, len: size }); }
      return this;
    }
    // Profile of [radius, height] turned around +y. Repeated points make a crease.
    lathe(P, layer, col, o = {}) {
      const n = o.n ?? 24, runs = []; let run = [P[0]]; for (let i = 1; i < P.length; i++) { if (P[i][0] === P[i - 1][0] && P[i][1] === P[i - 1][1]) { runs.push(run); run = [P[i]]; } else run.push(P[i]); } runs.push(run);
      for (const r of runs) if (r.length > 1) this.grid((u, v) => { const [k, h] = r[Math.round(v * (r.length - 1))], a = -u * tau; return [k * cos(a), h, k * sin(a) * (o.depth ?? 1)]; }, n, r.length - 1, layer, typeof col === "function" ? (u, v, p) => col(u, p[1]) : col, { wrap: true, metal: o.metal ?? +(layer === L.METAL), glow: o.glow, uv: o.uv, turn: o.turn }); return this;
    }
    ball(x_, y_, z_, r, layer, col, o = {}) { const [a, b, c] = Array.isArray(r) ? r : [r, r, r]; return this.at(x_, y_, z_).lathe(Array.from({ length: (o.m ?? 9) + 1 }, (_, i) => { const q = i / (o.m ?? 9) * PI; return [max(0, a * sin(q)), -b * cos(q)]; }), layer, col, { n: o.n ?? 16, depth: c / a, ...o }).pop(); }
    ringAt(x_, y_, z_, R, r, layer, col, o = {}) { if (o.axis === "y") o = { ...o, axis: undefined }; const n = o.arc ? 1 + (o.seg ?? 24) : (o.seg ?? 28); return this.tube(Array.from({ length: n }, (_, i) => { const a = (o.from ?? 0) + (o.arc ?? tau) * i / (o.arc ? n - 1 : n); return [x_ + R * cos(a) * (o.axis === "x" ? 0 : 1), y_ + (o.axis ? R * sin(a) : 0), z_ + (o.axis === "z" ? 0 : R * (o.axis === "x" ? cos(a) : sin(a)))]; }), r, layer, col, { closed: !o.arc, seg: (o.seg ?? 28) * 1, n: o.n ?? 7, ...o }); }
    // Flat polygon in 3D, fanned from the first corner.
    face(pts, layer, col, o = {}) { const a = V(...pts[0]), e = V(...pts[1]).sub(a), N = V().crossVectors(e, V(...pts.at(-1)).sub(a)).normalize(), U = e.normalize(), W = V().crossVectors(N, U); if (o.turn) [U, W].reverse(); const idx = []; for (let i = 1; i < pts.length - 1; i++) idx.push(0, i, i + 1); return this.patch(pts, idx, pts.map(p => { const q = V(...p); return o.turn ? [q.dot(W), q.dot(U)] : [q.dot(U), q.dot(W)]; }), layer, col, o.metal ?? +(layer === L.METAL), pts.map(() => N.toArray()), null, o.glow ?? this.glow); }
    get size() { return this.i.length / 3; }
    geometry(into) {
      const g = into || new T.BufferGeometry(); for (const k of Object.keys(g.attributes)) g.deleteAttribute(k);
      g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(this.n, 3)); g.setAttribute("dye", new T.Float32BufferAttribute(this.c, 3)); g.setAttribute("aux", new T.Float32BufferAttribute(this.a, 4)); g.setAttribute("uv", new T.Float32BufferAttribute(this.u, 2));
      g.setIndex(this.p.length / 3 > 65535 ? new T.Uint32BufferAttribute(this.i, 1) : new T.Uint16BufferAttribute(this.i, 1)); g.setDrawRange(0, Infinity); g.boundingBox = g.boundingSphere = null; g.computeBoundingSphere(); if (this.ropes) g.userData.ropes = this.ropes; if (into) g.dispose(); return g;
    }
    mesh(material = mat_) { const m = new T.Mesh(this.geometry(), material); m.castShadow = m.receiveShadow = true; return m; }
  }
  const dist = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  function derive(pts, idx) {
    const N = pts.map(() => [0, 0, 0]);
    for (let k = 0; k < idx.length; k += 3) { const [a, b, c] = [idx[k], idx[k + 1], idx[k + 2]], A = pts[a], B = pts[b], C = pts[c], e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], f = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], q = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; for (const j of [a, b, c]) { N[j][0] += q[0]; N[j][1] += q[1]; N[j][2] += q[2]; } }
    for (const q of N) if (!q[0] && !q[1] && !q[2]) q[1] = 1; return N;
  }
  // Give an existing block-built mesh smooth curves, mapped surfaces and real materials.
  const hsl = {};
  function guess(c) {
    c.getHSL(hsl, T.SRGBColorSpace); const h = hsl.h * 360, s = hsl.s, l = hsl.l;
    if (h > 30 && h < 48 && s > .55 && l > .52 && l < .8) return [L.METAL, 1, 0xb8893f];
    if (h > 8 && h < 44 && s > .18 && l < .56) return [L.TIMBER, 0];
    if (h > 165 && h < 235 && s > .12 && l < .42) return [L.PAINT, 0];
    if (s < .2 && l < .5) return [L.METAL, .85];
    if ((h < 9 || h > 345) && s > .3) return [L.SAIL, 0];
    if (s < .16 && l > .6) return [L.METAL, .7];
    return [L.PAINT, 0];
  }
  function refinish(m, pick = guess, material = mat_, crease = .62) {
    const g = m.geometry, P = g.index ? g.toNonIndexed() : g, p = P.attributes.position, col = P.attributes.color, n = p.count; if (!col || m.userData.refinished) return m;
    const face = new Float32Array(n * 3), cells = new Map(), a = V(), b = V(), c = V(), key = i => Math.round(p.getX(i) * 400) + "," + Math.round(p.getY(i) * 400) + "," + Math.round(p.getZ(i) * 400);
    for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c); for (let j = i; j < i + 3; j++) { face.set([b.x, b.y, b.z], j * 3); const k = key(j); cells.has(k) ? cells.get(k).push(j) : cells.set(k, [j]); } }
    const N = new Float32Array(n * 3), dye = new Float32Array(n * 3), aux = new Float32Array(n * 4), uv = new Float32Array(n * 2), memo = new Map();
    for (const list of cells.values()) for (const i of list) { a.fromArray(face, i * 3); const la = a.length() || 1; c.set(0, 0, 0); for (const j of list) { b.fromArray(face, j * 3); if (a.dot(b) > crease * la * (b.length() || 1)) c.add(b); } (c.lengthSq() ? c : a).normalize().toArray(N, i * 3); }
    for (let i = 0; i < n; i++) {
      tone.fromBufferAttribute(col, i); const k = tone.getHex(); if (!memo.has(k)) memo.set(k, pick(tone.clone())); const [layer, metal, swap] = memo.get(k); if (swap !== undefined) tone.set(swap); tone.toArray(dye, i * 3); aux.set([layer, metal, 0, 0], i * 4);
      const j = i - i % 3; a.set(abs(face[j * 3]), abs(face[j * 3 + 1]), abs(face[j * 3 + 2])); const q = [p.getX(i), p.getY(i), p.getZ(i)], ax = a.x > a.y && a.x > a.z ? 0 : a.y > a.z ? 1 : 2, wall = [[2, 1], [2, 0], [0, 1]][ax]; uv.set([(q[wall[0]] + .13) / span[layer], (q[wall[1]] + .07) / span[layer]], i * 2);
    }
    const out = new T.BufferGeometry(); out.setAttribute("position", p); out.setAttribute("normal", new T.BufferAttribute(N, 3)); out.setAttribute("dye", new T.BufferAttribute(dye, 3)); out.setAttribute("aux", new T.BufferAttribute(aux, 4)); out.setAttribute("uv", new T.BufferAttribute(uv, 2)); out.computeBoundingSphere();
    // Keep the original geometry object so clones and references stay valid.
    for (const k of Object.keys(g.attributes)) g.deleteAttribute(k); g.setIndex(null); for (const k in out.attributes) g.setAttribute(k, out.attributes[k]); g.boundingSphere = out.boundingSphere; g.boundingBox = null; g.dispose();
    m.material = material; m.userData.refinished = true; m.receiveShadow = true; return m;
  }
  function frame() {
    const e = finish.architecture.envMap; for (const m of skins) { if (e && m.envMap !== e) { m.envMap = e; m.needsUpdate = true; } m.envMapIntensity = (inside ? .5 : finish.architecture.envMapIntensity ?? .3) * 1.7; }
    evening.value = 1 - smooth(min(1, max(0, solar.value.y * 4 + .35)));
  }
  return { ...L, L, Kit, ready, surface, refinish, guess, frame, evening, glass: glassMat, get mat() { return mat_; } };
})();
