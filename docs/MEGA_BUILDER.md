# Mega Builder — persistent engineering backlog

## Mission and release discipline

Develop Legend of Macar into a polished first-person fantasy RPG through playable,
measured increments. AAA quality is a long-term target, not a claim about this build.
Preserve the classic edition, campaign, protected art, saves and accessibility.

Use separate Git worktrees and feature branches, integrate tested commits, and run
independent QA before release. Never replace a failed check with a weaker assertion.
Treat the exact tested commit as the release candidate. Keep performance claims
scoped to the environment measured. Do not equate software captures with WebGL or
desktop results with mobile hardware.

## Current increment (2026-12-15)

Baseline: `5125e7a701978cdce7ae14a698b991b9380e32b5`.

| Priority | Work | Acceptance | Status |
| --- | --- | --- | --- |
| P0 | NPC direction and turning | Movement faces actual travel around collisions; intentional combat strafing/backsteps animate correctly; no angle-wrap snaps; committed attacks retain heading | Integrated; tests pass |
| P0 | Fallen entrance dwarves | Solid fallen bodies before interaction; visible ghost rise; recruitment/dialogue exactly once; saved recruitment survives interruption; reduced motion works | Integrated; tests and browser reunion pass |
| P0 | Two-handed maul | Two hands stay attached to one shaft; windup/contact/recovery and guard; damage/audio align with contact; no torch in other hand; usable lighting | Integrated; tests and browser presentation pass |
| P0 | Integrated regression and release | Full Node suite, standalone build, browser smoke, targeted playtest and independent review on integrated revision | Released in PR #356; exact-head CI and live deployment verified |

## Next playable increments

| Priority | Area | Work and evidence required |
| --- | --- | --- |
| P1 | Graphics / models | Review dwarf silhouettes, materials and side views. Improve hands and maul material fidelity against existing painted art; avoid sacrificing readability for detail. |
| P1 | Animation / combat | Review complete encounters with several spirits. Inspect contact distance, anticipation, recovery, foot sliding and collision corners. Record deterministic scenarios. |
| P1 | Performance | Record frame-time p50/p95/p99 in WebGL on desktop and touch hardware, multiple enemies/spirits, with rendering quality and resolution recorded. Profile before optimizing. |
| P1 | World / narrative | Play through first-floor reunion and return routes. Improve corpse staging, route readability and dialogue transitions based on actual playtest failures. |
| P1 | Audio | Listen on speakers/headphones; verify spatial cues, ghost awakening and maul contact, music transitions and independent volume controls. |
| P1 | Independent comparison | Randomize matched build captures before independent critique; include movement clips, hands, HUD and sound, not only still world renders. Compare licensed/reference professional gameplay when available; do not claim a blind result without a reviewer. |
| P2 | Architecture | Extract coherent simulation/presentation modules as features require. Avoid speculative frameworks or rewrites of stable classic code. Keep deterministic state separate from rendering/audio. |

## Resume procedure

1. Inspect Git status, branch heads and open PR/check state before changing anything.
2. Read this backlog and the latest release evidence below. Preserve uncommitted work.
3. Finish any pending verification or integration before starting another feature batch.
4. Reproduce the highest-priority issue, implement in an isolated worktree, test and
   independently review. Update this file with commit IDs, evidence and remaining limits.
5. Deploy only a verified revision through the repository's existing release path.

## Release evidence

- Release PR #356 merged as `34b2f0c`; CI run `49574130752` and Pages run
  `49574900443` succeeded. Live Maul.js and Underworld.js matched released blobs.
- Baseline `5125e7a`: 194/194 Node test files passed. Integrated `e039f6f`:
  198/198 passed. Follow-up `33d8e52` prevents behind-camera melee hits; its full
  suite passed 198/198.
- Independent edge checks covered irregular time steps, range/elevation misses,
  removed targets, no retargeting and revival interruption by party commands.
- Blind world-image review compared 12 matched pairs, mapping withheld until
  rating: new build preferred narrowly for entrance storytelling; no visual
  blocker. Some crowded combat poses still hide enemy silhouettes. This review
  excludes hands, HUD, sound and motion; it is not a professional-RPG comparison.
- In-app browser user path: walk to Pordum, see fallen body, activate awakening,
  observe spirit transition then dialogue, choose ring gift, gather companion.
  Body remains in place and party updates to 1/4. Two-hand overlay visible and
  handheld torch removed. Scene remains readable.
- Offline single-file build succeeded. Local headless Chrome fails to launch;
  automated WebGL/software, classic-art and audio smoke checks run in Linux CI.
- Maul material style is a functional stylized rig, below the target art quality.
  Improve its continuity with painted environments in a future measured increment.
- Remaining: target-hardware frame-time measurements, touch-device playtest,
  full moving/audio blind comparisons against professional references, and
  longer multi-enemy play sessions. Do not describe these as completed.

## Follow-up verification — 2026-12-16

- Resumed on current main `454c6b1`, preserving intervening shipped work, including
  PR #357 and later encounter, maul, audio, revival and software skeleton changes.
- PR #376 fixes a remaining settled-follower turn: after a wall slide, a companion
  reaching its slot retains its actual travel heading rather than rotating back
  toward the old march direction. Explicit pivot, rally and combat aim remain.
- Gameplay candidate `b3d091e`: 208/208 local test files pass; standalone HTML
  builds (10,782,458 bytes). Exact-head CI run `49829446550` passed, including
  desktop WebGL, phone-size software rendering, party meshes/portraits, audio
  controls and protected classic assets.
- Independent QA reproduced the settled-heading failure on base `454c6b1` and
  confirmed the candidate passes. Company, CompanionPivot, SpiritCombat and
  Locomotion checks also pass. No regression blocker found.
- Real in-app browser: restored Pordum save, gathered company, moved forward,
  turned back and inspected follower orientation. Rally and following work.
  This is desktop input evidence, not physical touch-device validation.
- Final metadata revision must pass exact-head CI before PR #376 merges. Verify
  Pages deployment and live Underworld.js against the merged blob. The PR records
  the final merge/deployment state; inspect it on resume rather than assuming.
- Next: review full multi-enemy encounters and side-view contacts on latest main;
  measure frame-time percentiles on actual desktop/touch hardware. Do not repeat
  already-shipped fixes. PR #355 remains divergent; preserve it until remaining
  differences have been reconciled deliberately.

## Persistent directive and recovery release — 2026-12-16

The nine root memory documents now govern priorities and handoff. PR #377 merged
as `0b78cfc`: damaged save/options recovery, legacy camera normalization and
terminal simulation stop. All 211 tests and exact-head CI `49839099189` pass,
including desktop WebGL and phone-size software recovery. Independent QA and
in-app browser recovery passed. Pages `49839743109` succeeded; live Play.js and
Underworld.js match the merge. See PROGRESS/BACKLOG for current encounter work.
PR #376 also completed CI `49835432933` and Pages `49836032535`; its older pending
sentence above is superseded. Physical touch/performance and motion/audio
comparison gaps remain.
