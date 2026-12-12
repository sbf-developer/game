async () => {
  const check = (v, m) => {
    if (!v) throw Error(m);
  };
  for (const texture of [portraits, surfaces, fabrics]) {
    check(texture.image?.naturalWidth > 500, "missing local texture");
  }
  const torso = hero.children[0];
  check(torso.material !== mat, "cape displaced face shader");
  check(
    torso.geometry.attributes.portraitUV.array.includes(-1),
    "cloak projection",
  );
  const tiles = new Set();
  for (const body of [torso, ...[1, 2, 3, 4].map(villager)]) {
    const uv = body.geometry.attributes.portraitUV;
    check(
      uv.count === body.geometry.attributes.position.count,
      "character buffer mismatch",
    );
    let visible = 0;
    for (let i = 0; i < uv.count; i++) {
      if (uv.getZ(i) < 0.95) continue;
      tiles.add(floor(uv.getX(i) * 2) + 2 * floor(uv.getY(i) * 2));
      visible++;
    }
    check(visible > 100, "face mapping missing");
  }
  check(tiles.size === 4, "portrait variety");
  const town = chunks.get("0,-1"),
    npc = town.actors.find((o) => o.name === "Wayfarer");
  x = npc.x;
  z = npc.z + 0.9;
  y = npc.y;
  wildlife(town, 0.04);
  check(npc.body.material === idleCloth[npc.region], "villager still walking");
  return "PASS portraits";
};
