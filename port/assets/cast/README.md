# Craft Ones · cast and atmosphere

The selector and matches draw each critter as one continuous figure. A transparent patch closes the eyes without moving the face. The HUD uses a round crop of the same figure. The SVGs under `port/art` still define the original collision silhouettes.

The `whole-*.png` sheets are 448 × 1600. Each has five 320-pixel rows in this order: caramel, cream, slate, rose, sage. Coordinates are in pixels relative to the top of a row.

| Image | Source x, y | Width × height | Placement |
| --- | --- | --- | --- |
| Full figure | 0, 0 | 288 × 320 | Feet at 144, 312 |
| Closed eyelids | 288, 0 | 160 × 136 | Overlay at 80, 16 |
| HUD portrait | 300, 168 | 136 × 136 | Center on the player badge |

Crafter Games generated the full figures and blink references with Google Gemini Nano Banana 3 on 2026-12-16, then keyed, recolored and packed them locally. The character art uses the original Craft Ones faces as references.

`../atmosphere.png` has four 1024 × 192 alpha masks for cumulus, cirrus, ground fog and radial falloff. The first three came from Nano Banana 3. The falloff is procedural. The game animates the assets locally.
