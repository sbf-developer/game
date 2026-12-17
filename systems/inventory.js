const emblems = [
  '<path fill="#ed8052" d="M32 23Q12 11 11 32T25 54L32 51Q48 62 53 34Q54 12 32 23Z"/><path fill="#95ce87" d="M31 22Q29 5 52 8Q46 21 31 22Z"/><path d="M31 23L26 10M18 36Q16 30 22 27"/>',
  '<path fill="#a96339" d="M6 38L39 9Q56 5 56 24L24 54Z"/><circle fill="#e1a66b" cx="16" cy="45" r="11"/><circle cx="16" cy="45" r="5"/><path d="M19 30L39 13M29 40L46 25"/>',
  '<path fill="#859cac" d="M5 42L18 17L38 10L55 24L59 44L33 54Z"/><path fill="#b9ced5" d="M18 17L38 10L44 28L24 35Z"/><path d="M24 35L33 54M44 28L55 24"/>',
  '<path fill="#6bb98c" d="M28 34Q7 36 8 13Q30 18 28 34M32 27Q32 6 55 6Q49 29 32 27M23 49Q32 31 52 35Q44 54 23 49"/><path d="M16 58L39 18"/>',
  "",
  '<path d="M18 46L46 14M40 11L48 19Q62 5 40 11Z" stroke-width="4"/><path fill="#92becd" d="M5 57L11 37L21 30L34 43L26 53Z"/>',
  '<path fill="#b56e40" d="M23 19L16 8L45 8L40 19Q71 57 32 56Q-5 57 23 19Z"/><path d="M20 20L45 18M31 45Q22 38 32 29Q42 36 31 45Z"/>',
  '<path d="M12 56L47 10" stroke="#d49660" stroke-width="6"/><path fill="#93baca" d="M26 8L53 24L55 42Q37 42 21 24L35 17Z"/>',
  '<path fill="#c6e8ed" d="M17 39L44 10L58 5L53 20L24 46Z"/><path d="M10 52L22 40M12 33L31 52" stroke-width="5"/>',
  '<path d="M6 15Q52 10 49 58L6 15M9 55L53 11M44 11L53 11L53 20"/><path d="M6 15Q52 10 49 58" stroke="#bf8153" stroke-width="5"/>',
  ...["#c98957", "#62c7c7", "#97a9de"].map(
    (c, i) =>
      '<path fill="' +
      c +
      '" d="M5 48L19 34L24 35L40 17L47 25L29 42L23 43L14 58Z"/><path d="M42 20L56 6M28 35L32 43" stroke-width="4"/>' +
      (i
        ? '<circle fill="' + c + '" cx="35" cy="28" r="' + (4 + i) + '"/>'
        : ""),
  ),
  '<circle cx="32" cy="32" r="20" fill="#284459"/><path d="M32 4V60M4 32H60"/><circle cx="32" cy="32" r="5" fill="#98dff9"/>',
  '<path d="M10 55L50 12" stroke="#cf9957" stroke-width="7"/><path d="M13 8Q46 18 55 50L13 8M23 41L13 8M23 41L55 50" stroke-width="3"/>',
];
const itemTitle = (i) => (i < 4 ? goods[i] : i===8&&bladeAlt?"Knife":i===10&&gunAlt?"Revolver":tools[i - 4]);
const heldCount = (i) => (i < 4 ? bag[goods[i]] : Number(owned[i - 4]));
const icon = (i) =>
  '<svg aria-hidden="true" viewBox="0 0 64 64" stroke="#ffe2ad" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
  emblems[i] +
  "</svg>";
// The pick borrows one shortcut. The original item remains owned and tradable.
const pickGlyph='<svg viewBox="0 0 64 64"><path d="M12 56L41 17" stroke="#ba8048" stroke-width="6"/><path d="M11 9Q47 0 57 43L35 20Z" fill="#aec6cc"/></svg>';
let pickSlot=null, choosingPick=false;
function selectShortcut(i){
  if(i===pickSlot && realm==="home")return equipPick();
  if(!owned[i])return say("Recover your "+tools[i]+" with E");
  pickEquipped=false;
  tool=i;
}
function choosePickKey(k){
  if(k==="Escape"||k==="Backspace"){
    choosingPick=false;drawPack();
  }else if(k==="KeyI")closePack();
  else if(/^Digit[2-9]$/.test(k)){
    const i=Number(k.at(-1))-1;
    if(i>6 && !owned[i])return true;
    pickSlot=i;
    closePack();
    equipPick();
  }
  return true;
}
function drawShortcuts(){
  satchel.innerHTML='<header><strong>Assign pickaxe</strong><button data-key="Escape">Back</button></header>'+
    '<p>Choose a shortcut. The replaced item stays in your pack. Equip it there to restore its shortcut.</p>'+
    '<div class="slots">'+tools.map((label,i)=>{
      if(!i||i>8||i>6&&!owned[i])return "";
      const current=i===pickSlot;
      return '<button data-key="Digit'+(i+1)+'" class="'+(current?"focus":"")+'"><kbd>'+(i+1)+'</kbd>'+
        (current?pickGlyph:owned[i]?icon(i+4):"")+'<span>'+(current?"Pickaxe":owned[i]?label:"Empty")+'</span></button>';
    }).join("")+'</div><p>Press a number or click a slot　·　Esc Back</p>';
}
function closePack() {
  choosingPick=false;
  freeCursor = false;
  satchel.hidden = true;
  if (active && !document.pointerLockElement) lock();
}
function drawPack() {
  if(choosingPick)return drawShortcuts();
  wallet.textContent = "◈ " + crowns;
  const i = selection,
    held = heldCount(i);
  const button = (key, title, ok = true) =>
    '<button data-key="' +
    key +
    '" ' +
    (ok ? "" : "disabled") +
    ">" +
    title +
    "</button>";
  const tiles = emblems
    .map((shape, k) =>
      !shape
        ? ""
        : '<button data-index="' +
          k +
          '" class="' +
          (k === i ? "focus" : "") +
          '" aria-pressed="' +
          (k === i) +
          '">' +
          icon(k) +
          "<span>" +
          itemTitle(k) +
          "</span><em>" +
          (k < 4
            ? "×" + heldCount(k)
            : k === tool + 4
              ? "◆"
              : heldCount(k)
                ? "✓"
                : "–") +
          "</em></button>",
    )
    .join("");
  const available =
    shop &&
    stockList().includes(i) &&
    (i < 4 ? shop.stock[i] : !held && !drops.some((o) => o.k === i - 4));
  satchel.innerHTML =
    "<header><strong>" +
    (shop ? shopName() : "Traveller’s pack") +
    "</strong><span>◈ " +
    crowns +
    " crowns　·　" +
    equipmentCount() +
    "/" +
    capacity +
    " slots</span>" +
    button("KeyI", "Close ×") +
    '</header><main><div class="items">' +
    tiles +
    (!shop&&realm==="home"?[4,6].map(k=>owned[k]?'<button data-variant="'+k+'">'+icon(k+4)+'<span>'+(k===4?(bladeAlt?'Sword':'Knife'):(gunAlt?'Crown rifle':'Revolver'))+'</span><em>Swap '+(k+1)+'</em></button>':"").join(""):"") +
    (realm==="home"?["Skis","Snowboard"].map((kind,j)=>
      '<button data-winter="'+kind+'"><svg viewBox="0 0 64 64" fill="'+(j?"#309fae":"#d95635")+'" stroke="#ffe0a6" stroke-width="2" transform="rotate(32)">'+
      (j?'<rect x="22" y="3" width="20" height="58" rx="10"/><path d="M22 18L42 23M22 42L42 47"/>':'<rect x="19" y="3" width="8" height="58" rx="4"/><rect x="36" y="3" width="8" height="58" rx="4"/>')+
      '</svg><span>'+kind+'</span><em>'+(alps.kit===kind?"Stow":"Fit")+'</em></button>').join(""):"") +
    (realm==="home"?'<button data-pick="true">'+pickGlyph+'<span>Pickaxe</span><em>'+(pickSlot===null?"Assign":"Slot "+(pickSlot+1))+'</em></button>':"")+
    '</div><div class="detail">' +
    icon(i) +
    "<strong>" +
    itemTitle(i) +
    "</strong><span>" +
    (i < 4 ? held + " in pack" : held ? pickSlot===i-4 ? "In pack · Equip to restore slot "+(i-3) : "Slot " + (i - 3) : "Not carried") +
    "</span>" +
    (i > 4
      ? button("Enter", "Equip", held)
      : i === 0
        ? button("KeyZ", "Eat", held && energy < 100)
        : "") +
    (shop
      ? button(
          "KeyB",
          available
            ? "Buy  ◈ " + price(i)
            : held && i > 4
              ? "Owned"
              : "Out of stock",
          available &&
            crowns >= price(i) &&
            (i < 4 || equipmentCount() < capacity),
        ) + button("KeyS", "Sell  ◈ " + Math.floor(price(i) * 0.56), held)
      : "") +
    button(
      "KeyX",
      receipt.startsWith("Confirm")
        ? "Confirm discard"
        : i > 4 && realm === "home"
          ? "Drop"
          : "Discard",
      held,
    ) +
    '</div></main><p aria-live="polite">' +
    (receipt ||
      (shop
        ? "Select an item to buy or sell"
        : "Select an item · Trade near a merchant")) +
    "　·　I Close<br />" +
    mineLabel() +
    "</p>";
}
satchel.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if(button.dataset.variant){const k=+button.dataset.variant;return variant(k,k===4?!bladeAlt:!gunAlt);}
  if(button.dataset.winter)return alps.wear(button.dataset.winter);
  if (button.dataset.pick) {
    choosingPick=true;drawPack();
    return;
  }
  if (button.dataset.key) packKey(button.dataset.key);
  else {
    selection = Number(button.dataset.index);
    receipt = "";
    drawPack();
  }
});
