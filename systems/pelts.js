// Sweep the chest and waist as one surface, with a narrower flank behind the ribs.
function torso(h, coat, stag, wolf) {
  const rows = [
    [-0.8, 0, 0.052, 0],
    [-0.735, 0.02, 0.22, 0.186],
    [-0.57, 0.026, 0.316, 0.276],
    [-0.39, 0.018, 0.305, 0.274],
    [-0.21, 0.039, 0.266, 0.232],
    [0.015, 0.002, 0.312, 0.264],
    [0.27, -0.01, 0.336, 0.294],
    [0.47, 0.024, 0.354, 0.287],
    [0.603, 0.087, 0.302, 0.232],
    [0.71, 0.123, 0.193, 0.143],
    [0.747, 0.13, 0.09, 0],
  ];
  const point = (i, j) => {
    const [z, y, r, w] = rows[i],
      a = (tau * j) / 18;
    return [w * (stag || wolf ? 0.86 : 1) * sin(a), h + y + r * cos(a), z];
  };
  for (let i = 1; i < rows.length; i++)
    for (let j = 0; j < 18; j++) {
      const a = point(i - 1, j),
        b = point(i, j),
        c = point(i - 1, j + 1),
        d = point(i, j + 1);
      tri(a, b, c, coat);
      tri(c, b, d, coat);
    }
}
function paws(side, end, h, coat, stag, wolf) {
  const u = side * (stag ? 0.145 : 0.174),
    z = end * 0.485,
    back = end < 0;
  const width = stag ? 0.51 : wolf ? 0.78 : 1;
  const ankle = z + (back ? -0.123 : -0.026);
  const knee = z + (back ? 0.115 : -0.048);
  round(u, h - 0.05, z, 0.148 * width, 0.283, 0.192, coat, 10);
  ring(
    u,
    0.094,
    z,
    0.058 * width,
    h * 0.37 - 0.094,
    0.072 * width,
    coat,
    9,
    1,
    0,
    ankle - z,
  );
  round(u, h * 0.37, ankle, 0.072 * width, 0.086, 0.073 * width, coat, 9);
  ring(
    u,
    h * 0.37,
    ankle,
    0.071 * width,
    0.27 * h,
    0.089 * width,
    coat,
    10,
    1,
    0,
    knee - ankle,
  );
  ring(
    u,
    h * 0.64,
    knee,
    0.089 * width,
    h * 0.37,
    0.131 * width,
    coat,
    10,
    1.3,
    0,
    z - knee,
  );
  round(
    u,
    0.075,
    z + 0.024,
    0.081 * width,
    0.073,
    0.107,
    stag ? 0x312521 : coat,
    9,
  );
  if (!stag)
    for (let j = -1; j < 2; j++)
      round(
        u + j * 0.044 * width,
        0.051,
        z + 0.105,
        0.038 * width,
        0.044,
        0.052,
        wolf ? 0x777065 : 0xc79969,
        7,
      );
}
function tigerFace(h, coat) {
  const ink = 0x291e1d,
    cream = 0xffe6bf;
  round(0, h, 0.808, 0.237, 0.225, 0.239, coat, 14);
  round(0, h - 0.122, 0.973, 0.13, 0.083, 0.129, cream, 12);
  for (let s of [-1, 1]) {
    round(s * 0.168, h + 0.152, 0.74, 0.071, 0.093, 0.052, ink, 10);
    round(s * 0.168, h + 0.152, 0.77, 0.051, 0.07, 0.029, 0xb67256, 10);
    round(s * 0.18, h - 0.044, 0.848, 0.057, 0.12, 0.099, cream, 10);
    round(s * 0.066, h - 0.065, 1.013, 0.081, 0.064, 0.084, cream, 12);
    round(s * 0.121, h + 0.039, 1.003, 0.048, 0.028, 0.022, ink, 10);
    round(s * 0.119, h + 0.041, 1.022, 0.03, 0.021, 0.015, 0xf6b541, 10);
    round(s * 0.12, h + 0.04, 1.035, 0.013, 0.017, 0.007, ink, 9);
    round(s * 0.115, h + 0.046, 1.042, 0.005, 0.005, 0.004, 0xffffff, 7);
    ring(
      s * 0.065,
      h + 0.066,
      1.022,
      0.014,
      0.028,
      0.02,
      cream,
      8,
      1,
      s * 0.096,
      -0.068,
    );
    for (let j = 0; j < 3; j++) {
      const a = h - 0.046 - j * 0.017;
      tri(
        [s * 0.107, a, 1.085],
        [s * 0.108, a + 0.004, 1.105],
        [s * (0.274 - j * 0.012), a - 0.029, 1.148],
        cream,
      );
    }
  }
  round(0, h + 0.006, 1.019, 0.081, 0.079, 0.077, coat, 10);
  round(0, h - 0.027, 1.093, 0.068, 0.039, 0.034, ink, 12);
}
function peltShader(shader, name) {
  shader.uniforms.grain = { value: grain };
  const vary = "varying vec3 coatPoint;\n";
  shader.vertexShader =
    vary +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\ncoatPoint=position;",
    );
  shader.fragmentShader =
    field +
    vary +
    "#define " +
    name.toUpperCase() +
    "\n" +
    shader.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
 vec3 q=coatPoint;
 vec2 plane=vec2(q.z+.48*q.x,q.y+.12*q.z);
 float strand=n(plane*vec2(57.,174.));
 float mottling=fb(plane*9.);
 vec3 dye=diffuseColor.rgb;
 #if defined(TIGER) || defined(SNOWTIGER)
 if(dye.r>.44&&dye.g<.27&&dye.b<.051){
 float mask=q.z+.035*sin(14.*q.y+q.z*6.)+.065*(mottling-.5);
 float bands=mask*7.7+.17*sin(17.*q.z+q.y*2.);
 if(q.z>.69)bands=13.*q.y+abs(q.x)*5.8+.22*sin(14.*q.z);
 if(q.y<.46||q.z<-.76)bands=q.y*10.+2.*q.z;
 float tip=smoothstep(.43,.88,q.y+.19*sin(27.*q.z));
 float stripe=1.-smoothstep(.049+.138*tip,.111+.138*tip,abs(fract(bands)-.5));
 float white=1.-smoothstep(.43,.59,q.y+.037*mottling);
 vec3 base=mix(dye,vec3(.94,.74,.49),white*smoothstep(.18,.49,q.y));
  #ifdef SNOWTIGER
 base=vec3(.83,.88,.92);
 #endif
 diffuseColor.rgb=mix(base,vec3(.024,.014,.012),stripe*.97*(1.-smoothstep(.77,1.02,q.z)));
 }
 #elif defined(WOLF)
 diffuseColor.rgb*=mix(vec3(1.74,1.58,1.45),vec3(.48,.53,.62),smoothstep(.53,1.07,q.y+.34*(mottling-.5)));
 #endif
 diffuseColor.rgb*=.63+.48*strand+.32*mottling;
 `,
    );
}
