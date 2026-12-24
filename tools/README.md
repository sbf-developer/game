# Asset builders

These scripts made assets/cast.js and assets/fauna.js. The game never runs them.
They need Python with bpy, numpy, scipy, scikit-image and OpenCV. Source paths at
the top of each file point at the machine they were written on, so edit those first.

Characters: `cast.py` tailors and drapes the clothing, `fabric.py` weaves the
materials, `mocap.py` retargets motion, `export.py` bakes and reduces, `packit.py`
writes the bundle. Animals: `fauna/sculpt.py`, which imports the character helpers.

## legion

`dump.js` writes the eleven dressed people out of a running game. `build.mjs` welds, reduces (meshoptimizer) and packs them into `assets/legion.js` as two levels of detail. The farthest level is thinned in the browser.

## pack_sounds.py

Cuts, filters, levels and packs the recorded sounds into `assets/sounds.js`. Pass the folder that holds the clones of the sources listed in `assets/SOURCES.md`.
