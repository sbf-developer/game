# Evermere

Explore an endless fantasy coast in first or third person. Find the hillfolk, climb the trees, dive among the kelp and record twelve discoveries.

## Play offline

[Download the ZIP](https://github.com/sbf-developer/game/archive/refs/heads/main.zip), extract the whole folder and open **index.html** in a desktop browser with WebGL enabled. Keep all JavaScript files alongside it. No server, npm or account required.

## Controls

| Input | Action |
| --- | --- |
| WASD / mouse | Move / look |
| Left Shift / Space | Sprint / jump |
| V / scroll wheel | Switch perspective / adjust third-person distance |
| C or left Ctrl / Space in water | Dive / rise. Release to hold depth |
| G | Open the wind glider with a burst of lift. Press again to fold |
| Mouse / Shift / S in flight | Steer and control descent / accelerate / slow down |
| E | Interact, gather flowers, climb a tree or recover nearby equipment |
| W/S and A/D while climbing | Move up/down and around the trunk. Space jumps off, G launches |
| 1–6 | Select journal, spade, seeds, axe, sword or bow |
| Click or F | Use the selected item |
| X / E | Drop equipped gear on dry land / pick it up nearby |
| J | Show field journal and resource totals |
| Escape / Q | Pause / cycle graphics quality |

Try heading toward the water from the starting meadow. Dive in deep water to find reef fish. On land, prepare soil with the spade, then use seeds in the same spot. Three axe swings fell a tree. Hunting wildlife adds provisions. Wayfarers are friendly and cannot be hunted.

## Performance and scope

Try Economy on integrated graphics. It caps rendering at 850 pixels wide, disables shadows and reduces the distance for small details. Balanced and High increase the visible area and enable shadows.

The game regenerates terrain in 32-unit chunks and releases distant geometry. The world has no designed boundary. Very large coordinates eventually lose floating-point precision.

Progress, dropped gear and harvested resources last for the current session. Reloading resets everything. The garden retains the latest 30 soil patches and 40 planted trees. The spade prepares planting spots without changing terrain elevation. Cottages are exteriors.

## Development

- world.js generates terrain, chunks and actors.
- scenery.js defines materials, vegetation, buildings and animal models.
- adventure.js handles character animation, camera modes, gliding and equipment.
- game.js handles input, movement, streaming, UI and the render loop.

To run the tests, start a fresh session and evaluate the arrow functions in tests/adventure.js and tests/smoke.js with Playwright page.evaluate. Both change game state. Reload afterwards.

Three.js r160 is bundled under MIT. See THREE-LICENSE.
