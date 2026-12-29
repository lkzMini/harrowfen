# Harrowfen

A dark medieval party RPG for the browser, made to look like a PC game from 1997: isometric camera, pre-rendered sprites, low resolution, heavy stone interface.

Eleven graves stand open in the parish of Harrowfen, and none were dug from above. Lead a knight, a sorcerer and a cleric from rags to plate, relight the watchfires and bury the Black Sexton.

World, characters, art and story are original.

![The village of Harrowfen](docs/village.png)

![A fight in the crypt](docs/crypt.png)

**Play now: https://lkzmini.github.io/harrowfen/**

## What is in 0.6

- Four classes, three talent branches each: Paladin, Sorcerer, Cleric and Necromancer
- Alone you lead one to four heroes; with friends, one class each and up to four players
- Mana, tonics with a pause, and no healing in a fight unless somebody provides it
- Foes that freeze, burn, poison, charge, explode and outrun you. Some shots can be dodged, some cannot
- Difficulty that follows the size of the party, from one hero to four
- A village with traders and a smith, a haunted heath, a drowned fen, and a crypt whose large floors change on every visit, with traps, ambushes and wax seals to break
- Three great foes whose rites need the whole party, a hard mode, and an endless descent after the story
- Loot in six grades, marks that only the great dead leave, fourteen unique items, crafting, attributes and talents
- Volume, graphics, pixel size, zoom and interface options

## Host a game

There are no central servers. One person hosts a world, the others enter with a browser.

1. Download the server for your system from [Releases](https://github.com/lkzMini/harrowfen/releases) and unpack it.
2. Run `start-server.bat` (Windows) or `./start-server.sh` (Linux, Raspberry Pi). It prints the addresses to share.
3. Friends open that address, pick a name and a free class.

At home, the printed network address is enough. From the internet, open TCP port 7777 on your router, or share a VPN. Set a password if strangers could reach it. Traffic is plain HTTP, so use a password you use nowhere else, or put an HTTPS proxy in front.

Settings go on the command line or in a `server.json` beside the program:

    { "name": "Our parish", "password": "tallow", "slots": 4, "difficulty": "grim", "companions": true }

| Setting | Meaning |
| --- | --- |
| `name`, `motd` | Shown on the entry screen |
| `password` | Needed to enter |
| `port`, `slots` | 7777 and 4 unless changed |
| `difficulty` | `normal` or `grim`, chosen when the world is created |
| `companions` | Fills the empty classes with companions played by the game |
| `data` | Folder of the world, `world` unless changed |

Type `help` while it runs to list, message or remove players. Heroes stay on the server and belong to the browser that made them.

From source, with Node 18 or newer: `npm start`. With Docker:

    docker build -t harrowfen . && docker run -d -p 7777:7777 -v harrowfen:/world harrowfen

## Controls

| Input | Action |
| --- | --- |
| Left click, WASD, arrows | Move; click a foe, person, chest or sack to use it |
| Right click | Attack, loot, talk; equip, sell or store an item |
| 1 to 5 | Abilities. A cleric heals the friend under the pointer, or the portrait |
| Q, E, R | Tonic and elixirs |
| Tab | Next hero, alone |
| C, K, B, J, M | Hero sheet, talents, bags, journal, map |
| Wheel, + and - | Zoom |
| Enter, H, Esc | Chat, open a portal home, menu |

## Layout

| Path | Contents |
| --- | --- |
| `web/js/data.js` | Classes, talents, items, foes and story: most changes start here |
| `web/js/sim.js`, `world.js` | The rules and the maps. No page code, so the server runs them too |
| `web/js/render.js`, `ui.js`, `main.js` | Drawing, windows, menus |
| `server/server.mjs` | Dedicated server, no dependencies |
| `tools/` | Map generators and the C ray marcher behind every sprite. `tools/build.sh` rebuilds them |
| `tests/` | A check for every rule, bots that play the story and one that runs in circles, a server with four players, and a real browser |

## Test

    npm test
    pip install playwright && playwright install chromium
    python3 tests/browser.py && python3 tests/friends.py

## Fonts

Almendra and Jacquard 24, under the SIL Open Font License. See `licenses/`.
