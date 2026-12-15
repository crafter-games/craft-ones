# Craft Ones · cast and atmosphere

Original game art generated for Crafter Games with Google Gemini Nano Banana 3 on 2026-12-15, then keyed, graded and packed locally. No third-party character sheets or photographs. The same atlas is used for the roster, match, and HUD. The SVG rig under `port/art` remains the source of the collision silhouettes, not the animated artwork.

Each PNG is 792 × 1200. Five 264 × 80 rows at 3× scale follow the coat order: caramel, cream, slate, rose, sage. Coordinates below are before scaling.

| Layer | x, y | Width × height | Pivot |
| --- | --- | --- | --- |
| Head | 0, 0 | 80 × 80 | 40, 58 |
| Blink | 80, 0 | 80 × 80 | 40, 58 |
| Body | 160, 0 | 64 × 64 | 32, 38 |
| Tail | 224, 0 | 40 × 54 | 40, 36 |
| Paw | 232, 58 | 24 × 20 | 12, 10 |

`../atmosphere.png` has four 1024 × 192 alpha masks: cumulus, cirrus, ground fog, and a radial falloff. The three cloud banks are from Nano Banana 3. The falloff is procedural. All assets ship with the game. No model calls, API keys or network access are required to animate them.
