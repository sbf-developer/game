() => {
  const check = (v, m) => {
    if (!v) throw Error(m);
  };
  // Trees stand as instanced models; removing one must take exactly one away.
  arbor.frame();
  check(arbor.ready, "tree models grown");
  const c = [...chunks.values()].find((c) => c.objects.some((o) => o.h && !o.gone && arbor.treeLike(o)));
  const o = c.objects.find((o) => o.h && !o.gone && arbor.treeLike(o));
  const count = () => {
    arbor.dirty();
    t += 3;
    arbor.frame();
    return [...arbor.batches.values()].reduce((n, b) => n + b.n, 0);
  };
  const before = count();
  check(before > 8, "forest populated " + before);
  erase(o);
  check(count() === before - 1, "one tree removed, the rest preserved");
  for (const name of ["Stag", "Tiger", "Wolf"]) {
    const m = creature(name);
    check(m.geometry.attributes.position.array.every(Number.isFinite), name);
  }
  return "PASS woodland";
};
