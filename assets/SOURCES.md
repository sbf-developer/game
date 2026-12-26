# Local rendering and physics assets

[Rapier 3D compat 0.17.3](https://www.npmjs.com/package/@dimforge/rapier3d-compat/v/0.17.3) by Dimforge is distributed under [Apache 2.0](RAPIER-LICENSE.txt). The CommonJS build with embedded WebAssembly is wrapped as a classic browser script in rapier.js. The source map reference was removed.

The following [Poly Haven CC0](https://polyhaven.com/license) assets are repacked in scans.js for offline use.

- [Castle Brick 01](https://polyhaven.com/a/castle_brick_01) by Rob Tuytel
- [Weathered Brown Planks](https://polyhaven.com/a/weathered_brown_planks) by Dimitrios Savva and Rico Cilliers
- [Rocky Terrain 02](https://polyhaven.com/a/rocky_terrain_02) by Amal Kumar
- [Forest Ground 04](https://polyhaven.com/a/forest_ground_04) by Rob Tuytel and Rico Cilliers
- [Kloofendal 48d Partly Cloudy Pure Sky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky)

The diffuse atlas is 4096 square with four 2048 tiles. OpenGL normals and combined ambient occlusion, roughness and height use 1024 tiles. Atlases are WebP. The HDR sky is unpacked as 1024 by 512 RGBE pixels and sampled at half resolution for environment lighting.

## People, clothing and motion (cast.js)

- Body shapes, skeleton weights, skins, eyes, hair, brows, lashes and the robe pattern come from [MakeHuman](http://www.makehumancommunity.org), released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) by Data Collection AB, Joel Palmius and Jonas Hauquier. They were read from the CC0 [ara3d-data](https://www.npmjs.com/package/ara3d-data) package, which also carries CC0 community pieces by Elvaerwyn, RehmanPolanski and mindfront used here. Geometry was reduced, skin maps repacked and hair recoloured.
- Tunics, coats, gowns, armour, boots, cloaks, hats and the woven, leather, mail, metal and wood materials are original to this project. Folds were draped with Blender's cloth solver.
- Walking, running, idle, conversation, work, chopping and startled motion is retargeted from the CMU Graphics Lab Motion Capture Database through Bruce Hahne's BVH conversion. It is free to use, including commercially, but the motion data may not be resold on its own. The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

## Animals, weapons and sound

Horses and wildlife (fauna.js) and the weapon models (systems/armory.js) are original to this project. Sounds with no recording (energy weapons, wrist line, steam exhaust, horns, drums) are synthesised in systems/foley.js.

## Crowds, trees, grass and battles

- `legion.js` holds reduced copies of the people in `cast.js`, same source and licence, made with `tools/legion` (meshoptimizer, MIT). Their animation is baked at run time.
- `grips.js` holds finger poses solved by `tools/grips/bake.cjs` from the game's own hands and weapons. No outside data.
- The suit, evening gown, swimwear, nightwear and underwear in `cast.js` are cut by `tools/characters` over the same MakeHuman bodies, same licence. No outside garments.
- The museum, the mill, deep snow, cut ropes and powder bombs (`systems/museum.js`, `mill.js`, `drifts.js`, `ropes.js`, `powder.js`) are generated in code. No images.
- `jungle_fauna.js` holds the lion, lioness, tapir, gazelle, macaque, macaw and crocodile, sculpted by `tools/fauna/jungle.py` from smooth unions of simple shapes. No scans, no outside models. The jungle's leaves are painted and its trees, lianas and water are built in `systems/jungle.js`. No images.
- Window glass (`systems/panes.js`), the Palm House (`systems/greenhouse.js`) and Corvane Tower (`systems/tower.js`) are generated in code. No images; the ferns and banana leaves use the jungle's painted leaves.
- The trench gun and grenades (`systems/armory.js`), the flying eye (`systems/drone.js`) and the weather (`systems/weather.js`) are modelled in code. The shotgun report layers the rifle and cannon recordings listed below.
- Fire, smoke and blasts (`systems/blaze.js`) are drawn by a shader. No images.
- Trees (`systems/arbor.js`), grass (`systems/sward.js`), the foundry (`systems/foundry.js`), the keep interior, bridges, building sites, field guns, smoke and battle sounds are generated in code. No downloads.
- Animal and horse gaits (`systems/gaits.js`) follow published footfall orders and duty factors for walk, trot and gallop. No motion files.

## Recorded sounds (sounds.js)

Cut, filtered, levelled and packed as MP3 by `tools/pack_sounds.py`. Every source is dedicated to the public domain under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

- Rifles, revolver and carbine: The Free Firearm Sound Library (Mosin Nagant, M1917, Tikka, Marlin 336, S&W 642).
- Footsteps on grass, stone, wood and snow, and wood, earth and body impacts: [Kenney](https://kenney.nl) Impact Sounds.
- The rest from [OpenGameArt](https://opengameart.org) entries, each at `opengameart.org/content/<name>`: `cannon-fire`, `gun-reload-sounds`, `gun-reload-sound-effects`, `fantozzis-footsteps-grasssand-stone`, `42-snow-and-gravel-footsteps`, `41-snow-shoe-steps`, `fantasy-weapons-and-apparel-sfx-library`, `swish-bamboo-stick-weapon-swhoshes`, `medieval-sound-effects-weapon-impacts`, `35-wooden-crackshitsdestructions`, `40-wet-towel-clubpoundhitattack-sounds`, `75-cc0-breaking-falling-hit-sfx`, `100-cc0-metal-and-wood-sfx`, `80-cc0-rpg-sfx`, `tree-chop-fall-thud`, `tree-creaking`, `20-rustles-dry-leaves`, `shovel-sound`, `40-cc0-water-splash-slime-sfx`, `tiny-naval-battle-sounds-set`, `door-open-door-close`, `chain-winch-sounds`, `saw-or-wood-impact`, `male-gruntyelling-sounds`, `female-hurt-grunts-groans`, `dog-snarl-grunt-grumble`, `animal-or-beast-sounds`, `sheep-baa`, `crowd-shoutingspeaking-ambience`, `horse-trotting`, `steam-whistle`, `storm-arwen-2022`, `forest-bird-sounds`, `park-ambiences`, `rain-loopable`, `fire-crackling`, `beach-ocean-waves`.
