# The Legend of Macar | Book I

## Play

Open `first-person.html` on the game’s static server. The unqualified web entry at `index.html` starts this edition. The original game remains available from the game menu or at `index.html?classic=1`. Both editions use independent saves. A browser with local storage disabled can still play in memory.

For a single downloadable edition, run `node tools/build-first-person.js` at the root of the repository. Open the generated `Legend-of-Macar.html` directly in a modern browser. No server or network connection is needed for that file.

| Action | Keyboard |
| --- | --- |
| Walk, step back | W, S or up, down |
| Turn 90 degrees or cycle targets | A, D or left, right |
| Interact, advance or attack | E, Space or Enter |
| Consider an ability check when offered | B |
| Explore, camp, craft, drink a potion | 1, 2, 3, 4 |
| Attack, guard, invoke a rune, drink a potion | 1, 2, 3, 4 in battle |
| Retreat | R |
| Map, pack, journal | M, I, J |
| Guide, sound, menu | H, V, Escape |

The on-screen buttons also work with a pointer or touch. Select a portrait for the character sheet. The map allows travel through known rooms to a frontier. Selecting your own room faces its point of interest. Turn around at a floor’s arrival point to return by lift.

## Campaign

The player sees the expedition through Macar’s eyes. Movement is by chamber, and a turn looks down a different corridor. The artwork combines 17 painted environments with separate foreground, hand, object, creature and spirit layers. The WebP sheets in `assets/first-person/` are addressed by the atlas rectangles in `View.js`. Enemy variants in the same family share a miniature.

This is an adaptation of the campaign. It compresses the original corridors and groups, shows up to three combatants at a time and gives Macar and the spirits one shared pool of runes. The original maps, combat simulation and save format stay available in the classic edition.

- `Chambers.js` arranges the first-floor story locations and binds floors II–X to room and encounter records from `src/campaign/maps/campaign-levels.json`.
- `Adventure.js` reads the campaign table, exit rules, level data, ritual and five field recipes. It converts the original descending armor classes to ascending d20 targets. Skill checks can earn encounter XP without combat. A failed approach gives the opposition an opening attack.
- Defeat the Ruby Guardian and pull the lever for the lift. The floor boss unlocks the stairs. On floor I the six Thin Ones guard both routes and the lever opens them. The Holy Hammer and Anvil stay behind their respective bosses even if the player bypasses them. Uncollected electrum teeth return to Grond’s altar.
- `Play.js` handles controls, menus, generated sound, automatic saves, retries and a separate player checkpoint.
- `View.js` draws the scene, portraits, effects and hit areas. `screen.css` positions controls for wide and narrow viewports.

## Verification

Run `node src/first-person/Adventure.test.js` for the deterministic, dependency-free campaign test. It checks encounters, skill checks, retreat, crafting, both exits, floor revisits, save reconstruction, quest items and the one-time ritual award. The existing test runner also discovers the file.

To run a different dice sequence use `node -e "require('./src/first-person/Adventure.test').campaign(17)"` from the repository root.
