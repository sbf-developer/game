// Native speech is a single channel. A direct conversation always takes priority.
const dialogue = (() => {
  const panel = document.getElementById("voicePanel");
  const status = document.getElementById("voiceStatus");
  const caption = document.getElementById("dialogueCaption");
  const level = document.getElementById("voiceLevel");
  const chatter = document.getElementById("voiceChatter");
  const fields = [...panel.querySelectorAll("select")];
  const synth = window.speechSynthesis;
  const supported = !!(synth && window.SpeechSynthesisUtterance);
  const position = new T.Vector3();
  let voices = [], current, nextChat = 18, followUp, captionUntil = 0;
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem("evermere.voices")) || {}; } catch {}
  level.value = saved.level ?? 2;
  chatter.checked = saved.chatter ?? true;
  function save() {
    try { localStorage.setItem("evermere.voices", JSON.stringify(saved)); } catch {}
  }
  function updateLevel() {
    document.getElementById("voiceControl").textContent =
      "F9 · Voices " + (supported ? ["off","low","on"][level.value] : "unavailable");
    saved.level = +level.value;
    save();
  }
  function refresh() {
    if (!supported) {
      status.textContent = "Speech unavailable in this browser. Subtitles are on.";
      return;
    }
    voices = synth.getVoices().filter(v => v.localService || /^en\b/i.test(v.lang));
    for (const field of fields) {
      field.replaceChildren(new Option("Automatic",""));
      for (const v of voices)
        field.add(new Option(v.name + (v.localService ? "" : " · online"),v.voiceURI));
      if (voices.some(v=>v.voiceURI===saved[field.id])) field.value = saved[field.id];
    }
    status.textContent = !voices.length ? "Waiting for browser voices…"
      : !voices.some(v=>/^en\b/i.test(v.lang))
      ? "No English voice detected. Using " + voices[0].name + "."
      : "Automatic prefers local English voices. Online voices may send lines to the browser’s speech service.";
  }
  // The Web Speech API provides names and locales, but no gender property.
  function profile(actor) {
    const role = actor.role;
    const female = role === "Queen" || role === "Princess" ||
      (role !== "Royal guard" && actor.body?.userData.feminine);
    const field = fields[female ? 1 : 0];
    const seed = hash(actor.ox ?? actor.x ?? 0, actor.oz ?? actor.z ?? 0);
    const region = actor.region ?? 0;
    const selected = voices.find(v => v.voiceURI === field.value);
    const english = voices.filter(v => /^en\b/i.test(v.lang));
    const pool = english.length ? english : voices;
    const high = /\b(female|zira|hazel|susan|jenny|aria|sonia|libby|samantha|victoria|karen|moira|tessa|sara|michelle|ana|helle|emma|ava|serena|natasha|salli)\b/i;
    const low = /\b(male|david|mark|george|guy|ryan|daniel|alex|fred|james|ravi|roger|andrew|brian|eric|liam|christopher|thomas)\b/i;
    const score = v => (v.localService ? 5 : 0) +
      ((female ? high : low).test(v.name) ? 4 : (female ? low : high).test(v.name) ? -3 : 0) +
      (/natural|premium|enhanced/i.test(v.name) ? 1 : 0);
    const best = Math.max(...pool.map(score));
    const matches = pool.filter(v => score(v) === best);
    const voice = selected || matches[(floor(seed*matches.length)+region)%matches.length];
    const elder = ["Wizard","Monk"].includes(role);
    const firm = ["Knight","Royal guard","Sailor","Dwarf"].includes(role);
    const lively = ["Clerk","Bard","Courier","Innkeeper"].includes(role);
    const mismatch = voice && (female ? low : high).test(voice.name);
    const pitch = (female ? 1.04 : 0.97) + (mismatch ? (female ? 0.11 : -0.1) : 0)
      + (seed-0.5)*0.12 - (firm || elder ? 0.065 : 0);
    const rate = (elder ? 0.84 : lively ? 1.04 : role==="Queen" ? 0.89 : 0.96)
      + (seed-0.5)*0.09 + [0,-0.025,0.015,0.025][region%4];
    return {voice,pitch,rate};
  }
  function stop(clear = true) {
    const prior = current;
    current = followUp = null;
    if (prior) {
      clearTimeout(prior.timer);
      synth.cancel();
    }
    speakingFace.value.w = 0;
    if (clear) caption.hidden = true;
  }
  function distance(actor) {
    if (!actor?.body) return 0;
    actor.body.getWorldPosition(position);
    return inside ? hypot(position.x-roomX,position.z-roomZ) :
      hypot(position.x-x,position.y-y,position.z-z);
  }
  function speak(actor,line,options={}) {
    const {ambient=false,preview=false,note=""} = options;
    if (!preview && (!active || document.hidden)) return;
    stop();
    const d = distance(actor);
    if (!preview) {
      if (!ambient) {
        nextChat = t+18;
        if (actor.id) actor.wait = max(actor.wait || 0,t+5);
      }
      caption.children[0].textContent = actor.label || personalName(actor) +
        (actor.role ? " · "+actor.role : "");
      caption.children[1].textContent = line;
      caption.children[2].textContent = note;
      caption.hidden = false;
      captionUntil = t + max(4,line.length/12);
    }
    if (!supported || !soundLevel || !+level.value || document.hidden) {
      if (preview) status.textContent = supported ? "Turn on both sound and voices to preview." : "Speech unavailable.";
      return;
    }
    const {voice,pitch,rate} = profile(actor);
    const u = new SpeechSynthesisUtterance(line);
    if (voice) u.voice = voice;
    u.lang = voice?.lang || "en-US";
    u.rate = rate;
    u.pitch = pitch;
    u.volume = (prefs.master * prefs.voices) / 1e4 * (soundLevel === 1 ? 0.42 : 1) * (+level.value === 1 ? 0.38 : 1) *
      (ambient ? 0.48 : 1) * max(0.12,1-max(0,d-1.6)/8);
    const state = current = {actor,preview,ambient,room:inside,u,playing:false};
    const finish = error => {
      if (current !== state) return;
      clearTimeout(state.timer);
      current = null;
      speakingFace.value.w = 0;
      if (error) {
        status.textContent = "Speech unavailable ("+error+"). Subtitles remain on.";
        followUp = null;
      } else if (preview) {
        status.textContent = "Preview · "+(voice?.name || "Browser default");
      } else if (followUp) followUp.at = t+0.38;
    };
    u.onstart = () => {
      if (current !== state) return;
      state.playing = true;
      if (preview) status.textContent = "Playing · "+(voice?.name || "Browser default");
    };
    u.onend = () => finish();
    u.onerror = e => finish(e.error);
    state.timer = setTimeout(()=>{
      if (current === state) { finish("timeout"); synth.cancel(); }
    },15000);
    try { synth.speak(u); } catch { finish("speech failed"); }
  }
  function frame() {
    if (!active || document.hidden || realm!=="home") {
      if (!current?.preview) stop();
      return;
    }
    if (current?.preview) stop();
    if (current) {
      const {actor,room,ambient,playing} = current;
      if (room!==inside || actor.gone || actor.down || !actor.body?.visible ||
          distance(actor) > (ambient ? 6 : 8)) return stop();
      if (playing) speakingFace.value.set(position.x,position.y,position.z,
        0.55+0.28*sin(t*31)+0.17*sin(t*19));
    } else if (t>captionUntil) caption.hidden = true;
    if (followUp && t>=followUp.at) {
      const {actor,line,peer} = followUp;
      followUp = null;
      if (actor.peer===peer && !inside && !actor.down && !actor.gone && distance(actor)<5)
        speak(actor,line,{ambient:true});
    }
  }
  function chat(a,b) {
    if (!supported || !chatter.checked || !+level.value || !soundLevel ||
        !active || inside || current || t<nextChat || distance(a)>4.8 || distance(b)>5) return;
    nextChat = t+36;
    const pair = hours>=19 || hours<6 ? ["Still awake?", "Just watching the stars."] :
      [["Any news from the harbour?","A ship came in at dawn."],
       ["Heading home soon?","After the market closes."],
       ["How’s the road?","Clear beyond the bridge."]][floor(hash(day,floor(t))*3)];
    speak(a,pair[0],{ambient:true});
    if (current) followUp = {at:Infinity,actor:b,peer:a,line:pair[1]};
  }
  function cycle() {
    stop(false);
    level.value = (+level.value+2)%3;
    updateLevel();
    if (active) say(document.getElementById("voiceControl").textContent);
  }
  document.getElementById("voiceControl").onclick = () => {
    refresh();
    panel.showModal();
  };
  panel.onclose = () => { if (current?.preview) stop(); };
  panel.onchange = () => {
    stop();
    saved.chatter = chatter.checked;
    for (const field of fields) saved[field.id] = field.value;
    updateLevel();
  };
  panel.querySelectorAll("[data-preview]").forEach((button,i)=>{
    button.onclick = () => speak({role:i?"Queen":"Knight",x:i,z:0},
      i?"The gates are open. Welcome to our hall.":"Good morning, traveller. The road is clear.",
      {preview:true});
  });
  document.addEventListener("visibilitychange",()=>{ if (document.hidden) stop(); });
  window.addEventListener("pagehide",()=>stop());
  synth?.addEventListener?.("voiceschanged",refresh);
  refresh();
  updateLevel();
  return {speak,frame,chat,cycle,stop,profile,panel};
})();
