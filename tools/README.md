# Asset builders

These scripts made assets/cast.js and assets/fauna.js. The game never runs them.
They need Python with bpy, numpy, scipy, scikit-image and OpenCV. Source paths at
the top of each file point at the machine they were written on, so edit those first.

Characters: `cast.py` tailors and drapes the clothing, `fabric.py` weaves the
materials, `mocap.py` retargets motion, `export.py` bakes and reduces, `packit.py`
writes the bundle. Animals: `fauna/sculpt.py`, which imports the character helpers.

## legion

`dump.js` writes all the dressed people out of a running game. `build.mjs` welds, reduces (meshoptimizer) and packs them into `assets/legion.js` as two levels of detail. The farthest level is thinned in the browser.

## pack_sounds.py

Cuts, filters, levels and packs the recorded sounds into `assets/sounds.js`. Pass the folder that holds the clones of the sources listed in `assets/SOURCES.md`.

## Outfits

Underwear, swimwear, nightwear and evening clothes are a dozen shared garments with a near-white base. `systems/outfits.js` gives each its colours and prints; add a look there, not a new mesh. The bodies under them (`grown` in `characters/cast.py`) are all people of fifty and over; keep it so. MakeHuman target files are delta coded: `target()` in `characters/body.py` sums them up. The older clothed cast was exported before that was fixed and still has the neutral body.
