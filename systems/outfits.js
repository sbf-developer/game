// What people wear besides their everyday clothes. A dozen shared garments, each
// worn in many colours and patterns: the figure shader dyes and prints them, so a
// new look costs a line here and no memory. An outfit is written "garment/look".
const outfits = (() => {
  const PLAIN = 0, STRIPE = 1, BAND = 2, CHECK = 3, DOTS = 4, PAIR = 5, LACE = 6; // PAIR: the upper piece in the first colour, the lower in the second
  const looks = {
    // Men's underwear: loose boxers, a vest with short trunks, long drawers.
    underM: [[0xb9c9dc, STRIPE, 0xf1ede2], [0xf1ede2], [0x8f2f2f, CHECK, 0xe6dcc8], [0x5f7f8c], [0x2c3f63, DOTS, 0xdfe3ea], [0x1f6f7a, STRIPE, 0xe9e2c8], [0xc8683a], [0x2f5d3f, CHECK, 0xd9cf9f]],
    vestM: [[0xefeae0], [0x27334d], [0x6f7478], [0x7b2a30, STRIPE, 0xd9c9b0], [0x4f6a52]],
    longsM: [[0xe9e1cf], [0x9a3a32], [0x8d9398, STRIPE, 0xdfdcd2], [0x5b6b86]],
    // Women's: camisole and drawers, bra and briefs, slip, short top and shorts.
    underF: [[0xf2ecdf], [0xb7cbdc], [0xdcb0b0], [0xc9d3b4, DOTS, 0xf5f1e4]],
    setF: [[0x2a3658], [0xeee6d8], [0x7c2536], [0xb9a2c8], [0x3f6f66], [0xd9b48f], [0xe2694f], [0x1f8f98], [0x24335c, BAND, 0xf0ece0], [0xd8a62f, PAIR, 0x274a63], [0xb23a48, DOTS, 0xf6efe0], [0x4d7f52, CHECK, 0xefe8d0], [0xcdbfa8, LACE, 0xf7f1e4], [0x0c0c10, LACE, 0x34343c], [0x4a0f1e, LACE, 0x92334a], [0x141d3a, LACE, 0x44558a]],
    slipF: [[0xc99aa0], [0x2f5548], [0xeee4d0], [0x3b4570], [0x8a3546], [0xc4a9a2, LACE, 0xf3e4dc], [0x101014, LACE, 0x3a3a42]],
    topF: [[0x9aa3aa, STRIPE, 0xeeeae0], [0x3c8088], [0xf0e6da], [0x8b6fa8], [0xd79a74, PAIR, 0x5c6f7c]],
    // For the water.
    swimM: [[0x23365e], [0xb2392f], [0x1f7f86, STRIPE, 0xf0ead8], [0xd9982f], [0x2d3a3f, CHECK, 0x8fa9a6]],
    bathM: [[0x22335a, BAND, 0xefe9da], [0xa8322c, BAND, 0xefe9da], [0x24282d], [0x2f6a55, BAND, 0xe8dfb8]],
    swimF: [[0x22335a], [0x7b2434], [0x2c5a4c], [0x2f3036]],
    tankF: [[0x1e2c4d], [0x9c2b34, DOTS, 0xf4ecdc], [0x1f6b58], [0x1c4f78, BAND, 0xeee8d8], [0x6a2f63], [0xd4623d]],
    // For bed.
    nightM: [[0xefe9da], [0xa9bdd2, STRIPE, 0xf1ede2], [0xb9beb4], [0xb0524a, STRIPE, 0xe9dcc6], [0x8fa08c, CHECK, 0xe8e4d4], [0xd8c39a]],
    nightF: [[0xf0eadc], [0xc2b2d2], [0xafc6d6, DOTS, 0xf5f2ea], [0xe0b9ae], [0xb9cba9]],
    // For the evening. The first of each is the cloth it was cut from.
    suit: [[0x1b1d23], [0x1c2747], [0x3a2320], [0x2d3a33], [0x4a4a50]],
    gown: [[0x1f5a4c], [0x7a1f33], [0x243a7a], [0x5a2c62], [0xa9762a], [0x23252e]],
  };
  // Neighbours in these lists differ in cut as well as in colour.
  const racks = {
    under: ["underM/0 vestM/1 longsM/0 underM/2 vestM/0 longsM/2 underM/3 vestM/3 longsM/1 underM/4 vestM/4 underM/1 longsM/3 vestM/2",
      "setF/12 slipF/0 underF/0 setF/13 topF/0 setF/0 slipF/5 underF/1 setF/14 topF/1 setF/2 slipF/1 setF/15 topF/4 slipF/6 setF/3 slipF/2 underF/3 setF/4 topF/3 slipF/3 setF/1 underF/2 setF/5 slipF/4 topF/2"],
    swim: ["swimM/0 bathM/0 underM/5 swimM/1 bathM/2 swimM/2 underM/6 bathM/1 swimM/3 underM/7 bathM/3 swimM/4",
      "setF/6 tankF/0 swimF/0 setF/8 tankF/1 swimF/1 setF/7 tankF/2 setF/9 tankF/3 swimF/2 setF/10 tankF/4 setF/11 tankF/5 swimF/3"],
    night: ["nightM/0 nightM/1 nightM/2 nightM/3 nightM/4 nightM/5", "nightF/0 nightF/1 nightF/2 nightF/3 nightF/4"],
    evening: ["suit/0 suit/1 suit/2 suit/3 suit/4", "gown/0 gown/1 gown/2 gown/3 gown/4 gown/5"],
  };
  for (const k in racks) racks[k] = racks[k].map(s => s.split(" "));
  const made = {};
  // The garment to load, its two colours and the print.
  function of(name) {
    if (!name) return null; if (name in made) return made[name];
    const [garment, n] = name.split("/"), L = looks[garment]?.[+n || 0];
    return made[name] = L ? { garment, a: new T.Color(L[0]), print: L[1] || PLAIN, b: new T.Color(L[2] ?? L[0]) } : null;
  }
  // One of each for the n-th man or woman of a party on a given day. No two in a
  // party match while the rack lasts, and tomorrow they wear something else.
  const pick = (kind, fem, n, date) => { const r = racks[kind][fem ? 1 : 0], s = kind === "under" || kind === "swim" ? 5 : 1; return r[(n + date * s) % r.length]; };
  // From far off a print is only its average.
  const hue = o => o.print ? o.a.clone().lerp(o.b, o.print === DOTS ? .15 : o.print === CHECK || o.print === LACE ? .4 : .5) : o.a;
  return { looks, racks, of, pick, hue };
})();
