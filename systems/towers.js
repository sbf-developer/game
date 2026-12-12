// Reuse one furnished floor and a small set of automatic street entrances.
const lobby = new T.Group(),
  portals = [],
  lift = { height: 0, target: 0, progress: 0 };
let tower = null,
  concierge,
  lounge,
  reception,
  oldPerspective;
function fitLobby() {
  eden.add(lobby);
  const steel = 0x203949,
    brass = 0xc49b62,
    marble = 0xede4cc;
  for (let j = -4; j <= 4; j++)
    box(j, 0.0, 0, 0.987, 0.08, 9, j % 2 ? marble : 0xd9d3be);
  box(0, 4.52, 0, 9, 0.21, 9, steel);
  for (let s of [-1, 1]) {
    for (let j = -2; j <= 2; j++) {
      box(s * 4.4, 0, j * 2.15, 0.16, 4.6, 0.15, steel);
      box(j * 2.15, 0, s * 4.4, 0.15, 4.6, 0.16, steel);
    }
    box(s * 4.4, 0.08, 0, 0.14, 0.64, 9, steel);
    box(s * 4.4, 0.72, 0, 0.16, 0.06, 9, brass);
    box(s * 1.52, 4.45, 0, 0.13, 0.07, 8.7, 0xfef5b5);
    box(s * 1.56, 0, -3.47, 0.24, 4.4, 1.9, steel);
    box(s * 1.56, 0.09, -2.5, 0.072, 3.8, 0.06, 0x71ffff);
    box(s * 3.54, 0.08, 2, 1.15, 0.52, 1.15, steel);
    for (let i = 0; i < 14; i++)
      ring(
        s * 3.54,
        0.59,
        2,
        0.115,
        0.85 + hash(i, s),
        0.015,
        0x41865e,
        6,
        1,
        sin(i) * 0.67,
        cos(i) * 0.67,
      );
  }
  box(0, 0.08, -3.5, 3, 0.04, 2, steel);
  box(0, 0.08, -4.4, 3.2, 4.42, 0.15, steel);
  box(0, 3.06, 4.4, 2.26, 0.14, 0.14, brass);
  for (let s of [-1, 1]) box(s * 1.07, 0, 4.4, 0.083, 3.1, 0.19, brass);
  worldPiece(
    lobby,
    new T.MeshPhongMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      shininess: 27,
      specular: 0x434956,
    }),
  );
  const sign = panel([
    "SKY LIFT",
    "Lobby   /   Observatory",
    "E    Ride lift",
    "",
  ]);
  sign.position.set(0, 2.14, -4.28);
  sign.scale.setScalar(0.26);
  lobby.add(sign);
  box(-2.74, 0.06, -0.4, 2.25, 1.04, 0.71, steel);
  box(-2.74, 1.1, -0.4, 2.46, 0.1, 0.78, brass);
  box(-2.74, 0.97, -0.033, 2.04, 0.04, 0.05, 0x60ece8);
  reception = worldPiece(lobby);
  for (let s of [-1, 1]) {
    box(3, 0.08, s * 0.97, 1.55, 0.61, 0.6, 0x396866);
    box(3, 0.69, s * 1.18, 1.55, 0.37, 0.19, 0x254557);
  }
  ring(3, 0.08, 0, 0.36, 0.68, 0.67, brass, 12);
  ring(3, 0.76, 0, 0.68, 0.02, 0, steel, 12);
  lounge = worldPiece(lobby);
  concierge = citizens[2].clone();
  concierge.visible = true;
  concierge.material = characterMaterial(animatedMaterial("Resting"));
  concierge.position.set(-2.72, 0.09, -1.34);
  concierge.rotation.y = PI;
  lobby.add(concierge);
  lobby.visible = false;
}
function streetDoors() {
  if (!concierge) fitLobby();
  const p = groundPilot;
  let i = 0;
  for (let o of [
    ...skyline,
    ...Array.from(districts.values(), (d) => d.collider),
  ]) {
    if (!o || hypot(o.u - p.x, o.v - p.z) > 49) continue;
    if (!portals[i]) {
      for (let s of [-1, 1]) {
        box(1.42 * s, 0, 0, 0.29, 3.58, 4, 0x1f3845);
        box(1.42 * s, 0.1, 2.03, 0.095, 3.36, 0.06, 0x66ffff);
      }
      box(0, 3.5, 0.17, 3.44, 0.2, 4.6, 0xf3eee1);
      box(0, 0, 1.85, 2.65, 3.5, 0.09, 0x0e2331);
      box(0, 0.02, 2.34, 3.12, 0.06, 1.2, 0xd7d6c9);
      const m = worldPiece(eden);
      const plaque = panel(["LUMEN   ↑", "LOBBY   /   SKY LIFT", "", ""]);
      plaque.scale.setScalar(0.2);
      plaque.position.set(0, 2.92, 1.94);
      m.add(plaque);
      portals.push(m);
    }
    const m = portals[i++];
    m.visible = !tower && p.y < 45;
    m.position.set(o.u, 0, o.v + o.r - 1.6);
  }
  for (; i < portals.length; i++) portals[i].visible = false;
}
function enterTower(o) {
  tower = o;
  oldPerspective = spaceView;
  spaceView = false;
  for (let m of o.shell) m.visible = false;
  lobby.visible = true;
  lobby.position.set(o.u, 0, o.v);
  lift.height = lift.target = lift.progress = 0;
  groundPilot.set(o.u, 0.09, o.v + 3.46);
  yaw = 0;
  pitch = -0.04;
  keys = {};
}
function exitTower() {
  for (let m of tower.shell) m.visible = true;
  groundPilot.set(tower.u, 0, tower.v + tower.r + 1.6);
  lobby.visible = false;
  tower = null;
  spaceView = oldPerspective;
  yaw = PI;
  keys = {};
}
function besideClerk() {
  return (
    tower &&
    abs(groundPilot.x - tower.u + 2.7) < 1.9 &&
    abs(groundPilot.z - tower.v + 1) < 2.5
  );
}
function inLift() {
  return abs(groundPilot.x - tower.u) < 1.33 && groundPilot.z - tower.v < -2.35;
}
function towerAction() {
  if (lift.progress) return;
  if (inLift()) {
    lift.start = lift.height;
    lift.target = lift.height ? 0 : tower.h - 5;
    lift.progress = 0.001;
    keys = {};
    yaw = PI;
    pitch = 0;
  } else if (besideClerk()) packKey("KeyI");
  else say("The lift is at the back of the lobby");
}
function lobbyFrame(dt) {
  const p = groundPilot;
  if (lift.progress) {
    lift.progress = min(1, lift.progress + dt / 3.5);
    lift.height = mix(lift.start, lift.target, smooth(lift.progress));
    if (lift.progress === 1) lift.progress = 0;
  } else {
    const f = +!!keys.KeyW - !!keys.KeyS,
      s = +!!keys.KeyD - !!keys.KeyA;
    let u = p.x - tower.u + dt * 4 * (s * cos(yaw) - f * sin(yaw)),
      v = p.z - tower.v - dt * 4 * (f * cos(yaw) + s * sin(yaw));
    if (!lift.height && v > 3.97 && abs(u) < 1) return exitTower();
    if (
      abs(u) < 4 &&
      abs(v) < 4 &&
      !(v < -2.3 && abs(u) > 1.24) &&
      !(u < -1.35 && abs(v + 0.67) < 0.99) &&
      !(lift.height && u > 1.92 && abs(v) < 1.69)
    )
      p.set(tower.u + u, p.y, tower.v + v);
  }
  p.y = lift.height + 0.09;
  lobby.position.y = lift.height;
  lounge.visible = lift.height > 0;
  reception.visible = true;
  concierge.rotation.y =
    PI + Math.atan2(p.x - tower.u + 2.72, p.z - tower.v + 1.34);
  lens.position.copy(p);
  lens.position.y += 1.61;
  lens.rotation.set(pitch, yaw, 0, "YXZ");
  astro.visible = false;
  north.textContent = lift.progress
    ? "Lumen   ◇   " + Math.round(lift.height) + " m"
    : lift.height
      ? "Sky Observatory"
      : "Lumen Exchange";
  nav.textContent = "";
  hint.textContent = lift.progress
    ? ""
    : inLift()
      ? lift.height
        ? "E  Lobby"
        : "E  Observatory"
      : besideClerk()
        ? "E  Trade"
        : !lift.height && p.z - tower.v > 2
          ? "Lift ahead · Reception on the left"
          : "";
  renderer.render(eden, lens);
}
