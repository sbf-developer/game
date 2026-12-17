// Merge normals only across coincident vertices of the same colour. Keep
// the unindexed triangle layout used by the rest of the model builder.
function soften(m) {
  const { position: p, color: c, normal: n } = m.geometry.attributes;
  const sums = new Map(),
    vertices = [];
  for (let i = 0; i < p.count; i++) {
    const key = [
      p.getX(i),
      p.getY(i),
      p.getZ(i),
      c.getX(i),
      c.getY(i),
      c.getZ(i),
    ]
      .map((f) => Math.round(f * 5000))
      .join("/");
    if (!sums.has(key)) sums.set(key, new T.Vector3());
    const sum = sums.get(key);
    vertices.push(sum);
    sum.x += n.getX(i);
    sum.y += n.getY(i);
    sum.z += n.getZ(i);
  }
  for (let v of sums.values()) v.normalize();
  vertices.forEach((v, i) => n.setXYZ(i, v.x, v.y, v.z));
  return m;
}
// The face surface shares the body draw call. Store projection coordinates only
// on the sculpt, so hair, ears and clothing cannot pick up the portrait.
const complexions = [0xba7856, 0x71412e, 0xd39876, 0xa26548, 0xb97752];
// Damped linked cloak panels, pinned at the shoulders. Share offsets with
// every seam vertex, including duplicates at the embroidery UV boundaries.
const hemNodes=Array.from({length:5},()=>new T.Vector2());
const hemVelocity=hemNodes.map(()=>new T.Vector2());
let hemTime=0;
function updateMantle(dt,side,forward){
  hemTime=min(.1,hemTime+dt);
  const h=1/90;
  while(hemTime>=h){
    hemTime-=h;
    for(let i=1;i<5;i++){
      const v=hemVelocity[i],p=hemNodes[i],prev=hemNodes[i-1];
      const drag=1-(weather.wet||0)*.32;
      v.x+=h*(85*(prev.x-p.x)-13*v.x+drag*(-min(6,max(-6,side))*.86+windPower.value*sin(t*3-i*.35)));
      v.y+=h*(85*(prev.y-p.y)-13*v.y+drag*min(4,abs(forward)*.42+max(0,-vy)*.32));
      p.addScaledVector(v,h).clampLength(0,.27*i/4);
    }
  }
}
const clothSpeed = { value: 0 };
let headPatch = null;
const portraitTiles = [0, 2, 1, 3, 0];
const speakingFace = {value:new T.Vector4()};
function portrait(style, skin, hair) {
  const tile = portraitTiles[style],
    feminine = tile % 2;
  const start = pos.length;
  const rows = [
    [1.435, 0.022, 0.034, -0.047],
    [1.447, 0.05, 0.058, -0.043],
    [1.46, 0.079, 0.081, -0.027],
    [1.48, 0.096, 0.101, -0.008],
    [1.492, 0.102, 0.107, 0],
    [1.504, 0.106, 0.112, 0.006],
    [1.515, 0.109, 0.116, 0.01],
    [1.524, 0.111, 0.118, 0.01],
    [1.536, 0.113, 0.121, 0.011],
    [1.55, 0.115, 0.122, 0.012],
    [1.566, 0.113, 0.121, 0.012],
    [1.58, 0.114, 0.124, 0.012],
    [1.592, 0.115, 0.126, 0.012],
    [1.612, 0.114, 0.124, 0.013],
    [1.64, 0.11, 0.122, 0.015],
    [1.668, 0.093, 0.106, 0.015],
    [1.69, 0.062, 0.083, 0.012],
    [1.704, 0, 0, 0.012],
  ];
  const profile = rows.map(([y, w, d, z], j) =>
    Array.from({ length: 41 }, (_, i) => {
      const a = ((i - 20) * PI) / 20;
      const x = sin(a) * w * (feminine && j < 5 ? 0.89 : 1);
      const b = (cx, cy, rx, ry) =>
        Math.exp(-(((abs(x) - cx) / rx) ** 2 + ((y - cy) / ry) ** 2));
      const relief =
        0.024 * b(0, 1.539, 0.014, 0.042) +
        0.021 * b(0, 1.521, 0.021, 0.014) +
        0.011 * b(0.044, 1.542, 0.033, 0.019) -
        0.007 * b(0.035, 1.565, 0.021, 0.012) +
        0.009 * b(0.039, 1.585, 0.04, 0.012) +
        0.011 * b(0, 1.481, 0.036, 0.012);
      return [x, y, z - d * cos(a) - max(0, cos(a)) * relief];
    }),
  );
  for (let j = 1; j < profile.length; j++)
    for (let i = 0; i < 40; i++) {
      const a = profile[j - 1],
        b = profile[j];
      tri(a[i], b[i], a[i + 1], skin);
      tri(a[i + 1], b[i], b[i + 1], skin);
    }
  headPatch = { start, end: pos.length, tile };
  for (let s of [-1, 1]) {
    round(s * 0.111, 1.537, 0.006, 0.017, 0.032, 0.02, skin, 10);
    round(s * 0.119, 1.535, -0.006, 0.009, 0.018, 0.009, skin - 0x251810, 8);
    if (feminine) ring(s * 0.113, 1.486, 0.001, 0.005, 0.028, 0.004, 0xe3aa50);
  }
  // Eyes sit inside the relief sculpt. Lids shade the upper rim.
  for(const s of [-1,1]){
    round(s*.036,1.562,-.099,.022,.006,.008,0xe3c7a6,12);
    round(s*.036,1.562,-.106,.006,.0056,.003,style===2?0x446050:0x49332b,10);
    round(s*.036,1.562,-.109,.0038,.004,.0015,0x211c22,8);
    round(s*.036-.002,1.565,-.11,.0015,.0015,.001,0xffffff,6);
    round(s*.038,1.581,-.111,.025,.0036,.005,hair,10);
    round(s*.009,1.512,-.142,.004,.002,.003,0x734837,8);
  }
  round(0,1.483,-.119,.026,.003,.004,0x914f45,12);
  round(0,1.479,-.119,.022,.003,.004,0xad6a56,12);
  // Swept locks taper down from the crown to an asymmetric hairline.
  const locks = 32;
  for (let i = 0; i < locks; i++) {
    const angle = (tau * i) / locks;
    const strand = (r, side) => {
      const a = angle + side * 0.135 + (0.49 + style * 0.12) * (1 - r);
      const front = cos(a);
      const length =
        0.133 -
        0.067 * front +
        (feminine ? 0.119 : 0) * max(0, -front) +
        0.004 * hash(i, style) + .008*sin(angle*3);
      const radius = (1 - 0.018 * abs(side)) * sin(min(1, r * 1.52) * 1.57);
      return [
        sin(a) * 0.133 * radius + 0.016 * (1 - r),
        1.714 - length * r + 0.016 * sin(r * PI) - 0.002 * abs(side),
        0.019 - 0.148 * radius * front + 0.028 * r * max(0, -front),
      ];
    };
    const c = hair + (i % 4) * 0x050302;
    for (let j = 0; j < 6; j++)
      for (let k = -1; k < 1; k++) {
        const a = strand(j / 6, k),
          b = strand((j + 1) / 6, k),
          d = strand(j / 6, k + 1),
          e = strand((j + 1) / 6, k + 1);
        tri(a, d, b, c);
        tri(d, e, b, c);
      }
  }
  round(0, 1.627, 0.019, 0.119, 0.095, 0.135, hair, 14);
  if (feminine) {
    for (let i = -5; i <= 5; i++) {
      const u = i * 0.021,
        w = 0.061 + 0.022 * cos(i);
      ring(
        u,
        1.29 + w,
        0.142,
        0.006,
        0.29 - w,
        0.056,
        hair + abs(i) * 0x040202,
        8,
        0.95,
        0,
        -0.071,
      );
    }
    round(0, 1.607, 0.158, 0.092, 0.097, 0.083, hair, 12);
    if (style === 2) {
      // Braided locks on the second female portrait.
      for (const s of [-1, 1])
        for (let i = 0; i < 8; i++) {
          const w = 0.026 - 0.0014 * i;
          round(
            s * (0.116 + 0.009 * sin(i * 2)),
            1.57 - i * 0.043,
            0.025 + i * 0.018,
            w,
            0.042,
            w,
            i === 7 ? 0xd4a851 : hair,
            7,
          );
        }
    }
    if (style === 3) ring(0, 1.56, 0.158, 0.091, 0.012, 0.097, 0xc58b49, 14);
  }
  if (style === 4)
    for (let s of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const a = i / 9;
        ring(
          s * a * 0.086,
          1.418 + a * a * 0.058,
          -0.084 + 0.044 * a * a,
          0.004,
          0.046,
          0.017,
          hair + i * 0x010101,
          7,
          0.81,
          0.005 * s,
          -0.019,
        );
      }
}
function dress(g, base) {
  const { start, end, tile, mantle } = headPatch;
  headPatch = null;
  const coords = new Float32Array(pos.length);
  for (let i = start; i < end; i += 3) {
    const x = pos[i],
      y = pos[i + 1],
      z = pos[i + 2];
    const u = 0.5 - x / 0.148,
      v = (1.6 - y) / 0.155;
    coords[i] = 0.5 * ((tile % 2) + max(0.015, min(0.985, u)));
    coords[i + 1] = 1 - 0.5 * (floor(tile / 2) + max(0.015, min(0.985, v)));
    coords[i + 2] = max(
      0,
      min(
        1,
        (0.5 - abs(u - 0.5)) * 6,
        v * 17 + 2,
        (1.06 - v) * 10,
        (-z - 0.036) * 35,
      ),
    );
  }
  if (mantle) coords.set(mantle.mantleUV, mantle.mantleStart);
  g.setAttribute("portraitUV", new T.BufferAttribute(coords, 3));
  return characterMaterial(base);
}
function characterMaterial(base) {
  const m = base === mat ? mat.clone() : base;
  const compile = m.onBeforeCompile,
    key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => key + "-tailoring";
  m.onBeforeCompile = (s, r) => {
    compile.call(m, s, r);
    s.uniforms.fabrics = { value: fabrics };
    s.uniforms.portraits = { value: portraits };
    s.uniforms.grain = { value: grain };
    s.uniforms.breeze = time;
    s.uniforms.hemNodes = {value:hemNodes};
    s.uniforms.clothSpeed = clothSpeed;
    s.uniforms.speakingFace = speakingFace;
    s.uniforms.tailWind = windPower;
    const vary = "varying vec3 complexion,localPoint;\n";
    s.vertexShader =
      vary +
      windField +
      "uniform vec2 hemNodes[5];attribute vec3 portraitUV;uniform vec4 speakingFace;uniform float breeze,clothSpeed,tailWind;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
 complexion=portraitUV;localPoint=position;
 if(position.z<-.087&&position.z>-.117&&abs(position.y-1.562)<.009&&abs(position.x)<.064){
   float blink=smoothstep(.975,.999,cos(breeze*1.52+modelMatrix[3].x*.72+1.23));
   transformed.y=mix(transformed.y,1.562,.91*blink);
 }
 if(speakingFace.w>0. && portraitUV.z>0. && distance(modelMatrix[3].xyz,speakingFace.xyz)<.035){
   float jaw=(1.-smoothstep(1.465,1.485,position.y))*(1.-smoothstep(.028,.086,abs(position.x)));
   transformed.y-=jaw*.018*speakingFace.w;
   transformed.z+=jaw*.005*speakingFace.w;
 }
 float hem=smoothstep(.19,.31,position.z)*(1.-smoothstep(.31,1.19,position.y));
 transformed.z+=hem*(.044+.045*sin(breeze*4.+position.x*8.+position.y*4.));
 transformed.x+=hem*.042*sin(breeze*2.7+position.y*3.);
 if(portraitUV.z<-.5){
   vec2 gust=woodlandWind((modelMatrix*vec4(position,1.)).xyz,breeze);
   vec3 drift=vec3(gust.x,0.,gust.y);
   transformed.x+=hem*tailWind*dot(modelMatrix[0].xyz,drift)*.63;
   transformed.z+=hem*tailWind*abs(dot(modelMatrix[2].xyz,drift))*.54;
   float row=clamp((1.344-position.y)*4.45,0.,3.999);
   int n=int(row);
   vec2 panel=mix(hemNodes[n],hemNodes[n+1],fract(row));
   transformed.xz+=panel;
   transformed.y+=dot(panel,panel)*.62;
   float pull=hem*clothSpeed*.68;
   transformed.z+=pull*(.34+.055*sin(position.y*9.+breeze*10.));
   transformed.y+=pull*(.148+.054*sin(breeze*9.+position.x*5.));
 }
 `,
      );
    s.fragmentShader =
      field +
      vary +
      "uniform sampler2D portraits,fabrics;\n" +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
 vec2 cloth=localPoint.xy+vec2(.73,.18)*localPoint.z;
 float fiber=n(cloth*vec2(151.,54.));
 diffuseColor.rgb*=.72+.29*fiber+.33*n(cloth*18.);
 if(complexion.z<-.5){
   vec3 embroidery=texture2D(fabrics,complexion.xy).rgb;
   diffuseColor.rgb=pow(embroidery,vec3(1.86));
 }else if(localPoint.y<1.416 && diffuseColor.r<.58){
   bool leather=diffuseColor.r>diffuseColor.g*1.85;
   vec2 panelUV=.007+.486*abs(fract(cloth*.88)*2.-1.);
   float weave=texture2D(fabrics,panelUV+vec2(.5,leather?.5:0.)).r;
   diffuseColor.rgb*=leather?.39+weave*1.76:.59+weave*2.52;
 }
 if(complexion.z>.0){
 diffuseColor.rgb*=vec3(1.,.96,.935);
 }
 `,
        )
        .replace(
          "#include <opaque_fragment>",
          `outgoingLight+=diffuseColor.rgb*(.19+.27*max(complexion.z,0.))+vec3(.18,.15,.104)*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
 #include <opaque_fragment>`,
        );
  };
  return m;
}
