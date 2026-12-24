// One bounded instance buffer for small meadow life and airborne litter.
const fieldLife = (() => {
  const pool = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshLambertMaterial(),
    1100,
  );
  pool.frustumCulled = false;
  pool.count = 0;
  scene.add(pool);
  const part = new T.Object3D(),
    pigment = new T.Color();
  function draw(u, h, v, w, r, d, color, angle = 0, tilt = 0) {
    if (pool.count >= 1100) return;
    part.position.set(u, h, v);
    part.rotation.set(0, angle, tilt, "YXZ");
    part.scale.set(w, r, d);
    part.updateMatrix();
    pool.setMatrixAt(pool.count, part.matrix);
    pool.setColorAt(pool.count++, pigment.set(color));
  }
  // Stable world seeds keep insects in the same patch when tiles stream.
  function insect(u, h, v, j, fade) {
    const a = t + u * 0.31 + v * 0.17,
      spider = j % 4 === 0,
      dragon = j % 4 === 1;
    if (spider) {
      // Alternating feet, with pauses between short scurries.
      const clock = a * 0.54,
        leg = floor(clock),
        step = smooth(min(1, (clock - leg) * 1.76));
      const point = (k) => [0.53 * sin(k * 2.35 + j), 0.58 * cos(k * 1.48 - j)];
      const [ax, az] = point(leg),
        [bx, bz] = point(leg + 1);
      const angle = Math.atan2(bx - ax, bz - az),
        C = cos(angle),
        S = sin(angle);
      u += mix(ax, bx, step);
      v += mix(az, bz, step);
      h = ground(u, v) + 0.035;
      const body = (x, y, z, w, r, d, col) =>
        draw(
          u + x * C + z * S,
          h + y,
          v + z * C - x * S,
          w * fade,
          r * fade,
          d * fade,
          col,
          angle,
        );
      body(0, 0.006, -0.032, 0.032, 0.029, 0.045, 0x38241e);
      body(0, 0.031, -0.032, 0.01, 0.004, 0.025, 0xd39855);
      body(0, 0, 0.026, 0.024, 0.021, 0.027, 0x22181a);
      function segment(x1, y1, z1, x2, y2, z2) {
        const dx = x2 - x1,
          dz = z2 - z1,
          dy = y2 - y1;
        draw(
          u + (x1 + x2) * C * 0.5 + (z1 + z2) * S * 0.5,
          h + (y1 + y2) * 0.5,
          v + (z1 + z2) * C * 0.5 - (x1 + x2) * S * 0.5,
          hypot(dx, dz, dy) * 0.56 * fade,
          0.005 * fade,
          0.005 * fade,
          0x302320,
          angle - Math.atan2(dz, dx),
          Math.atan2(dy, hypot(dx, dz)),
        );
      }
      for (const side of [-1, 1]) {
        body(0.011 * side, 0.011, 0.047, 0.005, 0.006, 0.005, 0xbfa585);
        for (let k = 0; k < 4; k++) {
          const gait =
            sin(step * tau * 2 + k * PI + (side * PI) / 2) * sin(PI * step);
          const z = (k - 1.5) * 0.069 + 0.016 * gait,
            x = side * (k === 0 || k === 3 ? 0.071 : 0.114);
          segment(side * 0.013, 0, 0.012, x * 0.63, 0.037, z * 0.56);
          segment(
            x * 0.63,
            0.037,
            z * 0.56,
            x,
            -0.034 + 0.026 * max(0, gait),
            z,
          );
        }
      }
      return;
    }
    const phase = a * 1.3 + 0.67 * sin(a * 1.7);
    u += 0.66 * sin(phase);
    v += 0.39 * sin(phase * 2);
    h += 0.84 + 0.18 * sin(a * 3.1) + 0.08 * sin(a * 7);
    const angle = Math.atan2(0.66 * cos(phase), 0.78 * cos(phase * 2)),
      size = (dragon ? 1 : 0.42) * fade;
    const body = (x, y, z, w, r, d, col, tilt = 0) =>
      draw(
        u + size * (cos(angle) * x + sin(angle) * z),
        h + y * size,
        v + size * (cos(angle) * z - sin(angle) * x),
        w * size,
        r * size,
        d * size,
        col,
        angle,
        tilt,
      );
    body(0, 0, 0, 0.027, 0.025, 0.048, dragon ? 0x147e87 : 0x231e21);
    if (dragon)
      for (let k = 0; k < 7; k++)
        body(
          0,
          0,
          -0.05 - k * 0.022,
          0.014 - k * 0.001,
          0.013 - k * 0.001,
          0.016,
          k % 2 ? 0x29b7be : 0x124755,
        );
    for (const side of [-1, 1]) {
      body(
        side * 0.017,
        0.004,
        0.042,
        0.016,
        0.018,
        0.018,
        dragon ? 0x218fa2 : 0xaa462d,
      );
      for (let k = 0; k < (dragon ? 2 : 1); k++) {
        const flap = 0.56 * sin(a * 36 + k * 0.67),
          span = side * 0.095 * cos(flap),
          along = (k - 0.5) * 0.058;
        body(
          span,
          0.095 * sin(flap),
          along,
          0.099,
          0.003,
          0.021,
          dragon ? 0xadd7db : 0xa9bbc0,
          side * flap,
        );
        body(
          span * 1.77,
          0.168 * sin(flap),
          along,
          0.012,
          0.004,
          0.009,
          0x365364,
          side * flap,
        );
      }
    }
  }
  const heads = {};
  function head(name, build) {
    if (heads[name]) return heads[name];
    const p = [], c = [], quad = (a, b, d, e, x1, x2) => { p.push(...a, ...b, ...d, ...a, ...d, ...e); for (const k of [x1, x1, x2, x1, x2, x2]) { pigment.set(k); c.push(pigment.r, pigment.g, pigment.b); } };
    build(quad);
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("color", new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
    const m = new T.InstancedMesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 30); m.frustumCulled = false; m.count = 0; m.raycast = () => {}; scene.add(m); return heads[name] = m;
  }
  const bloom = () => head("bloom", quad => {
    for (let r = 0; r < 4; r++) for (let i = 0; i < 20; i++) { const a = i / 20 * tau + r * 0.16, L = 0.046 - r * 0.009, up = 0.15 + r * 0.32, w = 0.0042, C = cos(a), S = sin(a), at = (f, side) => [C * L * f * cos(up) - S * side * w, 0.004 + L * f * sin(up), S * L * f * cos(up) + C * side * w]; quad(at(0.1, -1), at(0.1, 1), at(1, 1.1), at(1, -1.1), 0xd98a08, 0xffd22e); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * tau, C = cos(a), S = sin(a), at = (f, side) => [C * 0.017 * f - S * side * 0.004, -0.014 + 0.02 * f, S * 0.017 * f + C * side * 0.004]; quad(at(0.3, -1), at(0.3, 1), at(1, 0.4), at(1, -0.4), 0x4d7a34, 0x6f9a48); }
  });
  const clock = () => head("clock", quad => {
    for (let i = 0; i < 70; i++) { const b = Math.acos(1 - 2 * (i + 0.5) / 70), a = i * 2.39996, d = new Vec(sin(b) * cos(a), cos(b), sin(b) * sin(a)), s = new Vec(-sin(a), 0, cos(a)), u = d.clone().cross(s), at = (f, q, w) => d.clone().multiplyScalar(f).addScaledVector(q, w).toArray(); quad(at(0.006, s, -0.0004), at(0.006, s, 0.0004), at(0.038, s, 0.0004), at(0.038, s, -0.0004), 0x8a7a5a, 0xe8e4d8);
      for (let k = 0; k < 5; k++) { const q = s.clone().multiplyScalar(cos(k * 1.257)).addScaledVector(u, sin(k * 1.257)), n = s.clone().multiplyScalar(-sin(k * 1.257)).addScaledVector(u, cos(k * 1.257)), tipp = d.clone().multiplyScalar(0.043).addScaledVector(q, 0.0085), base = d.clone().multiplyScalar(0.037); quad(base.clone().addScaledVector(n, -0.0004).toArray(), base.clone().addScaledVector(n, 0.0004).toArray(), tipp.clone().addScaledVector(n, 0.0004).toArray(), tipp.clone().addScaledVector(n, -0.0004).toArray(), 0xf4f2ea, 0xffffff); } }
  });
  return function (local) {
    pool.count = 0;
    for (const k in heads) heads[k].count = 0;
    pool.visible = qualityIndex > 0 && !shelter && y < 45;
    if (!pool.visible) return;
    const season = day % 4,
      wind = windPower.value;
    let flowers = 0;
    for (const c of local) {
      for (const o of c.objects) {
        if (
          !o.h ||
          o.gone ||
          !["Green ash", "Amber maple"].includes(o.name) ||
          hypot(x - o.x, z - o.z) > 20
        )
          continue;
        const blossom = o.cherry && season === 0;
        if (
          !blossom &&
          season !== 2 &&
          (season === 3 || (wind < 1.22 && !(o.shakenUntil > t)))
        )
          continue;
        for (let j = 0; j < (season === 2 || blossom ? 10 : 2); j++) {
          const a = j * 2.4 + o.x,
            f = (t * 0.19 + hash(j + floor(o.x), floor(o.z))) % 1;
          const u =
            o.x + sin(a) * o.h * 0.24 + f * wind * 2 + 0.32 * sin(t * 3 + a);
          const v =
            o.z + cos(a) * o.h * 0.24 + f * wind + 0.25 * cos(t * 2 + a);
          const r = (blossom ? 0.043 : 0.079) * min(1, 6 * f, 6 - 6 * f);
          draw(
            u,
            o.y + o.h * 0.73 * (1 - f),
            v,
            r,
            0.008,
            r * 0.57,
            blossom
              ? 0xffbecf
              : season === 2
                ? j % 2
                  ? 0xc5531f
                  : 0xf9ac32
                : 0x659435,
            a + t,
            t * 3 + a,
          );
        }
      }
      if (!c.meadow || season === 3) continue;
      for (let i = 0; i < c.meadow.length; i += 3) {
        const u = c.meadow[i],
          h = c.meadow[i + 1],
          v = c.meadow[i + 2];
        if (
          h < 0.35 ||
          h > 15 ||
          hypot(u - x, v - z) > 10 ||
          province(u, v) > 1
        )
          continue;
        const seed = hash(floor(u * 9), floor(v * 9));
        const fade = min(
          1,
          (10 - hypot(u - x, v - z)) / 3,
          (hours - 6) * 2,
          (20 - hours) * 2,
        );
        if (seed < 0.055 && fade > 0) insect(u, h, v, floor(seed * 1000), fade);
        if (seed < 0.78 || flowers >= 30) continue;
        flowers++;
        const lean = 0.14 * wind * sin(t * 2 - u * 0.3 - v * 0.15),
          tip = u + 0.36 * sin(lean);
        draw(
          (u + tip) * 0.5,
          h + 0.18,
          v,
          0.0045,
          0.19,
          0.0045,
          0x618435,
          0,
          -lean,
        );
        const age = (hours / 24 + seed * 3 + season * 0.34) % 1;
        const kind = age < 0.47 ? bloom() : clock();
        if (kind.count < 30) {
          const loose = age < 0.47 ? 1 : max(0.45, 1 - max(0, age - 0.7) * 1.8);
          part.position.set(tip, h + 0.375, v);
          part.rotation.set(0.25 * sin(seed * 90), seed * 60, -lean, "YXZ");
          part.scale.setScalar(loose);
          part.updateMatrix();
          kind.setMatrixAt(kind.count++, part.matrix);
          kind.instanceMatrix.needsUpdate = true;
        }
        // Ripe seeds leave on the wind one at a time.
        if (age > 0.66)
          for (let j = 0; j < 5; j++) {
            const f = ((age - 0.66) * 40 + j * 0.8) % 4;
            draw(tip + wind * f, h + 0.38 + f * (0.3 + 0.15 * sin(j + t)), v + wind * f * 0.42, 0.007, 0.004, 0.007, 0xfffaf0);
          }
      }
    }
    pool.instanceMatrix.needsUpdate = true;
    if (pool.instanceColor) pool.instanceColor.needsUpdate = true;
  };
})();
