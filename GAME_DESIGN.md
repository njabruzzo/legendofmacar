# Game design

## Established direction

Legend of Macar is a first-person fantasy dungeon RPG with a preserved top-down classic edition. Its identity is a dwarf family reunion, hand-painted underground environments, d20-derived rules, exploration, consequential relic choices and a company of spirits. Build depth and polish within this identity before expanding scope.

Macar begins as a level 3 fighter. Pordum (internal key `pordoom`), Fendur, Orbo and Talpor rise from fallen bodies and join him. Their miner, thief, guardian and cleric roles inform powers and automatic assistance. Mam’s ring can protect the company or Macar; the choice persists for that expedition. Keep names, dialogue, established outcomes and campaign records consistent.

## Existing playable loop

Explore ten floors and 137 connected chambers; reunite the brothers, discover supplies/vaults/optional excavation caches, fight or attempt supported ability checks, recover seven electrum teeth and the Holy Hammer/Anvil, and complete the rite in the Temple of Grond. Return routes matter when relics are missing. Preserve both supported descent paths and existing progression gates.

Combat uses an animated two-handed maul, readable windups, committed contact, guard/parry, directional dodge, runes and companion roles. Movement, facing, attack contact and visible effects should agree. Paused dialogue/maps/menus must not advance combat. Saves must survive interruption without duplicating rewards or replaying recruitment.

Hybrid meshes, Painted creatures and software rendering are supported paths. Keep silhouettes and routes readable, including reduced-motion mode. See the [player guide](src/first-person/README.md) for controls, current systems, credits and campaign detail.

## Decisions and proposals

- Preserve classic functionality and approved art; first-person improvements must not silently replace classic systems.
- Preserve existing saves and the separate first-person/classic storage namespaces.
- Improve existing encounters from reproducible playtest evidence before adding more enemies or systems.
- **Proposal for review, not approved scope:** a short optional environmental memory at each brother’s resting place, using existing lore and no new progression gate. First establish whether playtests show a narrative/onboarding gap; write a concrete treatment before implementation.
- No multiplayer, monetization, engine migration or new campaign direction is committed by this roadmap.

## Book I release direction • 17 December 2026

Keep all ten floors. Give each floor a memorable encounter, a readable route and a reason to explore. Judge creature silhouettes, contact, material detail and lighting in motion at normal playing distances and close range. Capture real encounters with the correct HUD in both browser renderers.

Useful-looking objects should respond. Let Macar take or use visible tools and supplies, or remove misleading clutter. Group related objects under one action and show when a group has been searched. Keep shortcuts for quick play. Favor decisions and discoveries over repeated clicks. Verify interaction range, obstacles, combat priority, persistence and reward balance before release.
