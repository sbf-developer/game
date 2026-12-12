// Mipmapped noise shared by the sky, water and landscape.
const grain = new T.DataTexture(
  Uint8Array.from({ length: 65536 }, (_, i) => hash(i, 29) * 256),
  256,
  256,
  T.RedFormat,
);
grain.wrapS = grain.wrapT = T.RepeatWrapping;
grain.generateMipmaps = true;
grain.magFilter = T.LinearFilter;
grain.minFilter = T.LinearMipMapLinearFilter;
grain.needsUpdate = true;
const field = `uniform sampler2D grain;
float n(vec2 q){return texture2D(grain,q/256.).r;}
float fb(vec2 q){return n(q)*.52+n(q*2.08)*.26+n(q*4.25)*.14+n(q*8.15)*.08;}`;
sky.material.uniforms = { grain: { value: grain }, t: time };
sky.material.fragmentShader =
  field +
  "uniform float t;" +
  sky.material.fragmentShader.replace(
    "gl_FragColor",
    `
 vec2 q=d.xz/max(.01,d.y+.06)*2.1+vec2(.014*t,0.);
 float cloud=fb(q);
 c=mix(c,mix(vec3(.77,.82,.87),vec3(1.,.972,.90),smoothstep(.42,.74,cloud)),smoothstep(.48,.69,cloud)*smoothstep(.005,.15,d.y)*smoothstep(.04,.16,r));
 gl_FragColor`,
  );
sea.material.uniforms.grain = { value: grain };
sea.material.fragmentShader =
  field +
  `uniform float t;varying vec3 p;
void main(){
 vec3 d=normalize(p-cameraPosition);
 vec2 q=p.xz*vec2(1.2,4.7);
 float wave=fb(q+vec2(.4*t,t))+.38*fb(q.yx*.5-vec2(t,.15*t));
 float glint=pow(max(0.,dot(normalize(d.xz),normalize(vec2(.48,-1.)))),28.);
 vec3 c=mix(vec3(.06,.38,.48),vec3(.18,.76,.71),smoothstep(.0,.86,-d.y+wave*.42));
 c=mix(c,vec3(.74,.87,.91),.54*pow(1.-abs(d.y),4.));
 c+=vec3(1.,.84,.56)*(.16+glint)*smoothstep(.85-glint*.14,1.1,wave);
 if(cameraPosition.y<0.)c=mix(vec3(.02,.23,.33),vec3(.49,.95,.89),smoothstep(.24,1.22,wave*d.y+.26*d.y));
 gl_FragColor=vec4(mix(c,cameraPosition.y<0.?vec3(.025,.25,.32):vec3(1.,.9,.78),smoothstep(25.,cameraPosition.y<0.?46.:195.,distance(p,cameraPosition))),1.);
}`;
const treeFade = { value: new T.Vector2(1e8, 1e8) };
const landscape = mat.clone();
landscape.onBeforeCompile = (s) => {
  s.uniforms.grain = { value: grain };
  s.uniforms.clock = time;
  s.uniforms.trunk = treeFade;
  s.uniforms.season = seasonTint;
  s.vertexShader =
    "varying vec3 loc;\n" +
    s.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nloc=position;",
    );
  s.fragmentShader =
    field +
    "uniform float season;uniform float clock; uniform vec2 trunk; varying vec3 loc;\n" +
    s.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
 if(distance(loc.xz,trunk)<4. && distance(cameraPosition,loc)<2.7 && distance(loc.xz,trunk)>.38)discard;
 vec2 q=loc.xz+loc.y*vec2(.62,.95);
 float pat=fb(q*2.);
 if(diffuseColor.g>diffuseColor.b*1.6&&diffuseColor.g>diffuseColor.r*.9&&loc.y>1.){
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.59,.22,.038),smoothstep(.2,.8,season)*.76);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.9,1.),smoothstep(.81,1.,season)*smoothstep(.19,.62,pat));
 }
 diffuseColor.rgb*=.64+.52*pat+.27*n(q*47.);
 if(diffuseColor.r>.68&&diffuseColor.g>.46&&diffuseColor.b<.28&&loc.y>1.){
   totalEmissiveRadiance+=vec3(.49,.19,.035);
 }
 if(loc.y<0.) {
 float light=sin(loc.x*4.+pat*7.+clock)+sin(loc.z*5.+pat*8.-clock*.7);
 diffuseColor.rgb*=vec3(.46,.93,1.)*(1.+.62*smoothstep(1.1,1.98,light));
 }`,
    );
};
// Round volumes with tapered ends, suitable for bodies, leaf clusters and stone.
function round(x, y, z, r, h, d, c, n = 8) {
  let a = r * 0.73;
  ring(x, y - h, z, 0, h * 0.36, a, c, n, d / r);
  ring(x, y - h * 0.64, z, a, h * 0.69, r, c, n, d / r);
  ring(x, y + 0.05 * h, z, r, h * 0.68, a, c, n, d / r);
  ring(x, y + 0.73 * h, z, a, 0.27 * h, 0, c, n, d / r);
}
function boulder(x, y, z, r) {
  let c = [0x747578, 0x897d74, 0x616673][floor(hash(floor(x), floor(z)) * 3)];
  ring(x, y - r * 0.58, z, r * 0.72, r * 0.78, r, c, 7, 0.8, 0.12 * r);
  ring(
    x + 0.12 * r,
    y + 0.2 * r,
    z,
    r,
    0.46 * r,
    r * 0.6,
    c + 0x101010,
    7,
    0.8,
    -0.25 * r,
  );
  ring(
    x - 0.13 * r,
    y + 0.66 * r,
    z,
    r * 0.6,
    0.09 * r,
    0,
    y < 12 ? 0x828550 : c + 0x191919,
    7,
    0.8,
    -0.24 * r,
  );
}
function pine(x, y, z, h, c) {
  ring(x, y - 0.5, z, 0.29, h, 0.06, 0x604238);
  for (let j = 0; j < 7; j++) {
    let r = h * (0.228 - j * 0.023);
    for (let i = 0; i < 10; i++) {
      let a = (i * tau) / 10 + j * 2.4,
        b = a + tau / 10,
        w = y + h * (0.2 + j * 0.106);
      let tip = [
          x + cos((a + b) / 2) * r * 1.16,
          w - h * 0.052,
          z + sin((a + b) / 2) * r * 1.16,
        ],
        peak = [x, w + h * 0.237, z];
      let color = c + j * 0x050804 + (i % 3) * 0x040502;
      tri([x + r * cos(a), w, z + r * sin(a)], peak, tip, color);
      tri(tip, peak, [x + r * cos(b), w, z + r * sin(b)], color);
    }
  }
}
function maple(x, y, z, h, c) {
  ring(x, y - 0.5, z, 0.32, h * 0.82, 0.095, 0x57382b);
  for (let i = 0; i < 10; i++) {
    let a = i * 2.4 + h,
      r = h * (0.255 - 0.014 * i),
      u = sin(a) * r,
      v = cos(a) * r,
      w = h * (0.55 + i * 0.047);
    ring(x, y + h * 0.32, z, 0.125, w - h * 0.32, 0.042, 0x62402c, 5, 1, u, v);
    round(
      x + u,
      y + w,
      z + v,
      h * 0.214,
      h * 0.195,
      h * 0.224,
      c + i * 0x020401,
      6,
    );
    oval(
      x + u * 1.6,
      y + w - 0.04 * h,
      z + v * 1.6,
      h * 0.135,
      h * 0.12,
      h * 0.15,
      c + i * 0x020401 + 0x091004,
    );
  }
}
function house(x, y, z) {
  let style = floor(hash(x, z) * 3),
    wall = [0xedd3a6, 0xc0ad96, 0xf5dfb9][style],
    roof = [0x874737, 0x3c5262, 0x576854][style],
    wood = 0x5c382c;
  const kingdom = province(x, z);
  if (kingdom === 3) {
    box(x, y - 2, z, 4, 5.6, 4, 0xe0b476);
    box(x, y + 3.46, z, 4.32, 0.23, 4.32, 0xad6d43);
    round(x, y + 3.61, z, 1.56, 1.34, 1.56, 0x428386, 12);
    ring(x, y + 4.9, z, 0.12, 0.57, 0, 0xd39837);
    for (let s of [-1, 1]) {
      for (let i of [-1, 1])
        box(x + s * 1.91, y - 1.6, z + i * 1.91, 0.37, 5.63, 0.37, 0xf6d8a4);
      for (let i of [-1, 0, 1]) {
        box(x + s * 2.035, y + 1, z + i * 1.14, 0.08, 1.43, 0.5, 0x304c56);
        box(x + s * 2.087, y + 2.42, z + i * 1.14, 0.21, 0.096, 0.68, 0x985e35);
      }
    }
    box(x, y - 0.8, z + 2.1, 1.38, 3.2, 0.19, wood);
    box(x, y + 2.45, z + 2.34, 2.67, 0.17, 1.02, 0xc35327);
    return;
  }
  if (kingdom === 2) {
    wall = 0x9ca9aa;
    roof = 0xdce7ec;
  }
  if (kingdom === 1) {
    wall = 0xc59367;
    roof = 0x394857;
  }
  let e = y + (style === 1 ? 4.65 : 3),
    top = e + 2.35;
  box(x, y - 2, z, 4, e - y + 2, 4, wall);
  box(x, y - 1.6, z, 4.15, 2.1, 4.15, 0x79716c);
  for (let s of [-1, 1]) {
    let a = [x + 2.55 * s, e - 0.28, z - 2.52],
      b = [x + 2.55 * s, e - 0.28, z + 2.52],
      d = [x, top, z - 2.52],
      f = [x, top, z + 2.52];
    tri(a, b, d, roof);
    tri(b, d, f, roof);
    tri(
      [x - 2, e, z + s * 2],
      [x + 2, e, z + s * 2],
      [x, top, z + s * 2],
      wood,
    );
    for (let k of [-1, 1]) {
      box(x + s * 1.96, y - 0.5, z + k * 1.96, 0.21, e - y + 0.52, 0.21, wood);
      for (let level of style === 1 ? [1, 3] : [1]) {
        for (let side of [true, false]) {
          let u = x + (side ? s * 2.04 : s * 1.22),
            v = z + (side ? k * 1.22 : k * 2.04);
          function panel(w, h, off, c) {
            box(
              u,
              y + level + (1.1 - h) / 2,
              v,
              side ? off : w,
              h,
              side ? w : off,
              c,
            );
          }
          panel(0.84, 1.17, 0.12, wood);
          panel(0.64, 0.95, 0.16, 0xffcf81);
          panel(0.055, 0.95, 0.19, wood);
          panel(0.65, 0.07, 0.19, wood);
        }
      }
    }
    for (let i = 0; i < 8; i++)
      box(
        x + s * (i + 0.48) * 0.318,
        top - (i + 0.55) * 0.329,
        z,
        0.36,
        0.115,
        5.15,
        kingdom === 2 ? 0xf8faff : roof + 0x101010,
      );
  }
  for (let w of [e - 0.19, y + 0.48, ...(style === 1 ? [y + 2.55] : [])])
    box(x, w, z, 4.24, 0.17, 4.24, wood);
  box(x, y - 0.8, z + 2.11, 1.02, 3, 0.18, wood);
  box(x, y + 2.25, z + 2.4, 1.56, 0.14, 1.05, roof);
  for (let j of [-1, 1])
    box(x + j * 0.65, y - 0.8, z + 2.75, 0.11, 3.05, 0.11, wood);
  box(x + 1.15, e - 0.45, z - 0.9, 0.53, 2.96, 0.56, 0x867369);
  box(x + 1.15, e + 2.45, z - 0.9, 0.71, 0.22, 0.71, wood);
}
function makeAnimal(name) {
  let dark = 0x251e22,
    ivory = 0xffe6bc;
  if (name === "Gull" || name === "Butterfly") {
    let bird = name === "Gull",
      r = bird ? 0.81 : 0.137;
    round(0, 0, 0, r * 0.105, r * 0.1, r * 0.37, bird ? 0xf9f6ec : dark);
    if (bird) {
      round(0, 0.068, 0.25, 0.085, 0.081, 0.099, 0xffffff);
      oval(0, 0.045, 0.36, 0.038, 0.038, 0.084, 0xffaf39);
    }
    for (let j of [-1, 1]) {
      let a = [0, 0, -r * 0.19],
        b = [0, 0, r * 0.19],
        c = [j * r * 0.52, r * 0.21, -r * 0.16],
        d = [j * r * 0.62, r * 0.24, r * 0.23];
      tri(a, b, c, bird ? 0xe2e4e6 : 0xff9f22);
      tri(b, c, d, bird ? 0xffffff : 0xffb12c);
      tri(c, d, [j * r, r * 0.12, -r * 0.33], bird ? 0x454954 : 0x662a32);
    }
    return;
  }
  if (name === "Reef fish") {
    round(0, 0, 0, 0.095, 0.16, 0.34, 0x42c7c9);
    tri([0, 0, -0.2], [0, 0.16, -0.48], [0, -0.16, -0.48], 0xffad43);
    for (let s of [-1, 1])
      oval(0.067 * s, 0.045, 0.23, 0.022, 0.022, 0.022, dark);
    return;
  }
  let stag = name === "Stag",
    wolf = name === "Wolf",
    c = stag ? 0x9d613a : wolf ? 0x6a6561 : 0xdd7826,
    h = stag ? 1.06 : 0.71,
    head = h + (stag ? 0.67 : 0.27);
  round(0, h, 0, 0.295, 0.355, 0.78, c, 10);
  round(0, h - 0.135, 0.12, 0.258, 0.25, 0.58, stag ? 0xe4b883 : ivory);
  ring(0, h, 0.43, 0.245, head - h, 0.166, c, 9, 1, 0, 0.29);
  round(0, head, 0.78, 0.203, 0.22, 0.251, c);
  round(0, head - 0.054, 0.976, 0.14, 0.115, 0.18, stag ? 0xc68a5f : ivory);
  round(0, head - 0.02, 1.119, 0.083, 0.061, 0.061, dark);
  ring(0, h - 0.23, -0.88, 0.047, 0.32, 0.106, stag ? ivory : c, 6, 1, 0, 0.23);
  if (!stag)
    ring(
      0,
      h - 0.43,
      -1.16,
      0.025,
      0.22,
      0.064,
      wolf ? dark : c,
      6,
      1,
      0,
      0.31,
    );
  for (let s of [-1, 1]) {
    round(s * 0.146, head + 0.046, 0.927, 0.031, 0.034, 0.031, dark, 5);
    ring(
      s * 0.128,
      head + 0.11,
      0.732,
      0.094,
      stag ? 0.206 : 0.135,
      0.015,
      c,
      6,
      0.56,
      s * 0.12,
      -0.05,
    );
    for (let k of [-1, 1]) {
      let u = s * 0.169,
        v = k * 0.456;
      round(u, h - 0.127, v, 0.128, 0.294, 0.2, c, 6);
      ring(u, 0.09, v, 0.04, h * 0.47, 0.056, c, 5, 1, 0, -0.06);
      ring(
        u,
        h * 0.47 + 0.09,
        v - 0.06,
        0.056,
        h * 0.42 - 0.09,
        0.112,
        c,
        6,
        1,
        0,
        0.06,
      );
      round(u, 0.069, v + 0.023, 0.065, 0.072, 0.098, dark, 5);
    }
    if (stag) {
      for (let j = 0; j < 3; j++) {
        ring(
          s * (0.116 + j * 0.097),
          head + 0.16 + j * 0.166,
          0.74 - j * 0.079,
          0.032 - j * 0.006,
          0.17,
          0.027 - j * 0.008,
          ivory,
          5,
          1,
          s * 0.097,
          -0.079,
        );
        ring(
          s * (0.116 + j * 0.097),
          head + 0.16 + j * 0.166,
          0.74 - j * 0.079,
          0.022,
          0.184,
          0,
          ivory,
          5,
          1,
          -s * 0.028,
          0.048,
        );
      }
    }
    if (!wolf && !stag)
      for (let k = -3; k <= 3; k++) {
        let v = k * 0.145,
          r = Math.sqrt(1 - (v / 0.78) ** 2);
        tri(
          [s * 0.18 * r, h + 0.273 * r, v],
          [s * 0.31 * r, h - 0.11, v + 0.045],
          [s * 0.26 * r, h + 0.204 * r, v + 0.094],
          dark,
        );
        tri(
          [s * 0.26 * r, h + 0.204 * r, v + 0.094],
          [s * 0.31 * r, h - 0.11, v + 0.045],
          [s * 0.315 * r, h + 0.092, v + 0.09],
          dark,
        );
      }
  }
}
function animatedMaterial(name) {
  let m = mat.clone();
  const motion =
    name === "Gull" || name === "Butterfly"
      ? "transformed.y+=abs(position.x)*sin(beat*" +
        (name === "Gull" ? "5." : "21.") +
        ")*.51;"
      : name === "Reef fish"
        ? "transformed.x+=sin(beat*9.+position.z*5.)*max(.0,-position.z)*.35;"
        : "transformed.z+=sin(beat*4.8)*sign(position.x)*sign(position.z+.01)*max(0.," +
          (name === "Stag" ? ".71" : ".49") +
          "-position.y)*.27;";
  m.customProgramCacheKey = () => motion;
  m.onBeforeCompile = (s) => {
    s.uniforms.beat = time;
    s.vertexShader =
      "uniform float beat;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n" + motion,
      );
  };
  return m;
}
