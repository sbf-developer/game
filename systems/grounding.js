// Moving bodies do not belong in the shadow map: it refreshes only every few
// metres, so their shading flashed and old outlines stayed behind on the turf.
// Each body instead drops an analytic shadow, traced from capsules every frame.
const grounding = (() => {
  const N = 9, pool = [], free = [], live = new Map(), plane = new T.PlaneGeometry(1, 1).rotateX(-PI / 2);
  const make = () => {
    const u = { a: { value: Array.from({ length: N }, () => new T.Vector4()) }, b: { value: Array.from({ length: N }, () => new T.Vector4()) }, ray: { value: new T.Vector3(0, 1, 0) }, strength: { value: 0 }, count: { value: 0 } };
    const m = new T.Mesh(plane, new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, uniforms: u,
      vertexShader: "varying vec3 at;varying vec2 rim;void main(){vec4 w=modelMatrix*vec4(position,1.);at=w.xyz;rim=position.xz*2.;gl_Position=projectionMatrix*viewMatrix*w;}",
      fragmentShader: `varying vec3 at;varying vec2 rim;uniform vec4 a[${N}],b[${N}];uniform vec3 ray;uniform float strength;uniform int count;
        void main(){float lit=1.,sky=1.;for(int i=0;i<${N};i++){if(i>=count)break;
          // Closest approach of the sun ray to the capsule axis, widened with distance.
          vec3 e=b[i].xyz-a[i].xyz,w=at-a[i].xyz;float A=dot(e,e),B=dot(e,ray),D=dot(e,w),E=dot(ray,w),den=max(A-B*B,1e-5);
          float s=clamp((D-B*E)/den,0.,1.),k=max(0.,dot(a[i].xyz+e*s-at,ray));s=clamp(dot(at+ray*k-a[i].xyz,e)/max(A,1e-5),0.,1.);k=max(0.,dot(a[i].xyz+e*s-at,ray));
          float d=distance(at+ray*k,a[i].xyz+e*s),soft=.018+.055*k,r=a[i].w;lit*=mix(1.,smoothstep(r-soft*.8,r+soft,d),step(.0005,k)*clamp(r/(soft*.8),0.,1.));
          vec3 c=a[i].xyz+e*clamp(D/max(A,1e-5),0.,1.)-at;float h=dot(c,c);sky*=1.-clamp(.62*r*r/max(h,r*r)*smoothstep(-.02,.1,c.y+r),0.,.6);}
          float edge=smoothstep(1.,.86,max(abs(rim.x),abs(rim.y)));float dark=(1.-lit)*strength+(1.-sky)*.42;gl_FragColor=vec4(.012,.018,.03,min(.78,dark)*edge);
          if(gl_FragColor.a<.004)discard;}` }));
    m.renderOrder = 1; m.frustumCulled = true; m.raycast = () => {}; scene.add(m); return m;
  };
  const up = new T.Vector3(0, 1, 0), nrm = new T.Vector3(), q = new T.Quaternion(), mid = new T.Vector3(), sunward = new T.Vector3();
  // caps: [ax,ay,az, bx,by,bz, r] in world space
  function cast(key, caps, floorAt = ground) {
    let lo = Infinity, cx = 0, cz = 0; for (const c of caps) { lo = min(lo, c[1] - c[6], c[4] - c[6]); cx += c[0]; cz += c[2]; } cx /= caps.length; cz /= caps.length;
    const base = floorAt(cx, cz), rise = lo - base; if (rise > 7 || rise < -1.4) return;
    let m = live.get(key); if (!m) { m = free.pop() || make(); live.set(key, m); } m.visible = true; m.userData.seen = stamp;
    const u = m.material.uniforms; sunward.copy(solar.value).normalize(); if (sunward.y < .02) sunward.y = -sunward.y; sunward.y = max(.30, sunward.y); sunward.normalize(); u.ray.value.copy(sunward);
    u.strength.value = .62 * sunLevel.value * (1 - .72 * (weather.cover || 0)) * (inside ? 0 : 1) * max(0, 1 - rise / 7); u.count.value = min(N, caps.length);
    let top = 0, wide = .3; caps.slice(0, N).forEach((c, i) => { u.a.value[i].set(c[0], c[1], c[2], c[6]); u.b.value[i].set(c[3], c[4], c[5], c[6]); top = max(top, c[1], c[4]); wide = max(wide, hypot(c[0] - cx, c[2] - cz) + c[6], hypot(c[3] - cx, c[5] - cz) + c[6]); });
    const run = (top - base) / sunward.y, sx = -sunward.x * run, sz = -sunward.z * run, half = wide + .35, len = hypot(sx, sz);
    const dx = len ? sx / len : 0, dz = len ? sz / len : 1, ex = cx + sx * .5, ez = cz + sz * .5, L = len / 2 + half;
    // Fit the quad to the slope beneath the whole shadow.
    const h = (a, b) => floorAt === ground ? ground(a, b) : base, f = h(ex + dx * L * .7, ez + dz * L * .7), k = h(ex - dx * L * .7, ez - dz * L * .7), l = h(ex + dz * half, ez - dx * half), r = h(ex - dz * half, ez + dx * half);
    if (abs(f - k) > L * 1.6 || abs(l - r) > half * 2.4) { m.visible = false; return; }
    const F = mid.set(dx, (f - k) / (1.4 * L), dz).normalize().clone(), S = new T.Vector3(dz, (l - r) / (2 * half), -dx).normalize(); nrm.crossVectors(F, S).normalize(); if (nrm.y < 0) nrm.negate(); S.crossVectors(nrm, F).normalize();
    m.matrixAutoUpdate = false; const y_ = max((f + k) / 2, h(ex, ez) , (l + r) / 2) + .022; m.matrix.makeBasis(S.multiplyScalar(half * 2), nrm, F.multiplyScalar(L * 2 / max(.4, hypot(F.x, F.z)))).setPosition(ex, y_, ez); m.matrixWorldNeedsUpdate = true;
  }
  let stamp = 0; const begin = () => { stamp++; }, end = () => { for (const [k, m] of live) if (m.userData.seen !== stamp) { m.visible = false; live.delete(k); free.push(m); } };
  const P = {}, joint = ["hips", "neck", "head", "armL", "handL", "armR", "handR", "foreL", "foreR", "thighL", "shinL", "footL", "thighR", "shinR", "footR"];
  function rig(r, key, floorAt) {
    r.root.updateWorldMatrix(true, false); for (const n of joint) P[n] = r.root.localToWorld(r.at(figures.ix[n], P[n] || new Vec()));
    const c = (a, b, w) => [a.x, a.y, a.z, b.x, b.y, b.z, w], crown = P.head.clone().lerp(P.neck, -.75);
    cast(key, [c(P.hips, P.neck, .155), c(P.head, crown, .098), c(P.armL, P.foreL, .052), c(P.foreL, P.handL, .042), c(P.armR, P.foreR, .052), c(P.foreR, P.handR, .042), c(P.thighL, P.shinL, .078), c(P.shinL, P.footL, .055), c(P.thighR, P.shinR, .078)].concat([]).slice(0, N), floorAt);
  }
  const p1 = new Vec(), p2 = new Vec();
  function beast(body, key, s) {
    body.updateWorldMatrix(true, false); const w = (a, b, r) => { p1.set(...a).applyMatrix4(body.matrixWorld); p2.set(...b).applyMatrix4(body.matrixWorld); return [p1.x, p1.y, p1.z, p2.x, p2.y, p2.z, r]; }, { h, x: u, z: v, r, n, m } = s;
    const legs = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, e], i) => { const g = s.horse ? body.children[2 + i] : null, sw = g ? sin(g.rotation.x) * .8 : 0; return g ? w([g.position.x, h * .8, g.position.z], [g.position.x, .06, g.position.z + sw * -h * .8], .065) : w([a * u, h * .8, e * v], [a * u, .05, e * v], .055); });
    cast(key, [w([0, h, v * .85], [0, h, -v * .85], r), w([0, h + .1, v], [0, n, m], r * .45), w([0, n, m], [0, n - .18, m + .32], r * .34), ...legs]);
  }
  const forms = { Horse: { horse: true, h: 1.32, x: .226, z: .666, r: .33, n: 2.05, m: 1.12 }, Stag: { h: 1.06, x: .14, z: .47, r: .20, n: 1.72, m: .74 }, "Dune oryx": { h: 1.06, x: .14, z: .47, r: .20, n: 1.72, m: .74 }, "Alpine ibex": { h: 1.06, x: .14, z: .47, r: .20, n: 1.72, m: .74 }, Wolf: { h: .71, x: .15, z: .47, r: .17, n: .98, m: .76 }, Tiger: { h: .71, x: .16, z: .47, r: .19, n: .98, m: .78 }, "Snow tiger": { h: .71, x: .16, z: .47, r: .19, n: .98, m: .78 }, Bear: { h: .95, x: .24, z: .55, r: .34, n: 1.3, m: .95 } };
  function frame() {
    begin();
    if (qualityIndex && !inside && realm === "home" && figures.loaded) {
      if (hero.visible && figures.traveller.rig && !swim && !passageDeck && !railway.aboard && !balloonRide && !(shelter && !shelter.lodge)) rig(figures.traveller.rig, hero, shipFloor(x, z) > 0 && y > 1.5 ? () => shipFloor(x, z) : ground);
      const reach = [0, 16, 28][qualityIndex]; let left = [0, 7, 14][qualityIndex];
      for (const [b, r] of figures.live) { if (left <= 0) break; if (b.parent !== scene || b.position.distanceTo(cam.position) > reach || !b.visible) continue; left--; rig(r, b); }
      if (mounted && horseMesh_()) beast(horseMesh_(), "mount", forms.Horse);
      for (const c of chunks.values()) { if (hypot(c.a * 32 + 16 - cam.position.x, c.b * 32 + 16 - cam.position.z) > reach + 24) continue; for (const o of c.actors) { const f = forms[o.name]; if (!f || o.gone || o.down || !o.body?.visible || o === mounted || o.body.position.distanceTo(cam.position) > reach || left-- <= 0) continue; beast(o.body, o.body, f); } }
    }
    end();
  }
  const horseMesh_ = () => mounted?.body;
  // Snap the light to whole shadow texels so edges stop crawling as it follows.
  const A = new T.Vector3(), B = new T.Vector3(), step = 84 / 1536;
  function snap(p, dir) { A.crossVectors(up, dir).normalize(); B.crossVectors(dir, A).normalize(); const a = p.dot(A), b = p.dot(B); return p.addScaledVector(A, Math.round(a / step) * step - a).addScaledVector(B, Math.round(b / step) * step - b); }
  return { frame, cast, rig, beast, snap, live };
})();
