"""Cuts, cleans and packs the recorded sounds into assets/sounds.js.

Every source is CC0 (see assets/SOURCES.md). Pass the folder holding the clones:
  python3 tools/pack_sounds.py /path/to/sources assets/sounds.js
Needs numpy, scipy and ffmpeg.
"""
import base64, glob, json, os, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfilt, resample_poly

SR = 44100
root, out = sys.argv[1], sys.argv[2]
FF = "zuujis-cc0/o11/the-free-firearm-sound-library/Prepared SFX Library/Prepared SFX Library/"
KN = "boyquotes/kenney-impact-sounds-for-godot/addons/kenney impact sounds/"
O = "zuujis-cc0/"
cache = {}

def load(pattern):
    if pattern in cache: return cache[pattern]
    found = sorted(glob.glob(os.path.join(root, pattern.replace("[", "[[]")) if "[" in pattern else os.path.join(root, pattern), recursive=True))
    if not found: raise SystemExit("missing " + pattern)
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", found[0], "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    cache[pattern] = np.frombuffer(r, np.float32).astype(np.float64).copy()
    return cache[pattern]

def band(a, hp=0, lp=0, order=2):
    if hp: a = sosfilt(butter(order, hp, "highpass", fs=SR, output="sos"), a)
    if lp: a = sosfilt(butter(order, lp, "lowpass", fs=SR, output="sos"), a)
    return a

def hits(a, gap=.3):
    """Start times of separate strikes, found on a 3 ms envelope."""
    n = 132; e = np.array([np.abs(a[i:i + n]).max() for i in range(0, len(a) - n, n)]); m = e.max(); t, last = [], -9
    for i in range(1, len(e)):
        s = i * n / SR
        if e[i] > .16 * m and e[i] > 2.6 * e[max(0, i - 4):i].mean() and s - last > gap: t.append(s); last = s
    return t

def cut(src, at=None, len_=.5, hit=None, gap=.3, hp=40, lp=0, rate=1, fade=None, pre=.002, drive=0, gain=1):
    a = load(src)
    if hit is not None:
        h = hits(a, gap); at = h[hit % len(h)]
    if at is None:
        at = float(np.argmax(np.abs(a) > .04 * np.abs(a).max())) / SR
    s = max(0, int((at - pre) * SR)); b = a[s:s + int(len_ * rate * SR)].copy()
    if rate != 1:
        b = resample_poly(b, 100, int(round(100 * rate)))
    b = band(b, hp, lp); n = len(b); f = int((fade if fade is not None else len_ * .55) * SR); f = min(f, n)
    b[n - f:] *= .5 + .5 * np.cos(np.linspace(0, np.pi, f)); r = min(n, int(.0012 * SR)); b[:r] *= np.linspace(0, 1, r)
    if drive: b = np.tanh(b / np.abs(b).max() * drive)
    b /= np.abs(b).max() + 1e-9
    return b * gain

def mix(*parts):
    """Layers as (delay seconds, samples)."""
    n = max(int(d * SR) + len(p) for d, p in parts); a = np.zeros(n)
    for d, p in parts: i = int(d * SR); a[i:i + len(p)] += p
    return a / np.abs(a).max()

def level(a, target):
    """Same loudness for every variant of one sound: loudest 40 ms, peaks held under full scale."""
    w = min(len(a), int(.04 * SR)); e = np.sqrt(np.convolve(a * a, np.ones(w) / w, "same").max()); a = a * target / (e + 1e-9)
    p = np.abs(a).max()
    if p > .97: a = np.tanh(a / p * 1.15 * min(1.6, p)) ; a *= .97 / np.abs(a).max()
    return a

def outdoors(a, tau=.16, lift=8):
    """The range's banks answer each shot a sixth of a second late, as a slap. Start that answer inside the
    blast instead, so the report rolls away in one piece and never repeats."""
    w = int(.01 * SR); e = np.sqrt(np.convolve(a * a, np.ones(w) / w, "same")); i0, i1 = int(.09 * SR), int(.34 * SR); k = i0 + int(np.argmax(e[i0:i1])); k = max(i0, k - int(.012 * SR))
    tail = a[k:] * lift; at = int(.012 * SR); n = min(len(a) - at, len(tail)); r = int(.018 * SR); tail = tail[:n] * np.exp(-np.arange(n) / SR / (tau * 2.2)); tail[:r] *= np.linspace(0, 1, r)
    head = a.copy(); h0, h1 = int(.05 * SR), int(.075 * SR); head[h0:h1] *= np.linspace(1, 0, h1 - h0); head[h1:] = 0; head[at:at + n] += tail; f = int(.25 * SR); head[-f:] *= np.linspace(1, 0, f); return head

def loop(a, seconds, cross=1.5):
    """A seamless bed: the end is folded back over the beginning."""
    n, c = int(seconds * SR), int(cross * SR); b = a[:n + c].copy(); w = np.linspace(0, np.pi / 2, c)
    b[:c] = b[:c] * np.sin(w) + b[n:n + c] * np.cos(w); return b[:n]

S = {}
def put(name, target, clips): S[name] = [level(c, target) for c in clips]

# ---- Footsteps: soft, dry, no heel click above 5 kHz ----
for name, kind, lp in [("stepGrass", "grass", 4200), ("stepStone", "concrete", 4600), ("stepWood", "wood", 3600), ("stepSnow", "snow", 5200)]:
    put(name, .20, [cut(KN + f"**/footstep_{kind}_00{i}.*", len_=.34, hp=55, lp=lp, fade=.16) for i in range(5)])
put("stepSand", .16, [cut(O + f"o11/fantozzis-footsteps-grasssand-stone/**/Fantozzi-Sand{k}.flac", len_=.30, hp=70, lp=3000, fade=.16) for k in ["L1", "L2", "L3", "R1", "R2"]])
G = O + "o12/42-snow-and-gravel-footsteps/**/Corsica_S-Walking_on_snow_covered_gravel_"
put("stepGravel", .18, [cut(G + f"{k}.flac", len_=.44, hp=60, lp=4600, fade=.2) for k in ["02", "05", "08", "11", "14"]])

# ---- Guns: real rifles and revolver recorded at a range, one clean shot each ----
M, W, B, V = FF + "Mosin Nagant/M_21P.wav", FF + "Tikka/W_29P.wav", FF + "1917/B_24P.wav", FF + "Smith & Wesson 642/V_27P.wav"
put("rifle", .62, [mix((0, outdoors(cut(M, hit=i, gap=2, len_=1.3, fade=.9, hp=35))), (0, .55 * cut(B, hit=i, gap=2, len_=.6, fade=.5, lp=260, hp=30))) for i in range(3)])
put("sniper", .66, [mix((0, outdoors(cut(M, hit=i + 1, gap=2, len_=2.1, fade=1.6, rate=.86, hp=28), tau=.24)), (0, .8 * cut(W, hit=i, gap=2, len_=.7, fade=.6, lp=240, hp=26))) for i in range(2)])
put("revolver", .58, [mix((0, outdoors(cut(V, hit=i, gap=2, len_=1.1, fade=.85, hp=45), tau=.12)), (0, .35 * cut(B, hit=i, gap=2, len_=.3, fade=.24, lp=300, hp=40))) for i in range(2)])
put("shot", .56, [outdoors(cut(FF + "Marlin 336/I_22P.wav", hit=i, gap=2, len_=1.2, fade=.9, hp=40)) for i in range(2)])
put("crack", .42, [cut(M, hit=i, gap=2, len_=.075, fade=.055, hp=1400, lp=8500) for i in range(3)])
C = O + "o9/cannon-fire/cannon_fire_0.ogg"
put("cannon", .70, [cut(C, len_=2.8, fade=2.0, hp=24, lp=5200), cut(C, len_=2.8, fade=2.0, hp=24, lp=4200, rate=.9)])
rng = np.random.default_rng(5)
def volley():
    n = []; shots = [outdoors(cut(M, hit=i, gap=2, len_=.9, fade=.75, lp=2600)) for i in range(4)] + [outdoors(cut(FF + "Marlin 336/I_22P.wav", hit=i, gap=2, len_=.9, fade=.75, lp=2200)) for i in range(2)]
    for i in range(17): n.append((float(rng.random() ** 1.4 * .9), shots[i % 6] * float(.3 + .7 * rng.random())))
    return mix(*n)
put("volley", .55, [volley(), volley()])

# ---- Handling: short, muffled by the hand and the stock ----
R = O + "o9/gun-reload-sounds/**/"; A1, A2, A3 = R + "assaultriflereload1_0.wav", R + "gunreload1.wav", R + "shotguncock_0.wav"; E = O + "o9/gun-reload-sound-effects/**/"
put("boltUp", .22, [cut(A3, at=.045, len_=.12, lp=3400, hp=90, fade=.07)]); put("boltBack", .26, [cut(A3, at=.045, len_=.20, lp=3000, hp=90, fade=.09)])
put("boltForward", .28, [cut(A3, at=.205, len_=.22, lp=3200, hp=80, fade=.12)]); put("boltDown", .24, [cut(A2, at=1.265, len_=.16, lp=2800, hp=80, fade=.1)])
put("clip", .24, [cut(E + "clipload1.wav", len_=.24, lp=3400, hp=90, fade=.1), cut(A2, at=.12, len_=.26, lp=3000, hp=90, fade=.14)])
put("latch", .20, [cut(E + "singlebullet1.wav", len_=.16, lp=2800, hp=120, fade=.1)]); put("dry", .16, [cut(E + "clipload2.wav", len_=.10, lp=3000, hp=150, fade=.07)])
put("drum", .18, [cut(A1, at=.24, len_=.3, lp=2600, hp=120, fade=.18)]); put("spill", .16, [cut(A1, at=1.03, len_=.34, lp=2600, hp=120, fade=.2)])
LE = O + "o11/fantasy-weapons-and-apparel-sfx-library/**/"
put("shoulder", .16, [cut(LE + f"quiver-leather-squeeze-0{i}.wav", len_=.34, lp=3600, hp=90, fade=.18) for i in (1, 3, 5)])
put("cloth", .15, [cut(LE + f"sheath-squeeze-0{i}.wav", len_=.36, lp=3800, hp=100, fade=.2) for i in (1, 2, 4)])
put("drawBlade", .16, [cut(LE + f"seax-unsheathe-0{i}.wav", len_=.55, lp=4200, hp=200, fade=.3) for i in (1, 2)])
put("whoosh", .20, [cut(O + f"o12/swish-bamboo-stick-weapon-swhoshes/swoshes/swosh-{i}.flac", len_=.34, lp=3600, hp=120, fade=.18) for i in ("11", "18", "22", "08")])
put("heavyWhoosh", .24, [cut(O + f"o12/swish-bamboo-stick-weapon-swhoshes/swoshes/swosh-{i}.flac", len_=.5, lp=2200, hp=70, rate=.72, fade=.24) for i in ("03", "05", "20")])

# ---- What things sound like when struck ----
put("wood", .34, [cut(KN + f"**/impact_wood_medium_00{i}.*", len_=.30, hp=60, lp=4200, fade=.2) for i in range(4)])
put("chop", .40, [mix((0, cut(KN + f"**/impact_wood_heavy_00{i}.*", len_=.34, hp=60, lp=4600, fade=.22)), (.004, .45 * cut(O + f"o12/35-wooden-crackshitsdestructions/**/crack0{i + 1}.mp3.flac", len_=.25, hp=200, lp=5200, fade=.16))) for i in range(4)])
put("arrowHit", .34, [cut(KN + f"**/impact_plank_medium_00{i}.*", len_=.24, hp=80, lp=3600, fade=.16) for i in range(3)])
put("stone", .32, [mix((0, cut(O + f"o10/75-cc0-breaking-falling-hit-sfx/**/bfh1_rock_falling_0{i}.ogg", len_=.30, hp=90, lp=4200, fade=.2)), (0, .6 * cut(KN + f"**/impact_soft_medium_00{i % 5}.*", len_=.16, hp=60, lp=1500, fade=.1))) for i in (1, 3, 5, 7)])
put("earth", .34, [cut(KN + f"**/impact_soft_heavy_00{i}.*", len_=.28, hp=40, lp=2200, fade=.18) for i in range(4)])
put("flesh", .36, [mix((0, cut(KN + f"**/impact_punch_medium_00{i}.*", len_=.24, hp=50, lp=2600, fade=.16)), (0, .5 * cut(O + f"o12/40-wet-towel-clubpoundhitattack-sounds/**/*{12 + i}.flac", len_=.22, hp=80, lp=3400, fade=.14))) for i in range(4)])
put("bodyFall", .40, [mix((0, cut(KN + f"**/impact_punch_heavy_00{i}.*", len_=.36, hp=35, lp=1500, fade=.24)), (.05, .5 * cut(KN + f"**/impact_soft_heavy_00{i}.*", len_=.36, hp=40, lp=1700, fade=.24))) for i in range(3)])
MD = O + "o8/medieval-sound-effects-weapon-impacts/**/"
put("clang", .30, [cut(MD + "Axe Norse Sword Haft on Blade.wav", hit=i, len_=.24, hp=180, lp=4200, fade=.2) for i in (0, 2, 3, 5)])
put("block", .32, [cut(MD + "Axe Norse Sword *.wav", hit=i, len_=.26, hp=150, lp=4400, fade=.21) for i in (1, 2, 4, 6)])
put("mallet", .30, [cut(KN + f"**/impact_wood_heavy_00{i}.*", len_=.22, hp=70, lp=3000, fade=.15) for i in (2, 3, 4)])
put("glass", .34, [cut(O + f"o10/75-cc0-breaking-falling-hit-sfx/**/bfh1_glass_breaking_0{i}.ogg", len_=.9, hp=150, lp=6500, fade=.6) for i in (1, 2, 4)])
put("crackTimber", .42, [mix(*[(d, g * cut(O + f"o12/35-wooden-crackshitsdestructions/**/crack{k}.mp3.flac", len_=.5, hp=60, lp=5000, fade=.3)) for d, g, k in q]) for q in ([(0, .5, "02"), (.28, .7, "05"), (.6, 1, "08")], [(0, .6, "03"), (.35, .6, "06"), (.52, 1, "09")])])
put("timberFall", .46, [mix((0, cut(O + "o3/tree-chop-fall-thud/**/*.ogg", at=.98, len_=1.6, hp=35, lp=3600, fade=1.0)), (.02, .6 * cut(O + f"o10/100-cc0-metal-and-wood-sfx/**/wood_falling_0{i}.ogg", len_=.8, hp=50, lp=3600, fade=.5))) for i in (1, 3)])
put("leaves", .20, [cut(O + f"o12/20-rustles-dry-leaves/**/rustle{i}.flac", len_=.7, hp=300, lp=5600, fade=.4) for i in ("02", "07", "12", "16")])
put("shovel", .24, [cut(O + "o9/shovel-sound/shovel_0.ogg", len_=.8, hp=90, lp=3800, fade=.4)])
put("snow", .20, [cut(O + f"o12/41-snow-shoe-steps/**/*{i}.flac", len_=.5, hp=120, lp=5000, fade=.3) for i in ("05", "11")])
put("splash", .36, [cut(O + f"o10/40-cc0-water-splash-slime-sfx/**/splash_{i}.ogg", len_=.9, hp=60, lp=5600, fade=.55) for i in ("02", "05", "08", "11")])
put("plunge", .50, [cut(O + f"o12/tiny-naval-battle-sounds-set/**/WaterSurfaceExplosion0{i}.wav", len_=1.9, hp=40, lp=3800, fade=1.2) for i in (2, 5)])
put("creak", .16, [cut(O + "o9/tree-creaking/**/*.ogg", at=i, len_=.8, hp=90, lp=2400, fade=.45, pre=.02) for i in (.17, 1.0, 2.0)])
put("doorShut", .32, [cut(O + f"o12/door-open-door-close/**/door-0{i}.flac", len_=.4, hp=50, lp=2800, fade=.25) for i in (2, 4, 5)])
put("coins", .10, [cut(O + "o11/coin-sounds-1/**/*1.*" if False else O + "o10/80-cc0-rpg-sfx/**/item_coins_01.ogg", len_=.35, hp=200, lp=5000, fade=.22)])
put("winch", .18, [cut(O + "o11/chain-winch-sounds/winch/winch - Marker #7.wav", len_=1.0, hp=100, lp=1300, fade=.4)])
put("saw", .20, [cut(O + "o9/saw-or-wood-impact/**/*.*", at=i, len_=1.0, hp=90, lp=3200, fade=.3) for i in (.24, 1.93)])

# ---- Voices and animals ----
Y = O + "o11/male-gruntyelling-sounds/**/"
put("grunt", .26, [cut(Y + f"3grunt{i}.wav", len_=.5, hp=90, lp=4200, fade=.2) for i in (1, 2, 4, 5)])
put("scream", .30, [cut(Y + f"{k}.wav", len_=1.0, hp=100, lp=4600, fade=.4) for k in ("1yell4", "1yell5", "2yell7", "1yell12")])
put("screamHer", .28, [cut(O + "o8/female-hurt-grunts-groans/*", at=i, len_=.8, hp=140, lp=4800, fade=.35, pre=.01) for i in (2.1, 3.72, 7.34)])
put("growl", .34, [cut(O + f"o11/dog-snarl-grunt-grumble/**/dog-{k}.flac", len_=.7, hp=45, lp=2600, rate=.8, fade=.3) for k in ("growl", "snarl", "grumble")])
put("roar", .40, [cut(O + f"o11/animal-or-beast-sounds/**/{k}.wav", len_=2.3, hp=40, lp=2400, fade=1.0) for k in ("Growl 1", "Growl 2")])
put("bleat", .24, [cut(O + "o9/sheep-baa/sheep_baa.flac", len_=.85, hp=150, lp=4200, fade=.3)])
CR = O + "o9/crowd-shoutingspeaking-ambience/crowd_shouting_0.ogg"
put("warCry", .34, [cut(CR, at=i, len_=2.6, hp=140, lp=3000, fade=1.3, pre=.0) for i in (4.6, 12.0)])
def melee(o): return mix((0, .4 * cut(CR, at=8 + o, len_=2.2, hp=140, lp=2200, fade=1)), *[(float(d), float(g) * cut(MD + "Axe S*Haft*.wav", hit=int(i), len_=.24, hp=160, lp=3000, fade=.18)) for i, (d, g) in enumerate(zip(np.sort(rng.random(11)) * 1.8, .25 + .6 * rng.random(11)))])
put("melee", .34, [melee(0), melee(5)])
put("hooves", .34, [cut(O + "o10/horse-trotting/Trot.ogg", at=i, len_=2.4, hp=45, lp=2600, fade=.5) for i in (.05, 4.3)])
T = O + "o10/horse-trotting/Trot.ogg"
put("hoof", .30, [cut(T, hit=i, gap=.12, len_=.17, hp=55, lp=2600, fade=.1) for i in (1, 4, 7, 10)])
put("wings", .26, [cut(O + "o12/20-rustles-dry-leaves/**/rustle09.flac", len_=.5, hp=150, lp=2200, fade=.3)])
put("steamWhistle", .30, [cut(O + "o12/steam-whistle/steam_whistle.wav", len_=2.2, hp=200, lp=3200, fade=.7)])

# ---- Beds that loop ----
def bed(name, target, a, seconds, hp, lp, cross=2):
    b = band(a, hp, lp); b = loop(b[2000:], seconds, cross); e = np.sqrt((b * b).mean()); b = b / e * target; p = np.abs(b).max()
    if p > .95: b = np.tanh(b / .95) * .95
    S["~" + name] = [b]
bed("wind", .16, load(O + "o8/storm-arwen-2022/**/*.*")[int(30 * SR):int(58 * SR)], 20, 70, 1500)
bed("birds", .07, load(O + "o11/forest-bird-sounds/**/Forest 4.wav"), 34, 1100, 7000)
bed("river", .14, load(O + "o8/park-ambiences/**/park_ambience_river.wav")[int(60 * SR):int(80 * SR)], 14, 150, 5500)
bed("rain", .14, load(O + "o11/rain-loopable/**/1.ogg"), 16, 200, 6500)
bed("fire", .12, load(O + "o11/fire-crackling/**/fire-1_0.ogg"), 2.6, 80, 5200, .6)
wv = [band(load(O + f"o11/beach-ocean-waves/wave_0{i}_cc0*.flac"), 80, 3600) for i in (1, 2, 3, 4)]; sea = np.zeros(int(24 * SR)); at = 0; k = 0
while at < 21 * SR:
    w = wv[k % 4].copy(); f = min(len(w) // 3, int(.9 * SR)); w[:f] *= np.sin(np.linspace(0, np.pi / 2, f)) ** 2; w[-f:] *= np.cos(np.linspace(0, np.pi / 2, f)) ** 2; e = min(len(sea), at + len(w)); sea[at:e] += w[:e - at] * (.6 + .4 * rng.random()); at += int(len(w) * .62); k += 1
bed("sea", .13, sea, 18, 80, 3600)

pack, total = {}, 0
os.makedirs("/tmp/clips", exist_ok=True)
for name, clips in S.items():
    pack[name] = []
    for i, c in enumerate(clips):
        c = np.concatenate([c, np.zeros(400)]) if name[0] != "~" else c; raw = (np.clip(c, -1, 1) * 32767).astype("<i2").tobytes(); open(f"/tmp/clips/{name.strip('~')}{i}.s16", "wb").write(raw)
        q = "56k" if name[0] == "~" else "64k"
        m = subprocess.run(["ffmpeg", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-", "-ar", "32000" if q == "56k" else str(SR), "-c:a", "libmp3lame", "-b:a", q, "-write_xing", "1", "-id3v2_version", "0", "-f", "mp3", "-"], input=raw, capture_output=True, check=True).stdout
        total += len(m); pack[name].append([round(len(c) / SR, 4), base64.b64encode(m).decode()])
with open(out, "w") as f: f.write("// Recorded sounds, all CC0. Made by tools/pack_sounds.py; sources in assets/SOURCES.md.\nconst recordings = " + json.dumps(pack, separators=(",", ":")) + ";\n")
print(len(S), "sounds", sum(map(len, S.values())), "clips", total // 1024, "KB mp3", os.path.getsize(out) // 1024, "KB packed")
