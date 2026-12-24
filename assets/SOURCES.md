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

Horses and wildlife (fauna.js), the weapon models (systems/armory.js) and the weapon, impact and footstep sounds (systems/foley.js) are original to this project. The sounds are synthesised in the browser.

## Crowds, trees, grass and battles

- `legion.js` holds reduced copies of the people in `cast.js`, same source and licence, made with `tools/legion` (meshoptimizer, MIT). Their animation is baked at run time.
- Trees (`systems/arbor.js`), grass (`systems/sward.js`), the keep interior, bridges, building sites, field guns, smoke and battle sounds are generated in code. No downloads.
- Animal and horse gaits (`systems/gaits.js`) follow published footfall orders and duty factors for walk, trot and gallop. No motion files.
