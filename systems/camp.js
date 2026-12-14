let campsite = null;
function canvasTent(u, h, v, color) {
  const peak = [u, h + 2.86, v];
  for (let i = 0; i < 12; i++) {
    if (i === 2 || i === 3) continue;
    const edge = (j) => [
      u + 2 * cos((j * PI) / 6),
      h - 0.34,
      v + 2 * sin((j * PI) / 6),
    ];
    const rim = (j) => [
      u + 1.66 * cos((j * PI) / 6),
      h + 1.68,
      v + 1.66 * sin((j * PI) / 6),
    ];
    const shade = i % 2 ? color : 0xb68b53;
    tri(edge(i), rim(i), edge(i + 1), shade);
    tri(edge(i + 1), rim(i), rim(i + 1), shade);
    tri(rim(i), peak, rim(i + 1), shade);
  }
  for (const s of [-1, 1])
    ring(
      u + s,
      h - 0.25,
      v + 1.73,
      0.049,
      1.94,
      0.032,
      0x694022,
      7,
      1,
      -0.17 * s,
      -0.29,
    );
  box(u, h + 0.015, v, 1.9, 0.034, 2.45, 0x892f2a);
  box(u, h + 0.06, v - 0.85, 1.37, 0.17, 0.48, 0xbfae87);
}
function pitchCamp() {
  if (
    sailing ||
    glide ||
    swim ||
    mounted ||
    falling ||
    climb ||
    helm.active ||
    (!campsite && abs(y - ground(x, z)) > 0.18)
  )
    return;
  if (campsite) {
    if (hypot(x - campsite.x, z - campsite.z) > 4)
      return say("Pack your tent first · M Map");
    remove(campsite.m);
    campsite = null;
    shelter = null;
    return say("Tent packed");
  }
  const u = x - 2.95 * sin(yaw),
    v = z - 2.95 * cos(yaw),
    h = ground(u, v);
  if (
    shelter ||
    h < 0.6 ||
    abs(h - y) > 0.45 ||
    neighbourhood.some((c) =>
      c.objects.some(
        (o) => o.r && !o.gone && hypot(o.x - u, o.z - v) < 2.2 + o.r,
      ),
    )
  )
    return say("Face a nearby clearing");
  for (let i = 0; i < 12; i++)
    if (
      abs(ground(u + 2 * cos((i * PI) / 6), v + 2 * sin((i * PI) / 6)) - h) >
      0.38
    )
      return say("Find flatter ground");
  canvasTent(0, 0, 0, 0x49736c);
  const m = mesh();
  m.position.set(u, h, v);
  m.rotation.y = yaw;
  m.castShadow = true;
  scene.add(m);
  campsite = { x: u, z: v, deck: h, m, name: "Trail tent" };
  say("Walk in · T Dawn · Y Dusk · U Pack");
}
function tentWall(u, v) {
  if (!campsite || y > campsite.deck + 2.9) return false;
  const a = u - campsite.x,
    b = v - campsite.z;
  const heading = campsite.m.rotation.y;
  const front = b * cos(heading) + a * sin(heading),
    side = a * cos(heading) - b * sin(heading);
  return abs(hypot(a, b) - 1.83) < 0.23 && !(front > 0 && abs(side) < 0.77);
}
function campFrame() {
  if (!campsite) return;
  const d = hypot(x - campsite.x, z - campsite.z);
  if (d < 1.6 && y < campsite.deck + 2.7) shelter = campsite;
}
