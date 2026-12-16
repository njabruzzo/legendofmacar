# Prioritized backlog

Updated 2026-12-16 against shipped `a354429`. Status is evidence-based; an audit task is not a confirmed defect. Use these IDs in progress/bug records.

| ID | Priority | Task | Acceptance / status |
| --- | --- | --- | --- |
| REL-01 | P0 audit | Save input validation and interruption recovery | Invalid/truncated/stale state cannot crash startup or overwrite recoverable progress; preserve valid saves and checkpoints. SAVE-01/02/03 merged in PR #377; 211 tests and exact-head browser CI pass. Pages deployment and live blobs verified. |
| CTRL-01 | P1 audit | Controls across focus, pause, pointer and touch transitions | No stuck attack/guard/movement, lost interaction, unintended scroll or gameplay behind menus; deterministic checks plus browser reproduction. CTRL-02 reproduced/fixed: Tab closed the pack. Native focus regression and desktop browser pass; exact-head release pending. Physical device matrix remains. |
| FIGHT-01 | P1 | Review complete multi-enemy encounters with spirits | COMBAT-02/03 fix hidden interception and wrong-victim poison. Nine deterministic mixed-pack runs passed contact/navigation checks; visual encounter review remains. |
| FIGHT-02 | P1 audit | Spatial interception rules | Current 38% chance is party abstraction, not distance/arc/cover based. Review player expectations and balance before changing those rules. |
| ROUTE-01 | P2 | First-floor reunion and return-route playtest | Simulation reloads passed all recruits, five dialogue boundaries and skipped-relic return/ritual route. Browser interruption and new-player route readability remain. |
| ART-01 | P3 | Dwarf/maul silhouettes and material continuity | Compare side/back/close views to existing paintings; preserve grip/contact and protected assets. |
| AUDIO-01 | P3 | Speaker/headphone listening pass | Verify awakening, contact, independent volumes, paused/resumed music and transitions; record device/browser/settings. |
| PERF-01 | P4 | Target-hardware performance capture | Record frame-time p50/p95/p99, resolution, rendering mode, browser/device and scene; profile before optimization. |
| ACCESS-01 | P4 | Input/accessibility and physical touch matrix | Keyboard-only, reduced motion, readable prompts, remapped/browser-reserved behavior and physical touch interactions; escalate inaccessible flows to P0. |
| QA-01 | P4 | Broader independent comparison | Matched randomized moving captures with hands/HUD/audio; record reviewer and limitations. No claim of professional-RPG equivalence. |
| INTEGRATE-01 | P4 | Reconcile divergent PR #355 | Complete: independent audit found all PR #355 behavior superseded in main; exact old regression and four current suites pass. Preserve PR/branch; no merge needed. |

Review the optional environmental-memory proposal in [GAME_DESIGN.md](GAME_DESIGN.md) before scheduling it. Architectural extraction should follow demonstrated change pressure, not become a parallel rewrite. Historical task labels in MEGA_BUILDER predate the standing P0–P4 taxonomy above.
