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
| P0 | NPC direction and turning | Movement faces actual travel around collisions; intentional combat strafing/backsteps animate correctly; no angle-wrap snaps; committed attacks retain heading | Implementing on `codex/npc-locomotion` |
| P0 | Fallen entrance dwarves | Solid fallen bodies before interaction; visible ghost rise; recruitment/dialogue exactly once; saved recruitment survives interruption; reduced motion works | Implementing on `codex/entrance-ghosts` |
| P0 | Two-handed maul | Two hands stay attached to one shaft; windup/contact/recovery and guard; damage/audio align with contact; no torch in other hand; usable lighting | Implementing on `codex/two-handed-maul` |
| P0 | Integrated regression and release | Full Node suite, standalone build, browser smoke, targeted playtest and independent review on integrated revision | Pending |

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

In progress. Results will be recorded after checks complete.
