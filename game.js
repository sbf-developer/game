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
const tools = ["Journal", "Spade", "Seed pouch"],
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
    [...found].join("<br>") +
    (found.size >= 12 ? "<br>✦ Atlas complete" : "");
}
function interact() {
  if (climb) {
    climb = null;
    vy = 3;
    return;
  }
  if (!near) return say("Move closer to a plant, animal or building");
  let o = near;
  found.add(o.name);
  journal();
  if (o.h) {
    let d = hypot(x - o.x, z - o.z) || 1;
    x = o.x + ((x - o.x) * 0.68) / d;
    z = o.z + ((z - o.z) * 0.68) / d;
    y = max(y, ground(x, z));
    climb = o;
    say("W / S　 Climb　　 Space　 Leap away");
  } else if (o.name === "Wayfarer")
    say("“Look for amber maples in the tiger woods.”");
  else if (o.name === "Hearth cottage")
    say("Warm firelight spills through the shutters.");
  else if (o.body) {
    o.phase += PI;
    say(o.name + "　 ·　 Observed");
  } else say(o.name + "　 ·　 Recorded");
}
function use() {
  if (!tool) return interact();
  if (swim || climb) return;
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
  if (!document.pointerLockElement && active) pause();
};
onblur = pause;
canvas.onmousedown = (e) => {
  if (document.pointerLockElement) use();
  else lock();
};
onmousemove = (e) => {
  if (active && (document.pointerLockElement || e.buttons)) {
    yaw -= e.movementX * 0.0023;
    pitch = max(-1.48, min(1.48, pitch - e.movementY * 0.0023));
  }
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
  if (/^Digit[123]$/.test(k)) tool = +k.slice(-1) - 1;
  if (k === "Space" && (climb || y <= ground(x, z) + 0.02 || swim)) {
    if (climb) {
      x -= sin(yaw);
      z -= cos(yaw);
    }
    climb = null;
    vy = 6.9;
  }
};
function move(dt, local) {
  let f = +!!keys.KeyW - !!keys.KeyS,
    s = +!!keys.KeyD - !!keys.KeyA;
  if (climb) {
    y = min(climb.y + climb.h * 1.17, y + dt * f * 3);
    vy = 0;
    if (y < ground(x, z)) climb = null;
    return;
  }
  let speed =
    ((swim ? 3.9 : keys.ShiftLeft ? 9 : 5) * dt) / max(1, hypot(f, s));
  let u = x + speed * (s * cos(yaw) - f * sin(yaw)),
    v = z - speed * (f * cos(yaw) + s * sin(yaw));
  for (let c of local)
    for (let o of c.objects) {
      if (!o.r || y > o.y + (o.h || (o.r > 2 ? 6 : 1))) continue;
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
  vy -= 18 * dt;
  y += vy * dt;
  swim = g < -1.03 && y <= -1.0;
  if (swim) {
    y = -1.05 + sin(t * 3) * 0.035;
    vy = 0;
  }
  if (y <= g) {
    y = g;
    vy = 0;
  }
}
function wildlife(c, dt) {
  for (let o of c.actors) {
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
      o.body.rotation.y = p + PI / 2;
      if (fly || bird) o.body.rotation.z = sin(t * (fly ? 18 : 4)) * 0.45;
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
    if (d < 35) local.push(c);
    if (d < 100) wildlife(c, dt);
    else for (let o of c.actors) o.body.visible = false;
    if (d < 100) for (let o of c.actors) o.body.visible = true;
  }
  if (active) move(dt, local);
  for (let p of plants) p.m.scale.setScalar(min(1, 0.05 + (t - p.born) * 0.18));
  cam.position.set(x, y + 1.66, z);
  cam.rotation.set(pitch, yaw, 0, "YXZ");
  sky.position.copy(cam.position);
  clouds.position.copy(cam.position);
  sea.position.set(x, 0, z);
  if (active) {
    near = null;
    let best = Infinity;
    for (let c of local)
      for (let o of [...c.objects, ...c.actors]) {
        let dx = o.x - x,
          dz = o.z - z,
          d = hypot(dx, dz),
          dot = -(dx * sin(yaw) + dz * cos(yaw)) / (d || 1);
        let score = d * (1.3 - dot) + (o.h || o.body || o.r > 2 ? 0 : 1);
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
    hint.textContent = climb
      ? "W / S　 Climb　　 Space　 Leap"
      : near
        ? "E　 " + (near.h ? "Climb " : "") + near.name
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
    belt.textContent =
      tools
        .map((s, i) => (tool === i ? "✦ " : "") + (i + 1) + " " + s)
        .join("　　 ") +
      "　　 F　 Use　　 J　 " +
      found.size +
      "/12";
  }
  updateLight();
  renderer.render(scene, cam);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
