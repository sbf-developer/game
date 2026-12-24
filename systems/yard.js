// The yard and carried items use world coordinates. Meshes share the scenery material.
const yard = {
  x: -2,
  z: 3,
  index: 0,
  props: [],
  stands: [],
  hits: 0,
  punch: 0,
};
const yardKinds = ["Watermelon", "Tin", "Bottle", "Pot", "Apple", "Bullseye", "Oak crate"];
const sampleSizes = [0.31, 0.2, 0.29, 0.21, 0.15, 0.29, .43];
function sampleMesh(i) {
  const r = sampleSizes[i];
  if(i===6){
    for(let j=0;j<6;j++)box(0,-.418+j*.139,0,.81,.132,.81,j%2?0xa4764b:0x94613c);
    for(const s of [-1,1]){
      for(const j of [-1,1]){
        box(j*.33,-.43,s*.416,.089,.86,.036,0x51331f);
        box(s*.414,-.43,j*.33,.039,.86,.091,0x51331f);
        for(const h of [-.35,.35])round(j*.33,h,s*.435,.019,.019,.011,0xb79861,6);
      }
      ring(-.32,-.32,s*.421,.062,.64,.062,0x765034,4,1,.64);
    }
    const m=mesh(finish.architecture);m.userData={i,r,hits:0,crate:true};return m;
  }
  const k = new craft.Kit(), { PAINT, METAL, SILK, TIMBER, GLASS, PLANK, ROPE } = craft, wob = (u, v, f) => hash(floor(u * f) % f, floor(v * f * .6));
  if (i === 0) { // ripe melon: soft ribs, broken dark stripes, a pale resting patch and a dry stalk
    k.grid((u, v) => { const a = u * tau, q = v * PI, R = r * (1 + .012 * cos(a * 10)) * (1 + .03 * cos(q * 2)); return [R * sin(q) * cos(a), R * .96 * cos(q), R * sin(q) * sin(a)]; }, 80, 40, SILK, (u, v) => { const st = cos(u * tau * 10 + .9 * sin(v * 23) + .6 * sin(v * 51 + u * 40)); return v > .84 ? 0xd9cf86 : st > .25 ? 0x1f4a22 : st > -.05 ? 0x3b7030 : 0x8fb35a; }, { wrap: true, flip: true, uv: (u, v) => [u, v] }).tube([[0, r * .92, 0], [.01, r + .03, .01], [.045, r + .06, .02]], .012, TIMBER, 0x6d6136, { seg: 8 });
  } else if (i === 4) {
    k.grid((u, v) => { const a = u * tau, q = v * PI, R = r * sin(q) * (1 + .10 * cos(q)) * (1 + .025 * cos(a * 5) * sin(q)), y_ = r * .92 * cos(q) - r * .30 * Math.exp(-(sin(q) ** 2) * 16) * Math.sign(cos(q)); return [R * cos(a), y_, R * sin(a)]; }, 40, 28, SILK, (u, v) => v < .10 ? 0xb9a24a : new T.Color(0xa81a18).lerp(new T.Color(0xd8803a), .55 * max(0, sin(u * 12.6 + v * 2)) * (.5 + .5 * sin(v * 5))).getHex(), { wrap: true, flip: true, uv: (u, v) => [u, v] }).tube([[0, r * .55, 0], [.006, r * .95, 0], [.022, r * 1.15, .004]], .006, TIMBER, 0x4b3018, { seg: 8 }).grid((u, v) => { const L = .085 * v; return [.012 + L, r * .98 + .03 * sin(v * 2.6), (u - .5) * .05 * sin(PI * min(1, .08 + v * .92))]; }, 4, 10, SILK, 0x4d7a34);
  } else if (i === 1) { // soup tin: rolled rims, beaded sides, printed paper label
    const R = .137; k.lathe([[0, -r], [R * .9, -r + .004], [R * .93, -r + .012], [R * 1.035, -r + .006], [R * 1.04, -r + .018], [R, -r + .024], [R, .176], [R * 1.04, .182], [R * 1.035, .194], [R * .94, .190], [R * .92, .180], [R * .7, .182], [R * .68, .178], [0, .178]], METAL, 0xc4c9cc, { n: 40 }).lathe([[R * 1.012, -.165], [R * 1.012, .150]], PAINT, (u, y_) => { const top = y_ > 0, d = abs(((u * 2) % 1) - .5); return 0xffffff; }, { n: 40 });
    k.grid((u, v) => { const a = -u * tau, y_ = mix(-.165, .150, v); return [R * 1.016 * cos(a), y_, R * 1.016 * sin(a)]; }, 72, 26, PAINT, (u, v) => { const q = (u * 2) % 1 - .5, d = hypot(q * 3.0, (v - .52) * 1.35); return v < .06 || v > .94 ? 0xd9a73c : d < .20 ? 0xb8281e : d < .30 ? 0xf4e6c2 : d < .34 ? 0xd9a73c : v > .56 ? 0xa52820 : 0xefe2c0; }, { wrap: true });
  } else if (i === 2) {
    k.lathe([[0, -r + .03], [.06, -r + .02], [.11, -r], [.125, -r + .012], [.128, -r + .04], [.128, .0], [.122, .035], [.095, .08], [.058, .115], [.047, .14], [.046, .235], [.056, .24], [.058, .262], [.054, .272], [.040, .274]], METAL, 0x1f6b4a, { n: 40, metal: .15 }).lathe([[.040, .24], [.040, .30], [.036, .305], [0, .305]], TIMBER, 0xb08a5a, { n: 18 });
    k.grid((u, v) => { const a = -.9 + u * 1.8; return [.1305 * sin(a), mix(-.20, -.045, v), .1305 * cos(a)]; }, 24, 14, PAINT, (u, v) => abs(u - .5) > .47 || abs(v - .5) > .45 ? 0xb58a3c : hypot((u - .5) * 1.8, (v - .62) * 1.0) < .16 ? 0x7a1e24 : v < .3 && abs(u - .5) < .32 && (v * 20 | 0) % 2 ? 0x4a3a28 : 0xf0e3c4);
  } else if (i === 3) {
    k.lathe([[0, -r], [.115, -r], [.13, -r + .012], [.19, -.10], [.222, -.02], [.215, .05], [.165, .115], [.128, .15], [.132, .175], [.158, .192], [.160, .206], [.146, .210], [.118, .175], [.112, .15], [.14, .10], [0, .05]], PAINT, (u, y_) => { const g = y_ > -.03 && y_ < .045; return g ? (abs(((u * 10) % 1) - .5) * .07 > abs(y_ - .008) - .004 ? 0xf0dcae : 0x2e5a6e) : y_ > .16 ? 0x8a3c22 : y_ < -.14 ? 0xa85a34 : 0xc06a3c; }, { n: 60 });
    for (const q of [-1, 1]) k.tube([[q * .13, .16, 0], [q * .215, .155, 0], [q * .235, .10, 0], [q * .20, .055, 0]], .018, PAINT, 0xb8623a, { seg: 16 });
  } else {
    for (let j = 0; j < 5; j++) k.box((j - 2) * .096, 0, 0, .092, .58, .055, PLANK, [0x9c6a3c, 0x8c5c34, 0xa87444, 0x90623a, 0x9a6638][j], { along: 1 }); for (const h of [-.2, .2]) k.box(0, h, -.045, .47, .06, .035, TIMBER, 0x5a3822);
    k.grid((u, v) => { const a = u * tau, q = .218 * v; return [q * sin(a), q * cos(a), .031]; }, 60, 20, PAINT, (u, v) => v < .16 ? 0xc02a20 : v < .20 ? 0x2a1c16 : floor(v * 5) % 2 ? 0xf0e4c6 : v > .8 ? 0x2c4a78 : 0xb42a22);
    for (const [q, h] of [[.10, .24], [-.17, -.22], [.19, .02]]) k.ball(q, h, .029, [.007, .007, .004], METAL, 0x5b5f63, { n: 8, m: 4 });
  }
  const m = k.mesh();
  m.userData = { i, r, hits: 0 };
  return m;
}
function stand(u, v, w, d, h, crate = false) {
  const base = ground(u, v),
    top = base + h;
  yard.stands.push({ u, v, w, d, top, crate });
  for (const s of [-1, 1])
    for (const l of [-1, 1])
      box(
        u + s * (w / 2 - 0.08),
        base - 1,
        v + l * (d / 2 - 0.08),
        0.135,
        h + 1,
        0.135,
        oakHull,
      );
  for (let j = 0; j < 4; j++)
    box(
      u,
      top - 0.12,
      v + ((j - 1.5) * d) / 4,
      w,
      0.12,
      d / 4 - 0.014,
      0xb07948,
    );
  if (crate) {
    for (const s of [-1, 1])
      for (let j = 0; j < 5; j++) {
        box(
          u,
          top - 0.78 + j * 0.15,
          v + s * d * 0.5,
          w,
          0.135,
          0.06,
          0x89502d,
        );
        box(
          u + s * w * 0.5,
          top - 0.78 + j * 0.15,
          v,
          0.06,
          0.135,
          d,
          0x905634,
        );
      }
    box(u, top - 0.66, v + d * 0.52, 0.86, 0.37, 0.045, 0x224658);
    for (let j = 0; j < 3; j++)
      round(
        u,
        top - 0.47,
        v + d * 0.55 + j * 0.01,
        0.16 - j * 0.05,
        0.16 - j * 0.05,
        0.024,
        j === 1 ? 0xb43832 : 0xffdd97,
        12,
      );
  }
  scene.add(mesh());
  return top;
}
// The timber wall uses the same bounds for walking, flight, hand props and projectiles.
const wallTop = ground(-2, -1.16) + 3.36;
const yardWall = new T.Box3(
  new Vec(-5.84, 0, -1.36),
  new Vec(1.84, wallTop, -0.96),
);
for (let j = 0; j < 24; j++) {
  const u = -5.68 + j * 0.32;
  box(
    u,
    0,
    -1.16,
    0.321,
    wallTop - 0.12,
    0.19,
    [0x74432c, 0x854f31, 0x663827, 0x915837][j % 4],
  );
}
for (const u of [-5.71, -2, 1.71]) {
  box(u, 0, -1.16, 0.24, wallTop, 0.38, 0x452a24);
  box(u, wallTop - 0.45, -1.16, 0.265, 0.11, 0.41, 0xd39844);
}
box(-2, wallTop - 0.17, -1.16, 7.77, 0.17, 0.48, 0x253447);
for (const s of [-1, 1]) {
  const u = -2 + 3.68 * s;
  box(u, wallTop - 0.38, -0.88, 0.52, 1.19, 0.04, 0x214959);
  box(u, wallTop + 0.7, -0.88, 0.73, 0.08, 0.08, 0xf5c680);
  for (let i = 0; i < 3; i++)
    round(
      u,
      wallTop + 0.24,
      -0.85 + i * 0.02,
      0.221 - 0.072 * i,
      0.221 - 0.072 * i,
      0.022,
      i === 1 ? 0x982e22 : 0xffe6a3,
      12,
    );
}
scene.add(mesh());
function atWall(u, v) {
  return abs(u + 2) < 3.84 && abs(v + 1.16) < 0.21;
}
const supplyBox = stand(-4, 6, 1.66, 1.05, 0.89, true);
for (let j = 0; j < 6; j++) {
  const u = yard.x + (j - 2.5) * 1.13,
    v = yard.z - 3;
  const h = stand(u, v, 1.1, 0.72, 0.92);
  const m = sampleMesh(j);
  m.position.set(u, h + m.userData.r, v);
  yard.props.push(m);
  scene.add(m);
}
const yardPreview = yardKinds.map((_, i) => {
  const m = sampleMesh(i);
  m.position.set(-4, supplyBox + m.userData.r, 6);
  m.visible = !i;
  scene.add(m);
  return m;
});
function atSupply() {
  return hypot(x + 4, y + 0.8 - supplyBox, z - 6) < 2.13;
}
function benchTop(u, v) {
  if (atWall(u, v)) return wallTop;
  let h = -Infinity;
  for (const s of yard.stands)
    if (abs(u - s.u) <= s.w / 2 && abs(v - s.v) <= s.d / 2) h = max(h, s.top);
  return h;
}
function yardFloor(p) {
  return max(
    ground(p.x, p.z),
    benchTop(p.x, p.z),
    wharf(p.x, p.z),
    shipFloor(p.x, p.z),
    shelter?.deck ?? -Infinity,
  );
}
function rangeKey(k) {
  if (
    !["KeyY", "KeyE"].includes(k) ||
    swim ||
    climb ||
    glide ||
    falling ||
    mounted ||
    sailing ||
    balloonRide ||
    carried
  )
    return false;
  if (heldProp) {
    if (!yard.props.includes(heldProp) || k !== "KeyY") return false;
    const m = heldProp,
      r = m.userData.r;
    const p = new Vec(x - 1.28 * sin(yaw), 0, z - 1.28 * cos(yaw));
    p.y = yardFloor(p) + r * m.scale.y;
    if (
      abs(p.y - y) > 1.9 ||
      obstructed(p.x, p.z, p.y) ||
      yard.props.some(
        (n) => n !== m && n.position.distanceTo(p) < n.userData.r + r,
      )
    ) {
      say("Choose a clear spot");
      return true;
    }
    scene.attach(m);
    m.rotation.set(0, yaw, 0);
    m.position.copy(p);
    heldProp = null;
    return true;
  }
  let m;
  if (atSupply()) {
    if (k === "KeyE") {
      yardPreview[yard.index].visible = false;
      yard.index = (yard.index + 1) % yardKinds.length;
      yardPreview[yard.index].visible = true;
      return true;
    }
    if (yard.props.length >= 24) {
      say("Yard full · reuse a target");
      return true;
    }
    m = sampleMesh(yard.index);
    yard.props.push(m);
  } else if (k === "KeyY") m = nearestSample();
  if (!m) return false;
  dynamics.release(m);
  heldProp = m;
  m.userData.speed = null;
  m.rotation.set(0, 0, 0);
  carryPose();
  return true;
}
function nearestSample() {
  const pos = new Vec(x, y + 0.92, z);
  let nearest,
    d = 2.05;
  for (const m of yard.props) {
    const n = m.position.distanceTo(pos);
    if (n < d) {
      nearest = m;
      d = n;
    }
  }
  return nearest;
}
function rangeHint() {
  if (heldProp && yard.props.includes(heldProp)) return "Y Place · Click Throw";
  if (heldProp || glide || falling || mounted || swim || sailing || balloonRide)
    return;
  if (atSupply())
    return yardKinds[yard.index] + " · 1–7 Select · E Cycle · Y Take";
  const m = nearestSample();
  if (m) return "Y Lift · " + yardKinds[m.userData.i];
  if (abs(x + 2) < 4 && z > 1 && z < 8 && yard.hits)
    return "Practice yard · " + yard.hits + " hits";
}
function sampleImpact(m, dir, slot) {
  const idx = yard.props.indexOf(m);
  if (idx < 0 || m === heldProp) return;
  const d = m.userData,
    i = d.i,
    p = m.position;
  if(d.crate){
    const force=slot===0?1.4:slot>=5?3.5:2.6;
    d.speed=dir.clone().normalize().multiplyScalar(force);d.speed.y+=.62;
    if((d.hits+=slot===3?2:1)>=4)dynamics.fracture(m);
    return;
  }
  const force =
    slot === 0 ? 2 : slot === 5 ? 4 : slot === 3 ? 5 : slot === 4 ? 4.5 : 6;
  const tone = [185, 1320, 1850, 740, 240, 350][i];
  soundscape?.event(
    tone,
    tone * (i === 1 ? 0.83 : 0.35),
    i === 1 ? 0.39 : 0.18,
    0.25,
    0,
    0,
    i !== 1,
  );
  if (i === 2 || i === 3)
    soundscape?.event(3200, 780, 0.27, 0.11, 0.05, 0.14, true);
  if (slot !== -1) yard.hits++;
  if (
    i === 1 ||
    (slot === 0 && i !== 2) ||
    (i === 5 && ++d.hits < 2 && slot !== 3)
  ) {
    if (i === 1) {
      // Sheet metal folds in where it was struck and stays that way.
      d.dents = min(5, (d.dents || 0) + 1);
      if (!d.own) { d.own = true; m.geometry = m.geometry.clone(); }
      const q = m.geometry.attributes.position, n = new Vec(), into = dir.clone().normalize().applyQuaternion(m.quaternion.clone().invert()), hit = into.clone().multiplyScalar(-0.137).setY((Math.random() - 0.5) * 0.24);
      for (let v = 0; v < q.count; v++) { n.fromBufferAttribute(q, v); const near = Math.exp(-n.distanceToSquared(hit) / 0.0052); if (near > 0.02) { n.addScaledVector(into, near * (0.034 + 0.012 * sin(n.y * 90 + n.x * 60))); q.setXYZ(v, n.x, n.y, n.z); } }
      q.needsUpdate = true; m.geometry.computeVertexNormals();
    }
    d.speed = dir.clone().normalize().multiplyScalar(force);
    d.speed.y = max(1.7, d.speed.y + 2);
    d.spin = force * 2;
    return;
  }
  const col = [0xf84747, 0xdddddd, 0x6fd4ae, 0xc96830, 0xffde82, 0xdb9951][i];
  strokeEffects.burst(p.x, p.y, p.z, col, 19);
  if (typeof impacts !== "undefined") {
    const go = dir.clone().normalize().multiplyScalar(.6).add(new Vec(0, .8, 0));
    if (i === 0) { impacts.chip(p, go, 22, 0xd63a3e, { size: .055, speed: 3.4, spread: 2.2, life: 9, bounce: .12 }); impacts.chip(p, go, 14, 0x3d7a34, { size: .075, long: 1.6, speed: 3, spread: 2, life: 9, bounce: .1 }); impacts.chip(p, go, 16, 0x1a1210, { size: .010, speed: 3.6, spread: 2.4 }); impacts.puff(p, go, 5, 0xf0777a, .3); }
    if (i === 2) { impacts.chip(p, go, 26, 0x2f8a62, { size: .030, long: 1.8, speed: 3.2, spread: 2, life: 9, bounce: .25 }); foley.play("glass", { at: p, gain: 1 }); }
    if (i === 3) { impacts.chip(p, go, 24, 0xb8623a, { size: .05, long: 1.5, speed: 2.8, spread: 1.8, life: 10, bounce: .2 }); foley.play("stone", { at: p, gain: .8, rate: 1.4 }); }
    if (i === 4) impacts.chip(p, go, 16, 0xf4e6b4, { size: .028, speed: 3, spread: 2, life: 7, bounce: .15 });
    if (i === 5) impacts.chip(p, go, 16, 0xa87444, { size: .05, long: 3, speed: 3, spread: 1.6, life: 9 });
  } else if (i === 0) strokeEffects.burst(p.x, p.y, p.z, 0x679332, 9);
  yard.props.splice(idx, 1);
  remove(m);
}
// Relative mass and restitution in yardKinds order. Light tins yield to heavy fruit.
const propMass=[4,.16,.48,1.3,.19,2.4,24], bounce=[.18,.54,.24,.14,.31,.16,.12];
// Relative acceleration under load for a 76 kg traveller.
function carryFactor(){
  const load=carried?91:heldProp?(propMass[heldProp.userData.i]??.86):0;
  return 76/(76+load);
}
function exchangeImpulse(m,n,normal,depth){
  const a=m.userData,b=n.userData;
  const share=propMass[b.i]/(propMass[a.i]+propMass[b.i]);
  const other=b.speed??new Vec();
  const approach=other.clone().sub(a.speed).dot(normal);
  // Correct even separating overlaps without injecting extra kinetic energy.
  m.position.addScaledVector(normal,depth*share);
  n.position.addScaledVector(normal,-depth*(1-share));
  if(approach<=0)return;
  const impulse=approach*(1+min(bounce[a.i],bounce[b.i]));
  a.speed.addScaledVector(normal,impulse*share);
  b.speed=other.addScaledVector(normal,-impulse*(1-share));
}
function yardStep(dt) {
  for (const m of [...yard.props]) {
    const d = m.userData,
      v = d.speed,
      p = m.position;
    if (!v || m === heldProp) continue;
    const n = max(1, Math.ceil((dt * max(10, v.length())) / 0.09)),
      h = dt / n;
    for (let j = 0; j < n; j++) {
      v.y -= 13 * h;
      p.addScaledVector(v, h);
      m.rotation.z += h * (d.spin || 7);
      const floorY = yardFloor(p);
      if (obstructed(p.x, p.z, p.y) || floorY > p.y + 0.15) {
        p.addScaledVector(v, -h);
        v.x *= -0.45;
        v.z *= -0.45;
        continue;
      }
      for (const n of yard.props) {
        if (n === m || n === heldProp) continue;
        const delta = p.clone().sub(n.position),
          dist = delta.length();
        if (!dist || dist >= d.r + n.userData.r) continue;
        delta.divideScalar(dist);
        exchangeImpulse(m,n,delta,d.r+n.userData.r-dist);
      }
      if (p.y < floorY + d.r) {
        p.y = floorY + d.r;
        if (-v.y > 4.8 && d.i !== 1) {
          sampleImpact(m, v, -1);
          break;
        }
        if (-v.y > 1.3)
          soundscape?.event(d.i === 1 ? 940 : 160, 110, 0.12, 0.08);
        v.x *= .63;v.z *= .63;
        v.y *= -bounce[d.i];
        if (v.length() < 0.6) {
          d.speed = null;
          m.rotation.z = d.i === 1 ? PI / 2 : 0;
          if (d.i === 1) p.y -= 0.055;
          break;
        }
      }
      if (d.i !== 1 && p.y < 0 && floorY < -0.5) {
        strokeEffects.burst(p.x, 0, p.z, 0xace5ee, 9, true);
        yard.props.splice(yard.props.indexOf(m), 1);
        remove(m);
        break;
      }
    }
  }
}
// Pick portable targets and the cloth envelope separately from the pilot and basket.
function pickPhysical(ray, limit) {
  let found;
  function accept(point, obj) {
    if (!point) return;
    const d = point.distanceTo(ray.origin);
    if (d >= limit) return;
    limit = d;
    found = { point, obj };
  }
  const bounds=new T.Box3();
  for(const c of chunks.values())for(const o of c.objects){
    if(!o.solid||o.gone)continue;
    const {a,b,base}=o.solid;
    bounds.min.set(o.x-a,o.y+base,o.z-b);
    bounds.max.set(o.x+a,o.y+o.wallHeight,o.z+b);
    accept(ray.intersectBox(bounds,new Vec()),{wall:true});
  }
  accept(ray.intersectBox(yardWall, new Vec()), { wall: true });
  for (const m of [...yard.props, ...lootProps]) {
    if (m === heldProp || !m.visible) continue;
    accept(
      ray.intersectSphere(
        new T.Sphere(m.position, m.userData.r || 0.19),
        new Vec(),
      ),
      { prop: m },
    );
  }
  for(const zeppelin of liners) if (zeppelin.air && zeppelin.damage<3 && zeppelin.mode!=="Repairs") {
    zeppelin.g.updateWorldMatrix(true,true);
    const rc=new T.Raycaster(ray.origin,ray.direction,0,limit);
    accept(rc.intersectObject(zeppelin.g,true)[0]?.point,{airship:zeppelin});
  }
  for (const balloon of airFleet) {
    if (balloon.damage || balloon === balloonRide) continue;
    const cloth = balloon.cloth;
    cloth.updateWorldMatrix(true, false);
    const rc = new T.Raycaster(ray.origin, ray.direction, 0, limit);
    accept(rc.intersectObject(cloth, false)[0]?.point, { balloon });
  }
  return found;
}
function physicalHit(hit, dir, slot) {
  if (hit.airship) return shipDamage(hit.airship);
  if (hit.wall) {
    soundscape?.event(224, 63, 0.18, 0.28, 0, 0, true);
    return;
  }
  if (hit.balloon) {
    const b = hit.balloon;
    if (!b.damage) {
      b.damage = 0.01;
      b.manual = false;
      b.vy = min(b.vy, 0);
      soundscape?.event(1550, 90, 0.85, 0.29, 0, 0, true);
    }
  } else if (yard.props.includes(hit.prop)) sampleImpact(hit.prop, dir, slot);
  else if (lootProps.includes(hit.prop) && heldProp !== hit.prop) {
    const m = hit.prop;
    strokeEffects.burst(...m.position.toArray(), 0xcb7941, 15);
    soundscape?.event(1300, 220, 0.25, 0.23, 0, 0, true);
    lootProps.splice(lootProps.indexOf(m), 1);
    remove(m);
  }
}
function deflate(b, dt, floorY) {
  const p = b.g.position, sea_ = ground(p.x, p.z) < -0.5 && floorY <= 0.05;
  b.damage += dt;
  // Escaping air: lift fades over seconds, then the loose silk works as a drogue.
  const fall = -4.6 - 3.2 * smooth(min(1, b.damage / 3)) * (b.fabric?.burn.value.w > 1 ? 1.9 : 1);
  b.vy = max(fall, b.vy - (1.4 + 4.4 * min(1, b.damage / 2.4)) * dt);
  const settle_ = sea_ ? -min(1.35, max(0, b.repair ? (t + 42 - b.repair) * 0.085 : 0) + (b.drowned ? 0.7 : 0)) : 0;
  p.y = max(floorY + settle_, p.y + b.vy * dt);
  const landed = p.y <= floorY + 0.03;
  if (!landed) {
    const drift = 1 - Math.exp(-dt * 0.5);
    b.vx += (windPower.value * 1.3 - b.vx) * drift;
    b.vz += (windPower.value * 0.5 - b.vz) * drift;
    const u = p.x + b.vx * dt, v = p.z + b.vz * dt;
    if (ground(u, v) < p.y && !obstructed(u, v, p.y)) { p.x = u; p.z = v; }
    b.topple = Math.atan2(b.vx || 1, b.vz || 0.4);
  }
  if (landed && !b.repair) {
    b.repair = t + 42;
    b.topple ??= Math.random() * tau;
    const hit = min(1, abs(b.vy) / 7);
    if (sea_) impacts.splash(p.clone().setY(0), 3);
    else impacts.puff(p.clone(), new Vec(0, 1, 0), 9, 0xb9a07a, 1.1, 0.7);
    foley.play(sea_ ? "splash" : "timberFall", { at: p, gain: 0.5 + 0.5 * hit });
    b.bump = hit;
    if (balloonRide === b && !sea_ && hit > 0.6) combat.hurt((hit - 0.55) * 60, null, "fall");
  }
  const since = b.repair ? t + 42 - b.repair : 0, inflate = b.repair ? smooth(max(0, min(1, (t - b.repair + 7) / 7))) : 0;
  const slack = min(1, b.damage * 0.22) * (1 - inflate), over = smooth(min(1, since / 5.5)) * (1 - inflate), lay = b.topple || 0;
  // In the air the silk narrows and streams; on the ground it leans, folds and spreads downwind.
  const rise = Math.atan2(ground(p.x, p.z) - ground(p.x + sin(lay) * 6, p.z + cos(lay) * 6), 6), lean = over * (PI / 2 - 0.05 + (sea_ ? 0.02 : max(-0.5, min(0.5, rise)))) + (1 - over) * slack * 0.16 * sin(b.damage * 1.7);
  const wide = mix(1 - 0.36 * slack, 1.12, over), flat = mix(1 - 0.36 * slack, 0.13, over), tall = mix(1 + 0.08 * slack, 0.9, over);
  b.cloth.scale.set(wide, tall, flat);
  b.cloth.rotation.set(lean, lay, 0, "YXZ");
  const mouth = new Vec(0, 4.5 * tall, 0).applyEuler(b.cloth.rotation), pivot = new Vec(sin(lay) * 1.5 * over, mix(4.5, sea_ ? 0.35 - settle_ : 0.75, over), cos(lay) * 1.5 * over);
  b.cloth.position.copy(pivot).sub(mouth);
  const swing_ = landed ? (b.bump || 0) * Math.exp(-since * 2.2) * sin(since * 9) * 0.3 : 0.13 * sin(b.damage * 2.1) * slack;
  b.g.rotation.z = swing_ + (landed && !sea_ ? 0 : sea_ && landed ? 0.12 * sin(t * 1.1) : 0);
  b.g.rotation.x = landed ? 0.08 * (sea_ ? sin(t * 0.9) : 0) : 0.1 * sin(b.damage * 1.6 + 1) * slack;
  if (since > 0.3 && since < 5 && Math.random() < dt * 9) impacts.puff(new Vec(p.x + sin(lay) * since * 1.6, p.y + 0.4, p.z + cos(lay) * since * 1.6), new Vec(0, 1, 0), 1, 0xb9a07a, 0.7, 0.4);
  if (b.repair && t >= b.repair) {
    b.damage = b.repair = b.vy = b.vx = b.vz = b.soak = 0;
    b.drowned = false;
    b.cloth.rotation.set(0, 0, 0);
    b.cloth.position.set(0, 0, 0);
    b.cloth.scale.setScalar(1);
    b.wait = t + 6;
    b.phase = 1;
  }
  seatPassenger(b);
}
const fist = makeGlove();
cam.add(fist);
fist.visible = false;
const yardCable = new T.Line(
  new T.BufferGeometry().setFromPoints([new Vec(), new Vec()]),
  new T.LineBasicMaterial({ color: 0xc2e9ff }),
);
yardCable.visible = false;
yardCable.frustumCulled = false;
scene.add(yardCable);
function tugSample(ray, limit) {
  const h = pickPhysical(ray, limit);
  if (!h?.obj.prop || !yard.props.includes(h.obj.prop)) return false;
  const m = h.obj.prop;
  m.userData.pulled = t + 0.29;
  soundscape?.event(850, 240, 0.29, 0.15, 0, 0, true);
  return true;
}
function carryPose() {
  if (!heldProp) return;
  const m = heldProp,
    visible = third && hero.visible;
  const parent = visible ? hero : cam;
  if (m.parent !== parent) parent.add(m);
  m.rotation.set(0, 0, 0);
  const radius = m.userData.r || 0.19;
  if (visible) {
    for (const i of [1, 3]) {
      limbs[i].rotation.set(0.87, 0, i === 1 ? 0.13 : -0.13);
      limbs[i].children[0].rotation.x = 0.86;
    }
    m.position.set(0, 1.08, -0.32 - radius);
  } else {
    const distance = max(1.05, radius * 6);
    const half = distance * Math.tan((cam.fov * PI) / 360);
    m.position.set(
      min(0.41 * half, 0.44 * half * cam.aspect),
      -0.57 * half,
      -distance,
    );
  }
  if (gear[tool] && owned[tool]) gear[tool].visible = false;
  glove.visible = false;
}
function yardMotion(dt) {
  carryPose();
  yardCable.visible = false;
  for (const m of yard.props)
    if (m.userData.pulled > t && m !== heldProp) {
      const hand = new Vec(x, y + 1.23, z),
        v = hand.clone().sub(m.position);
      m.userData.speed = v.multiplyScalar(min(5, 19 / max(0.1, v.length())));
      yardCable.geometry.setFromPoints([hand, m.position]);
      yardCable.visible = true;
    }
  for (const m of [
    ...dockHands,
    coach.driver,
    coach.draft,
    ...airFleet.map((b) => b.pilot),
  ])
    recoverPassenger(m);
  fist.visible = false;
  if(dynamics.active)dynamics.update(dt);else yardStep(dt);
  if (yard.punch > t) {
    const amount = sin(((yard.punch - t) * PI) / 0.34);
    limbs[3].rotation.x += 1.36 * amount;
    if (!hero.visible) {
      fist.visible = true;
      fist.position.set(0.23, -0.27 + 0.11 * amount, -0.35 - 0.39 * amount);
    }
  }
}
