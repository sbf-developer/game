function sacred(name) {
  return ["Sun chapel", "Dawn cathedral", "Hill monastery"].includes(name);
}
function bellTowers(name, h) {
  const stone = 0xbba58c,
    brass = 0xe6b150;
  for (const s of [-1, 1]) {
    const u = s * 1.52;
    if (name === "Dawn cathedral") {
      box(u, 2.4, 1.43, 0.88, h + 1, 0.88, stone);
      for (let i = 0; i < 3; i++)
        box(u, 3.3 + i * 1.3, 1.43, 1, 0.12, 1, 0x645666);
      for (let j = -1; j <= 1; j++)
        box(u + j * 0.2, h + 2.03, 1.881, 0.105, 0.95, 0.03, 0x292333);
      ring(u, h + 3.4, 1.43, 0.74, 2.87, 0.024, 0x274465, 8);
      round(u, h + 6.27, 1.43, 0.086, 0.14, 0.086, brass);
    } else {
      box(u, 2.65, -1.45, 0.78, 1.93, 0.78, stone);
      ring(u, 4.58, -1.45, 0.81, 0.94, 0.045, 0x844635, 4);
      box(u, 3.62, -1.04, 0.26, 0.63, 0.03, 0x443028);
    }
    for (let j = 0; j < 5; j++)
      box(
        s * (0.55 + j * 0.224),
        1.2,
        -1.89,
        0.12,
        1.15 - 0.15 * j,
        0.11,
        brass,
      );
  }
  box(0, 0.026, -0.66, 1.05, 0.049, 0.96, 0x493523);
  for (let i = -1; i <= 1; i++)
    box(i * 0.32, 0.076, -0.66, 0.034, 0.028, 0.97, brass);
}
let hymnAt = 0,
  hymnBeat = 0;
function hymn() {
  if (!active || !soundscape || !sacred(shelter?.name) || t < hymnAt) return;
  hymnAt = t + 1.23;
  const n = hymnBeat++ % 8,
    root = [146.83, 130.81, 116.54, 110, 146.83, 174.61, 130.81, 146.83][n];
  for (const r of [1, 1.5, 2, 2 * [1.5, 1.67, 1.5, 1.33, 1.2, 1, 1.12, 1][n]]) {
    soundscape.event(root * r, root * r, 0.032, 4.5, 0);
    soundscape.event(root * r * 1.003, root * r * 1.003, 0.015, 4, 0.09, 0.38);
  }
}
function descendCrypt() {
  const exits = [];
  for (const c of chunks.values())
    for (const p of c.objects)
      if (p.open && p !== shelter && !p.gone) exits.push(p);
  const cost = (p) => hypot(p.x - x, p.z - z) + (sacred(p.name) ? 0 : 80);
  exits.sort((a, b) => cost(a) - cost(b));
  if (!exits.length) return say("The passage is sealed");
  enter({
    name: "Pilgrim’s undercroft",
    crypt: true,
    outlet: exits[0],
    branches: [exits[1] || exits[0], exits[2] || exits[0]],
  });
}
function vaultGallery() {
  for (let i = 0; i < 10; i++) {
    const v = 3 - i * 3;
    box(0, -0.24, v, 4, 0.2, 3, 0x332c38);
    for (let row=0; row<3; row++) for (let col=0; col<4; col++)
      box(col-1.5,-0.05,v+row-1,0.989,0.05,0.986,
        (col+row+i)%2 ? 0x766d68 : 0x6a6465);
    box(0, 3.45, v, 4, 0.2, 3, 0x292332);
    for (const s of [-1, 1]) {
      if (i !== 4) box(2 * s, 0, v, 0.23, 3.5, 3, 0x504956);
      if (i !== 4) ring(1.7 * s, 0, v, 0.25, 2.1, 0.22, 0x8e7560, 8);
      // Voussoirs follow a half ellipse over the passage.
      for (let j=0;j<9;j++) {
        const a = j*PI/18, b = (j+1)*PI/18;
        ring(s*1.72*cos(a),2+1.32*sin(a),v,0.205,
          1.32*(sin(b)-sin(a)),0.204,j%2 ? 0x92857a : 0xa59886,8,1,
          s*1.72*(cos(b)-cos(a)),0);
      }
      if (i!==4) {
        ring(s*1.7,0,v,0.32,0.24,0.3,0x847366,8);
        ring(s*1.7,1.88,v,0.28,0.16,0.32,0x9a8776,8);
        box(s*1.82,0,v+1.49,0.22,0.26,2.96,0x776a65);
        if (i%2 && i!==3) {
          box(s*1.84,0.34,v+1.38,0.24,1.58,1.02,0x38333e);
          box(s*1.69,0.52,v+1.38,0.07,1.13,0.79,0x8c8175);
          for (let k=0;k<4;k++)
            box(s*1.643,1.35-k*0.13,v+1.38,0.03,0.046,0.54-0.085*k,0x514550);
        }
      }
      if (i !== 4 && (i % 2 ? 1 : -1) === s) {
        ring(s * 1.42, 0.96, v, 0.053, 0.68, 0.093, 0x492824);
        oval(s * 1.42, 1.79, v, 0.115, 0.25, 0.115, 0xff8835);
        oval(s * 1.42, 1.73, v, 0.129, 0.125, 0.129, 0xffdb72);
      }
    }
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const u = s * (3.5 + i * 3);
      box(u, -0.22, -9, 3, 0.22, 4, 0x62545a);
      box(u, 3.45, -9, 3, 0.22, 4, 0x292332);
      for (const d of [-1, 1]) {
        box(u, 0, -9 + d * 1.65, 3, 3.5, 0.22, 0x504956);
        box(u, 0, -9 + d * 1.5, 0.31, 3.5, 0.31, 0x917563);
      }
      box(u, 3, -9, 0.38, 0.45, 3.5, 0x92745e);
      ring(u, 0.95, -7.68, 0.06, 0.65, 0.1, 0x4b291f);
      oval(u, 1.76, -7.68, 0.12, 0.27, 0.12, 0xff8421);
      oval(u, 1.72, -7.75, 0.09, 0.16, 0.09, 0xffdf74);
    }
}
function atHatch() {
  return shelter.hall?.church
    ? hypot(x - shelter.x, z - shelter.z + 3.76) < 1.2
    : z < shelter.z - 0.32;
}
function cryptExit(p = inside.outlet) {
  leave();
  x = p.x;
  z = p.z + 0.46;
  y = p.deck;
  shelter = p;
  p.unlatched = true;
  travelX = travelZ = 0;
  yaw = PI;
  pitch = 0;
  say(p.name);
}
