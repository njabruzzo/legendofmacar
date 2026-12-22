# The Legend of Macar | Underworld

## Play

Serve the repository as static files and open `first-person.html`. The web entry at `index.html` starts this edition. The original top-down game remains available at `index.html?classic=1`. For a single offline file run `node tools/build-first-person.js Macar-Underworld.html` from the repository root. Open the result in a browser with JavaScript enabled. The file contains every texture, model, campaign record and script. No downloads or installs are needed to play.

First person shows only the maul during a strike. Behind Macar pulls back to show your character. In tight spaces or when looking down, the view returns to first person if Macar would block your aim.

Pordum is within reach as you enter. Step toward the blue lights and aim directly at a brother to choose him when several are close. If a body is out of reach, move closer until the prompt appears. Check the name in the prompt and press **E** to wake him. Follow the compass diamond to your brothers or mark a different destination on the map. Look behind you on arrival at later floors to find the return lift. The game pauses for dialogue, maps, menus and when the window loses focus. Progress saves automatically when local storage is available. The menu has an independent manual checkpoint. This edition has a separate save slot from both earlier editions.

| Control | Action |
| --- | --- |
| O or Menu → Camera | Switch between First person (default) and Behind Macar. Your choice stays on this device. |
| W A S D | Move forward, strafe left, back up and strafe right |
| Click the world, then move the mouse | Capture the pointer and look around |
| Drag, arrow keys, Page Up and Page Down | Alternative camera and movement controls |
| X | Gather the company. In a tight corner, look to the sides for brothers who had to spread out. Move to set out again. |
| G | Cycle through recruited guides and solo exploration. A nearby follower walks from his current spot to take the lead. |
| L or a party portrait | Open a character sheet. In Hybrid mode with WebGL, drag the figure or use the rotation slider. |
| Z or tap Track below a foe’s name | Track a visible enemy while strafing or dodging. Press again to release. Turning away, losing sight, defeating the foe or leaving range also releases tracking. |
| Shift, C, Space | Sprint, sneak, dodge in the current movement direction |
| Left mouse or 1 | Strike in reach, hold to repeat |
| Right mouse or 2 | Block from the front, time it to parry |
| Q, R, 4 | Rune strike, choose a party power, drink a healing potion |
| E, F, B | Interact, search the room, consider an ability check |
| I, M, J, L | Inventory, map, journal and Macar’s talents |
| T, K, V | Camp, craft, toggle sound |
| H, Escape | Show controls, pause or release the mouse |

Face a broken pillar and choose **Sound the pillar** to track nearby supplies. Search the room if you’re already there, or mark the destination on your compass. The clue itself costs nothing and leaves your current marker in place.

A brass and teal band marks unsearched supplies. Outside combat, face either barrel and press **E** to search the group, or press **F** to search the room. Both share one roll. The band disappears after you search. In rooms with discarded tools, face the pile and choose **Search tools**. The pile disappears after the same room search, including when you use **F**.

Face a pile of bones in a cleared chamber and press **E** to inspect it. The clue names the nearest chamber with an unclaimed vault. Pordum or Fendur can read the wall markings. Choose **Mark on compass** to follow the trail, or leave to keep your current destination.

In a clear hall, face a tall candle stand and press **E** or tap **Read the flames**. The candles reveal the nearest chamber with a charged brazier. Choose **Mark on compass** to follow the trail. Reading the flames leaves your existing marker and runes alone.

When a rune is missing, face a glowing brazier and press **E** to restore one rune, even during combat. Both braziers in a room share a single charge. The rune vanishes when spent. The fire still burns.

On a touchscreen, move with the left thumb and drag on the right to look. Use the painted buttons for attacks, blocks, spells and dodging. The menu includes crafting, resting, talents, searching and look sensitivity.

## Campaign

The game adapts the existing campaign across ten floors and 137 connected chambers. You start as a level 3 fighter. Reunite with four spirits, recover the seven electrum teeth, take the Holy Hammer and Holy Anvil from the eighth and ninth lords and perform the last rite in the Temple of Grond. A tooth left behind goes to the altar. You must return for missing holy relics. The first floor’s six Thin Ones guard the lever. Subsequent floors offer a choice between the ruby guardian and the floor boss.

Enemies patrol in world space. Sprinting draws attention. Crouching reduces detection range and doubles the damage of an opening hit. Some groups have an alternative d20 ability check before they notice you. Use cover, interrupt attacks, parry, dodge spells or break line of sight to escape. Companions assist automatically. Hits and blocks replenish runes. Each level after third grants a point for Hammer lore, Iron lungs or Rune carving. Blue seals hide vaults, pressure plates call for a Dexterity check and searching a room can reveal supplies.

### Digging

Walk north from the entrance into the Cave-In. Look down to the right for a low mound of loose earth with a warm glint. Face it and press **E** or tap the interaction prompt three times. Each pass clears more earth. The third gives one ironstone and gold equal to five plus the floor number. Progress survives reloading, and the empty excavation stays visible.

There is one optional cache on each of floors 1, 2, 3, 4, 7 and 8. Clear any hostiles in the room before digging.

### Reading an encounter

- Wolves and other pouncing creatures split around you when they hunt together. A narrow passage limits their flanking room.
- Spellcasters such as shamans back away while recharging and try a sidestep when cornered. Move off the line of a cast once they commit.
- Heavy melee enemies close the gap after a hit. Holding a frontal guard invites a slam. Time a parry or step aside.

## Rendering and rules

- `Chambers.js` maps the first-floor story and the encounter records in `src/campaign/maps/campaign-levels.json` to a connected layout. Some related monster variants share artwork.
- `Adventure.js` handles the campaign, dialogue, d20 checks, equipment, field recipes, relics and original rules tests. `Underworld.js` supplies continuous movement, a camera, attacks, detection, collision, party powers and persistence for this edition.
- `Stonework.js` builds the 3D chambers and sloping connections. `View.js` uses WebGL, adaptive resolution, view-dependent room selection, eight local lights, weapon lighting, depth-tested hand-painted creature sprites, atmospheric fog and effects. `Software.js` draws the same mesh at reduced resolution when WebGL is unavailable.
- `Play.js` and `screen.css` handle the interface, saves, sound and input. The orchestral score has a synthesized fallback. Web Audio supplies the ambient sounds and effects. The player’s hands, some characters and many quest objects are 2D paintings within the 3D scene.

## Finding a way through

Follow open passages with a continuous stone or timber floor. At bridges the wooden rails mark the edge of the deck. The blue, carved king panels open into vaults with **E** after the room is clear. Stair rooms have a short flight of steps with a lift on a side landing. Approach it and press **E** to use it or check the unlock requirement.

The first-person renderer opens a wall only at an exit or a working vault. It loads no painted scene sheets. Both rendering paths use the same stone walls and the same 3D rails over rock shafts. This change preserves the floor graph and save format.

## Travelling with the company

Every awakened brother with health remaining has a separate actor. One leads toward the compass marker or map pin. Look behind you for the others. While you sneak or fight, the guide joins the rear rank. Spirits cannot trigger encounters or traps, take loot or obstruct movement. Downed brothers return after healing. Choose Walk alone to hide the group, or use **X** or **Game menu → Gather company** to recall them. The party spreads out where there is room and forms a file in narrow passages. Previous saves use the same roster.

## Spirit combat

Pordum and Orbo move into close range. Orbo can interrupt an ordinary enemy mid-swing. Fendur shoots from the flank and Talpor casts or heals an injured party member. Spirits attack active enemies on independent timers and favour a locked target. They cannot strike through a wall. Walk alone disables their automatic attacks and prevents hidden companions from intercepting incoming damage. Only deployed, living spirits can share a hit; a bite intercepted by a spirit does not poison Macar. Party members who are out of health must be revived. **X** recalls a hidden party after combat.

Watch for a sweep, a two-handed slam, a pounce or a spell. Blocking costs 10 stamina, or 24 for a slam. With too little stamina, a held guard breaks and leaves Macar exposed without restoring a rune. Watch for **Step clear** on the threat arrow. Start blocking just before a melee hit to parry it, then land a melee strike during the opening for double damage. The party's actions appear near the hotbar.

## Sound

Move or click to unlock audio. **V** toggles all sound. The menu saves separate Music, Ambience and Effects levels. The original Underhall cycle pairs two stereo 64-second orchestral loops, Deep Oath and Iron Host. The horn melody, bass and harmonic changes line up across arrangements. The game changes the mix in response to danger, battle, bosses and rest. The earlier synthesized score plays if audio decoding fails.

Regenerate both MP3s with `python3 tools/score.py` on a Linux system with NumPy, SciPy, FFmpeg, libfluidsynth3 and the Debian timgm6mb-soundfont package. The composer script includes the arrangement, synthesized drum and anvil layers, room response and mastering. The recordings were rendered with FluidSynth and the TimGM6mb instrument bank by Tim Brechbill and David Bolton (GPL-2, [source and credits](https://github.com/musescore/musescore-old/commit/90c33ef9d87b3f5ff92efd3b07d89eb455fb1fef)). The game distributes the performances and does not bundle a soundfont.

## Creature rendering

Open the game menu with Escape to cycle creature styles. **Hybrid** uses skinned rats, spiders including the queen, wolves, wargs and hell hounds. `Figures.js` also builds jointed meshes for all five dwarves plus goblins, orcs and duergar. Other foes keep the painted miniature artwork. **Painted** uses the illustrations throughout. **Prototype** adds experimental articulated humanoids with unfinished faces and materials. The software renderer draws lower-detail jointed figures and the skinned animals in Hybrid mode. Reduced motion holds the idle pose and skips the fall animation.

For the rat, spider and wolf, exported animation clips drive four weighted bone influences per vertex. Travel distance controls the walk cycle. Attack contact lines up with damage resolution. Fallen creatures retain their heading and location on each floor, including after loading a save. The renderer reuses mesh buffers and uploads a settled pose once per active floor. Saves from previous builds start with an empty list of remains.

The eight new character meshes use contours measured on the existing paintings, separate sections for the head, clothing and equipment and eleven articulated joints. A second atlas in `mantles.webp` supplies rear materials and crests. Their idle, gait, windup, recovery, recoil and fall motions are procedural. Two mesh densities share the same silhouettes. At long range the renderer switches to the original painting. The 360-degree character sheet uses the dungeon WebGL context and copies a still frame for each angle, leaving the simulation paused.

## Model credits

Eleven models by [Quaternius](https://quaternius.com/packs/medievaldungeon.html) from the Modular Dungeon Pack, released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The GLB conversions come from [the Quaternius showcase](https://github.com/trebeljahr/quaternius-showcase/tree/main/public/glb/modular_dungeon_pack). See its [model credits](https://github.com/trebeljahr/quaternius-showcase/blob/main/LICENSES.md).

The included models are Barrel, Bones, Chest, Chest_gold, Candelabrum_tall, Rock1, Rock4, Column_Broken, Potion, Book_Open and Stairs. We normalized the geometry, quantized the positions and mapped the triangles to the painted dungeon materials. `Models.js` is already included. To rebuild it from a directory of the named GLBs, install NumPy and run `python3 tools/pack-dungeon.py path/to/glbs`. Playing and building the HTML do not require Python.

The animated rat and spider come from the [Quaternius Easy Enemy Pack](https://quaternius.com/packs/easyenemy.html). The wolf comes from the [Quaternius Ultimate Animated Animal Pack](https://quaternius.com/packs/ultimateanimatedanimals.html). Both packs are CC0. The [GLB mirror](https://github.com/trebeljahr/quaternius-showcase/tree/main/public/glb) has `easy_enemies_pack/{Rat,Spider}.glb` and `animals_pack/Wolf.glb`. Place the three files together and run `python3 tools/pack-creatures.py path/to/glbs` with NumPy and SciPy installed to regenerate the three Skin scripts. The converter samples animation curves, packs bone matrices and adds raised eye details. The game applies its own coat texture and colors.

## Verification

Run `node src/first-person/Adventure.test.js` for the original campaign rules and `node src/first-person/Underworld.test.js` for movement, reach, sightlines, skill checks, exploration, saved encounters and campaign completion in the 3D world.


Run `node src/first-person/Creatures.test.js` for pose continuity, strike timing, tracking, occlusion, reduced motion, death poses and save migration. The 24 seeded spatial campaign runs passed. A separate offscreen GLES check rendered all three models in idle, attack and death poses. The standalone build passed the input, menu, recruitment and checkpoint smoke test in a scripted runtime.

Before release, check a real WebGL browser with a mouse and a touch device. Confirm that Z tracks a rat while circling it, cover releases the lock, every style switch survives a reload, and a defeated spider stays down after saving. Measure frame time on target hardware with multiple creatures in view. Offscreen renders cannot establish browser frame rate. Some enemies still need articulated models. Review seams on side views, arm movement, close-range contacts and clipping near scenery.

Run `node src/first-person/Figures.test.js` for the new rigs, texture bounds, relative mesh density, attack continuity, grounded poses, recruitment, guide switching and pinned directions. The Kin build passed all four Node suites and 24 seeded campaigns. A scripted standalone smoke test covered menus, guide selection and restoring saves. Offscreen GLES rendering covered eight front and rear views, recruitment, following a guide, and staged goblin and orc encounters. Real browser WebGL, input and timing still require verification.

Run `node src/first-person/Passages.test.js` to check eye-height openings in the rendered wall mesh, both directions of each route, and the interaction points for lifts and vaults. The Passages build passed all five suites and 24 seeded campaign runs. The route test walked 177 connections including 44 bridges in both directions, checked 142 solid walls and opened and entered 52 vaults with nearby encounters cleared. The in-engine comparisons use offscreen rendering.

## Combat and release testing

Run the tests in `src/first-person` with Node. `Dig.test.js` covers discovery, rewards and persistence. `DigView.test.js` checks the mound and chest geometry. `Tactics.test.js` exercises pack movement, caster spacing and heavy attacks. `Maul.test.js` samples the two grips, forearms, swing and digging poses.

Run `node src/first-person/SpiritCombat.test.js` for autonomous attacks, healing, stagger, contact timing, attack poses and counters.

Run `node src/first-person/Company.test.js` for recruitment, formation, saves, guide changes and revival. Run `node src/first-person/Score.test.js` for music scheduling, resume and transitions. The Chrome smoke test checks a four-brother save, all five portraits, mesh draws, a non-silent music signal and independent music mute.

Vanguard follows Passages (`0c6f0cb`). The arrow points toward the earliest attack that can hit your current position. Step clear of a swing or spell path and the arrow shifts to the next threat or disappears. Block a frontal attack or dodge a spell or flank attack. Moving out of the attack arc during the windup can also avoid a melee hit. Watch for the opening while the attacker recovers.

Run `node src/first-person/Melee.test.js` to check five attackers at 30, 50 and 90 simulation steps per second, cover, sidestepping, strike timing and the priority of projectile warnings. The first-person suites and 24 seeded playthroughs passed locally. Run `npm test` for the full repository. The Chrome smoke test in `src/qa/protected-assets-render-smoke.js` exercises the default game and classic mode at laptop and phone sizes.

## Mam’s ring

When Pordum wakes, press **1** to give him the ring and grant all four spirits +2 armor class, or **2** to keep it for +1 armor class on Macar. Press **E** to decide later in the journal. The choice is permanent for that expedition. Listen for the two short knocks and the long one, then make camp to hear what the brothers remember. The last recruit completes the musical phrase regardless of recruitment order.

During a group fight, enemies can overlap their windups but space out melee hits. When a nearby spirit crosses the centre of your view, its body, shield and glow fade together. You can still see the spirit fighting. Away from combat, the whole party remains at normal strength.

## Comparing builds

Run `node tools/gauntlet.js ../previous . ../round-01` from the game checkout with a second trusted game checkout, a new output path and the optional development dependency `@napi-rs/canvas` available to Node. The command runs each checkout’s scripts locally. Use only code you trust. The game ships without that dependency.

The capture starts at the entrance and walks forward. It then stages five isolated encounters, samples six poses for each and raises guard before impact. It also records a full rally and two group fights with identical movement, guard and attack inputs. Compare the world at the same 560 × 315 software resolution in both builds. These are discrete poses. They omit the DOM overlay and audio. Assess timing, the interface, WebGL and frame pacing separately in Chrome.

1. Give a fresh reviewer only the two randomly assigned directories under `review`. Keep `key.json` private until the reviewer commits to a ranking. For external comparisons, use relevant gameplay footage privately and keep external assets out of the build.
2. Ask the reviewer to identify the route, windup, contact point and recovery. Record a specific regression and check the least successful pose from another angle. Use separate passes for dialogue, sound and controls.
3. Reproduce that issue, change one thing, capture again and have a new reviewer compare. Run `node src/qa/run-tests.js`, rebuild the standalone edition, and check the exact revision in CI before merging.

The first comparison against the Iron Host build favored the new route lighting and windups. The commercial reference was stronger on weight and depth. The second review found drifting parry sparks, so the burst now stays at the original contact point. The chosen reunion mix keeps the two-note answer and varies the cadence by brother. Next check the wolf materials, side views of melee contact, and the skeleton family. Keep testing full encounters with multiple spirits.

## Recruitment and counter checks

Walk up to each body, press **E** and watch it rise. Reload after the fourth awakening. Press **X** in open ground and again in the northeast entrance corner. Turn in place to inspect all four spirits. Expect five party portraits including Macar. The Chrome smoke test uses scripted walking, keyboard interaction, reload and rally. The placement tests cover the corner separately.

After a melee parry, start a maul swing early enough to hit before the stagger ends. The double damage prompt closes when a new swing would land too late. Damage still depends on hitting the target. Check a short and late response with the same foe.

## Remaining quality checks

| Criterion | Evidence / remaining work |
| --- | --- |
| Licensed animated creatures | CC0 animals and eight custom figures integrated. Additional humanoids, animation polish and material review remain. |
| Locomotion and attack contact | Creature regression covers walk and attack contact continuity; inspect transitions and contact visually in browser. |
| Damage and death | Flinch/tint and saved remains implemented; verify each enemy family, including humanoids. |
| Player weapon and combat AI | Existing strike, block, dodge, patrol and chase mechanics; assess weapon anticipation, recovery and multi-enemy behavior in play. |
| Audio | Check the score mix, transitions and spatial contact cues on speakers and headphones. |
| Performance | Mesh reuse and adaptive resolution implemented; record frame-time percentiles on desktop and mobile with multiple visible enemies. |
| Regression | Run all first-person suites and the existing classic tests. Record each revision and its results. |
| Browser visual acceptance | Pending real-browser mouse/touch checks, screenshots and combat recordings; offscreen GLES and scripted runtime are not substitutes. |

Test incremental changes on the development branch. Check the pull request against current main and merge the tested revision only after its checks pass. Track outstanding visual and performance checks separately until verified.
