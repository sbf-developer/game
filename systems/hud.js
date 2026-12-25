const dial = radar.getContext("2d"),
  paper = document.createElement("canvas");
paper.width = paper.height = 64;
const paint = paper.getContext("2d");
let dialStamp = "",
  lastDial = -1,
  freeCursor = false;
function miniMap() {
  if (t - lastDial < 0.09) return;
  lastDial = t;
  const u = realm === "home" ? x : groundPilot.x,
    v = realm === "home" ? z : groundPilot.z;
  const a = Math.round(u / 6) * 6,
    b = Math.round(v / 6) * 6;
  const stamp = realm + "/" + a + "/" + b;
  if (stamp !== dialStamp) {
    dialStamp = stamp;
    for (let i = 0; i < 64; i++)
      for (let j = 0; j < 64; j++) {
        const h =
          realm === "home" ? ground(a + (i - 32) * 2, b + (j - 32) * 2) : 0;
        paint.fillStyle =
          realm === "city"
            ? "#345464"
            : h < -4
              ? "#14516a"
              : h < 0
                ? "#268590"
                : h < 1
                  ? "#e1bc81"
                  : h < 6
                    ? "#759651"
                    : h < 13
                      ? "#4a7146"
                      : h < 24
                        ? "#888375"
                        : "#eee6cc";
        paint.fillRect(i, j, 1, 1);
      }
  }
  dial.drawImage(paper, -28 + (a - u) * 2, -28 + (b - v) * 2, 256, 256);
  const marker = (px, pz, color, size) => {
    const dx = 100 + (px - u) * 2,
      dz = 100 + (pz - v) * 2;
    dial.fillStyle = color;
    dial.fillRect(dx - size, dz - size, size * 2, size * 2);
    dial.strokeStyle = "#1d302d";
    dial.lineWidth = 1.6;
    dial.strokeRect(dx - size, dz - size, size * 2, size * 2);
  };
  if (realm === "home") {
    for(const a of railway.stations) marker(a.x,a.z,"#ffb428",5);
    marker(foundry.plot.x,foundry.plot.z,"#ff6a2a",5);marker(hotelPlot.x,hotelPlot.z,"#f3e6c4",5);marker(farmPlot.x,farmPlot.z,"#8fc65a",5);marker(museumPlot.x,museumPlot.z,"#c9a7e8",5);marker(millPlot.x,millPlot.z,"#7fc4dc",5);marker(junglePlot.x,junglePlot.z,"#1f8f4a",6);
    for (const c of chunks.values())
      if (hypot(c.a * 32 + 16 - u, c.b * 32 + 16 - v) < 76) {
        for (const o of c.objects)
          if (o.door || o.name === "Market")
            marker(
              o.x,
              o.z,
              o.cave ? "#87e6ff" : o.name === "Market" ? "#ffcd49" : "#ffedd0",
              o.keep ? 8 : 4,
            );
        for (const npc of c.actors)
          if (npc.name === "Wayfarer") marker(npc.x, npc.z, "#5affce", 2.8);
      }
    for (const c of liners) {
      const dx=c.g.position.x-u, dz=c.g.position.z-v;
      if(hypot(dx,dz)>115&&c!==zeppelin&&c!==submarine)continue;
      const scale=min(1,43/max(1,hypot(dx,dz)));
      marker(u+dx*scale,v+dz*scale,c.air?"#ffd144":"#22efff",6);
    }
    for (const b of airFleet)
      marker(b.g.position.x, b.g.position.z, "#ff8541", 5);
    for (const [row, end] of piers) marker(end, row, "#74e6ff", 5);
    for (const s of flotilla) {
      if (s.hp <= 0) continue;
      const dx = s.g.position.x-u, dz = s.g.position.z-v;
      const scale = min(1,44/max(1,hypot(dx,dz)));
      const flagship = s.g.scale.x > 1.5;
      if (scale === 1 || flagship)
        marker(u+dx*scale,v+dz*scale,s.id===s.edge.a?"#ff633f":"#b9a2ff",flagship?6:3);
    }
    marker(brig.position.x, brig.position.z, "#b7f4ff", 6);
    const field = wars.battle;
    if (field) {
      const dx = field.x - u, dz = field.z - v, k = min(1, 42 / max(1, hypot(dx, dz)));
      marker(u + dx * k, v + dz * k, "#ff2f1f", 7 + 1.5 * sin(t * 4));
    }
    marker(-4, 6, "#ff5577", 5);
    if (campsite) marker(campsite.x, campsite.z, "#ff9954", 5);
    for (const o of builds) marker(o.x, o.z, "#ffd56d", 4);
  } else {
    for (const o of skyline) marker(o.u, o.v, "#86b7bc", o.r * 1.6);
    for (const { collider: o } of districts.values())
      if (o) marker(o.u, o.v, "#86b7bc", o.r * 1.6);
    for (const npc of citizens)
      marker(npc.position.x, npc.position.z, "#62ffd1", 3);
  }
  dial.save();
  dial.translate(100, 100);
  trackMark(dial, 2, 87, 87);
  dial.rotate(-yaw);
  dial.beginPath();
  dial.moveTo(0, -16);
  dial.lineTo(10, 10);
  dial.lineTo(0, 6);
  dial.lineTo(-10, 10);
  dial.closePath();
  dial.fillStyle = "#ffcc59";
  dial.lineWidth = 3;
  dial.strokeStyle = "#272527";
  dial.stroke();
  dial.fill();
  dial.restore();
}
const packGlyph =
  '<svg viewBox="0 0 64 64" fill="#946039" stroke="#fdd899" stroke-width="3"><rect x="21" y="6" width="22" height="19" rx="8"/><rect x="11" y="15" width="42" height="41" rx="10"/><path d="M12 27Q32 37 52 27M20 39H44V50H20Z"/><path d="M32 26V37" stroke-width="6"/></svg>';
const journalGlyph =
  '<svg viewBox="0 0 64 64" stroke="#f2d394" fill="#476b65" stroke-width="3"><path d="M10 9H49L55 52H16Z"/><path d="M19 11L24 50M27 21H44M28 27H43M29 33H38"/></svg>';
function hudFrame() {
  const skyward = !!ascend || realm === "space";
  const local =
    ((realm === "home" && !inside) || (realm === "city" && !tower)) && !skyward;
  supply.hidden = !local;
  wallet.textContent = "◈ " + crowns;
  if (local) miniMap();
  belt.hidden =
    !local || (glide && realm === "home") || (sailing && realm === "home");
  if (belt.hidden) return;
  const state = [realm, powder.kind, powder.left, bladeAlt,gunAlt,tool, pickSlot, pickEquipped, ...owned].join();
  if (belt.dataset.state === state) return;
  belt.dataset.state = state;
  belt.innerHTML =
    tools
      .map((label, i) =>
        i===pickSlot && realm==="home"
          ? '<button title="Pickaxe" data-slot="'+i+'" class="'+(pickEquipped?"chosen":"")+'">'+pickGlyph+'<kbd>'+(i+1)+'</kbd></button>'
          : owned[i]
          ? '<button title="' +
            (i===4&&bladeAlt?"Knife":i===6&&gunAlt?gunTitle[gunName()]:label) +
            '" data-slot="' +
            i +
            '" class="' +
            (!pickEquipped && i === tool ? "chosen" : "") +
            '">' +
            (i ? icon(i + 4) : journalGlyph) +
            "<kbd>" +
            (i < 9 ? i + 1 : i === 9 ? "0" : "–") +
            "</kbd></button>"
          : "",
      )
      .join("") +
    (realm === "home" ? '<button title="' + powder.kinds[powder.kind].name + ' · click to change" data-slot="bomb">' + (showcase.thumb(powder.kinds[powder.kind].model) ? '<img alt="" src="' + showcase.thumb(powder.kinds[powder.kind].model) + '" style="width:34px;height:26px;object-fit:contain">' : "") + "<kbd>" + powder.left + "</kbd></button>" : "") +
    '<button title="Inventory" data-slot="pack">' +
    packGlyph +
    "<kbd>I</kbd></button>";
}
function cursorMode(on) {
  freeCursor = on;
  keys = {};
  if (on && document.pointerLockElement) document.exitPointerLock();
  else if (!on && active && satchel.hidden) lock();
}
belt.onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.slot === "bomb") powder.choose();
  else if (b.dataset.slot === "pack") packKey("KeyI");
  else if (!carried) {
    focusView(false);
    selectShortcut(Number(b.dataset.slot));
    if (!pickEquipped && !tool && realm === "home") {
      toggleJournal();
    }
  }
};
