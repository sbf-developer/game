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
  // A rifle shot finds a man in the ranks and drops him.
  const q = B.sides[1].regs[0].men[0], o = new Vec(q.x + 4, q.y + 1.25, q.z), shot = impacts.trace(o, new Vec(-1, 0, 0), 20, {});
  check(shot?.soldier, "shot meets the ranks " + shot?.kind + " " + shot?.dist);
  impacts.respond(shot, { id: "rifle", speed: 1, dmg: 3, hole: 0.01, push: 3 }, new Vec(-1, 0, 0));
  check(shot.soldier.dead && B.sides[1].hostile > t, "he falls and they know who did it");
  B.sides[1].hostile = 0;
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
