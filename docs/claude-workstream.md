# Claude workstream

Independent QA and performance evidence, alongside Codex's engine work. Claude uses `claude/` branches, adds new files where possible, never merges, and leaves files in open Codex PRs alone (Maul, View, Play, Underworld, Stonework, Score and Figures on 22 December 2026).

## Tools

| Command | Purpose |
| --- | --- |
| `node src/qa/PlayInvariants.test.js` | Part of `npm test`, about 15 s. Random input and defeat on all ten floors, three complete campaigns at 30, 60 and 144 Hz and one that explores everything. |
| `node src/qa/SaveDamage.test.js` | Part of `npm test`, about 15 s. Damages one save field at a time and boots the real page with it. |
| `node tools/save-sweep.js` | Every damaged-save case, about 15,000 page boots. Nine minutes in one process; `1/2` and `2/2` split it. |
| `node tools/play-sweep.js` | Longer sweeps. Prints the options that reproduce any broken rule and a difficulty table by floor. |
| `node tools/frame-bench.js` | Frame cost in Chrome for five fixed scenes at desktop and phone sizes. Proposed separately on `claude/frame-benchmark`. |

## Backlog

| ID | Priority | Task | State |
| --- | --- | --- | --- |
| CL-1 | P0 | Whole-game invariants and campaign sweeps | In review |
| CL-2 | P0 | Frame benchmark | In review |
| CL-8 | P0 | Damaged saves through the real loader | In review with CL-1 |
| CL-9 | P1 | Every room, vault and chest reachable | In review with CL-1 |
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

- One death in 180 runs across two seed ranges; this table's 90 had none. This player ignores every defensive mechanic, so blocking, dodging and companions are optional on the direct route.
- Floors VIII and X are easier than floor IV. The finale is the easiest floor.
- Potions accumulate: about 12 unused at the end, 20 with companions. Each new floor grants two and heals the company.
- The first arrival on each floor raises experience to the pacing table, so optional fights rarely change Macar's level there.

- Exploring everything changes little. With `--explore 1`, runs that used all 137 rooms and 52 secret vaults finished at level 10 with about 85 unused potions. The direct route also reaches level 10.

Limits: the bot aims perfectly and, in this table, takes the shortest route to each objective. Compare floors with these numbers; do not read them as human difficulty.

## Damaged-save evidence, 22 December 2026

14,925 saves with one damaged field, booted through `Play.js`, main at 289c30f2. No crash, no broken play rule, and every refused save kept its original bytes.

Two minor observations for Codex, neither needing a fix now:

- A missing or damaged `log` makes the page refuse the whole slot, although the log is only message text. Without a backup slot the player starts over, with the original archived. Resetting it to `[]` would keep the campaign.
- `dead: true` beside positive health loads as written. Normal play does not produce it, so the tests skip it.
