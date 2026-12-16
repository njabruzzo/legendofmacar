# Defects and investigations

Record confirmed defects with reproduction, expected/actual behavior, scope, severity and regression evidence. Keep unverified concerns separate. The audit reproduced the defects below on baseline `3f25562`. Candidate fixes are integrated; independent review and all 211 local test files pass. Exact-head browser CI and deployment remain release gates.

## Candidate fixes awaiting release

| ID | Priority | Reproduction / actual behavior | Expected / status |
| --- | --- | --- | --- |
| SAVE-01 | P0 | Store a truthy JSON primitive as the first-person `.options` value, then load the game: options initialization throws synchronously and startup fails. | Validate options shape and fall back to usable defaults. Implemented with deterministic recovery tests; integrated verification pending. |
| SAVE-02 | P0 | Keep a valid first-person `.safe` snapshot but provide an invalid primary save: startup silently starts a fresh expedition. | Recover valid safe progress without silently replacing it. Implemented with deterministic recovery tests; integrated verification pending. |

| SAVE-03 | P1 | An older save has a room index but no camera; loading places Macar at the entrance while rules retain another room. Partial camera fields can also become NaN. | Resume in the saved room and normalize camera components; all-floor migration regression. |
| COMBAT-01 | P1 | A lethal poison tick still moves Macar and queues a held attack; later actors/projectiles can continue within that frame. | Stop simulation stages after lethal damage, cancel queued melee, preserve death feedback; terminal-tick regression. |

## Active investigations

| ID | Scope | Status / next evidence |
| --- | --- | --- |
| REL-01 | First-person save validation/recovery | SAVE-01/02/03 candidate fixes above cover startup structure, fallback, storage failure and camera migration. Arbitrary semantic reconstruction is out of scope. |
| CTRL-01 | Input, focus and pause transitions | Static keyboard/pointer/pause review found no new confirmed defect. Physical input/device matrix remains; reproduce before changing behavior. |

## Resolved reference

| Issue | Resolution | Evidence |
| --- | --- | --- |
| Settled companion rotates toward stale march heading after collision slide | Shipped PR #376, merge `3f25562` | Base reproduction, independent QA, CompanionPivot/Company/SpiritCombat/Locomotion checks and exact-head CI; see PROGRESS |
| Original directional movement, upright pre-interaction spirits and one-handed torch/weapon presentation | Shipped initial Mega Builder batch and subsequent refinements | Historical [release evidence](docs/MEGA_BUILDER.md); do not treat old descriptions as current bugs |

The 2026-10-22 [protected-asset audit](AUDIT_protected_assets.md) describes historical classic bindings and intentional anchor restrictions. Revalidate current code before reopening its findings; do not restore intentionally excluded assets on inference. Missing target-hardware measurements and unfinished art are backlog items rather than invented crash reports.
