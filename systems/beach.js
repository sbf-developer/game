// Meridian Sands: the bathing beach under the hotel. By day in fair weather people come
// down from the terrace, change in the huts, swim, paddle, lie in the sun and talk.
// Rain or dusk sends them back through the huts and up the path.
const beach = (() => {
  const { PLANK, TIMBER, SAIL, METAL, ROPE } = craft, V = (...a) => new Vec(...a), { x: X, z: Z } = beachPlot, OAK = 0x5a3d28, OAKL = 0x8a6540, WHITE = 0xe9e2d0, SEA = 0x3f7282, RED = 0x9a3b35, STRAW = 0xc9a860;
  const g = new T.Group(), crew = [], hy = (u, v) => ground(u, v); g.visible = false; scene.add(g); let built = false, on = false, leafMesh;
  const vary = (c, i, j, k = .1) => new T.Color(c).multiplyScalar(1 - k + 2 * k * hash(i, j)).getHex();
  // Huts stand on short legs with their doors to the sea. Everything else is laid out on the berm.
  const HW = 1.25, huts = [{ u: X - 11, sex: "men", tint: SEA }, { u: X + 11, sex: "women", tint: RED }].map(o => ({ ...o, v: -42.4, open: 0, want: 0, until: 0, user: null, y: 0 }));
  const shades = [[-6.6, -43.6, SEA], [-2.2, -44.6, RED], [2.6, -43.9, STRAW], [6.8, -44.8, SEA]].map(([a, v, c]) => ({ u: X + a, v, c })), towels = [[-7.6, -43.8, RED], [-5.4, -44.4, WHITE], [-3.2, -45.4, SEA], [-1.0, -45.0, STRAW], [1.6, -44.7, SEA], [3.8, -44.3, RED], [5.8, -45.6, WHITE], [8.0, -45.2, SEA]].map(([a, v, c]) => ({ u: X + a, v, c })), chairs = [[-8.6, -41.6], [2.4, -41.4], [8.8, -41.7]].map(([a, v]) => ({ u: X + a, v }));
  function hut(K, o) {
    const y0 = o.y; K.at(o.u, y0, o.v); for (const a of [-1.1, 0, 1.1]) for (const b of [-1.1, 1.1]) K.box(a, -.42, b, .14, 1.0, .14, TIMBER, OAK, { along: 1 }); for (let i = 0; i < 9; i++) K.box(-HW + .14 + i * .278, .02, 0, .27, .05, 2.5, PLANK, vary(OAKL, i, 3), { along: 2 });
    const board = (a, h, b, w, H, d, i) => K.box(a, h, b, w, H, d, PLANK, i % 2 ? WHITE : o.tint, { along: 1, bevel: .006 }); for (let i = 0; i < 9; i++) { const q = -HW + .14 + i * .278; for (const s of [-1, 1]) board(s * HW, 1.12, q, .05, 2.15, .272, i); board(q, 1.12 + .36 * (1 - abs(q) / HW), HW, .272, 2.15 + .72 * (1 - abs(q) / HW), .05, i); if (abs(q) > .46) board(q, 1.12 + .36 * (1 - abs(q) / HW), -HW, .272, 2.15 + .72 * (1 - abs(q) / HW), .05, i); else board(q, 2.45 + .18 * (1 - abs(q) / HW), -HW, .272, .56 + .36 * (1 - abs(q) / HW), .05, i); }
    for (const s of [-1, 1]) { K.at(s * .70, 2.56, 0, 0, 0, -s * .53).box(0, 0, 0, 1.66, .06, 3.0, PLANK, 0x6d7a80, { along: 2 }).pop(); K.box(s * .56, 1.06, -HW - .02, .09, 2.12, .09, TIMBER, WHITE, { along: 1 }); } K.box(0, 2.14, -HW - .02, 1.22, .10, .10, TIMBER, WHITE); K.ball(0, 3.08, -1.5, .07, TIMBER, WHITE, { n: 10, m: 8 });
    K.at(0, 2.44, -HW - .05, 0, PI, 0); hotel.sign(K, o.sex === "men" ? "MEN" : "WOMEN", 0, 0, .02, .15); K.pop(); K.box(0, .46, .92, 2.2, .05, .40, PLANK, OAKL); for (const s of [-1, 1]) K.box(s * .95, .24, .92, .06, .44, .34, TIMBER, OAK, { along: 1 }); for (let i = 0; i < 5; i++) K.ball(-.8 + i * .4, 1.62, 1.16, .025, TIMBER, OAK, { n: 6, m: 5 });
    for (let i = 0; i < o.steps; i++) K.box(0, -.10 - i * o.rise, -HW - .16 - i * .27, 1.1, .05, .28, PLANK, vary(OAKL, i, 9)); for (const s of [-1, 1]) K.tube([[s * .52, .02, -HW], [s * .52, -.04 - o.steps * o.rise, -HW - .1 - o.steps * .27]], .035, TIMBER, OAK, { n: 6 }); K.pop();
  }
  function parasol(K, o, i) { const y0 = hy(o.u, o.v), tilt = .10 * (i % 2 ? 1 : -1); K.at(o.u, y0, o.v, .06, 0, tilt).tube([[0, -.3, 0], [0, 2.25, 0]], .024, TIMBER, OAKL, { n: 8 }); const n = 8; K.grid((p, q) => { const a = p * tau, k = q, sag = .035 * abs(sin(a * n / 2)) * k; return [cos(a) * 1.35 * k * (1 - .04 * abs(sin(a * n / 2)) * k), 2.26 - .46 * k ** 1.7 + sag, sin(a) * 1.35 * k * (1 - .04 * abs(sin(a * n / 2)) * k)]; }, 48, 8, SAIL, p => floor(p * n) % 2 ? WHITE : o.c, { flip: true }); K.grid((p, q) => { const a = p * tau; return [cos(a) * 1.33, 1.80 - .13 * q + .035 * abs(sin(a * n / 2)), sin(a) * 1.33]; }, 48, 1, SAIL, p => floor(p * n) % 2 ? WHITE : o.c); K.ball(0, 2.31, 0, .035, TIMBER, OAK, { n: 8, m: 6 }).pop(); }
  function towel(K, o) { K.grid((p, q) => { const a = o.u + (p - .5) * .86, b = o.v + (q - .5) * 1.95; return [a, hy(a, b) + .028 + .008 * sin(a * 9 + b * 5), b]; }, 6, 12, SAIL, (p, q) => floor(q * 12) % 4 === 0 ? (o.c === WHITE ? SEA : WHITE) : o.c, { flip: true }); }
  function deckchair(K, o) { K.at(o.u, hy(o.u, o.v), o.v, 0, PI, 0); for (const s of [-1, 1]) { K.tube([[s * .30, .02, .52], [s * .30, 1.12, -.56]], .020, TIMBER, OAKL, { n: 6 }); K.tube([[s * .27, .02, -.44], [s * .27, .54, .42]], .020, TIMBER, OAKL, { n: 6 }); } K.tube([[-.3, 1.12, -.56], [.3, 1.12, -.56]], .02, TIMBER, OAKL, { n: 6 }); K.tube([[-.27, .54, .42], [.27, .54, .42]], .02, TIMBER, OAKL, { n: 6 }); K.grid((p, q) => [(p - .5) * .52, mix(.54, 1.10, q) - .20 * sin(q * PI) * (1 - .3 * q), mix(.42, -.55, q)], 5, 12, SAIL, p => floor(p * 5) % 2 ? WHITE : RED); K.pop(); }
  function raise() {
    if (built) return; built = true; for (const o of huts) o.y = max(...[-1, 1].flatMap(a => [-1, 1].map(b => hy(o.u + a * HW, o.v + b * HW)))) + .06; for (const o of huts) { let n = 1; while (n < 9 && (o.y - hy(o.u, o.v - HW - .16 - n * .27)) / (n + 1) > .19) n++; o.steps = n; o.foot = .16 + n * .27; o.rise = max(.08, (o.y - hy(o.u, o.v - HW - o.foot)) / (n + 1)); } const K = new craft.Kit(); huts.forEach(o => hut(K, o)); shades.forEach((o, i) => parasol(K, o, i)); towels.forEach(o => towel(K, o)); chairs.forEach(o => deckchair(K, o));
    // Boards laid over the dry sand from the terrace gap, and a rope to hold on to in the water.
    for (let i = 0; i < 17; i++) { const v = -34.6 - i * .46; K.at(X - .4 + .02 * sin(i * 3), hy(X, v) + .025, v, .07, .02 * sin(i * 5), 0).box(0, 0, 0, 1.7, .05, .40, PLANK, vary(0x9a7d58, i, 5, .16)).pop(); } for (let i = 0; i < 5; i++) { const v = -50 - i * 3.0, p = hy(X + 13.5, v); K.box(X + 13.5, p + .75, v, .10, 2.3, .10, TIMBER, OAK, { along: 1 }); if (i) { const w = v + 3, a = hy(X + 13.5, w) + 1.75, b = p + 1.75; K.tube([[X + 13.5, a, w], [X + 13.5, (a + b) / 2 - .22, (v + w) / 2], [X + 13.5, b, v]], .022, ROPE, 0xb59b6a, { n: 6, seg: 10 }); } }
    const m = K.mesh(); m.castShadow = m.receiveShadow = true; g.add(m);
    const D = new craft.Kit(); for (let i = 0; i < 4; i++) D.box(.13 + i * .255, 1.05, 0, .25, 2.05, .035, PLANK, i % 2 ? 0xd8d2c2 : WHITE, { along: 1 }); for (const h of [.45, 1.65]) D.box(.51, h, .03, .98, .11, .025, PLANK, OAKL); D.box(.93, 1.05, -.03, .05, .16, .03, METAL, 0x3a3d40, { along: 1 }); const d = D.mesh(); for (const o of huts) { o.leaf = new T.Mesh(d.geometry, d.material); o.leaf.castShadow = true; o.leaf.position.set(o.u - .51, o.y + .04, o.v - HW); g.add(o.leaf); }
    const men = [0, 1, 2, 3, 4].filter(i => !(portraitTiles[i] % 2)), fem = [0, 1, 2, 3, 4].filter(i => portraitTiles[i] % 2);
    for (let i = 0; i < 9; i++) { const w_ = i % 2, style = (w_ ? fem : men)[floor(i / 2) % (w_ ? fem : men).length], body = villager(style); body.visible = false; body.material = restingCloth((i * 3) % 4); scene.add(body); const o = { i, body, fem: !!w_, region: 1, phase: i * .7, x: 0, y: 0, z: 0, act: "away", wear: null, legs: [], until: 0, towel: towels[i % 8], swims: i < 7, late: .35 * (i - 4), peer: null, chatEnd: 0, seed: i * 2.1, sun: hash(i, 71), water: hash(i, 72), talk: hash(i, 73) }; crew.push(o); figures.known(o); wear(o, null); }
  }
  // ---- Who comes, and when ----
  const fair = () => weather.rain < .12 && (weather.fog || 0) < .4 && !/storm|downpour|blizzard|flurries|dust|fog/.test(weather.kind) && !(snowfall.value > .2);
  const wanted = o => fair() && hours > 9.5 + o.late && hours < 18.4 + o.late * .5 && (!o.swims || day % 4 !== 3);
  const GATE = [X, -34.2], REAR = [166.9, -30.6], HOME = [166.9, -28.3], hutOf = o => huts[o.fem ? 1 : 0], put = (o, u, v) => { o.x = u; o.z = v; o.gait = null; };
  function wear(o, k) { o.wear = k; const nth = o.i >> 1; o.body.userData.attire = k ? outfits.pick(k, o.fem, nth + 6, day) : (o.fem ? ["lady", "maid", 0] : ["captain", 0, "smith"])[nth % 3] || outfits.pick("evening", o.fem, nth, day); }
  // They set off one after another and keep to their own side of the path.
  let setOff = 0; const lane = (o, p) => [p[0] + ((o.i % 3) - 1) * .62, p[1] - (o.i % 2) * .8];
  const front = (o, k = 1.75) => [o.u, o.v - HW - k];
  // Everything a visit is made of, as a list of legs: walk there, then do this for so long.
  function pick(o) { const r = Math.random(), n = o.swims ? [["sun", 1.2 + o.sun], ["swim", .8 + o.water], ["paddle", .7 + o.water], ["chat", .5 + o.talk], ["chair", .4], ["stroll", .4]] : [["stroll", 1.6], ["chat", 1.1], ["chair", .7]]; const L = n.filter(q => q[0] !== o.last), all = L.reduce((a, q) => a + q[1], 0); let k = r * all; for (const [name, w] of L) if ((k -= w) <= 0) { o.last = name; return begin(o, name); } }
  const taken = new Map();
  function begin(o, name) {
    o.act = name; o.peer = null; for (const [k, w] of taken) if (w === o) taken.delete(k); const dur = 22 + 26 * Math.random();
    if (name === "sun") { o.legs = [[o.towel.u, o.towel.v - 1.35]]; o.stay = dur * 1.6; }
    else if (name === "chair") { const c = chairs.find(c => !taken.has(c)); if (!c) return begin(o, "stroll"); taken.set(c, o); o.seat = c; o.legs = [[c.u, c.v - .95]]; o.stay = dur; }
    else if (name === "swim") { const u = o.x + (Math.random() - .5) * 6; o.lane = X + max(-10, min(10, u - X)); o.legs = [[o.lane, -52.5], [o.lane, -58.6]]; o.stay = dur; }
    else if (name === "paddle") { const s = Math.random() < .5 ? -1 : 1; o.legs = [[o.x, -51], [o.x, -53.2], [X + s * 11, -53.6], [X - s * 9, -53.2]]; o.stay = 3; }
    else if (name === "stroll") { const s = o.x < X ? 1 : -1; o.legs = [[o.x, -48.4], [X + s * 13, -48.7], [X - s * 6, -48.2]]; o.stay = 4; }
    else if (name === "chat") { const q = crew.filter(q => q !== o && ["sun", "chair", "paddle", "stroll", "chat"].includes(q.act) && !q.peer).sort((a, b) => hypot(a.x - o.x, a.z - o.z) - hypot(b.x - o.x, b.z - o.z))[0]; if (!q) return begin(o, "stroll"); o.friend = q; o.legs = [[q.x + (o.x > q.x ? 1.1 : -1.1), q.z - .5]]; o.stay = 14 + 8 * Math.random(); }
  }
  function change(o, want, next) { const h = hutOf(o); o.act = "hut"; o.want = want; o.after = next; o.legs = [front(h, 2.6)]; o.stage = 0; }
  function home(o) { o.act = "home"; o.peer = null; o.legs = [lane(o, [X, -40.5]), lane(o, GATE), REAR, HOME]; }
  function blocked_(u, v) { for (const o of huts) { const a = u - o.u, b = v - o.v; if (abs(a) < HW + .3 && abs(b) < HW + .3 && !(abs(a) < .5 && b < HW - .75 && o.open > .7)) return true; } for (const o of shades) if (hypot(u - o.u, v - o.v) < .26) return true; for (const c of chairs) if (abs(u - c.u) < .5 && abs(v - c.v) < .62) return true; return false; }
  const clear = (o, u, v) => o.stage === 1 || o.stage === 3 || !blocked_(u, v);
  const seen = o => { const dx = o.x - x, dz = o.z - z, d = hypot(dx, dz); return d < 60 && -(dx * sin(yaw) + dz * cos(yaw)) / (d || 1) > .3 && realm === "home" && !inside; };
  function floor_(o) { const h = huts.find(h => abs(o.x - h.u) < HW + .1 && abs(o.z - h.v) < HW + h.foot), base = max(ground(o.x, o.z), hotelPlot.near(o.x, o.z) ? hotelPlot.h + .05 : -9); if (!h) return base; const b = h.v - HW - o.z; return b < .1 ? h.y + .045 : mix(h.y + .045, base, min(1, b / h.foot)); }
  function walkTo(o, dt, pace) { const [u, v] = o.legs[0]; const go = manners.walk(o, u, v, dt, pace, clear); const d = hypot(u - o.x, v - o.z); if (d < (o.legs.length > 1 ? .5 : .12)) { o.legs.shift(); return !o.legs.length; } if (!go) { o.stuck = (o.stuck || 0) + dt; if (o.stuck > 6) { o.stuck = 0; if (o.act !== "hut" && o.act !== "home") { o.legs = []; return true; } put(o, u, v); } } else o.stuck = 0; return false; }
  function face(o, u, v, dt) { const e = PI + Math.atan2(u - o.x, v - o.z) - o.body.rotation.y; o.body.rotation.y += Math.atan2(sin(e), cos(e)) * (1 - Math.exp(-dt * 6)); }
  function live(o, dt) {
    const b = o.body, u = b.userData, hurry = weather.rain > .12 ? 2.1 : 1.15; u.pose = null; o.lift = 0; o.laid = false;
    if (o.act === "away") { if (wanted(o) && t > (o.next || 0) && t > setOff && hours > 8.5) { setOff = t + 6 + 9 * Math.random(); put(o, ...HOME); wear(o, null); o.legs = [REAR, lane(o, GATE), lane(o, [X, -40.5])]; o.act = "come"; } return; }
    if (!wanted(o) && !["home", "hut", "away"].includes(o.act)) { o.lane2 = 0; if (o.wear) change(o, null, "home"); else home(o); if (o.swimming) { o.swimming = false; } }
    if (o.act === "come") { if (walkTo(o, dt, 1.15)) { if (o.swims) change(o, "swim", "pick"); else pick(o); } }
    else if (o.act === "home") { if (o.legs.length) walkTo(o, dt, hurry); else if (!seen(o) || (o.linger = (o.linger || 0) + dt) > 2) { o.linger = 0; o.act = "away"; o.next = t + 20; } }
    else if (o.act === "hut") hutting(o, dt, hurry);
    else if (o.legs.length) { if (o.act === "chat" && o.friend && o.legs.length === 1) { const q = o.friend; o.legs[0] = [q.x + (o.x > q.x ? 1.1 : -1.1), q.z - (q.laid ? 1.2 : .3)]; if (["away", "hut", "home", "swim"].includes(q.act)) return pick(o); } if (walkTo(o, dt, o.act === "paddle" ? .8 : o.act === "stroll" ? 1.0 : 1.15)) { o.until = t + o.stay; o.start = t; } }
    else {
      if (o.act === "sun") { u.pose = "lie"; o.laid = true; } else if (o.act === "chair") { u.pose = "sit"; } else if (o.act === "swim") { swim_(o, dt); }
      else if (o.act === "chat") { const q = o.friend; if (["away", "hut", "home", "swim"].includes(q.act) || hypot(q.x - o.x, q.z - o.z) > 2.6) o.until = 0; else { o.peer = q; o.chatEnd = t + .5; face(o, q.x, q.z, dt); if (!q.laid && !q.legs.length && q.act !== "chair") { q.peer = o; q.chatEnd = t + .5; face(q, o.x, o.z, dt); } } } else face(o, o.x + .4 * sin(t * .2 + o.seed), o.z - 1, dt);
      if (t > o.until && !(o.act === "swim" && !ashore(o, dt))) { const s = o.act === "sun" ? [o.towel.u, o.towel.v - 1.35] : o.act === "chair" ? [o.seat.u, o.seat.v - .95] : null; if (s) put(o, ...s); pick(o); }
    }
    o.y = floor_(o); if (o.act === "paddle" && o.y < -.08 && t > (o.wade || 0) && o.gait?.v > .3 && hypot(o.x - x, o.z - z) < 24) { o.wade = t + .62; impacts.splash?.(V(o.x, waterLevel(o.x, o.z) + .02, o.z), .10); }
  }
  // In deep enough water they swim lengths along the shore and wade out where they went in.
  function swim_(o, dt) { o.body.userData.pose = "swim"; const s = Math.sin((t - o.start) * .19); o.dir ??= o.lane > X ? -1 : 1; o.swimV = mix(o.swimV || 0, .62, 1 - Math.exp(-dt * 1.4)); if ((o.x - X) * o.dir > 11) o.dir *= -1; const a = Math.atan2(o.dir, .35 * s - (o.z > -59.6 ? .5 : 0)); let e = a - (o.head ?? a); o.head = (o.head ?? a) + max(-dt, min(dt, Math.atan2(sin(e), cos(e)))); o.x += sin(o.head) * o.swimV * dt; o.z = max(-64, min(-58, o.z + cos(o.head) * o.swimV * dt)); if (Math.random() < dt * 1.1 && hypot(o.x - x, o.z - z) < 24) impacts.splash?.(V(o.x + sin(o.head) * .8, waterLevel(o.x, o.z) + .02, o.z + cos(o.head) * .8), .14); }
  function ashore(o, dt) { o.head = undefined; o.dir = undefined; o.swimV = 0; o.gait = null; return true; }
  function hutting(o, dt, pace) {
    const h = hutOf(o), [a, b] = front(h, 1.35); if (o.stage === 0) { const q = crew.filter(w => w !== o && w.act === "hut" && hutOf(w) === h && (w.stage > 0 || h.user === w)).length; if (o.legs.length) { walkTo(o, dt, pace); if (o.legs.length) return; } if (h.user && h.user !== o && crew.includes(h.user) && h.user.act === "hut") { face(o, h.u, h.v, dt); return; } if (abs(x - h.u) < HW && abs(z - h.v) < HW) return face(o, h.u, h.v, dt); h.user = o; o.stage = 1; o.legs = [[a, b], [h.u, h.v + .1]]; h.want = 1; return; }
    if (o.stage === 1) { if (o.legs.length === 1 && h.open < .8) { o.gait && manners.halt(o); face(o, h.u, h.v, dt); return; } if (o.legs.length && !walkTo(o, dt, 1)) return; h.want = 0; if (h.open < .02) { o.stage = 2; o.until = t + 3.5; if (hypot(h.u - x, h.v - z) < 14) foley.play("cloth", { at: o.body.position, gain: .3, rate: .8 }); } return; }
    if (o.stage === 2) { if (t < o.until) return; if (h.open > .02) return; wear(o, o.want); o.stage = 3; o.legs = [[a, b - .1], front(h, 2.4)]; h.want = 1; return; }
    if (o.legs.length === 2 && h.open < .8) { face(o, h.u, h.v - 5, dt); return; } if (walkTo(o, dt, 1)) { o.stage = 0; h.want = 0; h.user = null; if (o.after === "home") home(o); else pick(o); } else if (o.legs.length === 1) h.want = 0;
  }
  // Someone far off is simply where the hour puts them.
  function settle(o) { o.legs = []; o.peer = null; o.stage = 0; o.gait = null; for (const h of huts) if (h.user === o) { h.user = null; h.want = 0; } if (!wanted(o)) { o.act = "away"; wear(o, null); return; } if (o.swims) wear(o, "swim"); if (o.act === "away" || o.act === "come" || o.act === "home" || o.act === "hut") { put(o, X - 8 + 2.1 * o.i, -47); pick(o); if (o.act === "swim") { put(o, ...o.legs.at(-1)); } else if (o.legs.length) put(o, ...o.legs.at(-1)); o.legs = []; o.until = t + o.stay; o.start = t; o.y = floor_(o); } }
  function show(o, dt, far) {
    const b = o.body, u = b.userData; b.visible = o.act !== "away" && !u.defeated && far < 78 && realm === "home" && !inside; if (!b.visible || u.limp) return; b.rotation.order = "YXZ";
    if (u.pose === "lie") { const c = o.towel, y0 = hy(c.u, c.v); b.position.set(c.u, hy(c.u, c.v - .86) + .15, c.v - .86); b.rotation.set(PI / 2 - .08, 0, 0); return; }
    if (u.pose === "sit") { b.position.set(o.seat.u, hy(o.seat.u, o.seat.v) - .06, o.seat.v + .02); b.rotation.set(0, 0, 0); return; }
    if (u.pose === "swim") { const f = o.head ?? 0; b.position.set(o.x - sin(f) * .85, waterLevel(o.x, o.z) - .10 + .02 * sin(t * 2.6 + o.seed), o.z - cos(f) * .85); b.rotation.set(-PI / 2 + .10, f + PI, 0); return; }
    b.rotation.x = b.rotation.z = 0; b.position.set(o.x, o.y, o.z);
  }
  function frame(dt) {
    const d = hypot(X - x, Z - z); if (realm !== "home" || !craft.mat || !figures.loaded || !hotel.sign) { g.visible = false; for (const o of crew) o.body.visible = false; return; } if (!built) { if (d > 260) return; raise(); } g.visible = d < 380;
    for (const h of huts) { const mine = abs(x - h.u) < .75 && abs(z - h.v + HW) < .9; if (h.want && !h.user && t > h.until && !mine) h.want = 0; const was = h.open; h.open = h.want ? min(1, was + dt * 2.6) : mine && was > .5 && !h.user ? was : max(0, was - dt * 1.9); if (was !== h.open && d < 60) { h.leaf.rotation.y = smooth(h.open) * 1.75; if ((!was || !h.open) && hypot(x - h.u, z - h.v) < 16) foley.play("latch", { at: h.leaf.position, gain: .2, rate: .9 }); } }
    if (dt) for (const o of crew) { if (o.body.userData.defeated || o.body.userData.limp) continue; if (d > 105) { if (t > (o.tick || 0)) { o.tick = t + 3 + o.i * .2; settle(o); } } else live(o, dt); } for (const o of crew) show(o, dt, hypot(o.x - x, o.z - z));
    on = false; const f = surface(x, z, y); if (f > -9 && abs(y - f) < .3) on = "stepWood";
  }
  function surface(u, v, h = y) { if (!built) return -Infinity; for (const o of huts) { const a = abs(u - o.u), b = o.v - HW - v; if (a < HW && abs(v - o.v) < HW) return o.y + .045; if (a < .6 && b >= 0 && b < o.foot) return mix(o.y + .045, ground(u, v), b / o.foot); } return -Infinity; }
  function wall(u, v, h = y) { if (!built || !beachPlot.near(u, v, 2)) return false; const r = .24; for (const o of huts) { if (h > o.y + 2.6) continue; const a = abs(u - o.u), b = v - o.v; if (a < HW + r && abs(b) < HW + r && !(a < HW - r && b < HW - .55 && b > -HW + r) && !(a < .51 - .18 && b < 0 && o.open > .6)) return true; } if (h < 3) for (const o of shades) if (hypot(u - o.u, v - o.v) < r) return true; for (const c of chairs) if (h < hy(c.u, c.v) + .6 && abs(u - c.u) < .3 + r && abs(v - c.v) < .45 + r) return true; return false; }
  const spot = () => built && huts.find(o => abs(x - o.u) < .95 && abs(z - o.v + HW) < 1.35);
  function use() { const o = spot(); if (!o) return false; if (o.want) { o.want = 0; return true; } if (o.user) { foley.play("latch", { gain: .4, rate: .8 }); say("Occupied · Someone is changing"); return true; } o.want = 1; o.until = t + 6; return true; }
  return annex.add({ name: "Meridian Sands", frame, surface, wall, use, hint: () => { const o = spot(); return o ? "E · " + (o.want ? "Close" : "Open") + " the door · " + (o.sex === "men" ? "Men" : "Women") : ""; }, crew, huts, fair, plot: beachPlot, raise, settle: () => crew.forEach(settle), get on() { return on; }, get built() { return built; } });
})();
