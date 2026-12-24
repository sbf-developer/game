() => {
  const check = (v, m) => { if (!v) throw Error(m); };
  const e = borders.find((b) => b.mode === "war"), f = plains[0];
  const A = states[e.attacker], D = states[e.a === A.id ? e.b : e.a];
  x = f.x; z = f.z + 80; y = ground(x, z); sanctuary = 1e9;
  const men = A.population + D.population, wealth = A.wealth + D.wealth;
  // A frightened, poor court argues itself out of a battle.
  const bold = wars.weigh(e, A, D).will; A.fatigue += 40; A.wealth = 0;
  check(wars.weigh(e, A, D).will < bold - 4, "exhaustion weighs on the court"); A.fatigue -= 40; A.wealth = 50;
  wars.begin(e, { A, D, hold: false }, { x: f.x, z: f.z, name: f.name, dir: PI / 2 });
  check(wars.holds(e), "clerks leave the matter to the field");
  const B = wars.battle, total = B.sides[0].n + B.sides[1].n;
  check(total > 100, "armies raised " + total);
  for (const S of B.sides) for (const r of S.regs) for (const q of r.men) check(Number.isFinite(q.x + q.z + q.y), "placed");
  let peak = 0;
  for (let i = 0; i < 30 * 420 && !B.counted; i++) { t += 1 / 30; wars.frame(1 / 30); if (!wars.battle) break; }
  check(B.counted, "the battle is decided");
  const lost = B.sides[0].lost + B.sides[1].lost;
  check(lost > 20 && lost < total, "losses " + lost);
  check(A.population + D.population < men, "the dead leave the census");
  check(A.wealth + D.wealth < wealth, "war costs money");
  const L = B.over.state;
  check(wars.memory(L).losses === 1, "defeat is remembered");
  for (const S of B.sides) for (const r of S.regs) for (const q of r.men) check(Number.isFinite(q.x + q.z), "still on the map");
  wars.clear();
  check(!wars.battle, "field cleared");
  return "PASS wars";
};
