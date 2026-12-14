// Run in a fresh browser session with the game started.
() => {
  const check = (v, name) => { if (!v) throw Error(name); };
  const town = chunks.get("0,-1");
  const npc = town.actors.find(o=>o.role==="Princess");
  const caption = document.getElementById("dialogueCaption");
  npc.body.visible = true;
  x=npc.x; y=npc.y; z=npc.z;
  npc.body.position.set(x,y,z);
  const a=dialogue.profile(npc), b=dialogue.profile({...npc,x:x+12});
  check(a.pitch===b.pitch && a.rate===b.rate && a.voice===b.voice,"stable voice");
  bag.Herbs=1;
  talk(npc);
  check(!caption.hidden && caption.textContent.includes("Trade one herb"),"offer");
  check(caption.children[2].textContent.includes("Press E"),"trade instruction");
  talk(npc);
  check(!bag.Herbs && caption.textContent.includes("timber"),"trade");
  soundLevel=0;
  dialogue.stop();
  talk(npc);
  check(!caption.hidden && caption.textContent.includes("battlements"),"muted subtitles");
  check(!speakingFace.value.w,"silent mouth");
  t+=10;
  dialogue.frame();
  check(caption.hidden,"subtitle timeout");
  pause();
  check(caption.hidden && !speakingFace.value.w,"pause");
  return "PASS";
};
