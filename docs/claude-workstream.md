# Claude workstream

Independent QA and performance evidence, alongside Codex's engine work. Claude uses `claude/` branches, adds new files where possible, never merges, and leaves files in open Codex PRs alone (Maul, View, Play, Underworld, Stonework, Score and Figures on 22 December 2026).

## Tools

| Command | Purpose |
| --- | --- |
| `node src/qa/PlayInvariants.test.js` | Part of `npm test`, about 10 s. Random input and defeat on all ten floors, then three complete campaigns at 30, 60 and 144 Hz. |
| `node tools/play-sweep.js` | Longer sweeps. Prints the options that reproduce any broken rule and a difficulty table by floor. |
| `node tools/frame-bench.js` | Frame cost in Chrome for five fixed scenes at desktop and phone sizes. Proposed separately on `claude/frame-benchmark`. |

## Backlog

| ID | Priority | Task | State |
| --- | --- | --- | --- |
| CL-1 | P0 | Whole-game invariants and campaign sweeps | In review |
| CL-2 | P0 | Frame benchmark | In review |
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

- No run died. This player ignores every defensive mechanic, so blocking, dodging and companions are optional on the direct route.
- Floors VIII and X are easier than floor IV. The finale is the easiest floor.
- Potions accumulate: about 12 unused at the end, 20 with companions. Each new floor grants two and heals the company.
- The first arrival on each floor raises experience to the pacing table, so optional fights rarely change Macar's level there.

Limits: the bot aims perfectly and takes the shortest route to each objective. It skips optional rooms. Compare floors with these numbers; do not read them as human difficulty.
