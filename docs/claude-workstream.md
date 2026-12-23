# Claude workstream

Independent QA and performance evidence, alongside Codex's engine work. Claude uses `claude/` branches, adds new files where possible, never merges, and leaves files in open Codex PRs alone (Maul, View, Play, Underworld, Stonework, Score and Figures on 22 December 2026).

## Tools

| Command | Purpose |
| --- | --- |
| `node src/qa/PlayInvariants.test.js` | Part of `npm test`, about 15 s. Random input and defeat on all ten floors, three complete campaigns at 30, 60 and 144 Hz and one that explores everything. |
| `node src/qa/FrameRate.test.js` | Part of `npm test`, about 5 s. Movement, stamina, swings and enemy pressure at 30 to 240 Hz and through stutter. |
| `node src/qa/SaveDamage.test.js` | Part of `npm test`, about 20 s. Damages one save field at a time and boots the real page with it. |
| `node tools/save-sweep.js` | Every damaged-save case, about 21,000 page boots, or fifteen minutes in one process. `1/2` and `2/2` split it. |
| `node tools/play-sweep.js` | Longer sweeps. Prints the options that reproduce any broken rule and a difficulty table by floor. |
| `node tools/frame-bench.js` | Frame cost in Chrome for seven fixed scenes at desktop and phone sizes. Proposed separately on `claude/frame-benchmark`. |

## Backlog

| ID | Priority | Task | State |
| --- | --- | --- | --- |
| CL-1 | P0 | Whole-game invariants and campaign sweeps | In review |
| CL-2 | P0 | Frame benchmark | In review |
| CL-8 | P0 | Damaged saves through the real loader | In review with CL-1 |
| CL-9 | P1 | Every room, vault and chest reachable | In review with CL-1 |
| CL-10 | P1 | Same play at any frame rate | In review with CL-1 |
| CL-3 | P0 | Run CL-2 on a real GPU and a physical phone | Blocked: needs hardware |
| CL-4 | P1 | Difficulty curve, below | Needs a design decision |
| CL-5 | P1 | Encounters, puzzles and treasure for existing rooms | Needs direction before writing |
| CL-6 | P1 | Monster specifications | After CL-4, so statistics follow the agreed curve |
| CL-7 | P1 | Dwarven history, inscriptions and journals | Needs lore review |

## Difficulty evidence, 22 December 2026

90 campaigns, Macar alone, no runes, never blocking or dodging, one second of hesitation before every swing, camping between rooms below 75% health. Damage is a percentage of maximum health taken over the whole floor.

| Floor | I | II | III | IV | V | VI | VII | VIII | IX | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Damage % | 84 | 40 | 38 | 59 | 64 | 68 | 119 | 31 | 108 | 30 |
| Fight seconds | 29 | 20 | 17 | 24 | 23 | 18 | 32 | 22 | 29 | 17 |

- Two deaths in 270 runs across three seed ranges, both on floor I. This table's 90 had none. This player ignores every defensive mechanic, so blocking, dodging and companions are optional on the direct route.
- Floors VIII and X are easier than floor IV. The finale is the easiest floor.
- Potions accumulate: about 12 unused at the end, 20 with companions. Each new floor grants two and heals the company.
- The first arrival on each floor raises experience to the pacing table, so optional fights rarely change Macar's level there.

- Exploring everything changes little. With `--explore 1`, runs that used all 137 rooms and 52 secret vaults finished at level 10 with about 85 unused potions. The direct route also reaches level 10.

Limits: the bot aims perfectly and, in this table, takes the shortest route to each objective. Compare floors with these numbers; do not read them as human difficulty.

## Frame-rate evidence, 22 December 2026

Walking, sprinting, dodging, turning, stamina and swing counts matched at 30, 60, 75, 120, 144 and 240 Hz and with uneven frames. A motionless Macar was hit at the same rate, within 2%, at 30, 60 and 144 Hz and through stutter on all ten floors. This covers the simulation only. Animation contact at each rate still needs browser review.

## Damaged-save evidence, 22 December 2026

21,105 saves with one damaged field, from floors I and V and a live fight, booted through `Play.js` on main at 5c2bb05f. 18,152 resumed and 2,953 were refused. No crash, no broken play rule, and every refused save kept its original bytes.

The first sweep, on 289c30f2, showed that a damaged `log` cost the whole campaign when no backup existed. #1298 fixed it, and this sweep confirms the repair.

`dead: true` beside positive health still loads as written. Normal play does not produce it, so the tests skip it.

## Correction

The first versions of the random-input, defeat and damaged-save tests asked the game to jump straight to a deep floor. It refused, correctly, and those tests ran only on floors I and II. Setup now descends one floor at a time and fails if it does not arrive. All figures here come from the corrected version. The campaign results were never affected.
