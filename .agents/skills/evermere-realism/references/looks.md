# How things look

## Shape

- Work in metres. Door 2.1, step 0.17, table 0.75, rail gauge 1.44, eye height 1.6. Stand a person next to every new model and take a picture.
- Nothing man-made has a perfectly sharp edge. Bevel what the player can walk up to. `craft.Kit` does it; reach for it before raw boxes.
- Build things the way they are really put together: a wall has a plinth, a cornice and a thickness you can see in the window opening; a barrel has staves and hoops; a roof has rafters under it.
- Spend triangles on outlines and on what is held in the hand. Paint small dents into the normal map.

## Surface

- Physically based values: metal is 0 or 1, never in between. Raw steel is rough 0.3–0.5, plaster and cloth 0.85–1, wet stone about 0.2. Pure black and pure white do not exist outdoors.
- Real things are worn where they are touched, dirty where water collects, and faded where the sun falls.
- Tiled textures show their repeat from 20 metres. Break it up with a second, much larger pattern.
- Alpha-cut leaves and fences shimmer and turn to dots. Use mipmaps that keep coverage, and geometry close up.

## Glass

Clear glass is mostly reflection. Seen straight on it reflects about 4%, at a glancing angle nearly everything. So: low roughness, low opacity, strong environment reflection, a slight green edge and a visible frame. By day a window from outside is darker than the wall; at night it glows from inside. When it breaks it leaves teeth in the frame, falls with weight, and shows no reflection where the hole is.

## Light

- One sun, one sky and a few pooled lamps. Rooms are lit by their windows and lamps, never by brighter ambient light everywhere.
- Haze separates distances. Without it a mountain looks like a model.
- Judge a picture at noon, at dusk, in rain and at night. Good colour at noon alone proves nothing.

## Places

Ask who built it, why here, and how people, goods, water and waste come and go. Paths follow where people walk. Workshops cluster by the railway or river. Homes and baths stand upwind. Every building needs a door that leads somewhere, a way for its goods, and something left lying about by the people who use it.

## Common giveaways

| Looks fake | Do instead |
| --- | --- |
| Objects standing on the ground | sink them slightly, let grass or dirt meet the edge |
| Even rows, even spacing | clusters, gaps, one that fell over |
| Everything clean and new | wear with a cause |
| Glow on everything | only what is hot, lit or reflecting the sun |
| Detail everywhere | quiet areas, so the eye finds the important part |
