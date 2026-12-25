() => {
  // Regressions reported from play: floors nobody can see, ships nobody can steer, masts nobody can cut, sides nobody can tell.
  const check = (c, m) => { if (!c) throw Error(m); };
  let n = performance.now(); const draw = renderer.render; renderer.render = () => {}; const st = (k, ms = 33) => { for (let i = 0; i < k; i++) { n += ms; energy = 100; frame(n); } }; st(3); sanctuary = t + 1e6;
  for (const [u, v] of [[12, -9], [24, -9], [24, -15]]) { x = u; z = v; const g = ground(u, v); y = g + 5; const near_ = [...chunks.values()].filter(c => hypot(c.a * 32 + 16 - u, c.b * 32 + 16 - v) < 36), s = walkSurface(u, v, near_.map(c => ({ objects: c.objects.filter(o => o.name === "Curtain wall") }))); check(abs(s - g) < .3, "invisible floor at " + u + "," + v + " +" + (s - g).toFixed(1)); }
  const wall_ = [...chunks.values()].flatMap(c => c.objects).find(o => o.name === "Curtain wall" && o.solid && !(o.solid.base > 0)); check(wall_, "no wall"); x = wall_.x; z = wall_.z; y = wall_.y + wall_.wallHeight + 1; check(Number.isFinite(roof(wall_, wall_.x, wall_.z)), "wall tops lost");
  // A mast takes several strokes and then comes down.
  const g = vessel; g.updateMatrixWorld(true); const at = g.localToWorld(new Vec(0, 1.4, -.6)), h = () => ({ object: g.children.find(o => o.isMesh) || g, point: at.clone(), kind: "wood" }); check(gunnery.hew(h(), new Vec(1, 0, 0), 1), "axe does nothing"); check(!g.userData.dismasted, "one stroke fells a mast"); gunnery.hew(h(), new Vec(1, 0, 0), 1); gunnery.hew(h(), new Vec(1, 0, 0), 1); check(g.userData.dismasted, "mast never falls");
  // Sides.
  check(banner.side === 0, "you begin with Alder Crown"); banner.join(2); check(banner.side === 2, "cannot change sides"); borders.forEach(e => e.mode = "war"); check(banner.atWar(0, 2) || borders.every(e => !(e.a === 0 && e.b === 2 || e.a === 2 && e.b === 0)), "wars are not hostile"); banner.join(0);
  // Fire takes hay, spreads, and burns out.
  const hay = blaze.add({ x, y, z: z + 3, r: 1, h: 1, life: 3 }); check(blaze.light(hay), "hay will not burn"); for (let i = 0; i < 160; i++) { t += .033; blaze.frame(.033); } check(hay.burnt && !blaze.lit.length, "fire never ends");
  // Weapon grips come from the file, not from half a second of work in a fight.
  const m = armory.build("sword"); clasp.memo.clear(); const s0 = performance.now(); for (const c of Object.values(figures.cast)) clasp.of(m, c, "R"); check(performance.now() - s0 < 60, "grips are solved in play " + (performance.now() - s0).toFixed(0) + " ms");
  // Four real lights, however many lamps there are.
  st(1); let real = 0; scene.traverse(o => { if (o.isPointLight && o.layers.test(cam.layers)) real++; }); check(real === 4, "point lights " + real);
  renderer.render = draw;
}
