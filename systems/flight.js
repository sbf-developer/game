// The atmospheric corridor uses a logarithmic altitude scale. The lower
// section follows the terrain camera, the upper section follows Earth's radius.
const passage = {
  level: 0,
  lift: 0,
  normal: new Vec(),
  frame: new T.Quaternion(),
  edge: 0,
};
let airspeed = 12,
  mouseBank = 0,
  rideWeight = 0;
function beginAscent() {
  if (!glide || y < 145) return say("Climb above 145 m");
  inspecting = false;
  lookAround = lookElevation = 0;
  homeLook.altitude = y;
  airspeed = 15;
  velocityKM = 0;
  passage.edge = 14140;
  passage.normal.set(0, 0.25, 1).normalize();
  passage.frame.setFromUnitVectors(axisY, passage.normal);
  passage.level = 0;
  passage.lift = 0;
  ascend = 1;
  pitch = Math.asin(sin(pitch));
  say("Suit engaged · Hold Space to climb");
}
function beginDescent() {
  third = spaceView;
  passage.normal.copy(pilot).sub(earthPos);
  passage.edge = passage.normal.length();
  passage.normal.normalize();
  passage.frame.setFromUnitVectors(axisY, passage.normal);
  passage.level = 1;
  passage.lift = 0;
  ascend = -1;
  velocityKM = 0;
  const local = new T.Quaternion()
    .setFromEuler(new T.Euler(pitch, yaw, 0, "YXZ"))
    .premultiply(passage.frame.clone().invert());
  const angles = new T.Euler().setFromQuaternion(local, "YXZ");
  yaw = angles.y;
  pitch = angles.x;
  say("Hold C to descend · Space to climb");
}
function suitInput(k) {
  if (k === "Escape") pause();
  if (k === "KeyV") {
    third = !third;
    spaceView = third;
  }
  if (k === "KeyO" && passage.level === 0) endPassage(false);
}
function endPassage(outward) {
  ascend = 0;
  vertical = 0;
  bank = 0;
  rollAngle = 0;
  stratosphere.style.opacity = 0;
  keys = {};
  if (outward) {
    const view = new T.Euler().setFromQuaternion(
      passage.frame
        .clone()
        .multiply(
          new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, 0, "YXZ")),
        ),
      "YXZ",
    );
    yaw = view.y;
    pitch = view.x;
    aimCourse();
    say("Orbit reached · Look for a marker");
  } else {
    y = homeLook.altitude;
    airspeed = 12;
    flight = 0.4;
    say("Glider open · C Descend");
  }
}
function ascentFrame(dt) {
  const p = passage,
    turn = +!!keys.KeyA - !!keys.KeyD;
  yaw += turn * dt * 1.72;
  bank = mix(bank, 0.48 * turn + mouseBank, 1 - Math.exp(-dt * 5));
  mouseBank *= Math.exp(-dt * 6);
  const thrust = +!!keys.KeyW - !!keys.KeyS,
    boost = keys.ShiftLeft ? 1.8 : 1;
  let lift = keys.Space
    ? 1
    : keys.KeyC || keys.ControlLeft
      ? -1
      : thrust * sin(pitch);
  p.lift = mix(p.lift, lift * boost, 1 - Math.exp(-dt * 7));
  p.level = max(0, min(1, p.level + (dt * p.lift) / 12));
  const stride = thrust * cos(pitch) * dt * boost * 23;
  x -= sin(yaw) * stride;
  z -= cos(yaw) * stride;
  if (p.level >= 0.34 && realm === "home") {
    realm = "space";
    spaceView = third;
    cosmos.add(astro);
    supply.hidden = true;
    guide.hidden = book.hidden = true;
    tether = 8;
    destination = 8;
    cruise = false;
  } else if (p.level < 0.34 && realm === "space") {
    realm = "home";
    third = spaceView;
    glide = true;
    supply.hidden = false;
    beacon.hidden = true;
  }
  if (realm === "home") y = homeLook.altitude + p.level * 880;
  else {
    const scale = (p.level - 0.34) / 0.66;
    const height = 32 * ((p.edge - 6371) / 32) ** scale;
    const travel = new Vec(-sin(yaw), 0, -cos(yaw)).applyQuaternion(p.frame);
    p.normal.addScaledVector(travel, stride * 0.00018).normalize();
    p.frame.setFromUnitVectors(axisY, p.normal);
    pilot.copy(earthPos).addScaledVector(p.normal, 6371 + height);
  }
  // A thin cloud layer obscures the change of coordinate systems.
  stratosphere.style.opacity = String(
    0.55 * smooth(max(0, 1 - abs(p.level - 0.34) / 0.076)),
  );
  if (p.level === 1 && lift > 0) endPassage(true);
  else if (p.level === 0 && lift < 0) endPassage(false);
}
function flightHUD() {
  const p = passage;
  const h =
    p.level < 0.34
      ? mix(homeLook.altitude / 1000, 32, (p.level / 0.34) ** 3)
      : pilot.distanceTo(earthPos) - 6371;
  north.textContent =
    (h < 12
      ? "Troposphere"
      : h < 50
        ? "Stratosphere"
        : h < 85
          ? "Mesosphere"
          : h < 600
            ? "Thermosphere"
            : "Exosphere") +
    "   ◇   " +
    h.toFixed(1) +
    " km";
  hint.textContent =
    "Space Climb  ·  C Descend  ·  W/S Thrust  ·  A/D Turn  ·  Shift Boost";
  nav.textContent =
    (abs(p.lift) < 0.025
      ? "Holding altitude"
      : p.lift > 0
        ? "Ascending"
        : "Descending") +
    "   /   " +
    Math.round(p.level * 100) +
    "% to orbit";
  beacon.hidden = true;
  constellation.hidden = true;
}
