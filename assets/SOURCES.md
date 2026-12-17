# Local rendering and physics assets

[Rapier 3D compat 0.17.3](https://www.npmjs.com/package/@dimforge/rapier3d-compat/v/0.17.3) by Dimforge is distributed under [Apache 2.0](RAPIER-LICENSE.txt). The CommonJS build with embedded WebAssembly is wrapped as a classic browser script in rapier.js. The source map reference was removed.

The following [Poly Haven CC0](https://polyhaven.com/license) assets are repacked in scans.js for offline use.

- [Castle Brick 01](https://polyhaven.com/a/castle_brick_01) by Rob Tuytel
- [Weathered Brown Planks](https://polyhaven.com/a/weathered_brown_planks) by Dimitrios Savva and Rico Cilliers
- [Rocky Terrain 02](https://polyhaven.com/a/rocky_terrain_02) by Amal Kumar
- [Forest Ground 04](https://polyhaven.com/a/forest_ground_04) by Rob Tuytel and Rico Cilliers
- [Kloofendal 48d Partly Cloudy Pure Sky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky)

The diffuse atlas is 4096 square with four 2048 tiles. OpenGL normals and combined ambient occlusion, roughness and height use 1024 tiles. Atlases are WebP. The HDR sky is unpacked as 1024 by 512 RGBE pixels and sampled at half resolution for environment lighting.
