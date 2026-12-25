# Interface

One look for everything, kept in `systems/style.css`: dark enamel panels, brass hairlines, parchment-coloured text, a book serif for names and a plain sans for facts. Use its variables. Do not add a new colour, font or panel style for one feature.

- **Show the world.** During play only the bar, the small map, health and one hint are visible. Everything else waits until it is needed, then leaves.
- **State where the hand is.** Rounds left, a waiting time and what is drawn belong on the item's own place on the bar, not in a message that fades.
- **One verb per key.** E uses, I opens the pack, a number draws a thing and the same number puts it away. A choice that costs something asks once more and says the price.
- **Hints name the act:** `E · Board the train`. Show at most one, for the thing being looked at. Text on screen is short, literal and in the player's language, never in the code's.
- **Refusals explain.** "Too close to set it off", never silence.
- **Real things have real pictures.** Items are drawn from their own 3D model by `systems/showcase.js`.
- Text is at least 12 pixels and readable over snow and over night. Never signal by colour alone. Every panel works by keyboard, closes with Escape and gives the mouse back.
- Check at 1366×768, 1920×1080 and a narrow window; check with nothing owned, everything owned, and long names.
- Motion in panels lasts 0.1–0.2 seconds and respects `prefers-reduced-motion`.
