// Fire, smoke and blast. A puff is written once when it is born; its rise, drift,
// growth, cooling and light are worked out on the graphics card from its age.
const blaze = (() => {
  const V = (...a) => new Vec(...a), rnd = (a, b) => a + (b - a) * Math.random(), N = 1700, geo = new T.BufferGeometry(), A = {}; let at = 0, dirty = false;
  for (const [n, s] of [["position", 3], ["birth", 4], ["push", 4], ["grow", 4], ["way", 4], ["tint", 3]]) { A[n] = new T.BufferAttribute(new Float32Array(N * s), s); A[n].setUsage(T.DynamicDrawUsage); geo.setAttribute(n, A[n]); } A.birth.array.fill(-99);
  const own = { t: time, px: { value: 600 }, sunAt: solar, day: sunLevel, wind: windPower, fogC: { value: V() }, fogD: { value: .006 } };
  const cloud = new T.Points(geo, new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendEquation: T.AddEquation, uniforms: own,
    vertexShader: `attribute vec4 birth,push,grow,way;attribute vec3 tint;uniform float t,px,wind;varying vec4 k;varying vec3 c;varying float far,tongue;
      void main(){tongue=way.w;float s=t-birth.x,a=s/max(.01,birth.y);k=vec4(a,grow.z,grow.w,way.z);c=tint;if(a<0.||a>=1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
        float d=max(.05,way.y);vec3 p=position+push.xyz*(1.-exp(-d*s))/d;p.y+=way.x*s*(1.-.22*a);float w=s*s/(s+1.2);float wa=.447+.9*sin(t*.0071)+.5*sin(t*.0163);p.xz+=vec2(cos(wa),sin(wa))*w*(.25+1.5*wind)*push.w;p+=vec3(sin(way.z*40.+s*1.7),0.,cos(way.z*57.+s*1.3))*.10*s;
        vec4 e=modelViewMatrix*vec4(p,1.);far=-e.z;gl_PointSize=min(900.,px*mix(grow.x,grow.y,1.-exp(-2.6*a))/max(.25,-e.z));gl_Position=projectionMatrix*e;}`,
    fragmentShader: `uniform float t,day,fogD;uniform vec3 sunAt,fogC;varying vec4 k;varying vec3 c;varying float far,tongue;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      vec3 ramp(float x){return x<.4?mix(vec3(.02,.008,.004),vec3(1.1,.11,.015),x/.4):x<.75?mix(vec3(1.1,.11,.015),vec3(3.2,1.05,.13),(x-.4)/.35):mix(vec3(3.2,1.05,.13),vec3(5.2,3.6,1.7),(x-.75)/.25);}
      void main(){vec2 p=gl_PointCoord*2.-1.;p.y=-p.y;if(tongue>.5){float up=p.y*.5+.5,sw=(n(vec2(k.w*31.+up*2.2,t*2.6))-.5)*1.1*up;p.x=(p.x+sw)*mix(1.25,3.6,up*up);p.y=p.y*.92-.04;}float r=length(p);if(r>1.)discard;float a=k.x,sp=k.w*37.,q=n(p*1.9+sp+vec2(0.,-t*.35))*.55+n(p*4.3-sp+vec2(0.,-t*.8))*.30+n(p*9.1+sp)*.15;
        float body=smoothstep(.02,.55,(1.-r*r)*1.25-(.35+.75*a)*q*1.35+.12),fade=smoothstep(0.,.05,a)*(1.-a)*(1.+a);float al=body*fade*k.z;
        vec3 N=normalize(vec3(p+(vec2(n(p*3.+sp),n(p*3.+sp+9.))-.5)*1.1,sqrt(max(.05,1.-r*r))));float lit=.5+.5*dot(N,normalize((viewMatrix*vec4(sunAt,0.)).xyz));
        vec3 smoke=c*(mix(vec3(.05,.06,.09),vec3(.42,.47,.54),day)+vec3(1.05,.95,.80)*day*lit*lit*(.55+.6*q));
        float hot=k.y*(1.-a*(tongue>.5?.75:1.35))-.55*q*(.35+a)+.22*(1.-r);if(tongue>.5)hot-=.34*(p.y*.5+.5);vec3 em=hot>0.?ramp(clamp(hot,0.,1.)):vec3(0.);float gl=clamp(hot*2.2,0.,1.);
        vec3 col=mix(smoke,em,gl);float fg=1.-exp(-fogD*fogD*far*far);col=mix(col,fogC,fg*(1.-.7*gl));al*=smoothstep(.12,.85,far);gl_FragColor=vec4(col*al,al*(1.-.55*gl));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  cloud.frustumCulled = false; cloud.renderOrder = 7; cloud.raycast = () => {}; scene.add(cloud);
  const tone = new T.Color();
  function puff(p, v, o = {}) { const i = at++ % N; A.position.setXYZ(i, p.x, p.y, p.z); A.birth.setXYZW(i, t + (o.delay || 0), o.life || 2, 0, 0); A.push.setXYZW(i, v.x, v.y, v.z, o.drift ?? 1); A.grow.setXYZW(i, o.from ?? .3, o.to ?? 1.5, o.heat || 0, o.alpha ?? .7); A.way.setXYZW(i, o.rise ?? .3, o.drag ?? 2, Math.random(), o.tongue ? 1 : 0); tone.set(o.tint ?? 0xd8d4cb); A.tint.setXYZ(i, tone.r, tone.g, tone.b); dirty = true; }
  const flash = new T.PointLight(0xffb060, 0, 30, 1.3); scene.add(flash); let glowUp = 0;
  const cone = (n, w) => n.clone().add(V(rnd(-w, w), rnd(-w, w), rnd(-w, w)));
  // Powder: a tongue of flame, a hot rolling front, a ring at the lip and a bank that hangs on the wind.
  function cannon(p, n, big = 1) {
    for (let i = 0; i < 7; i++) puff(p.clone().addScaledVector(n, .10 + i * .16 * big), cone(n, .12).multiplyScalar(rnd(6, 15) * big), { from: .25 * big, to: (1.5 - i * .12) * big, life: rnd(.10, .20), heat: 1.25, alpha: 1, drag: 4, rise: 0, drift: 0 });
    for (let i = 0; i < 16 * big; i++) puff(p, cone(n, .22).multiplyScalar(rnd(3, 17) * big), { from: .30 * big, to: rnd(1.5, 2.7) * big, life: rnd(1.4, 2.6), heat: rnd(.55, 1.0), alpha: .85, drag: rnd(3, 5), rise: .5, tint: 0xcfc9bd });
    const s = V(0, 1, 0).cross(n).normalize(), u = n.clone().cross(s); for (let i = 0; i < 12; i++) { const a = i / 12 * tau; puff(p, s.clone().multiplyScalar(cos(a) * 3.4).addScaledVector(u, sin(a) * 3.4).addScaledVector(n, 1.5).multiplyScalar(big), { from: .22 * big, to: 1.1 * big, life: rnd(.8, 1.5), heat: .35, alpha: .6, drag: 5, rise: .4 }); }
    for (let i = 0; i < 12 * big; i++) puff(p.clone().addScaledVector(n, rnd(.5, 3) * big), cone(n, .4).multiplyScalar(rnd(1.2, 5) * big), { from: .8 * big, to: rnd(3, 5) * big, life: rnd(4, 8), alpha: .42, drag: 1.6, rise: .28, tint: 0xdedad1, delay: rnd(0, .12) });
    const g = max(ground(p.x, p.z), 0); if (p.y - g < 1.8) for (let i = 0; i < 9; i++) { const a = rnd(0, tau); puff(V(p.x + n.x * 1.2, g + .1, p.z + n.z * 1.2), V(cos(a) * 4 + n.x * 3, .3, sin(a) * 4 + n.z * 3), { from: .3, to: 1.7, life: rnd(1, 2), alpha: .4, drag: 3.4, rise: .15, tint: g > .3 ? 0x9b8a6c : 0xe6eef0 }); }
    impacts.spark(p, n, 26, 0xffc36a, 15); flash.position.copy(p).addScaledVector(n, .8); glowUp = 55 * big; const d = p.distanceTo(cam.position); if (typeof feel !== "undefined") feel.shake(.5 * big, d, 16);
  }
  // A ball or shell going into the ground, or timber coming apart.
  function burst(p, n, kind = "earth", big = 1) { const col = { earth: 0x6b5338, stone: 0xa9a297, sand: 0xd2bb8a, snow: 0xf2f7ff, wood: 0x8d6a45 }[kind] || 0x6b5338; for (let i = 0; i < 14 * big; i++) puff(p, cone(n, .45).multiplyScalar(rnd(2, 10) * big), { from: .18, to: rnd(.8, 1.9) * big, life: rnd(.7, 1.6), alpha: .85, drag: 2.6, rise: -1.4, tint: col }); for (let i = 0; i < 8 * big; i++) puff(p, cone(n, .8).multiplyScalar(rnd(.6, 2.5)), { from: .5, to: rnd(1.6, 3) * big, life: rnd(2, 4), alpha: .34, drag: 1.8, rise: .3, tint: col }); }
  // ---- Things that burn ----
  const fuel = [], lit = []; const lights = [0, 1].map(() => { const l = new T.PointLight(0xff8b36, 0, 16, 1.4); scene.add(l); return l; });
  // Anything with a place and a size may burn: { x, y, z, r, h, life, mesh, gone(), done() }.
  function add(o) { fuel.push(o); return o; }
  function light(o, by = "") { if (o.burnt || lit.some(f => f.o === o)) return false; if (weather.wet > .85 && Math.random() < .6) { say("Too wet to catch"); return false; } lit.push({ o, age: 0, owed: 0, smoke: 0, next: 0, life: o.life || 26 }); foley.play("fire", { at: o, gain: .8 }); if (by) say(by); return true; }
  function flamesAt(o, power, dt, f) {
    const r = o.r || .6, h = o.h || 1; f.owed += dt * (20 + 34 * r) * power; f.smoke += dt * (4 + 5 * r) * power;
    // Tongues lean and tear away over a bright bed; the smoke only starts where they end.
    while (f.owed > 1) { f.owed--; const a = rnd(0, tau), q = r * Math.sqrt(Math.random()), u = Math.random() ** 1.7, edge = 1 - .55 * q / r; puff(V(o.x + q * cos(a), o.y + .15 + u * h * .85, o.z + q * sin(a)), V(rnd(-.25, .25), rnd(.5, 1.3), rnd(-.25, .25)), { from: (.75 + .85 * r) * edge * power, to: (.95 + 1.1 * r) * edge * power, life: rnd(.45, .85), heat: rnd(.72, 1.02), alpha: .92, drag: 1.0, rise: 1.6 + .7 * r, drift: .6, tint: 0x2a2320, tongue: true }); }
    while (f.smoke > 1) { f.smoke--; puff(V(o.x + rnd(-r, r) * .5, o.y + h + .9 + .5 * r, o.z + rnd(-r, r) * .5), V(0, rnd(.6, 1.4), 0), { from: .5 + .5 * r, to: 1.9 + 2.0 * r, life: rnd(3, 6), alpha: .42 * power, drag: .9, rise: 1.5, drift: 1.3, tint: 0x3a3532 }); }
    if (Math.random() < dt * 5 * power) impacts.spark(V(o.x + rnd(-r, r), o.y + h * .7, o.z + rnd(-r, r)), V(0, 1, 0), 3, 0xffa040, 2.4);
  }
  let stacked = false;
  function frame(dt) {
    if (!stacked && typeof farm !== "undefined" && farm.hay?.length) { stacked = true; for (const q of farm.hay) add(Object.assign(q, { h: q.h || 1.3, life: q.life || 32 })); }
    own.px.value = renderer.domElement.height * .5 / Math.tan(cam.fov * PI / 360); own.fogC.value.set(scene.fog.color.r, scene.fog.color.g, scene.fog.color.b); own.fogD.value = scene.fog.density; if (!dt) return;
    glowUp *= Math.exp(-dt * 15); flash.intensity = glowUp > .1 ? glowUp : 0; const near_ = [];
    for (let i = lit.length - 1; i >= 0; i--) { const f = lit[i], o = f.o; f.age += dt; const power = min(1, f.age / 3) * clamp01((f.life - f.age) / 5) * (1 - .6 * (weather.wet || 0)), d = hypot(o.x - x, o.z - z); if (d < 130) flamesAt(o, power, dt, f); near_.push([d, o, power]);
      if (o.mesh && o.mesh.material?.color) o.mesh.material.color.setScalar(1 - .86 * min(1, f.age / f.life * 1.4)); if (o.sink !== false && o.mesh) o.mesh.scale.y = 1 - .78 * smooth(clamp01((f.age / f.life - .35) / .6));
      if (t > f.next) { f.next = t + 1.1 + Math.random(); foley.play("blaze", { at: o, gain: .45, rate: .8 + .2 * Math.random() }); if (d < o.r + .8 && abs(y - o.y) < 2 && power > .3) combat.hurt(7, null, "fire");
        for (const q of fuel) if (q !== o && !q.burnt && hypot(q.x - o.x, q.z - o.z) < (q.r || .5) + (o.r || .5) + 1.4 + 2 * windPower.value && Math.random() < .25 * power) light(q); }
      if (f.age > f.life) { lit.splice(i, 1); o.burnt = true; o.done?.(); } }
    near_.sort((a, b) => a[0] - b[0]); lights.forEach((l, i) => { const q = near_[i]; if (!q || q[0] > 60) { l.intensity = 0; return; } l.position.set(q[1].x, q[1].y + (q[1].h || 1) * .7 + .4, q[1].z); l.intensity = (9 + 14 * (q[1].r || .5)) * q[2] * (.84 + .16 * noise(t * 9, i * 7, 1)); });
    if (dirty) { for (const n in A) A[n].needsUpdate = true; dirty = false; }
  }
  const clamp01 = v => max(0, min(1, v));
  // Whatever is in reach of a torch: hay, crates, a wall you built.
  function reach() { let best = null, far = 2.6; for (const o of fuel) { if (o.burnt || o.gone?.()) continue; const d = hypot(o.x - x, o.z - z) - (o.r || .5); if (d < far && abs(o.y - y) < 2.5) { far = d; best = o; } } return best; }
  // Heat from a shot sets fire to what it hits.
  function heat(p, r = .8) { for (const o of fuel) if (!o.burnt && hypot(o.x - p.x, o.z - p.z) < (o.r || .5) + r && p.y > o.y - .5 && p.y < o.y + (o.h || 1) + 1) return light(o); return false; }
  return { frame, puff, cannon, burst, add, light, reach, heat, flamesAt, fuel, lit };
})();
