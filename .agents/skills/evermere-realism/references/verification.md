# Implementation and verification in Evermere

Paths below start at the repository root. Read the current implementation before relying on these landmarks.

## Integration

- **Timing and space.** Trace `game.js` frame, move and input, `world.js` ground and chunks, `craft.js` walkSurface, `systems/traversal.js` flight and touchdown, and `systems/dynamics.js` bodies. Check units, axes, collision filters, object origin, terrain triangles, substeps and update order. Convert moving contacts through current world transforms. Include relative velocity, angular motion and inherited velocity on exit. Test seams and both directions across a boundary.
- **Collision.** Existing Rapier stepping covers selected loose objects. Check custom player, AI, projectile and vehicle paths independently. Use a sweep from previous to proposed position for thin targets, with appropriate body radius or multiple samples. Use the nearest valid obstruction. Update transforms before raycasting. Invalidate cached tiles or shapes when state changes. Verify old collision is gone after a break, harvest, unload or undo. Compare [Rapier CCD](https://rapier.rs/docs/user_guides/javascript/rigid_body_ccd/) and [fixed step tradeoffs](https://gafferongames.com/post/fix_your_timestep/).
- **Animation and cameras.** Trace `adventure.js`, `journey.js`, `systems/motion.js`, `systems/arms.js` and `systems/people.js`. Inspect the transition into, through and out of a pose. Check camera near plane and depth, clipping, silhouette, root movement and IK contacts. Overlay weapons may clear depth visually but the world still determines hits. Synchronize impacts and audio with release cues across interrupted and paused frames.
- **Presentation.** Check `scenery.js`, `systems/finish.js`, `systems/lens.js`, weather and woodland shaders. Match real-world texture scale, grain direction, seams, silhouette and wear to use. Treat base color as color data and normals, roughness and height as linear data. Match metalness to substance, roughness to surface and wetness, and reflection to exposure. Check direct sun, shade, dusk, indoor transitions and backlighting. Preserve legibility, contact shadows and fallbacks. Consult [Three.js materials](https://threejs.org/docs/pages/MeshStandardMaterial.html) and [ray intersections](https://threejs.org/docs/pages/Raycaster.html), checking API availability in bundled r160.
- **Sound.** Inspect `systems/soundscape.js` and `systems/voices.js`. Use the source position, listener orientation, distance, occlusion, surface, force, interior and wind where useful. Separate transients from sustained loops. Vary samples within a recognizable material. Bound voices, avoid per-frame retriggers, fade loops on pause or removal, preserve mute and dialogue readability. Compare near, far, behind a wall and after leaving. Check actual output with a user gesture when needed. See [Web Audio spatialization](https://developer.mozilla.org/en-US/docs/Web/API/PannerNode).

## Repeatable checks

Choose closest suites and read their assertions. They mutate global state. Browser files in `tests/` are function expressions, so running them directly with Node does not exercise gameplay.

| Change | Candidate suites |
| --- | --- |
| Ground routes, spawns, gate clearance and wall recovery | clearance, forts, meadow, traversal, constructionPhysics |
| General controls, movement, camera, interiors | smoke, continuity, traversal, flight |
| Props, terrain, collision, destruction | reality, constructionPhysics, yard, workshop |
| Combat, hands, actors, dialogue | immersion, motion, contact, portraits, voices, bonds |
| Trees, weather, animals and audio | woodland, nature, habitats, seasons, soundscape |
| Ships, balloons, rail and slopes | immersion, aerial, liners, rail, snowcrest |
| Cities and simulation | forts, civic, kingdoms, life, lianzhou |

From the repository root with Node, Playwright and local Chrome available, run for example

```sh
node .agents/skills/evermere-realism/scripts/check.cjs immersion reality woodland
```

The runner accepts trusted test basenames, creates a fresh browser context per suite, awaits physics and materials, primes nearby chunks, and holds animation frames for deterministic manual stepping. It runs adventure before smoke and prepares woodland and soundscape. It returns nonzero on exceptions, browser errors or invalid test names. Inspect the console and exit status. Check other suites for extra scene prerequisites. If the harness is unavailable use equivalent browser checks with the README setup. Keep test dependencies outside the shipped game.

## Beyond the harness

1. Reproduce in a normal running session with the intended launch method and actual controls. Record coordinates, relevant time, weather, loadout, starting state and expected result. Isolate randomness or replay a seed where possible. Retain the failure as a regression including a neighboring action that must remain unaffected.
2. For physics changes compare the same elapsed simulation time with different frame intervals and a hitch. Respect deliberate time clamping. Check position, velocity, contact counts and final state within justified tolerances. Include a stationary case and a fast or oblique approach. Repeat interactions to expose duplicate damage, stale colliders and leaked effects.
3. For visuals inspect before and after at matched framing, at contact distance and normal play distance. For motion inspect a sequence or recording, including start, interruption and recovery. For audio listen and check silence after cleanup. Software-rendered headless tests do not establish device performance, visual quality or audible results.
4. For rendering, streaming or simulation cost compare the same route, quality, resolution, device and load before and after. Inspect frame-time spikes, draw calls, active bodies, texture memory or audio voices as relevant. Revisit unloaded chunks and switch quality. Preserve nearby reactions and collision at low detail. Report numbers only when measured.
5. Check browser errors, script order, offline assets and `git diff --check`. Review new files as well as tracked diffs. State the tested scope, failures and limitations honestly.
