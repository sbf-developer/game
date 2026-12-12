# Evermere

Explore an endless fantasy coast in first or third person. The first town, **Alder Crown**, is northeast of the starting meadow near 16 E, 17 N. Look for its four towers and red banners.

![Alder Crown market and keep in the running game](docs/alder-crown.jpg)

[Download the ZIP](https://github.com/sbf-developer/game/archive/refs/heads/main.zip), extract the whole folder and open **index.html** in a desktop browser with WebGL enabled. Keep the JavaScript files alongside it. No server, npm or account required.

## Your first expedition

1. Press **M** to see your position. North is up. Walk northeast to the market. Gather flowers with E and speak with a traveller. Press E again to accept a trade.
2. Enter the keep or an inn with E. Use T to rest until morning. A day lasts ten minutes of outdoor simulation. Seasons advance daily.
3. Travel east through Skeld's highlands to the polar coast of Isenreach, or head west into the Saffron Court's dunes. Regions repeat farther out with different terrain and settlements.
4. Swim out from shore and press B to launch a sailboat. Use W/S for speed, A/D to turn and the mouse to look around.

## Controls

| Input | Action |
| --- | --- |
| H / J | Guide / field journal and supplies |
| M / − / + | Toggle the explored map / zoom out / zoom in |
| WASD / mouse | Move / look |
| Left Shift / Space | Sprint / jump |
| V / scroll wheel | Switch perspective / adjust third-person distance |
| C or left Ctrl / Space in water | Dive / rise |
| B | Board at the surface / disembark |
| G | Open or fold glider. Steer with the mouse, Shift to accelerate, S to slow |
| E | Interact, enter, exit, gather flowers, climb or recover equipment |
| W/S and A/D while climbing | Climb and circle the trunk. Space jumps off, G launches |
| 1–6 | Select journal, spade, seeds, axe, sword or bow |
| Click or F / X | Use or drop selected equipment |
| L | Ignite a selected tree, toggle a nearby pit or build a firepit for one timber |
| N | Build a lodge on clear, level land for three timber |
| 2 then R | Open a mine using the spade |
| R or click in mine | Excavate in the direction you face. Move into the new passage to continue |
| T inside a building | Rest until morning |
| Escape / Q | Pause / cycle graphics quality |

Three axe swings yield three timber. Prepare soil with the spade, then use seeds in the same spot. Hunting wildlife adds provisions. Wayfarers are friendly. Some share food, offer directions or trade. Other travellers sail and glide independently.

## Scope and performance

- Try Economy on integrated graphics. It disables shadows and caps rendering at 850 pixels wide. Economy and Balanced can lower resolution under load. High stays at the selected resolution.
- Terrain regenerates in 32-unit chunks. Distant geometry is released. The grid cache is fixed in size. The map and harvested item records grow as you explore.
- Progress lasts for the current session. Reloading resets it. There are limits of 64 player structures, 120 cells per mine, 30 soil patches and 40 planted trees.
- Buildings and mines open into separate first-person spaces. Tunnels expand horizontally and do not deform the outdoor terrain. Kingdoms are regional cultures and settlements. NPC activity and trading are lightweight simulations.
- Campfires stay contained. Tree fires can spread locally with distance, wind direction, terrain and biome checks. Each chain stops after two generations, with at most eight active fires. Buildings remain intact.

## Development

World generation is in world.js and scenery.js. Movement and equipment are in game.js and adventure.js. Regions, the atlas, settlements, interiors, sailing, fire and time are in realms.js.

For browser regression checks, load the game, start a session, and run tests/adventure.js followed by tests/smoke.js with Playwright page.evaluate. Run tests/realms.js in a fresh session. Tests change game state. Three.js r160 is bundled under MIT. See THREE-LICENSE.
