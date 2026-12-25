// Surface heights use the same local dimensions as drawHouse and citadel.
let diveBlend = 0;
let neighbourhood = [],
  falling = false,
  driftX = 0,
  driftZ = 0,
  fallBlend = 0,
  landingDip = 0,
  aiming = false,
  closeView = false;
function roof(o, u, v) {
  const a = abs(u - o.x),
    b = v - o.z;
  if(o.solid){
    if(a>o.solid.a||abs(b)>o.solid.b||y+1.65<o.y+o.solid.base)return -Infinity;
    return o.y+o.wallHeight+(o.spire?o.spire.h*max(0,1-hypot(a,b)/o.spire.r):0);
  }
  if(o.wallHeight&&hypot(a,b)<=o.r)return o.y+o.wallHeight;
  if (o.lotus) return lotusCity.roofGrid(o,u,v);
  if (o.hall) return hallTop(o, a, b);
  if (o.keep) {
    const r = hypot(a - 3.65, abs(b) - 3.12);
    if (r < 1.73) return o.y + (b > 0 ? 8.22 : 10.22) + 3.28 * (1 - r / 1.79);
    if (a + abs(b + 1) < 3.98)
      return o.y + 10 + 3.54 * (1 - (a + abs(b + 1)) / 3.98);
    if (a < 4.17 && abs(b) < 3.68) return o.y + 6.2;
  }
  if (!o.open) return -Infinity;
  if (o.name === "Star archive" || o.region === 3) {
    if (a <= 2.25 && abs(b) <= 2.25)
      return (
        o.deck + 2.94 + 1.15 * Math.sqrt(max(0, 1 - (a * a + b * b) / 2.52))
      );
  } else if (o.region === 2) {
    if (a < 2.74 && abs(b) < 2.51) return o.deck + 5.68 - a * 1.33;
  } else if (a < 2.13 && abs(b) < 2.14) return o.deck + 4.31 - a * 0.685;
  return -Infinity;
}
function freeDrop(speed, up) {
  glide = false;
  swim = false;
  climb = null;
  falling = true;
  pitch = Math.asin(sin(pitch));
  driftX = -sin(yaw) * speed;
  driftZ = -cos(yaw) * speed;
  vy = up;
  vertical = bank = rollAngle = 0;
}
function touchdown(h) {
  const speed = falling ? abs(vy) : 0;
  wristLine.release();
  windLift = 0;
  landingDip = min(0.32, abs(vy || vertical) * 0.019);
  y = h;
  glide = falling = false;
  vy = vertical = bank = rollAngle = 0;
  pitch = Math.asin(sin(pitch));
  if (speed && figures.loaded) combat.landed(speed);
}
function flyStep(dt, local) {
  // Bound displacement across thin obstacles even on long render frames.
  const steps=falling && !wristLine.active ? Math.ceil(dt*120) : 1;
  for(let i=0;i<steps && (glide||falling);i++)flySlice(dt/steps,local);
  if(aiming && (swim||passageDeck||railway.aboard||sailing))focusView(false);
}
function flySlice(dt, local) {
  const ox = x,
    oy = y,
    oz = z;
  if (wristLine.active) {
    wristLine.pull(dt);
    if (railway.aboard || wristLine.hanging || (oy === y && x === ox && z === oz)) return;
  } else if (glide) steer(dt);
  else {
    const f = keys.KeyS ? 0 : keys.KeyW ? 17 : 8,
      s = (+!!keys.KeyD - !!keys.KeyA) * 9,
      k =
        1 -
        Math.exp(
          -dt *
            (keys.KeyC
              ? 1.25
              : keys.Space
                ? 4
                : keys.KeyA || keys.KeyD
                  ? 4.8
                  : 2.45),
        );
    driftX = mix(driftX, s * cos(yaw) - f * sin(yaw), k);
    driftZ = mix(driftZ, -s * sin(yaw) - f * cos(yaw), k);
    x += driftX * dt;
    z += driftZ * dt;
    const terminal = keys.KeyC ? 47 : keys.Space ? 9 : 21;
    // Stable drag even when changing from a steep dive to a spread pose.
    const gravityStep = vy - 16 * dt;
    vy =
      gravityStep / (1 + (dt * 16 * abs(gravityStep)) / (terminal * terminal));
    y += vy * dt;
  }
  if(battery.cloth(ox,oy,oz)){
    x=ox;y=oy;z=oz;
    if(glide)freeDrop(-1.6,-1);
    else{driftX*=-.28;driftZ*=-.28;vy=min(0,vy);}
    return;
  }
  const panes = railway.pane(ox, oy, oz, hypot(x - ox, y - oy, z - oz) / max(dt, 1e-4));
  if (panes === true) { x = ox; z = oz; y = oy - .05; if (glide) { vertical = min(vertical, -1.5); pitch = min(pitch, -.12); flightSpeed = max(0, flightSpeed * .6); } else vy = min(vy, -1); return; }
  if (catchBasket(oy) || alps.catchLift(oy) || catchCanvas(oy) || railway.land(oy) || catchLiner(oy) || landSkiff(oy)) return;
  const impact = () => {
    if (wristLine.active) {
      x = ox;
      y = oy;
      z = oz;
      wristLine.latch();
      return;
    }
    x = ox;
    z = oz;
    if (falling) {
      if (y <= ground(x, z)) touchdown(ground(x, z));
      return;
    }
    y = oy;
    freeDrop(-3, -2);
  };
  for (const c of local)
    for (const o of c.objects) {
      if (o.gone || !o.r || abs(o.x - x) > 7 || abs(o.z - z) > 7) continue;
      if (
        o.h &&
        y < o.y + o.h &&
        y > o.y - 0.5 &&
        hypot(x - o.x, z - o.z) <
          (y > o.y + o.h * 0.4 ? max(0.52, o.h * 0.15) : o.r + 0.32)
      )
        return impact();
      const h = roof(o, x, z);
      if (h > y && Number.isFinite(h)) {
        if (wristLine.active) return impact();
        if (oy >= h - 0.27 && y <= oy) return touchdown(h);
        if (y > o.y - 3) return impact();
      }
    }
  if (shipWall(x, z) && oy < 4.06 && y > 1.8) return impact();
  const deck = max(spans.surface(x, z, oy), works.surface(x, z, oy), foundry.surface(x, z, oy), annex.surface(x, z, oy), escortDeck(x,z),shipFloor(x, z), wharf(x, z), benchTop(x, z));
  if (atWall(x, z) && y < wallTop && oy < wallTop - 0.24) return impact();
  if (deck >= y && oy >= deck - 0.24) return touchdown(deck);
  if (falling && y < -0.99 && ground(x, z) < -1.03) {
    wristLine.release();
    falling = false;
    swim = true;
    waterSpeed = max(-6, vy * 0.29);
    travelX = driftX * 0.24;
    travelZ = driftZ * 0.24;
    y = max(y, -1.9, ground(x, z));
    vy = 0;
  }
  if (falling && y <= ground(x, z)) touchdown(ground(x, z));
}
function cycleView() {
  if (!third) {
    third = true;
    closeView = true;
  } else if (closeView) closeView = false;
  else third = false;
}
function focusView(on) {
  aiming = on;
  document.body.classList.toggle("focused", on);
  document.body.dataset.sight = on
    ? tool === 9
      ? "scope"
      : tool === 5 || tool === 10
        ? "open"
        : "ring"
    : "";
}
const cords = new T.LineSegments(
  new T.BufferGeometry(),
  new T.LineBasicMaterial({ color: 0xf9cd7e }),
);
const cordPoints = new T.BufferAttribute(new Float32Array(24), 3);
cords.geometry.setAttribute("position", cordPoints);
cords.frustumCulled = false;
wing.add(cords);
function airbornePose(dt) {
  fallBlend = mix(fallBlend, falling ? 1 : 0, 1 - Math.exp(-dt * 10));
  diveBlend = mix(
    diveBlend,
    falling && keys.KeyC ? 1 : 0,
    1 - Math.exp(-dt * 5),
  );
  landingDip *= Math.exp(-dt * 9);
  if (!glide && !swim && !mounted && !climb) {
    hero.position.y += fallBlend * 0.91 - landingDip;
    hero.rotation.x +=
      fallBlend * (-1.24 + 0.24 * sin(pitch) - 0.91 * diveBlend);
    hero.rotation.z += fallBlend * 0.32 * (+!!keys.KeyA - !!keys.KeyD);
  }
  for (let i = 0; i < 2; i++) {
    const side = i ? 1 : -1,
      arm = limbs[2 * i + 1],
      leg = limbs[2 * i];
    if (glide) {
      const pull =
        max(0, -side * bank) +
        0.13 * max(0, -vertical / 24) +
        0.038 * sin(t * 3.1 + side);
      arm.rotation.set(
        0.72 + 0.38 * pull,
        0,
        side * (2.25 - 0.82 * pull),
        "ZXY",
      );
      const hand = new T.Vector3(0, -0.304, -0.024)
        .applyQuaternion(arm.children[0].quaternion)
        .add(arm.children[0].position)
        .applyQuaternion(arm.quaternion)
        .add(arm.position);
      for (let j = 0; j < 2; j++) {
        const n = 4 * i + j * 2;
        cordPoints.setXYZ(n, hand.x, hand.y, hand.z);
        cordPoints.setXYZ(
          n + 1,
          side * (j ? 2.55 : 1.04),
          j ? 2.03 : 2.33,
          j ? 0.62 : -0.72,
        );
      }
      leg.rotation.x = -0.26 + 0.09 * sin(t * 3 + i) - 0.19 * side * bank;
      leg.rotation.z = side * (0.105 + 0.14 * abs(bank));
      leg.children[0].rotation.x -= 0.21 + 0.13 * cos(t * 2.7 + side);
    } else if (!mounted && !climb && !swim) {
      arm.rotation.order = "XYZ";
      arm.rotation.z =
        side *
        (fallBlend *
          (1.48 -
            1.25 * diveBlend +
            0.14 * side * (+!!keys.KeyA - !!keys.KeyD)) +
          0.08 +
          min(0.68, max(0, -vy * 0.087)) * (1 - fallBlend));
      arm.rotation.x = mix(
        arm.rotation.x,
        0.15 + side * 0.12 * sin(t * 3),
        fallBlend,
      );
      leg.rotation.x +=
        fallBlend * (0.17 + 0.18 * side * sin(t * 3)) + landingDip * 1.7;
      leg.children[0].rotation.x -=
        fallBlend * (0.58 - 0.48 * diveBlend) + landingDip * 3.5;
    }
  }
  if (glide) cordPoints.needsUpdate = true;
}

// A shared glove follows the active tool's grip in first person.
function makeGlove() {
  ring(
    0.092,
    -0.24,
    0.19,
    0.082,
    0.206,
    0.067,
    0x17424a,
    12,
    1,
    -0.078,
    -0.151,
  );
  ring(
    0.032,
    -0.089,
    0.066,
    0.079,
    0.034,
    0.077,
    0xd4a35a,
    12,
    1,
    -0.019,
    -0.023,
  );
  round(0.02, -0.015, 0.027, 0.063, 0.078, 0.055, 0x623b2a, 12);
  for (let i = 0; i < 4; i++)
    round(-0.026, 0.036 - i * 0.031, 0.016, 0.04, 0.019, 0.049, 0x86543a, 9);
  round(0.008, 0.04, 0.057, 0.046, 0.026, 0.026, 0xac7452, 9);
  return mesh();
}
const glove = makeGlove();
