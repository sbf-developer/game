// Repeated catchments have a glacial bowl, a stream and a rocky headwall.
function basin(u, v) {
  let a = u + 64 - Math.round((u + 64) / 384) * 384,
    b = v - 64 - Math.round((v - 64) / 384) * 384;
  return [a, b];
}
function sculpt(u, v, h) {
  // Fold high ridges without disturbing coastlines or village foundations.
  if (h > 21) {
    const ridge = 1 - abs(2 * noise(u + v * 0.32, v * 0.61, 8) - 1);
    const scree = noise(u + 83, v, 3.8);
    h += smooth(min(1, (h - 21) / 16)) * (7.2 * ridge + 2.7 * scree - 3.1);
  }
  // Blend remote dunes and long ocean shelves outside the starting coast.
  const remote = smooth(min(1, max(0, (hypot(u, v) - 150) / 130)));
  if (remote && province(u, v) === 3 && h > 1)
    h +=
      remote *
      min(1, (h - 1) * 0.25) *
      1.56 *
      sin(0.33 * u + 0.13 * v + noise(u, v, 22) * 3);
  if (remote)
    h -=
      remote *
      13 *
      smooth(min(1, max(0, (noise(u + 951, v, 245) - 0.56) * 3.2)));
  if (h < -4) h -= min(82, (-h - 4) ** 2 * 0.81);
  let [a, b] = basin(u, v);
  if (remote) h = mix(h, highlands(u, v, h, a, b), remote);
  if (abs(a) > 39 || b > 42 || b < -148) return h;
  let d = hypot(a * 0.88, b),
    channel = abs(a - 6 * sin((b + 12) * 0.11) - 2 * sin((b + 12) * 0.31));
  if (d < 32) {
    let lake = max(-9.8, min(2.6, (d - 18) * 0.61));
    h = mix(lake, h, smooth(max(0, (d - 23) / 9)));
  }
  if (b < -9 && channel < 11) {
    let weight = smooth(
      min(1, (-9 - b) / 9, (148 + b) / 25, (11 - channel) / 6),
    );
    h = mix(h, min(h, -3.1 + 0.112 * channel ** 2), weight);
  }
  if (b > 14 && abs(a) < 22) {
    let ridge = smooth(min(1, (b - 14) / 6, (42 - b) / 14, (22 - abs(a)) / 11));
    h = mix(h, 12 + noise(u, v, 6) * 4, ridge);
  }
  if (abs(a - 7) < 5 && abs(b - 16) < 5)
    h = mix(
      h,
      0.87,
      smooth(min(1, (5 - abs(a - 7)) / 2, (5 - abs(b - 16)) / 2)),
    );
  if (abs(a) < 3.8 && b >= 10 && b <= 18)
    h = mix(h, b <= 14 ? -1.28 : (b - 14) * 3.1, min(1, (3.8 - abs(a)) * 0.8));
  return h;
}
function waterName() {
  let [u, v] = basin(x, z);
  if (hypot(x, z) > 280 && hypot((u - 57) * 0.88, v + 8) < 18)
    return "Reed Lake";
  return hypot(0.88 * u, v) < 23
    ? "Mirror Lake"
    : v < 0 && v > -148 && abs(u - 6 * sin((v + 12) * 0.11)) < 9
      ? "Willow River"
      : "Glass Ocean";
}
function marine(name) {
  if (name === "Sea turtle") {
    round(0, 0, 0, 0.49, 0.221, 0.64, 0x457269, 10);
    round(0, 0.098, 0, 0.44, 0.227, 0.585, 0x79733a, 10);
    round(0, 0.062, 0.65, 0.165, 0.141, 0.201, 0x6a9463);
    for (let s of [-1, 1]) {
      round(s * 0.116, 0.11, 0.765, 0.029, 0.026, 0.027, 0x122933);
      for (let k of [-1, 1])
        round(
          0.5 * s,
          -0.056,
          k * 0.321,
          k > 0 ? 0.317 : 0.182,
          0.064,
          0.148,
          0x659165,
        );
    }
  } else if (name === "Manta ray") {
    round(0, 0, 0, 0.447, 0.151, 0.65, 0x21526b);
    for (let s of [-1, 1]) {
      tri(
        [0, 0.081, 0.66],
        [s * 1.52, 0.052, -0.15],
        [0, 0.115, -0.71],
        0x27758a,
      );
      tri(
        [0, 0.076, 0.57],
        [s * 1.49, 0.051, -0.15],
        [0, -0.074, 0.12],
        0x98c9bc,
      );
      round(s * 0.219, 0.091, 0.47, 0.046, 0.039, 0.043, 0x132d40);
    }
    tri([-0.076, 0, -0.32], [0.076, 0, -0.32], [0, 0.026, -2.09], 0x1d3b52);
  } else {
    for (let i = 0; i < 8; i++) {
      let u = sin(i * 4.2) * 0.86,
        v = cos(i * 2.7),
        w = sin(i * 2.31) * 0.4;
      round(u, w, v, 0.046, 0.105, 0.17, i % 2 ? 0xf9a654 : 0x5ed1c7, 6);
      tri(
        [u, w, v - 0.076],
        [u, w + 0.082, v - 0.25],
        [u, w - 0.082, v - 0.25],
        0xffc662,
      );
    }
  }
}
const oceanLife = ["Sea turtle", "Manta ray", "Sunfin shoal", "Moon jelly"];
function reef(u, w, v, i) {
  for (let j = 0; j < 5; j++) {
    let a = j * 2.4,
      h = 0.2 + hash(i, j) * 0.63;
    ring(
      u,
      w - 0.09,
      v,
      0.064,
      h,
      0.031,
      i % 2 ? 0xe46769 : 0xe9a14b,
      5,
      1,
      0.24 * sin(a),
      0.24 * cos(a),
    );
    oval(
      u + 0.24 * sin(a),
      w + h - 0.09,
      v + 0.24 * cos(a),
      0.089,
      0.125,
      0.089,
      0xffbd8a,
      5,
    );
  }
}
const foam = new T.Group();
scene.add(foam);
for (let i = 0; i < 13; i++) {
  let m = new T.Mesh(
    new T.PlaneGeometry(0.47, 1),
    new T.ShaderMaterial({
      uniforms: { t: time, seed: { value: i } },
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      vertexShader:
        "varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "uniform float seed,t;varying vec2 q;void main(){float v=sin(q.x*4.+seed+sin(q.y*13.+t*3.))+sin(q.y*32.+t*10.+seed*2.);gl_FragColor=vec4(mix(vec3(.26,.72,.82),vec3(.96,1.,1.),.58+.18*v),.73+.11*v);}",
    }),
  );
  m.position.x = (i - 6) * 0.375;
  m.position.z = hash(i, 8) * 0.46;
  m.rotation.x = 0.305;
  foam.add(m);
}
const spray = new T.Mesh(
  new T.IcosahedronGeometry(0.38, 0),
  new T.MeshBasicMaterial({
    color: 0xe6ffff,
    transparent: true,
    opacity: 0.68,
  }),
);
for (let i = 0; i < 28; i++) foam.add(spray.clone());
// Camera-relative suspended sediment, with world-space phases to avoid
// attaching the particles to the camera. One underwater draw call.
const plankton = (() => {
  const g = new T.BufferGeometry(),
    p = new Float32Array(360 * 3);
  for (let i = 0; i < p.length; i++) p[i] = hash(i, 411) * 18;
  g.setAttribute("position", new T.BufferAttribute(p, 3));
  const m = new T.ShaderMaterial({
    uniforms: { clock: time, day: { value: 1 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `uniform float clock,day;varying float alpha;
    void main(){
      vec3 flow=vec3(.32*clock+.35*sin(position.z+clock),.08*clock,.14*clock);
      vec3 delta=mod(position+flow-cameraPosition+9.,18.)-9.;
      vec4 eye=viewMatrix*vec4(cameraPosition+delta,1.);
      gl_Position=projectionMatrix*eye;
      gl_PointSize=clamp(7./max(.1,-eye.z),1.,4.);
      alpha=(.11+.32*day)*smoothstep(.45,1.6,-eye.z)*(1.-smoothstep(5.,9.,length(delta)));
      alpha*=1.-smoothstep(-.4,.0,delta.y+cameraPosition.y);
    }`,
    fragmentShader: `varying float alpha;
    void main(){gl_FragColor=vec4(.69,.94,1.,alpha*(1.-smoothstep(.12,.5,length(gl_PointCoord-.5))));}`,
  });
  const points = new T.Points(g, m);
  points.frustumCulled = false;
  points.visible = false;
  scene.add(points);
  return points;
})();
function cascade() {
  let [a, b] = basin(x, z);
  foam.visible = abs(a) < 122 && abs(b) < 128;
  if (foam.visible) {
    foam.position.set(x - a, 0, z - b + 15.35);
    foam.children.forEach((m, i) => {
      if (i < 13) {
        m.scale.y = 12.4 + sin(t * 3 + i) * 0.27;
        m.position.y = 5.94 + sin(t * 4 + i) * 0.13;
      } else {
        let f = (t * 1.24 + hash(i, 3)) % 1;
        m.position.set(
          sin(i * 2.4) * 2.59,
          4 * f * (1 - f) * hash(i, 4),
          -1.42 - f * 1.84,
        );
        m.scale.setScalar(0.43 + sin(f * PI) * 0.83);
      }
    });
  }
  if (foam.visible) {
    const pulse = 1 + 0.09 * sin(t * 0.71) + 0.12 * rainAmount.value;
    foam.scale.x = pulse;
    for (let i = 0; i < 13; i++)
      foam.children[i].scale.x = 1 + 0.15 * sin(t * 1.8 + i);
  }
  plankton.visible = cam.position.y < 0;
  plankton.material.uniforms.day.value = sunLevel.value;
}
function grotto(u, w, v) {
  for (let side of [-1, 1])
    for (let n = 0; n < 6; n++) {
      let along = side * (3.74 + hash(n, side) * 0.96);
      boulder(
        u - 7 + along,
        n * 2.15,
        v + 0.38 + hash(side, n),
        1.85 + hash(4, n) * 0.72,
      );
    }
  for (let q = -2; q <= 2; q++) boulder(u - 7 + q * 2.37, 11.1, v + 2.56, 2.1);

  for (let i of [-1, 1]) {
    for (let j = 0; j < 3; j++)
      boulder(u + i * 2.49, w + j * 1.31 - 0.33, v + 0.33 * sin(j), 1.72);
    for (let j = 0; j < 4; j++)
      ring(
        u + i * (1.46 + j * 0.35),
        w,
        v - 1,
        0.28,
        1.3 + hash(j, i),
        0,
        0x57caba,
        5,
        1,
        i * 0.27,
        0,
      );
  }
  boulder(u, w + 4, v - 1, 2.44);
  box(u, w + 1, v + 0.22, 3.8, 4, 0.28, 0x111424);
  box(u, w - 1, v + 0.22, 3.8, 2.4, 0.28, 0x111424);
}
function crystalRoom() {
  box(0, -0.32, 0, 12, 0.32, 12, 0x494654);
  box(0, 5, 0, 12, 0.42, 12, 0x454451);
  for (let i = 0; i < 44; i++) {
    let a = (i * tau) / 44,
      u = 5.77 * cos(a),
      v = 5.77 * sin(a);
    for (let j = 0; j < 4; j++)
      boulder(u, j * 1.45, v, 1.26 + hash(i, j) * 0.47);
    ring(u * 0.69, 3.64 + hash(i, 6), v * 0.69, 0, 1.74, 0.64, 0x626071, 6);
    if (i % 3 === 0)
      ring(
        u * 0.74,
        0,
        v * 0.74,
        0.32,
        0.5 + hash(i, 1) * 2.35,
        0,
        0x37ced5,
        5,
        1,
        0.34 * cos(a),
        0.34 * sin(a),
      );
  }
  ring(0, 0, -2.51, 0.92, 0.75, 0.73, 0x3a4560, 9);
  ring(0, 0.75, -2.51, 0.73, 0.11, 0, 0xdeb05b, 9);
  if (!treasure.has(inside.id))
    round(0, 1.3, -2.51, 0.28, 0.46, 0.28, 0x49efff, 6);
}
const treasure = new Set();
function takeCrystal() {
  if (hypot(roomX, roomZ + 2.51) > 2) return say("Approach the glowing relic");
  if (treasure.has(inside.id)) return say("The pedestal is empty");
  treasure.add(inside.id);
  bag.Crystals = (bag.Crystals || 0) + 1;
  bag.Provisions += 2;
  rebuild();
  journal();
  say("Tide crystal · +2 provisions");
}
