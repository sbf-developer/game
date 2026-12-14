// One bounded instance buffer for small meadow life and airborne litter.
const fieldLife = (() => {
  const pool = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshLambertMaterial(),
    720,
  );
  pool.frustumCulled = false;
  pool.count = 0;
  scene.add(pool);
  const part = new T.Object3D(),
    pigment = new T.Color();
  function draw(u, h, v, w, r, d, color, angle = 0, tilt = 0) {
    if (pool.count >= 720) return;
    part.position.set(u, h, v);
    part.rotation.set(0, angle, tilt, "YXZ");
    part.scale.set(w, r, d);
    part.updateMatrix();
    pool.setMatrixAt(pool.count, part.matrix);
    pool.setColorAt(pool.count++, pigment.set(color));
  }
  function insect(u, h, v, j) {
    const a = t + u * 0.31 + v * 0.17,
      spider = j % 4 === 0,
      dragon = j % 4 === 1;
    if (spider) {
      u += 0.38 * sin(a * 1.6);
      v += 0.23 * cos(a);
      h = ground(u, v) + 0.044;
      draw(u, h, v, 0.044, 0.036, 0.059, 0x522f22);
      for (const side of [-1, 1])
        for (let k = 0; k < 4; k++) {
          const lift = 0.014 * sin(13 * a + k * PI + side * 1.57);
          draw(
            u + side * 0.062,
            h - 0.013 + lift,
            v + (k - 1.5) * 0.043,
            0.061,
            0.006,
            0.006,
            0x38201c,
            side * (1.5 - k) * 0.41,
            -side * 0.34,
          );
        }
      return;
    }
    const phase = a * 1.3 + 0.67 * sin(a * 1.7);
    u += 0.66 * sin(phase);
    v += 0.39 * sin(phase * 2);
    h += 0.84 + 0.18 * sin(a * 3.1) + 0.08 * sin(a * 7);
    const angle = Math.atan2(0.66 * cos(phase), 0.78 * cos(phase * 2)),
      size = dragon ? 1 : 0.42;
    draw(
      u,
      h,
      v,
      0.023 * size,
      0.023 * size,
      dragon ? 0.142 : 0.022,
      dragon ? 0x147e87 : 0x231e21,
      angle,
    );
    for (const side of [-1, 1]) {
      const flap = 0.62 * sin(a * 43);
      for (let k = 0; k < (dragon ? 2 : 1); k++) {
        const span = side * size * 0.087 * cos(flap),
          along = (k - 0.25) * 0.056;
        draw(
          u + cos(angle) * span + sin(angle) * along,
          h + 0.087 * size * sin(flap),
          v - sin(angle) * span + cos(angle) * along,
          0.092 * size,
          0.004,
          0.021 * size,
          dragon ? 0x9edee3 : 0xa9bbc0,
          angle,
          side * flap,
        );
      }
    }
  }
  return function (local) {
    pool.count = 0;
    pool.visible = qualityIndex > 0 && !shelter && y < 45;
    if (!pool.visible) return;
    const season = day % 4,
      wind = windPower.value;
    let bugs = 0,
      flowers = 0;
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
        if (seed < 0.19 && bugs < 8 && hours > 6 && hours < 20) {
          insect(u, h, v, floor(seed * 100));
          bugs++;
        }
        if (seed < 0.78 || flowers >= 30) continue;
        flowers++;
        const lean = 0.14 * wind * sin(t * 2 - u * 0.3 - v * 0.15),
          tip = u + 0.36 * sin(lean);
        draw(
          (u + tip) * 0.5,
          h + 0.18,
          v,
          0.012,
          0.2,
          0.012,
          0x618435,
          0,
          -lean,
        );
        const age = (hours / 24 + seed * 3 + season * 0.34) % 1;
        if (age < 0.47) {
          draw(tip, h + 0.36, v, 0.072, 0.036, 0.072, 0xffbc0a);
          draw(tip, h + 0.386, v, 0.041, 0.018, 0.041, 0xffe652);
        } else {
          for (let j = 0; j < 12; j++) {
            const a = j * 2.4,
              b = Math.acos(1 - (j + 0.5) / 6);
            const f = max(0, (age - 0.66 - j * 0.017) * 65);
            if (f > 4) continue;
            draw(
              tip + 0.065 * cos(a) * sin(b) + wind * f,
              h + 0.36 + 0.065 * cos(b) + f * (0.36 + 0.19 * sin(a + t)),
              v + 0.065 * sin(a) * sin(b) + wind * f * 0.42,
              0.023,
              0.019,
              0.022,
              0xfffae7,
            );
          }
        }
      }
    }
    pool.instanceMatrix.needsUpdate = true;
    if (pool.instanceColor) pool.instanceColor.needsUpdate = true;
  };
})();
