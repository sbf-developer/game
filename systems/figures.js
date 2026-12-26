// Skinned people. Nearby bodies borrow a rig from a small pool; everyone else
// keeps the light single-mesh model. AI, collision and records still belong to
// the actor and its body object. This file only decides how that body looks.
const figures = (() => {
  const meta = castPack.meta, names = meta.bones, parents = meta.parents, count = names.length;
  const ix = Object.fromEntries(names.map((n, i) => [n, i]));
  const Vec = T.Vector3, Q = T.Quaternion, down = new Vec(0, -1, 0);
  const cast = {}, images = {}, clips = {};
  let loaded = false, clothMat, skinMat, hairMat, trimMat;
  const wet = { value: 0 }, own = { value: new T.Vector4() };
  const decode = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
  const picture = name => new Promise((done, fail) => {
    const i = new Image(); i.onload = () => done(i); i.onerror = fail; i.src = "data:image/webp;base64," + castPack.images[name];
  });
  async function unpack() {
    const stream = new Blob([decode(castPack.data)]).stream().pipeThrough(new DecompressionStream("gzip"));
    const raw = await new Response(stream).arrayBuffer();
    const types = { "<i2": Int16Array, "<u2": Uint16Array, "<u4": Uint32Array, "|i1": Int8Array, "|u1": Uint8Array };
    const read = ([o, n, k]) => new types[k](raw, o, n);
    const metres = a => { const f = new Float32Array(a.length / 4 * 3); for (let i = 0, j = 0; i < a.length; i += 4) { f[j++] = a[i] / 32767 * 2.2; f[j++] = a[i + 1] / 32767 * 2.2; f[j++] = a[i + 2] / 32767 * 2.2; } return f; };
    const surface = d => {
      const g = new T.BufferGeometry(), put = (n, a, s, u) => g.setAttribute(n, new T.BufferAttribute(a, s, u));
      put("position", metres(read(d.pos)), 3); put("normal", read(d.nor), 4, true); put("uv", read(d.uv), 2, true);
      put("skinIndex", read(d.bi), 4); put("skinWeight", read(d.bw), 4, true);
      if (d.col) put("dye", read(d.col), 4, true);
      if (d.aux) put("aux", read(d.aux), 4);
      if (d.mor) put("face", read(d.mor), 4, true);
      if (d.ao) put("shade", read(d.ao), 4, true);
      g.setIndex(new T.BufferAttribute(read(d.ix), 1));
      return g;
    };
    for (const [n, f] of Object.entries(meta.figures)) {
      const rest = []; for (let i = 0; i < count; i++) rest.push(new Vec(f.H[i * 3], f.H[i * 3 + 1], f.H[i * 3 + 2]));
      const c = cast[n] = { name: n, rest, scale: f.scale, hair: new T.Color(f.hair), stubble: f.stubble, mscale: f.mscale,
        cloth: surface(f.cloth), skin: surface(f.skin), hairs: surface(f.hairm) };
      c.inverses = rest.map(v => new T.Matrix4().makeTranslation(-v.x, -v.y, -v.z));
      c.local = rest.map((v, i) => parents[i] < 0 ? v.clone() : v.clone().sub(rest[parents[i]]));
      grips(c); c.clear = berth(c); slim(c);
      c.far = distant(read(f.far.pos), read(f.far.col), read(f.far.ix), c);
    }
    for (const [n, c] of Object.entries(meta.clips)) clips[n] = { ...c, q: read(c.q), root: read(c.root) };
  }
  // The distant body uses the vertex layout and shader of the first villagers,
  // so region dyes, walking sway and resting breath continue to apply.
  function distant(p, c, order, f) {
    const n = order.length, P = new Float32Array(n * 3), C = new Float32Array(n * 3), k = new T.Color(), s = f.scale / .9 / .95, on = f.dyeable = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const v = order[i];
      P[i * 3] = -p[v * 3] / 32767 * 2.2 * 1.06; P[i * 3 + 1] = p[v * 3 + 1] / 32767 * 2.2 * s; P[i * 3 + 2] = -p[v * 3 + 2] / 32767 * 2.2 * 1.06;
      k.setRGB(c[v * 4] / 255, c[v * 4 + 1] / 255, c[v * 4 + 2] / 255, T.SRGBColorSpace);
      C[i * 3] = k.r; C[i * 3 + 1] = k.g; C[i * 3 + 2] = k.b; on[i] = c[v * 4 + 3] ? 1 : 0;
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(P, 3)); g.setAttribute("color", new T.BufferAttribute(C, 3));
    g.setAttribute("portraitUV", new T.BufferAttribute(new Float32Array(n * 3), 3)); g.computeVertexNormals();
    return soften({ geometry: g }).geometry;
  }
  // Breeches that a skirt covers are drawn in towards the bone, so a bent knee stays under the cloth.
  function slim(c) {
    const p = c.cloth.attributes.position.array, a = c.cloth.attributes.aux.array; let hem = 9; for (let i = 3, j = 1; i < a.length; i += 4, j += 3) if (a[i] > 4 && a[i - 3] < 7.5) hem = Math.min(hem, p[j]);
    const hip = c.rest[ix.thighL].y; if (hem > hip - .12) return;
    for (let i = 0, j = 0; i < a.length; i += 4, j += 3) { const y_ = p[j + 1]; if (a[i + 3] > 2 || a[i] > 7.5 || y_ > hip - .03 || y_ < hem || Math.abs(p[j]) > .3) continue; const s = p[j] * c.rest[ix.thighL].x > 0 ? "L" : "R", H = c.rest[ix["thigh" + s]], K = c.rest[ix["shin" + s]], F = c.rest[ix["foot" + s]], [A, B] = y_ > K.y ? [H, K] : [K, F], k = (A.y - y_) / (A.y - B.y), bx = A.x + (B.x - A.x) * k, bz = A.z + (B.z - A.z) * k; const q = 1 - .30 * Math.min(1, (hip - .03 - y_) / .08) * Math.min(1, (y_ - hem) / .10); p[j] = bx + (p[j] - bx) * q; p[j + 2] = bz + (p[j + 2] - bz) * q; }
  }
  // How far the arms must hang from the body so hands pass beside a skirt, not through it.
  function berth(c) {
    const p = c.cloth.attributes.position.array, a = c.cloth.attributes.aux.array, S = c.rest[ix.armL], hip = c.rest[ix.hips].y, L = c.rest[ix.foreL].distanceTo(S) + c.rest[ix.handL].distanceTo(c.rest[ix.foreL]) + .05; let w = 0;
    for (let i = 0, j = 0; i < a.length; i += 4, j += 3) if (a[i + 3] > 4 && p[j + 1] < hip + .02 && p[j + 1] > hip - .22 && Math.abs(p[j + 2]) < .12) w = Math.max(w, Math.abs(p[j]));
    return w ? Math.min(.30, Math.max(0, Math.asin(Math.min(.8, (w + .045 - Math.abs(S.x)) / L)) - .10)) : 0;
  }
  // Natural hand axes come from each skeleton, since every body differs.
  function grips(c) {
    c.hand = {};
    for (const s of ["L", "R"]) {
      const r = c.rest, h = r[ix["hand" + s]], knuckle = r[ix["f31" + s]];
      const along = knuckle.clone().sub(h).normalize(), across = r[ix["f21" + s]].clone().sub(r[ix["f51" + s]]);
      across.addScaledVector(along, -across.dot(along)).normalize();
      const palm = new Vec().crossVectors(along, across).normalize(); if (palm.y > 0) palm.negate();
      const centre = h.clone().lerp(knuckle, .82).addScaledVector(palm, .034).sub(h);
      // basis: fingers, index side, palm
      const m = new T.Matrix4().makeBasis(along, across, palm), mirrored = m.determinant() < 0;
      if (mirrored) m.makeBasis(along, across, palm.clone().negate());
      const curls = {};
      for (let i = 1; i < 6; i++) for (let j = 1; j < 4; j++) {
        const a = r[ix["f" + i + j + s]], b = j < 3 ? r[ix["f" + i + (j + 1) + s]] : null, prev = j > 1 ? r[ix["f" + i + (j - 1) + s]] : h;
        const d = (b ? b.clone().sub(a) : a.clone().sub(prev)).normalize();
        curls["f" + i + j] = i === 1 ? new Vec().crossVectors(d, across.clone().multiplyScalar(.0).add(palm).addScaledVector(across, -.35)).normalize() : new Vec().crossVectors(d, palm).normalize();
      }
      c.hand[s] = { along, across, palm, centre, basis: new Q().setFromRotationMatrix(m), mirrored, curls };
    }
  }
  const perturb = `
   vec3 clothNormal(vec3 eye,vec3 N,vec2 uv,vec3 m,float face){
     vec3 q0=dFdx(eye),q1=dFdy(eye);vec2 a=dFdx(uv),b=dFdy(uv);
     vec3 q1p=cross(q1,N),q0p=cross(N,q0);vec3 U=q1p*a.x+q0p*b.x,V=q1p*a.y+q0p*b.y;
     float d=max(dot(U,U),dot(V,V)),s=d==0.?0.:face*inversesqrt(d);
     return normalize(U*(m.x*s)+V*(m.y*s)+N*m.z);
   }`;
  // Printed cloth, in metres along the garment: stripes, bands, checks, dots, lace, or two pieces in two colours.
  const PRINTS = `
   float ribbon(float x,float duty){float w=fwidth(x)+1e-4,f=abs(fract(x)-.5)*2.;return mix(smoothstep(1.-duty-w*2.,1.-duty+w*2.,f),duty,smoothstep(.35,.9,w));}
   vec3 printed(){int k=int(vPrint.w+.5);float m=0.;
     if(k==1)m=ribbon(vThread.x/.026,.42);
     else if(k==2)m=ribbon(vHigh/.052,.5);
     else if(k==3)m=(ribbon(vThread.x/.036,.42)+ribbon(vThread.y/.036,.42))*.5;
     else if(k==4){vec2 q=vThread/.030;q.x+=.5*mod(floor(q.y),2.);float w=length(fwidth(vThread/.030))+1e-4;m=mix(1.-smoothstep(.2-w,.2+w,length(fract(q)-.5)),.13,smoothstep(.35,.9,w));}
     else if(k==6){ // lace over a lining: a fine net, five-petalled flowers and a vine between them
       vec2 g=vThread/.0042;float w=length(fwidth(g));float net=mix(max(ribbon(g.x+g.y,.34),ribbon(g.x-g.y,.34)),.5,smoothstep(.3,.9,w));
       vec2 q=vThread/.034;q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q)-.5;float e=length(fwidth(vThread/.034))+1e-3,r=length(f),a=atan(f.y,f.x),edge=.25+.085*cos(a*5.);
       float petal=1.-smoothstep(edge-e,edge+e,r),vein=petal*smoothstep(.55,.95,abs(cos(a*2.5)))*smoothstep(.07,.12,r)*.35,eye=1.-smoothstep(.05-e,.05+e,abs(r-.075));
       float vine=1.-smoothstep(.020,.020+e,abs(abs(f.x)+abs(f.y)*.58-.5));
       m=mix(clamp(max(max(net*.38,petal*.95-vein-eye*.3),vine*.6),0.,1.),.45,smoothstep(.5,1.4,e));}
     else m=1.-smoothstep(1.06,1.07,vHigh);
     return mix(vRegion,vPrint.xyz,m);}`;
  // Bone slot ${count} carries per-person values: blink, speech, dye, print and stubble.
  const personal = `mat4 mine=getBoneMatrix(${count}.);`;
  function materials(fabric) {
    const layer = new Uint8Array(512 * 512 * 4 * 9), can = document.createElement("canvas");
    can.width = 512; can.height = 4608; const g = can.getContext("2d", { willReadFrequently: true }); g.drawImage(fabric, 0, 0); layer.set(g.getImageData(0, 0, 512, 4608).data);
    const weave = new T.DataArrayTexture(layer, 512, 512, 9);
    weave.wrapS = weave.wrapT = T.RepeatWrapping; weave.magFilter = T.LinearFilter; weave.minFilter = T.LinearMipmapLinearFilter; weave.generateMipmaps = true; weave.anisotropy = min(4, renderer.capabilities.getMaxAnisotropy()); weave.needsUpdate = true;
    const make = skinned => {
      const m = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 1, metalness: 1 });
      m.customProgramCacheKey = () => "tailored-prints" + skinned;
      m.onBeforeCompile = s => {
        Object.assign(s.uniforms, { weave: { value: weave }, fabrics: { value: fabrics }, dampness: wet, hemNodes: { value: hemNodes }, clothSpeed, breeze: time, tailWind: windPower });
        s.vertexShader = (skinned ? `
          // Push a point of cloth out, away from the body's middle, until it clears one leg bone.
          vec3 drapeOver(vec3 p,vec3 o,vec3 a,vec3 b,float r){
            vec3 ab=b-a;float k=clamp(dot(p-a,ab)/dot(ab,ab),0.,1.);vec3 q=a+ab*k,d=p-q;d.y*=.35;float h=dot(d,o),c=dot(d,d)-h*h;
            if(c<r*r){float reach_=-h+sqrt(r*r-c);if(reach_>0.&&reach_<.5)p+=o*reach_;}return p;}
        ` : "") + `attribute vec4 dye,aux;varying vec4 vDye,vAux,vPrint;varying vec2 vThread;varying vec3 vRegion;varying vec3 vEyeAt;varying float vHigh;
          uniform vec2 hemNodes[5];uniform float clothSpeed,breeze,tailWind;\n` + s.vertexShader
          .replace("#include <begin_vertex>", `#include <begin_vertex>
           vDye=dye;vAux=aux;vThread=aux.x>7.5?uv*32767./8000.:uv*32767./8000.;vRegion=vec3(1.);vPrint=vec4(0.);vHigh=position.y;
           ${skinned ? personal + `vRegion=mine[1].xyz;vPrint=vec4(mine[2].yzw,mine[1].w);float hung=aux.w/255.;
           float drift=breeze+modelMatrix[3].x;
           if(aux.x>7.5&&aux.x<8.5){
             float row=clamp(hung*4.,0.,3.999);int n=int(row);vec2 panel=mix(hemNodes[n],hemNodes[n+1],fract(row));
             transformed.xz-=panel*vec2(1.,1.15);transformed.y+=dot(panel,panel)*.6;
             float pull=smoothstep(.05,1.,hung)*clothSpeed*.72;
             transformed.z-=pull*(.36+.05*sin(position.y*9.+breeze*10.));
             transformed.y+=pull*(.14+.05*sin(breeze*9.+position.x*7.));
             transformed.x+=hung*(.012+.02*tailWind)*sin(breeze*2.7+position.y*3.);
             transformed.z-=hung*(.01+.03*tailWind)*(1.+sin(breeze*3.1+position.x*9.));
           }else transformed.xz+=hung*hung*(.012+.02*tailWind)*vec2(sin(drift*1.9+position.y*5.),cos(drift*1.6+position.x*7.));` : ""}`)
          .replace("#include <skinning_vertex>", `#include <skinning_vertex>
           ${skinned ? `if(aux.w>2.&&aux.x<7.5){mat4 L=getBoneMatrix(${count + 1}.);vec3 hl=L[3].xyz,hr=vec3(L[3].w,hl.yz),kl=L[0].xyz,kr=vec3(L[0].w,L[1].xy),al=vec3(L[1].zw,L[2].x),ar=L[2].yzw;
             vec3 mid=(hl+hr)*.5,o=vec3(transformed.x-mid.x,0.,transformed.z-mid.z);float l=length(o);if(l>.02){o/=l;vec3 was=transformed;float over=mod(aux.w+.5,2.)>1.?.026:0.;
             transformed=drapeOver(transformed,o,hl,kl,.116+over);transformed=drapeOver(transformed,o,hr,kr,.116+over);transformed=drapeOver(transformed,o,kl,al,.098+over);transformed=drapeOver(transformed,o,kr,ar,.098+over);
             transformed=mix(was,transformed,smoothstep(.0,.12,aux.w/255.));}}` : ""}`)
          .replace("#include <project_vertex>", "#include <project_vertex>\nvEyeAt=-mvPosition.xyz;");
        s.fragmentShader = `precision highp sampler2DArray;uniform sampler2DArray weave;uniform sampler2D fabrics;uniform float dampness;
          varying vec4 vDye,vAux,vPrint;varying vec2 vThread;varying vec3 vRegion;varying vec3 vEyeAt;varying float vHigh;\n` + perturb + PRINTS + "\n" + s.fragmentShader
          .replace("#include <color_fragment>", `#include <color_fragment>
           float kind=floor(vAux.x+.5);bool cape=kind==8.;float slot=cape?5.:kind>8.5?8.:kind;
           float tile=slot<.5?6.2:slot<1.5?7.:slot<2.5?3.4:slot<3.5?6.4:slot<4.5?2.6:slot<5.5?5.2:slot<7.5?4.6:3.1;
           vec2 thread=cape?vThread*vec2(9.,11.):vThread*tile;
           vec3 woven=texture(weave,vec3(thread,slot)).xyz;
           vec3 cloth=pow(vDye.rgb,vec3(2.2));
           if(cape){vec3 star=pow(texture2D(fabrics,vThread).rgb,vec3(1.75));cloth=star*1.18;}
           cloth*=mix(vec3(1.),vPrint.w>.5?printed():vRegion,vAux.y/255.);
           float relief=slot==3.?1.5:slot==2.?1.15:slot==4.?.30:.95;
           cloth*=1.+relief*(woven.z-.6)*1.45;
           float shadeAO=cape?1.:vDye.a;
           float soak=dampness*(1.-vAux.z/255.);
           diffuseColor.rgb=max(cloth,vec3(0.))*mix(.74,1.,shadeAO)*(1.-.34*soak);`)
          .replace("#include <roughnessmap_fragment>", `float metalPart=vAux.z/255.;
           float roughnessFactor=slot<1.5?.93:slot<2.5?.62-.3*(woven.z-.5):slot<3.5?.42:slot<4.5?.30-.22*(woven.z-.6):slot<5.5?.9:slot<6.5?.33-.4*(woven.z-.6):slot<7.5?.8:.46-.35*(woven.z-.55);
           roughnessFactor=clamp(roughnessFactor-.3*dampness,.16,1.);`)
          .replace("#include <metalnessmap_fragment>", "float metalnessFactor=metalPart*.92;")
          .replace("#include <normal_fragment_maps>", `
           float crisp=1.-smoothstep(6.,17.,length(vEyeAt));
           vec3 bumpy=vec3((woven.xy*2.-1.)*crisp*(slot==4.?.22:slot==8.?.5:.85),1.);
           normal=clothNormal(-vEyeAt,normal,thread,normalize(bumpy),faceDirection);`)
          .replace("#include <aomap_fragment>", `reflectedLight.indirectDiffuse*=shadeAO;reflectedLight.indirectSpecular*=shadeAO*shadeAO;reflectedLight.directDiffuse*=mix(.72,1.,shadeAO);`)
          .replace("#include <opaque_fragment>", `
           float edge=pow(1.-clamp(dot(normal,normalize(vEyeAt)),0.,1.),3.);
           if(metalPart<.5&&slot!=2.&&slot!=8.)outgoingLight+=diffuseColor.rgb*edge*.55*(reflectedLight.indirectDiffuse+reflectedLight.directDiffuse+.02);
           #include <opaque_fragment>`);
      };
      return m;
    };
    clothMat = make(true); trimMat = make(false);
    skinMat = map => {
      const m = new T.MeshStandardMaterial({ map, roughness: .56, metalness: 0 });
      m.customProgramCacheKey = () => "living-skin";
      m.onBeforeCompile = s => {
        s.uniforms.dampness = wet; s.uniforms.grain = { value: grain };
        s.vertexShader = "attribute vec4 face,shade;varying float vShade,vStub;varying vec3 vAtRest;varying vec3 vEyeAt;varying float vOrb;\n" + s.vertexShader
          .replace("#include <begin_vertex>", `#include <begin_vertex>
           ${personal}float speak=step(.25,face.w)*(1.-step(.6,face.w));vOrb=step(.6,face.w);
           transformed+=face.xyz*mine[0].z*mix(mine[0].x,mine[0].y,speak)*(1.-vOrb);
           vShade=shade.x;vStub=mine[0].w;vAtRest=position;`)
          .replace("#include <project_vertex>", "#include <project_vertex>\nvEyeAt=-mvPosition.xyz;");
        s.fragmentShader = "varying float vShade,vStub;varying vec3 vAtRest,vEyeAt;varying float vOrb;uniform float dampness;\n" + field + "\n" + s.fragmentShader
          .replace("#include <color_fragment>", `#include <color_fragment>
           bool orb=vOrb>.5;
           if(!orb){
             float near=1.-smoothstep(1.2,4.5,length(vEyeAt));
             diffuseColor.rgb*=1.+near*.10*(n(vMapUv*620.)-.5);
             diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.06,.95,.92),.5);
           }else diffuseColor.rgb*=mix(.55,1.,vShade);`)
          .replace("#include <roughnessmap_fragment>", `float roughnessFactor=orb?.07:clamp(.60-.10*n(vMapUv*90.)-.3*dampness,.2,1.);`)
          .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
           if(!orb){
             // Light bleeds through the terminator, red first.
             vec3 look=normalize(vEyeAt);float thin=1.-clamp(dot(normal,look),0.,1.);
             #if NUM_DIR_LIGHTS>0
             float wrap=dot(normal,directionalLights[0].direction);
             float bleed=smoothstep(-.42,.12,wrap)*(1.-smoothstep(.0,.5,wrap));
             reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*vec3(.105,.030,.016)*bleed*mix(.4,1.,vShade);
             #endif
             reflectedLight.indirectDiffuse*=mix(vec3(.62,.5,.46),vec3(1.),vShade);
             reflectedLight.directDiffuse*=mix(vec3(.86,.76,.72),vec3(1.),vShade);
             reflectedLight.indirectSpecular*=vShade;
           }`);
      };
      return m;
    };
    hairMat = (map, colour) => {
      const m = new T.MeshStandardMaterial({ map, color: colour, roughness: .5, side: T.DoubleSide, alphaTest: .42 });
      m.customProgramCacheKey = () => "strands";
      m.onBeforeCompile = s => {
        s.vertexShader = "attribute vec4 face;varying vec3 vEyeAt;\n" + s.vertexShader
          .replace("#include <begin_vertex>", `#include <begin_vertex>\n${personal}transformed+=face.xyz*mine[0].z*mine[0].x;`)
          .replace("#include <project_vertex>", "#include <project_vertex>\nvEyeAt=-mvPosition.xyz;");
        s.fragmentShader = "varying vec3 vEyeAt;\n" + s.fragmentShader
          .replace("#include <map_fragment>", `vec4 strand=texture2D(map,vMapUv);
            // Keep coverage constant in the distance.
            float level=max(0.,.5*log2(max(dot(dFdx(vMapUv),dFdx(vMapUv)),dot(dFdy(vMapUv),dFdy(vMapUv)))*1048576.));
            diffuseColor.a*=strand.a*(1.+level*.28);diffuseColor.rgb*=.35+strand.r*1.5;`)
          .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
            #if NUM_DIR_LIGHTS>0
            vec3 look=normalize(vEyeAt),tie=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);tie=normalize(tie-normal*dot(tie,normal));
            vec3 half_=normalize(look+directionalLights[0].direction);float th=dot(tie,half_);float ring_=pow(max(0.,1.-th*th),28.);
            reflectedLight.directSpecular+=directionalLights[0].color*ring_*.055*strand.r*(diffuseColor.rgb*2.2+.05)*smoothstep(-.2,.4,dot(normal,directionalLights[0].direction));
            #endif`);
      };
      return m;
    };
  }
  const ready = (async () => {
    if (!window.DecompressionStream) throw Error("DecompressionStream missing");
    if (document.readyState !== "complete") await new Promise(done => addEventListener("load", done, { once: true }));
    await unpack();
    materials(await picture("fabric"));
    const seen = {}, skins = {}; // figures cut from the same body share its pictures
    await Promise.all(Object.values(cast).map(async c => {
      const tex = async (key, colour) => { if (seen[key]) return seen[key]; return seen[key] = picture(key).then(i => { const m = new T.Texture(i); m.flipY = false; if (colour) m.colorSpace = T.SRGBColorSpace; m.anisotropy = min(4, renderer.capabilities.getMaxAnisotropy()); m.needsUpdate = true; return m; }); };
      const [skin, hair] = meta.figures[c.name].pics; c.skinMat = await (skins[skin] ??= tex(skin, true).then(skinMat)); c.hairMat = hairMat(await tex(hair), c.hair);
    }));
    castPack.data = castPack.images = null;
    adopt(); loaded = true; redraw = true;
  })().catch(e => console.warn("Detailed people unavailable, keeping simple bodies", e));

  // ---- One rig ----
  const v1 = new Vec(), v2 = new Vec(), v3 = new Vec(), m1 = new T.Matrix4(), q1 = new Q(), q2 = new Q(), q3 = new Q(); const inv = new T.Matrix4(), v9 = new Vec();
  const mapped = meta.clipBones.map(n => ix[n]);
  class Rig {
    constructor(c, pieces) {
      this.cast = c; this.root = new T.Group(); this.root.rotation.y = PI;
      this.bones = c.local.map(p => { const b = new T.Bone(); b.position.copy(p); return b; });
      this.bones.forEach((b, i) => { if (parents[i] < 0) this.root.add(b); else this.bones[parents[i]].add(b); });
      this.skeleton = new T.Skeleton(this.bones.concat(new T.Bone(), new T.Bone()), c.inverses.concat(new T.Matrix4(), new T.Matrix4()));
      this.mine = [0, 0, c.mscale, c.stubble, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1];
      const update = T.Skeleton.prototype.update, me = this;
      this.skeleton.update = function () { update.call(this); this.boneMatrices.set(me.mine, count * 16);
        // Where the legs are now, so a skirt can lie over them instead of being cut by them.
        inv.copy(me.root.matrixWorld).invert(); const m = this.boneMatrices, at = (count + 1) * 16, put = (n, k) => { v9.setFromMatrixPosition(me.bones[ix[n]].matrixWorld).applyMatrix4(inv); m[at + k] = v9.x; m[at + k + 1] = v9.y; m[at + k + 2] = v9.z; };
        put("shinL", 0); put("shinR", 3); put("footL", 6); put("footR", 9); put("thighR", 12); const rx = m[at + 12]; put("thighL", 12); m[at + 15] = rx; };
      this.meshes = (pieces || [[c.cloth, clothMat], [c.skin, c.skinMat], [c.hairs, c.hairMat]]).map(([g, m]) => {
        const o = new T.SkinnedMesh(g, m); this.root.add(o); o.bind(this.skeleton, new T.Matrix4()); o.receiveShadow = true;
        o.boundingSphere = new T.Sphere(new Vec(0, .9, 0), 1.6); o.raycast = () => {}; return o;
      });
      this.g = c.rest.map(() => new Q()); this.goal = c.rest.map(() => new Q()); this.hips = new Vec(); this.fresh = true;
      // Animation settles in its own copy. Ground and grip corrections are
      // applied to the bones afterwards, so they can never feed back.
      this.pose = c.rest.map(() => new Q()); this.pelvis = c.local[0].clone();
      this.play = {}; this.look = new T.Vector2(); this.blinkAt = 0; this.seed = Math.random() * 50; this.fingers = { L: [], R: [] };
    }
    // Evaluate a weighted set of clips into local goals. phase is 0..1.
    blend(list) {
      let total = 0; this.hips.set(0, 0, 0);
      for (const q of this.goal) q.identity();
      for (const [name, phase, w] of list) {
        if (w < .001) continue;
        const c = clips[name], f = ((phase % 1) + 1) % 1 * c.n, a = floor(f) % c.n, b = (a + 1) % c.n, u = f - floor(f);
        total += w; const k = w / total, n = mapped.length;
        for (let j = 0; j < n; j++) {
          const A = (a * n + j) * 4, B = (b * n + j) * 4;
          q1.set(c.q[A], c.q[A + 1], c.q[A + 2], c.q[A + 3]); q2.set(c.q[B], c.q[B + 1], c.q[B + 2], c.q[B + 3]);
          q1.normalize().slerp(q2.normalize(), u);
          this.goal[mapped[j]].slerp(q1, k);
        }
        v1.set(c.root[a * 3], c.root[a * 3 + 1], c.root[a * 3 + 2]).lerp(v2.set(c.root[b * 3], c.root[b * 3 + 1], c.root[b * 3 + 2]), u).multiplyScalar(1e-4);
        this.hips.lerp(v1, k);
      }
    }
    // The captured subjects look down between takes. Lift the resting gaze.
    upright(k) { this.turn("neck", -.20 * k, 0, 0); this.turn("head", -.16 * k, 0, 0); }
    // Relative turns applied on top of a clip, in the figure's own axes.
    turn(name, x, y, z) { this.goal[ix[name]].premultiply(q1.setFromEuler(new T.Euler(x, y, z))); }
    curl(side, pose, dt = 1) {
      const h = this.cast.hand[side], now = this.fingers[side];
      for (let i = 1; i < 6; i++) for (let j = 1; j < 4; j++) {
        const k = i * 3 + j, want = pose[i - 1] * (i === 1 ? [.45, .7, .7][j - 1] : [1, 1.15, .7][j - 1]);
        now[k] = mix(now[k] ?? want, want, min(1, dt * 16));
        this.goal[ix["f" + i + j + side]].setFromAxisAngle(h.curls["f" + i + j], now[k]);
      }
    }
    settle(dt, rate) {
      const k = this.fresh ? 1 : 1 - Math.exp(-dt * rate); this.fresh = false;
      for (let i = 0; i < count; i++) this.bones[i].quaternion.copy(this.pose[i].slerp(this.goal[i], k));
      this.bones[0].position.copy(this.pelvis.lerp(v1.copy(this.cast.local[0]).add(this.hips), k));
      this.globals();
    }
    globals() { for (let i = 0; i < count; i++) { const p = parents[i]; this.g[i].copy(this.bones[i].quaternion); if (p >= 0) this.g[i].premultiply(this.g[p]); } }
    // Figure-space joint position from the current bone chain.
    at(i, out) {
      out.set(0, 0, 0); let k = i;
      while (k >= 0) { out.add(this.bones[k].position); k = parents[k]; if (k >= 0) out.applyQuaternion(this.bones[k].quaternion); }
      return out;
    }
    setGlobal(i, q) { const p = parents[i]; this.bones[i].quaternion.copy(q); if (p >= 0) this.bones[i].quaternion.premultiply(q3.copy(this.g[p]).invert()); this.g[i].copy(q); }
    // Two-bone reach. target and pole are in figure space, turn is the wrist's global rotation.
    reach(a, b, c, target, pole, weight = 1, turn, hinge) {
      if (this.free) { this.bones[a].position.copy(this.cast.local[a]); const s0 = this.at(a, new Vec()), gap = target.clone().sub(s0), far = gap.length() - (this.cast.rest[b].distanceTo(this.cast.rest[a]) + this.cast.rest[c].distanceTo(this.cast.rest[b])) * .955; if (far > 0) { const p = parents[a]; this.bones[a].position.add(gap.normalize().multiplyScalar(far * weight).applyQuaternion(this.g[p].clone().invert())); } }
      const R = this.cast.rest, root = this.at(a, v1.clone()), A = R[b].clone().sub(R[a]), B = R[c].clone().sub(R[b]), la = A.length(), lb = B.length();
      const goal = weight < 1 ? this.at(c, new Vec()).lerp(target, weight) : target.clone(), d = goal.sub(root), L = max(abs(la - lb) + .01, min(la + lb - .004, d.length()));
      d.normalize(); const bend = pole.clone().addScaledVector(d, -pole.dot(d)); if (bend.lengthSq() < 1e-6) bend.set(0, 0, -1); bend.normalize();
      const h = (la * la - lb * lb + L * L) / (2 * L), r = Math.sqrt(max(0, la * la - h * h));
      const E = d.clone().multiplyScalar(h).addScaledVector(bend, r), F = d.clone().multiplyScalar(L).sub(E);
      const n0 = hinge || new Vec().crossVectors(A, B).normalize(), n1 = new Vec().crossVectors(E, F).normalize(); if (n1.lengthSq() < .5) n1.copy(n0);
      const frame = (x, n) => { const X = x.clone().normalize(), Z = n.clone().addScaledVector(X, -n.dot(X)).normalize(); return new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(X, new Vec().crossVectors(Z, X), Z)); };
      const ga = frame(E, n1).multiply(frame(A, n0).invert()), gb = frame(F, n1).multiply(frame(B, n0).invert());
      this.setGlobal(a, ga); this.setGlobal(b, gb);
      if (turn) {
        const gc = turn.clone(); if (weight < 1) gc.slerp(this.g[c], 1 - weight); this.setGlobal(c, gc);
        const t = ix["twist" + names[c].slice(-1)];
        if (t !== undefined && names[c].startsWith("hand")) {
          // Spread wrist roll along the forearm.
          const rel = gb.clone().invert().multiply(gc), axis = B.clone().normalize(), p = axis.x * rel.x + axis.y * rel.y + axis.z * rel.z;
          const tw = new Q(axis.x * p, axis.y * p, axis.z * p, rel.w).normalize(); this.setGlobal(t, gb.clone().multiply(new Q().slerp(tw, .62)));
        }
      } else this.g[c].copy(this.bones[c].quaternion).premultiply(this.g[b]);
      return this;
    }
    // Close a hand around a handle. axis runs toward the index finger, facing is where the palm presses.
    grasp(side, point, axis, facing, pole, weight = 1) {
      const h = this.cast.hand[side], Y = axis.clone().normalize(), Zp = facing.clone().addScaledVector(Y, -facing.dot(Y)).normalize();
      // palm x across sign follows each hand's own handedness
      const X = h.mirrored ? new Vec().crossVectors(Y, Zp.clone().negate()) : new Vec().crossVectors(Y, Zp), Z = h.mirrored ? Zp.clone().negate() : Zp;
      const turn = new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, Z)).multiply(h.basis.clone().invert());
      const wrist = point.clone().sub(h.centre.clone().applyQuaternion(turn));
      return this.reach(ix["arm" + side], ix["fore" + side], ix["hand" + side], wrist, pole, weight, turn);
    }
    express(dt, speaking) {
      if (t > this.blinkAt) { this.blinkAt = t + 1.8 + Math.random() * 4.2; this.blinkFrom = t; }
      const u = (t - (this.blinkFrom ?? -9)) / .19; this.mine[0] = u < 1 && u > 0 ? sin(u * PI) ** .7 : .03;
      this.mine[1] = mix(this.mine[1], speaking, 1 - Math.exp(-dt * 22));
      if (t > (this.glance || 0)) { this.glance = t + .7 + Math.random() * 2.6; this.gx = (Math.random() - .5) * .2; this.gy = (Math.random() - .5) * .08; }
      for (const s of ["eyeL", "eyeR"]) this.goal[ix[s]].setFromEuler(new T.Euler(-(this.gy || 0) - this.look.y * .3, (this.gx || 0) + this.look.x * .3, 0));
    }
  }

  // ---- Villagers ----
  const bodies = new Set(), owners = new WeakMap(), pool = {}, live = new Map();
  // Face, voice, build and clothes agree: the same two of five are women here as in portraitTiles.
  const wardrobe = ["captain", "smith", "maid", "lady", "captain"], she = s => portraitTiles[s] % 2;
  // Crews and heavy trades are men; the look and the voice follow the job.
  const STOKE = [["armR", [[.71, .81, .28], [-.04, .03, .35], [0, .72, .11]]], ["foreR", [[-.17, .15, -.87], [-.26, .52, .3], [-.22, .57, -.82]]], ["armL", [[-.71, -.2, -.7], [-1.09, -.14, -.69], [-.4, -1.0, 0]]], ["foreL", [[.44, .04, -.23], [.51, .11, -.21], [.18, .42, .1]]]];
  const trades = { Captain: "captain", Navigator: "captain", Engineer: "smith", Pilot: "smith", Sailor: "smith", Marine: "captain", Driver: "smith", Fireman: "smith", "Dock worker": "smith", Courier: "captain", Miner: "smith", Smith: "smith", Lumberjack: "smith", Carpenter: "smith", Glazier: "smith", Labourer: "smith", Mason: "smith", Guard: "captain", Helmsman: "smith", Grinder: "smith", Borer: "smith", Founder: "smith", "Crane hand": "smith", Stoker: "smith", Carter: "smith", Fitter: "smith", Foreman: "captain", carrier: "smith", joiner: "smith", hauler: "smith", carpenter: "smith", sawyer: "smith", foreman: "captain", Skier: "" };
  function choose(body) { const wear = body.userData.attire, worn = outfits.of(wear)?.garment || wear; if (cast[worn]) return worn; const job = owners.get(body)?.role || body.userData.job, trade = job === "Skier" ? (body.id % 2 ? "captain" : "smith") : trades[job], look = dressed(body); if (!trade || /^(knight|monk|hanM|duneM)$/.test(look)) return look; body.userData.feminine = false; return look === "duneF" ? "duneM" : look === "hanF" ? "hanM" : trade; }
  function dressed(body) {
    const role = owners.get(body)?.role || body.userData.job, o = owners.get(body), s = body.userData.style;
    if (o?.lotus) return she(s) ? "hanF" : "hanM";
    // Dress and looks follow birthplace. Loyalty can change with the map, home cannot.
    if (homeland(body, o) === 3) return she(s) ? "duneF" : "duneM";
    if (body.userData.monarch || body.userData.heir === 2) return "lady"; if (body.userData.heir === 1) return "captain";
    if (role === "Knight" || role === "Royal guard" || body.userData.guard) return "knight";
    if (role === "Monk") return "monk";
    return wardrobe[s];
  }
  const birthplace = new WeakMap(), born = new Vec();
  function homeland(body, o) {
    const known = o?.region ?? body.userData.allegiance ?? (inside ? inside.region : undefined); if (known !== undefined) return known;
    if (!birthplace.has(body)) { body.getWorldPosition(born); if (!body.parent) return 0; birthplace.set(body, province(born.x, born.z)); }
    return birthplace.get(body);
  }
  // Coats, caps and helms made for the simple body. Tools and banners stay.
  function garment(c) {
    if (c.userData.costume !== undefined) return c.userData.costume;
    if (!c.isMesh || c.userData.sabre || !c.geometry.attributes.color) return c.userData.costume = false;
    c.geometry.computeBoundingBox(); const b = c.geometry.boundingBox, p = c.position;
    return c.userData.costume = b.min.x + p.x < -.05 && b.max.x + p.x > .05 && b.min.z + p.z < .02 && b.max.z + p.z > -.02 && b.max.x - b.min.x > .2;
  }
  function enlist(body, style) {
    body.userData.style = style; body.userData.fit = [body.scale.x, body.scale.y, body.scale.z];
    return track(body);
  }
  // A copied body never copies the borrowed rig, only what the actor wears.
  function track(m) {
    bodies.add(m);
    m.clone = function (deep) {
      const c = new T.Mesh(this.geometry, this.material); T.Object3D.prototype.copy.call(c, this, false); c.layers.set(0);
      // Copying through the quaternion alone turns (0,PI,0) into (PI,0,PI). Later
      // edits to single axes then buried the townsfolk head first in the ground.
      c.rotation.copy(this.rotation);
      if (deep !== false) for (const k of this.children) if (!k.userData.rig) { const n = k.clone(); n.layers.set(0); c.add(n); }
      return track(c);
    };
    return m;
  }
  function adopt() {
    people.forEach((p, i) => { if (p) reshape(p, i); });
    for (const b of bodies) reshape(b, b.userData.style);
  }
  function reshape(b, i) { if (!b.userData.pose && cast[wardrobe[i]]) b.geometry = cast[choose(b)] ? distantly(b) : cast[wardrobe[i]].far; }
  function known(o) { if (o.body && bodies.has(o.body)) owners.set(o.body, o); }
  // The far body carries its dye in the colours themselves, made once for each look seen.
  function distantly(b) {
    const name = b.userData.attire, o = outfits.of(name), c = cast[choose(b)]; if (!o || c.name !== o.garment) return c.far;
    if (!(c.dyed ??= {})[name]) { const g = c.dyed[name] = c.far.clone(), k = g.attributes.color, h = outfits.hue(o); for (let i = 0; i < k.count; i++) if (c.dyeable[i]) k.setXYZ(i, k.getX(i) * h.r, k.getY(i) * h.g, k.getZ(i) * h.b); }
    return c.dyed[name];
  }
  function dyeing(r, body) {
    const o = outfits.of(body.userData.attire), col = body.material?.color, m = r.mine;
    if (o && o.garment === r.cast.name) { m[4] = o.a.r; m[5] = o.a.g; m[6] = o.a.b; m[7] = o.print; m[9] = o.b.r; m[10] = o.b.g; m[11] = o.b.b; return; }
    m[4] = mix(1, (col?.r ?? 1) * 1.55, .8) * (.62 + r.tone.r * .6); m[5] = mix(1, (col?.g ?? 1) * 1.55, .8) * (.62 + r.tone.g * .6); m[6] = mix(1, (col?.b ?? 1) * 1.55, .8) * (.62 + r.tone.b * .6); m[7] = 0;
  }
  function match(b) { if (b.userData.pose) return; const g = distantly(b); if (b.geometry !== g) b.geometry = g; }
  function release(body) {
    const r = live.get(body); if (!r) return; live.delete(body); r.root.removeFromParent(); (pool[r.cast.name] ??= []).push(r);
    body.layers.set(0); for (const c of body.children) if (!c.userData.rig && garment(c)) c.layers.set(0);
    r.meshes.forEach(m => { m.frustumCulled = true; }); if (r.armed) r.armed.g.visible = false; r.limp = null;
    if (body.userData.limp) { const D = body.userData.limp, h = D.p[0]; body.rotation.x = -PI / 2; body.position.set(h.x, h.y, h.z); }
  }
  const relaxed = [.3, .35, .4, .45, .5], fist = [1.05, 1.35, 1.4, 1.42, 1.45], hold = [.8, 1.12, 1.2, 1.25, 1.3], trigger = [.8, .55, 1.2, 1.25, 1.3], open = [.12, .1, .1, .12, .16];
  const hats = {};
  function hat(kind) {
    if (hats[kind]) return hats[kind];
    const shape = { straw: [[.2, -.012], [.17, -.002], [.135, .006], [.108, .012], [.101, .03], [.096, .07], [.078, .102], [.04, .115], [.001, .118]], felt: [[.165, .022], [.15, .002], [.125, -.002], [.108, .004], [.103, .02], [.096, .08], [.088, .115], [.05, .12], [.001, .108]], wizard: [[.215, -.03], [.18, -.006], [.14, .004], [.108, .01], [.1, .03], [.084, .12], [.06, .22], [.034, .32], [.001, .4]], crown: [[.098, 0], [.1, .004], [.1, .03], [.103, .034], [.1, .038]] }[kind];
    const curve = new T.SplineCurve(shape.map(p => new T.Vector2(...p))), g = new T.LatheGeometry(kind === "crown" ? shape.map(p => new T.Vector2(...p)) : curve.getPoints(34), 40), p = g.attributes.position, n = p.count;
    if (kind === "crown") for (let i = 0; i < n; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); if (p.getY(i) > .029) p.setY(i, p.getY(i) + .03 * max(0, cos(a * 7)) ** 3); }
    else for (let i = 0; i < n; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), r = hypot(p.getX(i), p.getZ(i)), w = max(0, (r - .11) / .08), q = max(0, (p.getY(i) - .12) / .28); p.setXYZ(i, p.getX(i) * .94, p.getY(i) + w * (.01 * sin(2 * a + .6) + .006 * sin(3 * a)), p.getZ(i) * 1.13 - (kind === "wizard" ? .1 * q ** 1.5 : 0)); }
    g.computeVertexNormals();
    const [colour, layer, metal] = { straw: [0xb9924f, 7, 0], felt: [0x4b3626, 0, 0], wizard: [0x2c2b57, 5, 0], crown: [0xd8a847, 6, 255] }[kind], k = [colour >> 16, colour >> 8 & 255, colour & 255];
    const dye = new Uint8Array(n * 4), aux = new Uint8Array(n * 4), uv = g.attributes.uv, U = new Int16Array(n * 2);
    for (let i = 0; i < n; i++) { dye.set([...k, 255], i * 4); aux.set([layer, 0, metal, 0], i * 4); U[i * 2] = uv.getX(i) * .72 * 8000; U[i * 2 + 1] = uv.getY(i) * .3 * 8000; }
    g.setAttribute("dye", new T.BufferAttribute(dye, 4, true)); g.setAttribute("aux", new T.BufferAttribute(aux, 4)); g.setAttribute("uv", new T.BufferAttribute(U, 2, true));
    return hats[kind] = g;
  }
  function headgear(r, role, region) {
    const kind = role === "Farmer" ? "straw" : role === "Princess" ? "crown" : role === "Wizard" ? "wizard" : ["Brewer", "Traveller", "Courier", "Bard", "Driver", "Captain", "Navigator"].includes(role) ? "felt" : role === "Clansfolk" && region < 2 ? "felt" : null;
    if (r.worn === kind) return; r.worn = kind;
    r.hat?.removeFromParent(); r.hat = null;
    if (!kind || ["knight", "monk", "duneF", "duneM"].includes(r.cast.name)) return;
    const m = r.hat = new T.Mesh(hat(kind), trimMat); r.bones[ix.head].add(m);
    // Rest it on the skull: crown height differs between heads.
    const p = r.cast.skin.attributes.position; if (!r.cast.top) { let y = 0; for (let i = 0; i < p.count; i++) y = max(y, p.getY(i)); r.cast.top = y; }
    m.position.set(0, r.cast.top - r.cast.rest[ix.head].y - (kind === "crown" ? .062 : .078), .012); m.scale.setScalar(kind === "crown" ? 1.16 : 1.06);
  }
  const place = new Vec(), away = new Vec();
  function rootOf(o) { while (o.parent) { if (!o.visible) return null; o = o.parent; } return o.visible ? o : null; }
  function employ(body, camera) {
    let r = live.get(body); const want = choose(body);
    if (r && r.cast.name !== want) { release(body); r = null; }
    if (!r) {
      r = pool[want]?.pop() || new Rig(cast[want]); live.set(body, r); r.fresh = true; r.root.userData.rig = true; r.seed = hash(body.id, 7) * 40;
      r.last = null; r.pace = 0; r.mode = null; body.add(r.root); r.walk = 0; r.look.set(0, 0);
      const h = hash(body.id, 3), v = hash(body.id, 11); r.tone = new T.Color().setHSL(h, .16 + .2 * v, .62 + .2 * hash(body.id, 5)); r.girth = .96 + .09 * v; r.tall = .97 + .07 * hash(body.id, 17);
      r.root.traverse(o => { o.userData.rig = true; });
    }
    body.layers.mask = 0; for (const c of body.children) if (!c.userData.rig && garment(c)) c.layers.mask = 0;
    return r;
  }
  function animate(body, r, dt, camera, distance) {
    const o = owners.get(body), f = body.userData.fit, c = r.cast, k = c.scale * 1.02, motion = body.material?.userData?.motion;
    // The simple body was squeezed to fit; keep only the actor's own proportions.
    r.root.scale.set(k * r.girth / f[0], k * r.tall / f[1], k * r.girth / f[2]);
    const p = body.position; let speed = 0;
    if (r.last && dt > 0) { v1.copy(p).sub(r.last); v1.y = 0; speed = v1.length() / dt; if (speed > 9) speed = 0; }
    (r.last ??= new Vec()).copy(p);
    if (body.userData.limp) {
      const D = body.userData.limp; if (D.rig !== r) { D.rig = r; r.limp = D; } r.root.scale.setScalar(1); for (const k_ of ["x", "y", "z"]) r.root.scale[k_] = k * (k_ === "y" ? r.tall : r.girth) / f["xyz".indexOf(k_)];
      r.meshes.forEach(m => { m.frustumCulled = false; }); ragdoll.apply(D); r.mine[0] = 1; r.mine[1] = .12; if (r.armed) combat.disarm(r); dyeing(r, body); headgear(r, o?.role || body.userData.job || null, o?.region); return;
    }
    if (motion === "Resting" && speed < .25) speed = 0;
    r.pace = mix(r.pace, speed, 1 - Math.exp(-dt * 9));
    const go = smooth(min(1, r.pace / .42)), run = smooth(min(1, max(0, (r.pace - 1.9) / 1.2)));
    const gait = body.userData.feminine ? "walk2" : c.name === "monk" ? "stroll" : "walk";
    r.walk += dt * mix(r.pace / clips[gait].speed / clips[gait].dur * 1.0, r.pace / clips.jog.speed / clips.jog.dur, run) / (body.scale.y / f[1] * r.tall);
    const down = o?.down || body.userData.defeated, peer = o?.peer && o.chatEnd > t, busy = o?.plan === "Tending crops" && r.pace < .1, close = distance < 3.2;
    const voice = typeof dialogue !== "undefined" ? speakingFace.value : null, gaze = manners.gaze(body); body.getWorldPosition(place);
    const speaking = voice && voice.w > 0 && hypot(voice.x - place.x, voice.z - place.z) < .4;
    const talk = r.talk = mix(r.talk || 0, speaking ? 1 : peer && !gaze ? .5 + .5 * Math.sign(sin(t * .7 + r.seed)) : 0, 1 - Math.exp(-dt * 3.2));
    const work = r.work = mix(r.work || 0, busy ? 1 : 0, 1 - Math.exp(-dt * 3));
    const fright = r.fright = mix(r.fright || 0, o && (o.flee > t || o.afraid > t) && r.pace < .4 ? 1 : 0, 1 - Math.exp(-dt * 4)), clock = t + r.seed;
    if (body.userData.act) disasters.pose(r, body.userData.act);
    else if (motion === "Sky rider") {
      for (const q of r.goal) q.identity(); r.hips.set(0, 0, 0);
      const s = .06 * sin(t * 2.1 + r.seed);
      r.turn("thighL", .5 + s, 0, .05); r.turn("thighR", .42 - s, 0, -.05); r.turn("shinL", .5, 0, 0); r.turn("shinR", .62, 0, 0);
      r.turn("armL", -.35, 0, 1.75); r.turn("armR", -.35, 0, -1.75); r.turn("neck", -.2, 0, 0); r.turn("head", -.12, 0, 0);
    } else {
      const still = 1 - go;
      r.blend([["idle", clock / clips.idle.dur, still * (1 - talk) * (1 - work) * (1 - fright) + .001], ["talk", clock / clips.talk.dur, still * talk], ["work", clock / clips.work.dur, still * work * (1 - talk)], ["scared", clock / clips.scared.dur, still * fright], [gait, r.walk, go * (1 - run)], ["jog", r.walk, go * run]]);
    }
    r.upright((1 - work) * (1 - go));
    // Weight moves before the feet do: forward to set off, back to stop, inward in a turn.
    if (distance < 26 && !body.userData.grip) { const h = max(.004, dt), a = (r.pace - (r.paceWas ?? r.pace)) / h, w = Math.atan2(sin(body.rotation.y - (r.yawWas ?? body.rotation.y)), cos(body.rotation.y - (r.yawWas ?? body.rotation.y))) / h; r.paceWas = r.pace; r.yawWas = body.rotation.y; const e = 1 - Math.exp(-h * 6); r.leanF = mix(r.leanF || 0, max(-.14, min(.17, a * .045)), e); r.leanS = mix(r.leanS || 0, max(-.13, min(.13, w * r.pace * .030)), e); if (abs(r.leanF) + abs(r.leanS) > .004) { r.turn("spine", r.leanF, 0, -r.leanS); r.turn("neck", -r.leanF * .6, 0, r.leanS * .6); } }
    if (body.userData.pose === "ski") { // weight over the outside ski, hands forward, shoulders square to the hill
      const k = body.userData.carve || 0, u = body.userData.tuck ?? .5, sit = body.userData.seated; for (const q of r.goal) q.identity(); r.hips.set(0, sit ? -.36 : -.06 - .10 * u, 0);
      for (const [n, s] of [["L", 1], ["R", -1]]) { const load = s * k, flex = sit ? 1.45 : .45 + .55 * u - .28 * load; r.turn("thigh" + n, -flex, 0, sit ? 0 : s * -.02); r.turn("shin" + n, sit ? 1.4 : flex * 1.55, 0, 0); r.turn("foot" + n, sit ? 0 : -flex * .52, 0, 0); r.turn("arm" + n, sit ? -.5 : -.85 - .2 * u + .25 * load, 0, s * (.32 + .1 * u)); r.turn("fore" + n, -.75 - .25 * u, 0, 0); r.curl(n, hold, .1); }
      r.turn("spine", sit ? .05 : .34 + .30 * u, 0, -k * .16); r.turn("chest", .10, -k * .28, 0); r.turn("neck", sit ? 0 : -.30 - .22 * u, 0, k * .14); r.globals(); }
    else if (body.userData.pose === "lie") { // on the back under a blanket, breathing slowly, one arm across
      for (const q of r.goal) q.identity(); r.hips.set(0, 0, 0); const b_ = sin(clock * .9 + r.seed); r.turn("chest", -.03 * b_, 0, 0); r.turn("thighL", -.10, 0, .05); r.turn("shinL", .16, 0, 0); r.turn("thighR", -.03, 0, -.05); r.turn("head", .10, (r.seed % 1 - .5) * 1.1, 0); r.turn("armL", -.12, 0, -1.0); r.turn("foreL", -.30, .25, 0); r.turn("armR", 0, 0, 1.02); r.turn("foreR", -.22, 0, 0); r.globals(); }
    else if (body.userData.pose === "swim") { // breaststroke: reach, sweep, gather, kick
      const u = (clock * .42 + r.seed) % 1, S = (a, b) => smooth(max(0, min(1, (u - a) / (b - a)))), out = S(.12, .42) - S(.55, .74), tuck = S(.42, .56) - S(.60, .76), draw = S(.40, .62) - S(.66, .80); for (const q of r.goal) q.identity(); r.hips.set(0, 0, 0); r.turn("spine", -.10 - .16 * tuck, 0, 0); r.turn("neck", -.34 - .20 * tuck, 0, 0); r.turn("head", -.26 - .16 * tuck, 0, 0);
      for (const [n, s] of [["L", 1], ["R", -1]]) { r.turn("arm" + n, -.12 - .5 * out, 0, s * (1.62 - 1.25 * out)); r.turn("fore" + n, -.10 - 1.15 * tuck - .35 * out, 0, 0); r.turn("thigh" + n, .06 - .95 * draw, 0, s * (.06 + .52 * draw)); r.turn("shin" + n, .06 + 1.85 * draw, 0, 0); r.turn("foot" + n, .75 - .9 * draw, 0, 0); } r.globals(); }
    else if (body.userData.pose === "sit" && !(body.userData.fighting > t)) { for (const q of r.goal) q.identity(); r.hips.set(0, -.40, .04); const f = .06 * sin(clock * .4); for (const [n, s] of [["L", 1], ["R", -1]]) { r.turn("thigh" + n, -1.45, 0, s * .06); r.turn("shin" + n, 1.42 + (n === "L" ? f : -f), 0, 0); r.turn("arm" + n, ...(s > 0 ? [-.64, -.42, -.61] : [-.55, .55, .55])); r.turn("fore" + n, ...(s > 0 ? [.31, .02, -.2] : [.25, -.03, .1])); } r.turn("spine", -.05, 0, 0); r.globals(); }
    // Working hands: both wrists go where the task is, the back bends to suit.
    else if (body.userData.grip && !(body.userData.fighting > t)) { const G = body.userData.grip; r.turn("spine", (G.lean || 0) * .6, (G.twist || 0) * .6, G.tip || 0); r.turn("chest", (G.lean || 0) * .4, (G.twist || 0) * .4, 0); r.turn("neck", -(G.lean || 0) * .35 + (G.nod || 0), 0, 0); if (G.crouch) { const c = G.crouch; r.hips.y -= .42 * c; for (const n of ["L", "R"]) { r.turn("thigh" + n, -1.05 * c, 0, 0); r.turn("shin" + n, 1.75 * c, 0, 0); r.turn("foot" + n, -.62 * c, 0, 0); } } }
    else if (body.userData.pose === "stoke" && !(body.userData.fighting > t)) { const q_ = body.userData.stoke || 0, dig = max(0, 1 - abs(q_ - .30) * 7), fling = max(0, 1 - abs(q_ - .70) * 9); r.turn("spine", .22 + .45 * dig + .10 * fling, 0, 0); r.turn("thighL", -.30 * dig - .25 * fling, 0, 0); r.turn("shinL", .45 * dig + .2 * fling, 0, 0); const w0 = max(0, 1 - dig - fling), P = STOKE; for (const [n, A] of P) { const e = [0, 1, 2].map(i => A[0][i] * w0 + A[1][i] * dig + A[2][i] * fling); r.turn(n, ...e); } for (const n of ["L", "R"]) r.curl(n, fist, .1); }
    // Taken off balance: the trunk goes first, the hands come up, a foot catches it.
    const sh = body.userData.shoved, su = sh ? (t - sh.at) / .95 : 9; if (su < 1) { const k = sh.force * sin(PI * min(1, su * 1.9)) * (1 - su) * 1.5, b = sh.back, s_ = sh.side; r.turn("spine", -.50 * k * b, 0, -.42 * k * s_); r.turn("chest", -.25 * k * b, .35 * k * s_, -.2 * k * s_); r.turn("neck", .35 * k * b, 0, .2 * k * s_); r.turn(s_ > 0 ? "thighL" : "thighR", b < 0 ? -.75 * k : .55 * k, 0, .35 * k * s_); r.turn(s_ > 0 ? "shinL" : "shinR", .55 * k, 0, 0); r.turn("armL", -.9 * k, 0, -.35 * k); r.turn("armR", -.9 * k, 0, .35 * k); r.turn("foreL", -.8 * k, 0, 0); r.turn("foreR", -.8 * k, 0, 0); }
    const fl = body.userData.flinched, fu = fl ? (t - fl) / .8 : 9; if (fu > 0 && fu < 1) { const k = min(1, fu * 9) * (1 - fu) ** 1.4; r.turn("spine", .45 * k, 0, 0); r.turn("neck", .35 * k, 0, 0); r.turn("clavL", 0, 0, .3 * k); r.turn("clavR", 0, 0, -.3 * k); r.turn("armL", -.8 * k, 0, 0); r.turn("armR", -.8 * k, 0, 0); r.turn("foreL", -1.3 * k, 0, 0); r.turn("foreR", -1.3 * k, 0, 0); r.turn("thighL", -.3 * k, 0, 0); r.turn("thighR", -.3 * k, 0, 0); r.turn("shinL", .5 * k, 0, 0); r.turn("shinR", .5 * k, 0, 0); }
    if (busy) { r.turn("spine", .28, 0, 0); r.turn("chest", .22, 0, 0); }
    // Attention: turn neck, head and eyes toward whoever is close.
    let lx = 0, ly = 0;
    if (!down && !busy && distance < 7) {
      const target = gaze ? v2.copy(gaze) : peer && o.peer.body ? v2.copy(o.peer.body.position).setY(o.peer.body.position.y + 1.5) : v2.copy(camera.position);
      body.worldToLocal(target); target.y -= 1.55; const a = Math.atan2(target.x, -target.z), e = Math.atan2(target.y, hypot(target.x, target.z));
      if (abs(a) < 1.35 && (close || peer || gaze || hash(floor(t / 5 + r.seed), 3) > .55)) { lx = -max(-.95, min(.95, a)); ly = max(-.4, min(.4, e)); }
    }
    r.look.x = mix(r.look.x, lx, 1 - Math.exp(-dt * 4)); r.look.y = mix(r.look.y, ly, 1 - Math.exp(-dt * 4));
    r.turn("neck", -r.look.y * .3, r.look.x * .35, 0); r.turn("head", -r.look.y * .4, r.look.x * .42, 0);
    r.turn("clavL", 0, 0, -.09); r.turn("clavR", 0, 0, .09); { const w = .10 + (r.cast?.clear || 0); r.turn("armL", 0, 0, w); r.turn("armR", 0, 0, -w); }
    const breath = sin(clock * 1.45); r.turn("chest", -.011 * breath, 0, 0); r.turn("upchest", -.009 * breath, 0, 0);
    const G = body.userData.fighting > t ? null : motion === "Sky rider" ? AIRHOLD : body.userData.grip;
    for (const s of ["L", "R"]) r.curl(s, G?.[s] || o?.hostile > t || work > .5 ? fist : talk > .5 ? open : relaxed, dt);
    manners.pose(r, body, o, dt, { go, busy, down, speaking, motion });
    // A wound is held. The body folds over it, the hand goes to it, and a hit leg is spared.
    const cl = body.userData.clutch, cu = cl ? t - cl.at : 99; if (cl && !down && cu < cl.for) { const w = min(1, cu / .22) * min(1, (cl.for - cu) / .9), leg = /thigh|shin|foot|leg/i.test(cl.part), arm = /arm|fore|hand/i.test(cl.part), head = /head|neck/.test(cl.part), pain = .5 + .5 * sin(clock * 5.2 + r.seed); r.turn("spine", (head ? .16 : leg ? .30 : .34) * w + .03 * pain * w, .14 * cl.side * w, .10 * cl.side * w); r.turn("chest", .16 * w, 0, .07 * cl.side * w); r.turn("neck", (head ? .30 : .16) * w, 0, -.12 * cl.side * w); r.hips.y -= (leg ? .10 : .055) * w; const s_ = cl.side > 0 ? "R" : "L"; if (leg) { r.turn("thigh" + s_, -.34 * w, 0, 0); r.turn("shin" + s_, .62 * w, 0, 0); r.hips.y -= .05 * w * abs(sin(r.walk * PI)) * go; } r.wound = [w, leg ? [cl.side * -.10, .80, .16] : arm ? [cl.side * -.20, 1.22, .12] : head ? [.03, 1.56, .13] : cl.part === "body" || cl.part === "hips" ? [.03, 1.05, .16] : [.05, 1.27, .15]]; } else r.wound = null;
    r.express(dt, speaking && !down ? .18 + .82 * abs(sin(t * 11.3 + sin(t * 5.1) * 1.7)) * (.55 + .45 * sin(t * 2.3)) : 0);
    if (down) r.mine[0] = 1;
    const fight = !down && combat.stance(r, body, go); r.settle(dt, fight ? 20 : 14);
    // Hands are placed after the skeleton has settled, or the settling takes them away again.
    if (G?.L) r.reach(ix.armL, ix.foreL, ix.handL, new Vec(...G.L), new Vec(.7, -.6, -.4), 1); if (G?.R) r.reach(ix.armR, ix.foreR, ix.handR, new Vec(...G.R), new Vec(-.7, -.6, -.4), 1);
    if (r.wound) r.reach(ix.armL, ix.foreL, ix.handL, new Vec(...r.wound[1]), new Vec(.7, -.5, -.3), r.wound[0] * .95);
    if (!fight) manners.hands(r, body);
    if (!combat.hands(r, body, dt) && r.armed) r.armed.g.visible = false;
    if (down) for (const s of ["L", "R"]) { const g = s === "L" ? 1 : -1; r.setGlobal(ix["arm" + s], q1.setFromEuler(new T.Euler(.2 * g, 0, -.35 * g)).clone()); }
    feet(r, body, p, dt, distance, go);
    dyeing(r, body);
    headgear(r, o?.role || body.userData.job || (body.userData.monarch ? "Princess" : null), o?.region);
    if (r.meshes[2]) r.meshes[2].visible = distance * min(1, cam.fov / 55) < 64;
  }
  // Keep planted feet on uneven earth without reaching through floors.
  function feet(r, body, p, dt, distance, go) {
    if (body.parent !== scene || distance > 12 || abs(p.y - ground(p.x, p.z)) > .12 || body.rotation.x || body.rotation.z) { return; }
    plant(r, body, p.y, dt);
  }
  function plant(r, host, base, dt) {
    r.root.updateWorldMatrix(true, false); const lift = r.lift ??= [0, 0], at = [];
    ["L", "R"].forEach((s, i) => { const w = r.root.localToWorld(r.at(ix["foot" + s], v3).clone()); at.push(w); lift[i] = mix(lift[i], max(-.22, min(.3, ground(w.x, w.z) - base)), 1 - Math.exp(-dt * 13)); });
    const sink = min(0, lift[0], lift[1]), k = r.root.scale.y * host.scale.y;
    if (abs(lift[0]) + abs(lift[1]) < .012) return;
    r.bones[0].position.y += sink / k;
    ["L", "R"].forEach((s, i) => {
      const g = r.g[ix["foot" + s]].clone(), goal = r.at(ix["foot" + s], new Vec()); goal.y += (lift[i] - sink) / k;
      r.reach(ix["thigh" + s], ix["shin" + s], ix["foot" + s], goal, new Vec(s === "L" ? .12 : -.12, 0, 1), 1, g, new Vec(1, 0, 0));
    });
  }
  const queue = [], gateSpot = new Vec();
  function frame(dt, camera = cam) {
    if (!loaded) return;
    fauna.env();
    wet.value = inside ? 0 : min(1, weather.wet || 0);
    const env = finish.architecture.envMap; if (env && clothMat.envMap !== env) for (const m of [clothMat, trimMat, ...Object.values(cast).flatMap(c => [c.skinMat, c.hairMat])]) { m.envMap = env; m.needsUpdate = true; }
    const glow = inside ? .5 : finish.architecture.envMapIntensity ?? .3; clothMat.envMapIntensity = trimMat.envMapIntensity = glow * 1.5; for (const c of Object.values(cast)) { c.skinMat.envMapIntensity = glow * .8; c.hairMat.envMapIntensity = glow * .6; }
    for (const c of chunks.values()) for (const o of c.actors) if (o.name === "Wayfarer") known(o);
    const here = camera.position, range = [15, 27, 40][qualityIndex], limit = [8, 14, 24][qualityIndex]; queue.length = 0; others.length = 0;
    const stage = camera === cam ? scene : null;
    for (const b of bodies) {
      const s = b.visible ? rootOf(b) : null;
      const beyond = !stage && s === scene && inside?.keep;
      if (!s || (stage ? s !== stage : s === scene && !beyond)) { if (live.has(b)) release(b); if (!b.parent && !live.has(b) && ++b.userData.idle > 900) bodies.delete(b); continue; }
      b.userData.idle = 0; if (!live.has(b)) match(b); b.getWorldPosition(away); if (beyond) away.sub(gateSpot.set(inside.x, inside.y, inside.z + threshold(inside) + .32)); const d = beyond ? hypot(away.x - here.x, away.y - here.y, away.z) + 1 : away.distanceTo(here);
      // Existing owners get a little hysteresis so the pool does not flicker.
      if (d < range + (live.has(b) ? 3 : 0)) queue.push([d - (live.has(b) ? 2 : 0) - (stage || beyond ? 0 : 60), b, d]);
      else if (live.has(b)) release(b);
      if (d < 150 && !(d < range + 3)) others.push(b); else if (d >= 150) plainly(b);
    }
    queue.sort((a, b) => a[0] - b[0]);
    for (let i = limit; i < queue.length; i++) { release(queue[i][1]); others.push(queue[i][1]); }
    for (let i = 0; i < min(limit, queue.length); i++) animate(queue[i][1], employ(queue[i][1], camera), dt, camera, queue[i][2]);
    if (typeof legion !== "undefined") { legion.begin(camera); for (const b of others) crowd(b, dt, stage || null); if (typeof wars !== "undefined") wars.draw(dt, camera); legion.end(); }
    if (hero.visible) traveller.pose(dt);
  }
  // Beyond the rigs, the same people drawn as a crowd: jointed, dressed and walking.
  const AIRHOLD = { L: [.30, 1.62, .03], R: [-.30, 1.62, .03] };
  const spun = new Q(), ey = new T.Euler(), others = [], strides = new WeakMap(); // not in userData: cloning a body would copy it as plain numbers
  function crowd(b, dt, stage) {
    const u = b.userData, motion = b.material?.userData?.motion; if (u.pose === "ski" || motion === "Sky rider" || u.act) return plainly(b);
    b.getWorldPosition(away); b.getWorldQuaternion(spun); ey.setFromQuaternion(spun, "YXZ"); let c = strides.get(b); if (!c) strides.set(b, c = { p: away.clone(), pace: 0, time: hash(b.id, 5) * 20, clip: "idle", from: null, k: 1 }); const o = owners.get(b);
    const P_ = b.position, sp = dt > 0 && c.host === b.parent ? hypot(P_.x - c.p.x, P_.z - c.p.z) / dt : c.host === b.parent ? c.pace : 0; c.p.copy(P_); c.host = b.parent; c.pace = mix(c.pace, sp > 9 ? 0 : sp, 1 - Math.exp(-dt * 8));
    const down = u.limp || u.defeated || o?.down, clip = down ? "dieBack" : u.pose === "sit" ? "sit" : c.pace > 2.5 ? "run" : c.pace > 1.8 ? "jog" : c.pace > .22 ? (u.feminine ? "stroll" : "walk") : o && (o.flee > t || o.afraid > t) ? "scared" : o?.plan === "Tending crops" ? "work" : o?.peer && o.chatEnd > t ? "talk" : "idle";
    if (clip !== c.clip) { c.from = c.clip; c.fromTime = c.time; c.clip = clip; c.k = 0; } c.k = min(1, c.k + dt * 4); const rate = clip === "walk" ? c.pace / 1.371 : clip === "stroll" ? c.pace / 1.6 : clip === "jog" ? c.pace / 2.947 : clip === "run" ? c.pace / 3.335 : 1; c.time += dt * rate; if (down) c.time = 9;
    const f = u.fit || [1, 1, 1], wear = outfits.of(u.attire), sole = wear && outfits.hue(wear), col = b.material?.color, q = u.hue ??= [0, 1, 2].map(i => .80 + .34 * hash(b.id, 31 + i)), dye = (v, i) => mix(1, (v ?? 1) * 1.55, .8) * q[i];
    const ok = legion.show(choose(b), { x: away.x, y: away.y, z: away.z, yaw: ey.y + PI, clip, time: c.time, from: c.from, fromTime: c.fromTime, blend: c.k, size: b.scale.y / f[1], r: sole ? sole.r : dye(col?.r, 0), g: sole ? sole.g : dye(col?.g, 1), b: sole ? sole.b : dye(col?.b, 2), stage: stage || (rootOf(b) === scene ? scene : room) });
    if (!ok) return plainly(b); if (!u.massed) { u.massed = true; } b.layers.mask = 0; for (const g of b.children) if (!g.userData.rig && garment(g)) g.layers.mask = 0; }
  function plainly(b) { if (!b.userData.massed) return; b.userData.massed = false; b.layers.set(0); for (const g of b.children) if (!g.userData.rig && garment(g)) g.layers.set(0); }

  // ---- The traveller ----
  const traveller = (() => {
    let r = null, ground_ = 0, runMix = 0;
    const flip = new Q().setFromAxisAngle(new Vec(0, 1, 0), PI), aligned = {};
    const e1 = new T.Euler();
    function build() {
      r = new Rig(cast.ranger); r.root.userData.rig = true; const s = cast.ranger.scale; r.root.scale.set(s / hero.scale.x, s / hero.scale.y, s / hero.scale.z); hero.add(r.root);
      r.meshes.forEach(m => { m.boundingSphere.radius = 3; });
      const hide = o => { if (o.isMesh) o.layers.mask = 0; }; hide(hero.children[0]); hero.children[0].children.forEach(hide);
      limbs.forEach(l => { hide(l); hide(l.children[0]); });
      const R = cast.ranger.rest, to = (a, b) => new Q().setFromUnitVectors(R[ix[b]].clone().sub(R[ix[a]]).normalize(), down);
      for (const s of ["L", "R"]) { aligned["arm" + s] = to("arm" + s, "fore" + s); aligned["fore" + s] = to("fore" + s, "hand" + s); aligned["thigh" + s] = to("thigh" + s, "shin" + s); aligned["shin" + s] = to("shin" + s, "foot" + s); }
    }
    // Swimming, riding, climbing and flight keep the established pose code.
    function established() {
      for (const q of r.goal) q.identity(); r.hips.set(0, 0, 0);
      const body = q2.setFromEuler(hero.children[0].rotation).clone(), B = flip.clone().multiply(body).multiply(flip.clone().invert());
      const half = new Q().slerp(B, .5); r.goal[ix.spine].copy(half); r.goal[ix.chest].copy(half);
      const put = (n, g, parent) => r.goal[ix[n]].copy(parent.clone().invert().multiply(g));
      for (const [i, s] of [[0, "L"], [2, "R"]]) {
        const conj = q => flip.clone().invert().multiply(q).multiply(flip);
        const T_ = conj(limbs[i].quaternion.clone()), K = T_.clone().multiply(conj(limbs[i].children[0].quaternion.clone())), a = T_.clone().multiply(aligned["thigh" + s]), b = K.clone().multiply(aligned["shin" + s]);
        put("thigh" + s, a, new Q()); put("shin" + s, b, a); r.goal[ix["foot" + s]].copy(b.clone().invert().multiply(K).multiply(new Q().setFromEuler(new T.Euler(swim || glide || falling ? .7 : 0, 0, 0))));
        const S_ = conj(limbs[i + 1].quaternion.clone()), E = S_.clone().multiply(conj(limbs[i + 1].children[0].quaternion.clone())), c = S_.clone().multiply(aligned["arm" + s]), d = E.clone().multiply(aligned["fore" + s]);
        put("arm" + s, c, B); put("fore" + s, d, c);
      }
    }
    function pose(dt) {
      if (!r) build();
      if (hero.userData.limp) { r.meshes.forEach(m => { m.frustumCulled = false; }); ragdoll.apply(hero.userData.limp, r); r.mine[0] = 1; return; }
      const on = realm === "home" && !swim && !glide && !climb && !falling && !mounted && !sailing && !balloonRide && !helm.active && !civic.sitting && !wyrm.riding && !alps.ride && !alps.kit && !heldProp && vy === 0;
      if (on) {
        let speed = hypot(forwardPace, sidePace);
        if (inside) { const u = hero.position.x, w = hero.position.z; speed = dt > 0 ? min(6, hypot(u - (r.u ?? u), w - (r.w ?? w)) / dt) : 0; r.u = u; r.w = w; speed = r.stepping = mix(r.stepping || 0, speed, 1 - Math.exp(-dt * 10)); }
        const amount = inside ? min(1, speed / 1.2) : pace, clock = inside ? roomBeat : strideClock, go = smooth(min(1, amount * 1.15)), run = runMix = mix(runMix, smooth(min(1, max(0, (speed - 4.6) / 3))), 1 - Math.exp(-dt * 7)), back = forwardPace < -.5 ? -1 : 1;
        const beat = back * clock / tau, amble = go * (1 - smooth(min(1, max(0, (speed - 1.6) / 1.8)))) , jog = max(0, go - amble) * (1 - run);
        r.blend([["idle", t / clips.idle.dur, 1 - go + .001], ["walk", beat, amble], ["jog", beat, jog], ["run", beat, go * run]]);
        r.upright(1 - go);
        // Game speeds exceed the captured ones: open the hips instead of sliding.
        const open_ = 1 + .34 * go * min(1, speed / 7); for (const n of ["thighL", "thighR"]) { const q = r.goal[ix[n]]; const ang = 2 * Math.acos(min(1, abs(q.w))); if (ang > .001) { q.slerp(q1.identity(), 1 - open_ > 0 ? 1 - open_ : 0); if (open_ > 1) { const s = sin(ang * open_ / 2) / sin(ang / 2), g = Math.sign(q.w) || 1; q.set(q.x * s * g, q.y * s * g, q.z * s * g, cos(ang * open_ / 2)); } } }
        const strafe = max(-.75, min(.75, Math.atan2(-sidePace, max(1.4, abs(forwardPace))) * go)) * back; r.turn("hips", 0, strafe, 0); r.turn("chest", 0, -strafe * .8, 0);
        r.turn("spine", .05 * run + landingDip * .5, 0, 0); r.hips.y -= landingDip * .3; r.turn("thighL", -landingDip * .8, 0, 0); r.turn("thighR", -landingDip * .8, 0, 0); r.turn("shinL", landingDip * 1.6, 0, 0); r.turn("shinR", landingDip * 1.6, 0, 0);
        r.turn("clavL", 0, 0, -.09); r.turn("clavR", 0, 0, .09); { const w = .10 + (r.cast?.clear || 0); r.turn("armL", 0, 0, w); r.turn("armR", 0, 0, -w); }
        // The trunk leads into a run, sits back to stop and leans into a turn.
        { const h = max(.004, dt), a = (forwardPace - (r.wasPace ?? forwardPace)) / h, b = (sidePace - (r.wasSide ?? sidePace)) / h, w = Math.atan2(sin(yaw - (r.wasYaw ?? yaw)), cos(yaw - (r.wasYaw ?? yaw))) / h; r.wasPace = forwardPace; r.wasSide = sidePace; r.wasYaw = yaw; const e = 1 - Math.exp(-h * 7); r.leanF = mix(r.leanF || 0, max(-.20, min(.26, a * .014)), e); r.leanS = mix(r.leanS || 0, max(-.20, min(.20, b * .010 - w * speed * .012)), e); r.turn("hips", r.leanF * .5, 0, -r.leanS * .5); r.turn("spine", r.leanF * .5, 0, -r.leanS * .4); r.turn("neck", -r.leanF * .5, 0, r.leanS * .5); }
        feel.pose(r); drone.kneel(r, dt);
        if (railway.aboard) { const b = railway.feel, d = .10 + .30 * b.wind + .25 * abs(b.side), wob = sin(t * 5.3) * .012 * b.wind; r.turn("hips", b.fore * .55, 0, b.side * .5 + wob); r.turn("spine", b.fore * .45, 0, b.side * .5 - wob); r.turn("neck", -b.fore * .6, 0, -b.side * .6); r.hips.y -= d * .10; for (const s of ["L", "R"]) { const e = s === "L" ? 1 : -1; r.turn("thigh" + s, -d * .55, 0, e * d * .22); r.turn("shin" + s, d * 1.0, 0, 0); r.turn("arm" + s, -.15 * b.wind, 0, e * (.35 * b.wind + 1.2 * abs(b.side))); r.turn("fore" + s, -.5 * b.wind, 0, 0); } }
        r.turn("neck", -pitch * .35, 0, 0); r.turn("head", -pitch * .35, 0, 0);
      } else established();
      const breath = sin(t * 1.5) * (1 + 2 * (1 - min(1, energy / 100))); r.turn("upchest", -.012 * breath, 0, 0);
      const armed = !!(tool >= 3 && owned[tool] && readyPose()) || pickEquipped;
      for (const s of ["L", "R"]) r.curl(s, glide || climb || sailing || mounted ? hold : armed ? (s === "R" ? hold : relaxed) : swim ? open : relaxed, dt);
      r.express(dt, 0); r.settle(dt, on ? 18 : 24);
      // The arm with the winch follows the line.
      const line_ = wristLine.aim(); if (line_) { r.root.updateWorldMatrix(true, false); const S = r.at(ix.armL, new Vec()).clone(), q = r.root.worldToLocal(line_.clone()).sub(S); if (q.z > -.6) { const g = S.addScaledVector(q.normalize(), .50); r.reach(ix.armL, ix.foreL, ix.handL, g, new Vec(.7, -.7, .1), 1); r.globals(); } }
      if (on && !inside && !shelter && !passageDeck && abs(y - ground(x, z)) < .22) plant(r, hero, y, dt);
      if (typeof armory !== "undefined") armory.carry(r, dt, on);
    }
    return { pose, get rig() { return r; } };
  })();
  return { ready, frame, enlist, known, Rig, clips, cast, ix, traveller, live, bodies, hold, trigger, fist, relaxed, open, get loaded() { return loaded; }, get cloth() { return clothMat; }, get trim() { return trimMat; } };
})();
