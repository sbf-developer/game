# Evermere

A first-person fantasy hiking game. Follow the shoreline, look for cottages and record twelve discoveries. Try growing a rosewood for an unusual journal entry.

## Play offline

Download the ZIP from GitHub, extract the entire folder and open **index.html** in a desktop browser with WebGL enabled. No server, npm or account needed. Keep the JavaScript files alongside the HTML.

| Input | Action |
| --- | --- |
| WASD / mouse | Walk or surface swim / look |
| Left Shift / Space | Sprint / jump |
| E | Record a discovery, speak to a traveller or climb a tree |
| W / S while climbing | Ascend / descend. Space leaps off |
| 1 / 2 / 3 | Journal / spade / seed pouch |
| Click or F | Use selected item. Prepare soil with 2, then plant with 3 facing the same spot |
| J | Toggle journal |
| Escape / Q | Pause / cycle quality |

Start with Economy on integrated graphics. It caps rendering at 850 pixels wide, disables shadows and shortens the viewing distance. Balanced and High increase the visible area and enable shadows.

## Scope

Terrain regenerates deterministically in 32-unit chunks. Distant geometry is released and wildlife shares meshes. There is no designed world edge. Very large coordinates eventually lose floating-point precision.

This is a session-based prototype. Reloading resets the journal and garden. The latest 30 soil patches and 40 planted trees are retained. The spade prepares planting spots without changing terrain elevation. Cottages are exteriors and animals roam without combat.

## Development

world.js builds the landscape, sea, sky and models. game.js handles streaming, controls and interaction. To run the destructive in-session smoke test, evaluate the contents of tests/smoke.js in the browser console followed by (). Reload afterwards.

Three.js r160 is bundled under MIT. See THREE-LICENSE.
