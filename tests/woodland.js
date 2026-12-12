() => {
  const check = (v, m) => {
    if (!v) throw Error(m);
  };
  const c = [...chunks.values()].find(
    (c) => c.cover && c.objects.some((o) => o.sprays && o.h),
  );
  check(woodland.image?.naturalWidth >= 512, "foliage texture");
  const o = c.objects.find((o) => o.h && o.sprays);
  const { buffer, start, end } = o.sprays;
  check(buffer.array.slice(start, end).some(Boolean), "branches populated");
  const before = buffer.array.slice(end);
  erase(o);
  check(
    buffer.array.slice(start, end).every((v) => v === 0),
    "branches removed",
  );
  check(
    before.every((v, i) => buffer.array[i + end] === v),
    "adjacent trees preserved",
  );
  woodlandFrame(c, 60);
  check(
    c.cover.geometry.instanceCount === c.treetopCount,
    "distant grass culled",
  );
  woodlandFrame(c, 0);
  check(
    c.cover.geometry.instanceCount === buffer.count,
    "nearby grass restored",
  );
  for (const name of ["Stag", "Tiger", "Wolf"]) {
    const m = creature(name);
    check(m.geometry.attributes.position.array.every(Number.isFinite), name);
  }
  return "PASS woodland";
};
