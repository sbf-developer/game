let x = -12,
  z = 10,
  y = ground(x, z),
  yaw = 0.18,
  pitch = -0.055,
  vy = 0,
  climb = null,
  active = false;
let keys = {},
  near = null,
  tool = 0,
  qualityIndex = 1,
  until = 0,
  t = 0,
  last = 0,
  swim = false;
const tools = ["Journal", "Spade", "Seeds", "Axe", "Sword", "Bow"],
  found = new Set(),
  plants = [],
  holes = [];
const levels = ["Economy", "Balanced", "High"];
function resize() {
  let scale = min(1, [850, 1200, 1800][qualityIndex] / innerWidth);
  renderer.setSize(innerWidth * scale, innerHeight * scale, false);
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  renderer.shadowMap.enabled = qualityIndex > 0;
  renderer.shadowMap.needsUpdate = true;
  scene.fog.density = [0.009, 0.0068, 0.0052][qualityIndex];
  quality.textContent = "Q　 •　 " + levels[qualityIndex];
}
onresize = resize;
resize();
quality.onclick = () => {
  qualityIndex = (qualityIndex + 1) % 3;
  resize();
  say(levels[qualityIndex]);
};
function stream(initial) {
  let a = floor(x / size),
    b = floor(z / size),
    r = qualityIndex + 4,
    missing = [];
  for (let [key, c] of chunks) {
    if (hypot(a - c.a, b - c.b) > r + 0.8) {
      scene.remove(c.land);
      c.land.geometry.dispose();
      for (let o of c.actors) scene.remove(o.body);
      chunks.delete(key);
    }
  }
  for (let i = -r; i <= r; i++)
    for (let j = -r; j <= r; j++) {
      if (hypot(i, j) <= r + 0.45 && !chunks.has([a + i, b + j].join()))
        missing.push([a + i, b + j, hypot(i, j)]);
    }
  missing.sort((a, b) => a[2] - b[2]);
  for (let [u, v] of missing.slice(0, initial ? Infinity : 2)) chunk(u, v);
}
function say(s) {
  msg.textContent = s;
  until = t + 3;
}
function journal() {
  book.innerHTML =
    "<b>Field journal　 " +
    found.size +
    "/12</b><br>" +
    Object.entries(bag)
      .map(([k, v]) => k + " " + v)
      .join(" · ") +
    "<hr>" +
    [...found].join("<br>") +
    (found.size >= 12 ? "<br>✦ Atlas complete" : "");
}
function interact() {
  if (climb) {
    climb = null;
    vy = 3;
    return;
  }
  if (glide) return;
  let dropped = nearbyDrop();
  if (dropped) return recover(dropped);
  if (!near || near.gone)
    return say("Move closer to a plant, animal or building");
  let o = near;
  found.add(o.name);
  journal();
  if (o.h) {
    let d = hypot(x - o.x, z - o.z) || 1;
    x = o.x + ((x - o.x) * 0.68) / d;
    z = o.z + ((z - o.z) * 0.68) / d;
    y = max(y, ground(x, z));
    orbit = Math.atan2(x - o.x, z - o.z);
    climb = o;
    vy = 0;
    swim = false;
    say("W / S　 Climb　　 Space　 Leap away");
  } else if (o.name === "Wayfarer")
    say("“Look for amber maples in the tiger woods.”");
  else if (o.name === "Hearth cottage")
    say("Warm firelight spills through the shutters.");
  else if (o.body) {
    o.phase += PI;
    say(o.name + "　 ·　 Observed");
  } else if (o.begin !== undefined) gather(o, "Herbs");
  else say(o.name + "　 ·　 Recorded");
}
function use() {
  if (!tool) return interact();
  if (swim || climb || glide) return;
  if (tool >= 3) return action();
  let u = x - 1.8 * sin(yaw),
    v = z - 1.8 * cos(yaw),
    w = ground(u, v);
  if (w < 0.1) return say("Find dry soil");
  if (tool === 1) {
    oval(u, w + 0.035, v, 0.65, 0.065, 0.6, 0x634331);
    let m = mesh();
    scene.add(m);
    holes.push({ u, v, m });
    if (holes.length > 30) remove(holes.shift().m);
    say("Soil prepared　 ·　 Press 3 then click to plant");
  } else {
    let i = holes.findIndex((o) => hypot(u - o.u, v - o.v) < 1);
    if (i < 0) return say("Prepare soil with the spade first");
    let o = holes.splice(i, 1)[0];
    remove(o.m);
    maple(0, 0, 0, 4, 0xd66a7a);
    let m = mesh();
    m.position.set(o.u, ground(o.u, o.v), o.v);
    scene.add(m);
    plants.push({ m, born: t });
    if (plants.length > 40) remove(plants.shift().m);
    found.add("Rosewood");
    journal();
    say("Rosewood planted");
  }
}
function remove(m) {
  scene.remove(m);
  m.geometry.dispose();
}
function pause() {
  active = false;
  keys = {};
  menu.hidden = false;
  hud.hidden = true;
  start.textContent = "Resume journey　 →";
  if (document.pointerLockElement) document.exitPointerLock();
}
let mouseReady = 0;
function lock() {
  canvas.requestPointerLock?.()?.catch(() => say("Drag to look around"));
}
start.onclick = () => {
  active = true;
  menu.hidden = true;
  hud.hidden = false;
  lock();
};
document.onpointerlockchange = () => {
  mouseReady = performance.now() + 120;
  if (!document.pointerLockElement && active) pause();
};
onblur = pause;
canvas.onmousedown = (e) => {
  if (document.pointerLockElement) use();
  else lock();
};
onmousemove = (e) => {
  if (
    active &&
    performance.now() > mouseReady &&
    (document.pointerLockElement || e.buttons)
  ) {
    yaw -= e.movementX * 0.0023;
    pitch = max(-1.48, min(1.48, pitch - e.movementY * 0.0023));
  }
};
canvas.onwheel = (e) => {
  if (active && third)
    zoom = max(2.6, min(10, zoom + Math.sign(e.deltaY) * 0.65));
};
onkeyup = (e) => (keys[e.code] = false);
onkeydown = (e) => {
  let k = e.code;
  if (e.repeat) return;
  if (k === "KeyQ") quality.onclick();
  if (!active) return;
  keys[k] = true;
  if (k === "Escape") pause();
  if (k === "KeyE") interact();
  if (k === "KeyF") use();
  if (k === "KeyJ") {
    journal();
    book.hidden = !book.hidden;
  }
  if (k === "KeyV") third = !third;
  if (k === "KeyG") launch();
  if (k === "KeyX") drop();
  if (/^Digit[1-6]$/.test(k)) {
    let n = +k.slice(-1) - 1;
    if (owned[n]) tool = n;
    else say("Recover your " + tools[n] + " with E");
  }
  if (k === "Space" && !glide && !swim && (climb || y <= ground(x, z) + 0.02)) {
    if (climb) {
      x += 1.3 * sin(orbit);
      z += 1.3 * cos(orbit);
    }
    climb = null;
    vy = 6.9;
  }
};
function move(dt, local) {
  let f = +!!keys.KeyW - !!keys.KeyS,
    s = +!!keys.KeyD - !!keys.KeyA;
  if (glide) return travel(dt);
  if (climb) {
    orbit += s * dt * 1.95;
    x = climb.x + 0.74 * sin(orbit);
    z = climb.z + 0.74 * cos(orbit);
    y = min(climb.y + climb.h * 1.17, y + dt * f * (keys.ShiftLeft ? 5 : 3));
    vy = 0;
    if (y <= ground(x, z) && f < 0) {
      climb = null;
      y = ground(x, z);
    }
    return;
  }
  let speed =
    ((swim ? 3.9 : keys.ShiftLeft ? 9 : 5) * dt) / max(1, hypot(f, s));
  let u = x + speed * (s * cos(yaw) - f * sin(yaw)),
    v = z - speed * (f * cos(yaw) + s * sin(yaw));
  for (let c of local)
    for (let o of c.objects) {
      if (o.gone || !o.r || y > o.y + (o.h || (o.r > 2 ? 6 : 1))) continue;
      let d = hypot(u - o.x, v - o.z),
        r = o.r + 0.24;
      if (d < r && d) {
        u = o.x + ((u - o.x) * r) / d;
        v = o.z + ((v - o.z) * r) / d;
      }
    }
  x = u;
  z = v;
  let g = ground(x, z);
  if (g < -1.03 && y <= -0.99 && vy <= 0) {
    swim = true;
    vy = 0;
    let dive = keys.KeyC || keys.ControlLeft;
    let rate = dive ? -3.8 : keys.Space ? 4.8 : y < -1.17 ? 0 : 0.45;
    y = max(g, min(-1.05 + sin(t * 3) * 0.035, y + rate * dt));
  } else {
    swim = false;
    vy -= 18 * dt;
    y += vy * dt;
    if (y <= g) {
      y = g;
      vy = 0;
    }
  }
}
function wildlife(c, dt) {
  for (let o of c.actors) {
    if (o.gone || harvested.has(o.id)) {
      o.gone = true;
      o.body.visible = false;
      continue;
    }
    o.body.visible = true;
    if (o.name === "Reef fish") {
      let angle = t * 0.61 + o.phase;
      o.x = o.ox + 3 * sin(angle);
      o.z = o.oz + 3 * cos(angle);
      o.y = ground(o.x, o.z);
      o.body.visible = o.y < -1;
      o.body.position.set(o.x, o.y * 0.46, o.z);
      o.body.rotation.y = angle + PI / 2;
      continue;
    }
    let bird = o.name === "Gull",
      fly = o.name === "Butterfly",
      p = t * (bird ? 0.45 : fly ? 1.3 : 0.21) + o.phase,
      r = bird ? 10 : fly ? 1.4 : 2;
    let u = o.ox + r * sin(p),
      v = o.oz + r * cos(p),
      g = ground(u, v);
    if (g > 0.1 || bird || fly || !o.placed) {
      if (g <= 0.1 && !bird && !fly) {
        u = o.ox;
        v = o.oz;
        g = ground(u, v);
      }
      o.placed = true;
      o.x = u;
      o.z = v;
      o.y = g;
      o.body.position.set(
        u,
        bird
          ? max(g, 0) + 9 + sin(p)
          : fly
            ? max(g, 0) + 1 + sin(t * 3) * 0.3
            : g + 0.03 * abs(sin(t * 5)),
        v,
      );
      o.body.rotation.y = PI / 2 + p;
      if (fly || bird) o.body.rotation.z = sin(t * (fly ? 18 : 4)) * 0.14;
    }
  }
}
function frame(now) {
  let dt = min(0.05, (now - last) / 1000);
  last = now;
  t += dt;
  time.value = t;
  stream(!chunks.size);
  let local = [];
  for (let c of chunks.values()) {
    let d = hypot(c.a * 32 + 16 - x, c.b * 32 + 16 - z);
    c.land.geometry.setDrawRange(
      0,
      d > [50, 68, 95][qualityIndex] ? c.detailStart : Infinity,
    );
    c.land.visible = d < [131, 174, 214][qualityIndex] && (y > -1.66 || d < 63);
    if (d < 36) local.push(c);
    if (d < [58, 78, 100][qualityIndex]) wildlife(c, dt);
    else for (let o of c.actors) o.body.visible = false;
  }
  if (active) move(dt, local);
  for (let p of plants) p.m.scale.setScalar(min(1, 0.05 + (t - p.born) * 0.18));
  animateItems(dt);
  cameraView(local);
  sky.position.copy(cam.position);
  sea.position.set(x, 0, z);
  if (active) {
    near = null;
    let best = Infinity;
    for (let c of local)
      for (let o of [...c.objects, ...c.actors]) {
        if (o.gone || (o.body && !o.body.visible)) continue;
        let dx = o.x - x,
          dz = o.z - z,
          d = hypot(dx, dz),
          dot = -(dx * sin(yaw) + dz * cos(yaw)) / (d || 1);
        let score =
          (o.h ? -1.35 : 0) +
          d * (1.3 - dot) +
          (o.h || o.body || o.r > 2 ? 0 : 1);
        if (
          abs(o.body ? o.body.position.y - y : o.y - y) < 4 &&
          d < (o.body ? 7 : o.r > 2 ? 4 : 3) &&
          dot > 0.28 &&
          score < best
        ) {
          best = score;
          near = o;
        }
      }
    let dropped = nearbyDrop();
    hint.textContent = climb
      ? "W S Climb · A D Circle · Space Leap · G Glide"
      : glide
        ? "G Fold wings · Shift Accelerate"
        : dropped
          ? "E Recover " + tools[dropped.k]
          : swim
            ? "C Dive · Space Rise" + (near ? " · E " + near.name : "")
            : near
              ? "E " + (near.h ? "Climb " : "") + near.name
              : "";
    if (t > until) msg.textContent = "";
    north.textContent =
      ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][
        ((Math.round((-yaw * 4) / PI) % 8) + 8) % 8
      ] +
      "　 ◇　 " +
      (swim
        ? "The Glass Sea"
        : y > 19
          ? "Frostspires"
          : y < 1
            ? "Golden Strand"
            : noise(x + 341, z, 60) > 0.67
              ? "Amberwood"
              : "Verdant Reach") +
      "　 ·　 " +
      Math.round(x) +
      " / " +
      Math.round(-z);
    let state = [tool, ...owned, found.size].join();
    if (belt.dataset.state !== state) {
      belt.dataset.state = state;
      belt.innerHTML =
        tools
          .map(
            (label, i) =>
              '<span class="' +
              (i === tool ? "chosen" : "") +
              '">' +
              (i + 1) +
              " " +
              (owned[i] ? label : "—") +
              "</span>",
          )
          .join("") +
        "<span>J " +
        found.size +
        "/12</span><span>V View</span><span>G Glide</span>";
    }
  }
  updateLight();
  renderer.render(scene, cam);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
