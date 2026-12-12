# Evermere

Explore an endless fantasy coast in first or third person. The first town, **Alder Crown**, is northeast of the starting meadow near 16 E, 17 N. Look for its four towers and red banners.

![Alder Crown market and keep in the running game](docs/alder-crown.jpg)

[Download the ZIP](https://github.com/sbf-developer/game/archive/refs/heads/main.zip), extract the whole folder and open **index.html** in a desktop browser with WebGL enabled. Keep the JavaScript files alongside it. No server, npm or account required.

## From the meadow to orbit

Face the white horse near the starting meadow and press **E** to ride. Use WASD to move, Shift to gallop and E to dismount. Wild horses also roam beyond town. Wild and planted trees both yield logs after three axe strikes.

Launch with **G**. Steer with the mouse, bank with A/D and use **T** for a half turn, **Y** for a full turn or **R** for a roll. Hold Space to climb, C to dive. At 145 metres or higher press **O** for the spacesuit and jetpack.

![Saturn seen from orbit](docs/saturn.jpg)

Choose **1** Moon, **2** Mars, **3** Mercury, **4** Venus, **5** Jupiter, **6** Saturn, **7** Uranus, **8** Neptune, **9** Earth or **0** Lumen Gate. The bracket keys cycle destinations. Press **F** to start or cancel accelerated cruise. For manual travel use WASD, Space/C and Shift. Press **E** in range to land or cross the gate. The four giant planets allow orbital exploration only.

On the surface, Space lifts you and C brings you down. Press **V** to change perspective. In Lumen, approach residents and press E to talk, or stand beside a garden tree and press 4 three times for timber. Press **O** to return to orbit, then **9**, **F** and **E** on arrival to resume your glide over Evermere.

![Flying through the gardens in Lumen](docs/lumen.jpg)

The simulation uses a fixed J2000 snapshot from [JPL approximate planetary elements](https://ssd.jpl.nasa.gov/planets/approx_pos.html) with the Earth–Moon barycentre standing in for Earth. The Moon uses [its mean distance](https://science.nasa.gov/moon/by-the-numbers/) in a fictional direction. Travel uses kilometres, accelerated speeds and separate procedural landing zones. Earth’s appearance is illustrative. Lumen is a bounded district. Planet positions remain fixed and gravity is not simulated.

## Your first expedition

1. Press **M** to see your position. North is up. Walk northeast to the market. Gather flowers with E and speak with a traveller. Press E again to accept a trade.
2. Enter the keep with E or walk into an inn from the south. Use T to rest until morning. A day lasts ten minutes of outdoor simulation. Seasons advance daily.
3. Travel east through Skeld's highlands to the polar coast of Isenreach, or head west into the Saffron Court's dunes. Regions repeat farther out with different terrain and settlements.
4. Swim out from shore and press B to launch a sailboat. Use W/S for speed, A/D to turn and the mouse to look around.

5. Walk into the domed Star Archive east of the keep. Read the chart with E for a lead on a hidden grotto.

![Mirror Lake and the crystal grotto](docs/falls.jpg)

## Gathering and building

Cut a tree with three axe swings. It drops three physical logs. Press E beside a log to lift it and X to put it down. Press P to convert the carried log into three timber. Trade with a traveller for another source of timber.

Press N to build a complete lodge, or K to design your own. Stand about three metres from the site and aim toward it. A green preview means the piece fits. Place a foundation first, then aim at its centre and cycle through walls, windows, doorways, roofs and pillars. Rotate to choose an edge. Extend the footprint with adjacent foundations. Each piece costs one timber.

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
| G | Open or fold glider |
| Space / C in flight | Climb / dive. Look up or down for fine altitude control |
| A / D in flight | Bank left / right. W accelerates, Shift boosts, S slows |
| Z | Eat one provision. Low energy limits sprinting. Rest indoors for a full refill |
| E / X / P near logs | Lift / set down / process |
| K | Toggle free building |
| [ / ] | Previous / next part |
| R / click / U in build mode | Rotate / place / undo latest nearby piece |
| F in a grotto | Inspect the crystal pedestal |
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

Prepare soil with the spade, then use seeds in the same spot. Gather berries or approach downed wildlife and press E for food. Stags and wolves have three health, tigers have five and gulls have one. Wounded land animals flee. Wayfarers are friendly. Some share food, offer directions or trade. Other travellers sail and glide independently.

![Underwater near Mirror Lake](docs/turtle.jpg)

## Scope and performance

- Try Economy on integrated graphics. It disables shadows and caps rendering at 850 pixels wide. Economy and Balanced can lower resolution under load. High stays at the selected resolution.
- Terrain regenerates in 32-unit chunks. Distant geometry is released. The grid cache is fixed in size. The map and harvested item records grow as you explore.
- Progress lasts for the current session. Reloading resets it. There are limits of 180 modular pieces, 64 player structures, 90 loose logs, 120 cells per mine, 30 soil patches and 40 planted trees.
- Houses have walk-through doors and open windows. Keeps, mines and grottos use separate first-person spaces. Tunnels expand horizontally and do not deform the outdoor terrain. Kingdoms are regional cultures and settlements. NPC activity and trading are lightweight simulations.
- Campfires stay contained. Tree fires can spread locally with distance, wind direction, terrain and biome checks. Each chain stops after two generations, with at most eight active fires. Buildings remain intact.

## Development

Horses and stunts are in riding.js, spaceflight in cosmos.js and landing zones in beyond.js. World generation is in world.js, waters.js and scenery.js. Character design, wildlife and flight are in journey.js. Construction is in craft.js. Movement and equipment are in game.js and adventure.js. Regions, the atlas, settlements, interiors, sailing, fire and time are in realms.js.

For browser regression checks, load the game, start a session, and run tests/adventure.js followed by tests/smoke.js with Playwright page.evaluate. Run tests/realms.js, tests/orbit.js and tests/journey.js each in a fresh session. Tests change game state. Three.js r160 is bundled under MIT. See THREE-LICENSE.
