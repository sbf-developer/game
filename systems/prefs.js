// Player choices, read once at start and shared by every system.
const prefsDefault = {
  master: 100, effects: 100, nature: 80, voices: 100, chatter: true, subtitles: true,
  look: 100, aim: 100, invert: false, holdAim: true, holdCrouch: true, tips: true, keys: {},
  quality: 1, scale: 100, auto: true, shadows: true, view: 100, bright: 100, fov: 69, fps: 0, grass: true,
  bob: 100, shake: 100, third: true,
  minimap: true, compass: true, hints: true, belt: true, dot: true, dotSize: 100, dotColor: "#ffffff", hud: 100, counter: false,
  harm: 100, temper: "normal", blood: true, falls: true, clock: 100, weather: "natural", outfit: "#ffffff"
};
const prefs = (() => { let saved = {}; try { saved = JSON.parse(localStorage.getItem("evermere.settings")) || {}; } catch {} return { ...prefsDefault, ...saved, keys: { ...(saved.keys || {}) } }; })();
