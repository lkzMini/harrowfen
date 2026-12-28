# Harrowfen

A dark medieval party RPG for the browser, made to look like a PC game from 1997: isometric camera, pre-rendered sprites, low resolution, heavy stone interface.

Eleven graves stand open in the parish of Harrowfen, and none were dug from above. Lead a knight, a sorcerer and a monk from rags to plate, relight the watchfires and bury the Black Sexton.

World, characters, art and story are original.

![The village of Harrowfen](docs/village.png)

## Version 0.1

- One parish: a village, a haunted heath and a burial yard with a boss
- Three heroes; you lead one and the others fight on their own
- Gear in six slots and five grades, with armour and weapons that show on the heroes
- Bags, loot, two shops, attribute points, and abilities learned by level
- Progress saved in the browser

## Play locally

The game is static files with no build step. It needs a web server because it loads its map with `fetch`:

    python3 -m http.server 8000 --directory web

Then open http://localhost:8000.

## Controls

| Input | Action |
| --- | --- |
| Left click, WASD, arrows | Move; click a foe, person, loot sack or watchfire to use it |
| Right click | Attack, loot, talk; inspect a companion; equip or sell an item |
| 1 2 3, 4 | Abilities, tonic |
| Tab | Switch hero |
| C, B, M, L | Hero sheet, bags, map, log |

## Layout

| Path | Contents |
| --- | --- |
| `web/` | The game: `index.html`, `game.js`, map data and art |
| `tools/` | Map generator and the C ray marcher that renders all sprites. `tools/build.sh` rebuilds everything |
| `tests/` | A bot that plays the whole story in a real browser |

## Test

    pip install playwright && playwright install chromium
    python3 tests/playthrough.py

## Fonts

Almendra and Jacquard 24, under the SIL Open Font License. See `licenses/`.
