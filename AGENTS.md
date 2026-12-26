# Working on Evermere

An offline Three.js r160 game: a fantasy world somewhere between the Middle Ages and 1918. It should look, sound and behave like a place that exists. It opens by double-clicking `index.html`, with no server, no build step and no network.

Read this page for any change. For game work also follow [the realism skill](.agents/skills/evermere-realism/SKILL.md), and open the page below that fits the job:

| Job | Page |
| --- | --- |
| Finding out how something really looks or works; turning a vague wish into a brief | [research.md](.agents/skills/evermere-realism/references/research.md) |
| Models, materials, textures, glass, light, plants, buildings, town planning | [looks.md](.agents/skills/evermere-realism/references/looks.md) |
| Bodies, hands, gaits, crowds, animals, camera, weapon feel | [motion.md](.agents/skills/evermere-realism/references/motion.md) |
| Sound | [sound.md](.agents/skills/evermere-realism/references/sound.md) |
| Bar, pack, menus, hints, controls, words on screen | [interface.md](.agents/skills/evermere-realism/references/interface.md) |
| What an interaction should cause | [interactions.md](.agents/skills/evermere-realism/references/interactions.md) |
| Physics ownership, tests, what counts as checked | [verification.md](.agents/skills/evermere-realism/references/verification.md) |

## Commands

```sh
node --check systems/drone.js                                          # syntax, after every edit
node .agents/skills/evermere-realism/scripts/check.cjs smoke drone     # named suites from tests/ (needs playwright on NODE_PATH)
node .agents/skills/evermere-realism/scripts/start.cjs                  # a real start with a real click; before every release
node tools/grips/bake.cjs                                              # after changing a weapon's shape or how it is held
```

A misspelled suite name makes the runner stop without a message. If nothing prints `PASS`, nothing was tested.

## Rules of the world

- **People.** The kingdoms are cast from the figures in `assets/cast.js`, dressed for their trade and region. Heavy trades, crews and soldiers are men. Keep existing casting unless asked.
- **Technology** stops around 1918, plus the few wonders already here (airship, flying eye, wyrms, orbit). A new machine needs a visible reason to work: a spring, a boiler, a gasbag, a crystal.
- **Place.** Animals and plants live where they could: tigers in the jungle, ibex on the crags. Dirty industry stands downwind and downstream of homes, by rail or water, never beside a spa.
- **Pictures** for the README show the home world, never space or the other realms.
- **Weapons:** one blade, one gun or bow, one kind of grenade, the flying eye and one tool are carried, on keys 1–5. Add new gear to `systems/loadout.js`, not to new keys.

## How the code is put together

- Classic scripts in a fixed order in `index.html` share one global scope. Before naming a top-level function or constant, search for it. Two files declaring the same `const` stop the game from loading.
- Assets are JavaScript files holding data. `fetch`, modules and remote URLs fail from `file://`.
- A new place is an annex: `annex.add({...})` in its own file, with its own `near` test, `frame`, `hint`, `key`, colliders and sound. `systems/mill.js` is a good small example; copy its shape.
- Levelled ground is reserved in `world.js`. Everything outdoors stands on `ground(x, z)`; never hard-code a height.
- `systems/rehearsal.js` draws every kind of material once before play. Add new shaders there, or the first sight of them will freeze the picture.

## Traps that have cost hours

| Symptom | Cause | Do this |
| --- | --- | --- |
| Item in the hand is invisible or drifts | `place()` changes the vectors it is given | pass `.clone()` |
| Creature or prop vanishes for good | a `NaN` from dividing by a zero distance | guard the length before `normalize` or `/` |
| Something flying home never lands | its own look-ahead ray hits the floor and says "obstacle" | on final approach treat an upward-facing hit as the landing |
| A stutter each time a thing first appears | shader compiled on sight, or land built in one frame | rehearse it; spread building over frames |
| Game starts dark, only the bar shows | a frame ran before the last script had loaded, or an error ended the loop | loop through `beat`; run `start.cjs` |
| Lights slow everything | each extra real light reshades every surface | borrow one from the `lamps` pool |
| Works alone, breaks in a crowd | tested with one actor | test with twenty, in a doorway |
| Same shape everywhere | one mesh, one colour | vary size, turn, wear and tint from the seed |

## Definition of done

1. You played the thing through the real keys, not only through a function call.
2. You looked at pictures of it, near and far, by day and by night, and fixed what looked wrong.
3. Its own suite, `smoke`, and the suites of whatever it touches pass. A failing test means a bug or a deliberately changed rule; say which.
4. The slowest frame did not get slower. Measure before and after.
5. The README's controls match the game, and `BUILD` in `systems/settings.js` is new.
6. The report says what changed, how to try it, and what was not checked.
