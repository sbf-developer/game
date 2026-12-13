// Costumes share geometry across streamed towns.
const costumes = new Map();
const greetings = {
  Farmer: "The granary is full. Let the rain come.",
  Knight: "Keep the market road clear, traveller.",
  Princess: "Have you seen the valley from the battlements?",
  Wizard: "Even the stars have tides.",
  Dwarf: "That stone came from the northern cuts.",
  Beggar: "Spare a crust, friend?",
};
function dressResident(o, role) {
  o.role = role;
  if (role === "Dwarf") o.body.scale.multiply(new Vec(1.13, 0.77, 1.14));
  if (!costumes.has(role)) {
    const gold = 0xf2bc59,
      metal = 0x65768a;
    if (role === "Knight") {
      ring(0, 1.02, 0, 0.225, 0.31, 0.303, metal, 12, 0.82);
      ring(0, 1.32, 0, 0.31, 0.032, 0.29, gold, 12, 0.8);
      for (const s of [-1, 1])
        round(0.306 * s, 1.3, 0, 0.131, 0.118, 0.168, metal);
      ring(0, 1.61, 0, 0.178, 0.16, 0.154, metal, 12);
      ring(0, 1.77, 0, 0.155, 0.101, 0.038, metal, 12);
      box(0, 1.86, 0.015, 0.045, 0.112, 0.227, 0x972d30);
      box(0, 1.64, -0.174, 0.21, 0.03, 0.016, 0x1d2331);
    } else if (role === "Princess") {
      ring(0, 1.734, 0, 0.158, 0.066, 0.167, gold, 12);
      for (let i = 0; i < 8; i++)
        ring(
          0.147 * sin((i * PI) / 4),
          1.8,
          0.147 * cos((i * PI) / 4),
          0.036,
          0.09,
          0.003,
          gold,
        );
    } else if (role === "Beggar") {
      ring(0, 1.24, 0, 0.385, 0.186, 0.155, 0x796443, 10, 0.81);
      round(0, 1.66, 0.067, 0.196, 0.183, 0.16, 0x796443);
    } else if (role === "Dwarf") {
      ring(0, 1.19, -0.165, 0.025, 0.365, 0.13, 0x8c4a24, 10, 0.57);
      ring(0, 1.29, -0.165, 0.066, 0.031, 0.072, gold);
    } else {
      const magic = role === "Wizard",
        color = magic ? 0x39376e : 0xd9a450;
      ring(0, 1.702, 0, 0.324, 0.044, 0.273, color, 16);
      ring(
        0,
        1.74,
        0,
        0.185,
        magic ? 0.461 : 0.138,
        magic ? 0.01 : 0.137,
        color,
        14,
        1,
        magic ? 0.124 : 0,
      );
      ring(0, 1.75, 0, 0.186, 0.036, 0.175, magic ? gold : 0x895238, 14);
    }
    costumes.set(role, mesh());
  }
  o.body.add(costumes.get(role).clone());
}
function residentPatrol(o, c) {
  if (o.role !== "Knight") return;
  // Fall back to independent wander during breaks or disturbances.
  if (
    (t + c.a * 31 + c.b * 17 + 1000) % 32 > 24 ||
    c.actors.some((a) => a.hostile > t)
  )
    return;
  o.goalX = o.ox + 2.6 * sin(t * 0.36);
  o.goalZ = o.oz;
  o.next = t + 0.12;
  const d = hypot(x - o.x, y - o.y, z - o.z);
  if (
    d < 10 &&
    t > (o.clank || 0) &&
    hypot(o.x - o.goalX, o.z - o.goalZ) > 0.18
  ) {
    o.clank = t + 0.48 + o.phase * 0.012;
    soundscape?.event(1870, 820, 0.045 * (1 - d / 10), 0.094, 0, 0, true);
    soundscape?.event(1275, 1120, 0.021 * (1 - d / 10), 0.12, 0.04);
  }
}
