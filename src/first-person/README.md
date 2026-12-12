# The Legend of Macar | Underworld

## Play

Serve the repository as static files and open `first-person.html`. The web entry at `index.html` starts this edition. The original top-down game remains available at `index.html?classic=1`. For a single offline file run `node tools/build-first-person.js Macar-Underworld.html` from the repository root. Open the result in a browser with JavaScript enabled. The file contains every texture, model, campaign record and script. No downloads or installs are needed to play.

Walk north into the blue light. Get within a few steps of Pordum and press **E**. Follow the compass diamond to your brothers or mark a different destination on the map. Look behind you on arrival at later floors to find the return lift. The game pauses for dialogue, maps, menus and when the window loses focus. Progress saves automatically when local storage is available. The menu has an independent manual checkpoint. This edition has a separate save slot from both earlier editions.

| Control | Action |
| --- | --- |
| W A S D | Move forward, strafe left, back up and strafe right |
| Click the world, then move the mouse | Capture the pointer and look around |
| Drag, arrow keys, Page Up and Page Down | Alternative camera and movement controls |
| Shift, C, Space | Sprint, sneak, dodge in the current movement direction |
| Left mouse or 1 | Strike in reach, hold to repeat |
| Right mouse or 2 | Block from the front, time it to parry |
| Q, R, 4 | Rune strike, choose a party power, drink a healing potion |
| E, F, B | Interact, search the room, consider an ability check |
| I, M, J, L | Inventory, map, journal and Macar’s talents |
| T, K, V | Camp, craft, toggle sound |
| H, Escape | Show controls, pause or release the mouse |

On a touchscreen, move with the left thumb and drag on the right to look. Use the painted buttons for attacks, blocks, spells and dodging. The menu includes crafting, resting, talents, searching and look sensitivity.

## Campaign

The game adapts the existing campaign across ten floors and 137 connected chambers. You start as a level 3 fighter. Reunite with four spirits, recover the seven electrum teeth, take the Holy Hammer and Holy Anvil from the eighth and ninth lords and perform the last rite in the Temple of Grond. A tooth left behind goes to the altar. You must return for missing holy relics. The first floor’s six Thin Ones guard the lever. Subsequent floors offer a choice between the ruby guardian and the floor boss.

Enemies patrol in world space. Sprinting draws attention. Crouching reduces detection range and doubles the damage of an opening hit. Some groups have an alternative d20 ability check before they notice you. Use cover, interrupt attacks, parry, dodge spells or break line of sight to escape. Companions assist automatically. Hits and blocks replenish runes. Each level after third grants a point for Hammer lore, Iron lungs or Rune carving. Blue seals hide vaults, pressure plates call for a Dexterity check and searching a room can reveal supplies.

## Rendering and rules

- `Chambers.js` maps the first-floor story and the encounter records in `src/campaign/maps/campaign-levels.json` to a connected layout. Some related monster variants share artwork.
- `Adventure.js` handles the campaign, dialogue, d20 checks, equipment, field recipes, relics and original rules tests. `Underworld.js` supplies continuous movement, a camera, attacks, detection, collision, party powers and persistence for this edition.
- `Stonework.js` builds the 3D chambers and sloping connections. `View.js` uses WebGL, adaptive resolution, view-dependent room selection, eight local lights, weapon lighting, depth-tested hand-painted creature sprites, atmospheric fog and effects. `Software.js` draws the same mesh at reduced resolution when WebGL is unavailable.
- `Play.js` and `screen.css` handle the interface, saves, sound and input. Audio is synthesized in the browser. The player’s hands, distant views, characters and many quest objects are 2D paintings within the 3D scene.

## Model credits

Eleven models by [Quaternius](https://quaternius.com/packs/medievaldungeon.html) from the Modular Dungeon Pack, released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The GLB conversions come from [the Quaternius showcase](https://github.com/trebeljahr/quaternius-showcase/tree/main/public/glb/modular_dungeon_pack). See its [model credits](https://github.com/trebeljahr/quaternius-showcase/blob/main/LICENSES.md).

The included models are Barrel, Bones, Chest, Chest_gold, Candelabrum_tall, Rock1, Rock4, Column_Broken, Potion, Book_Open and Stairs. We normalized the geometry, quantized the positions and mapped the triangles to the painted dungeon materials. `Models.js` is already included. To rebuild it from a directory of the named GLBs, install NumPy and run `python3 tools/pack-dungeon.py path/to/glbs`. Playing and building the HTML do not require Python.

## Verification

Run `node src/first-person/Adventure.test.js` for the original campaign rules and `node src/first-person/Underworld.test.js` for movement, reach, sightlines, skill checks, exploration, saved encounters and campaign completion in the 3D world.

