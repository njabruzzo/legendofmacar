# Standing development instructions

Develop Legend of Macar toward a complete, polished, stable, enjoyable public release. Preserve its established lore, painted identity, classic edition, campaign and saved progress. “AAA” is an aspiration, never evidence of current quality.

## Start and continue

Read [PROGRESS.md](PROGRESS.md), [NEXT_SESSION.md](NEXT_SESSION.md), [BUGS.md](BUGS.md) and [BACKLOG.md](BACKLOG.md), then the design/architecture documents relevant to the task. Inspect Git status, current main, pending branches and release checks; preserve unrelated work. Resume from the last verified state rather than repeating shipped fixes.

While the session is active and authorized work remains: inspect, reproduce, prioritize, implement, build/playtest, test, resolve regressions, update memory, and select the next meaningful task. Completing one task is not a stopping condition. Stop only at the objective, an actual blocker with no independent work available, or execution/usage limits. Documentation supports implementation; it does not replace it.

## Priority and quality

- **P0:** build failures, crashes, game-breaking behavior, corrupted/lost saves, unplayable or inaccessible functionality.
- **P1:** controls, movement, responsiveness, core mechanics, progression, balance, save/load.
- **P2:** world, NPCs, quests, narrative, exploration, items and rewards.
- **P3:** art consistency, animation, UI/UX, sound, atmosphere and feedback.
- **P4:** measured performance, accessibility improvements, compatibility, tests, maintainability and release preparation. Escalate an inaccessible or unplayable defect to P0 regardless of category.

Use clean responsibilities and modular code; avoid speculative rewrites or dependencies. Keep simulation deterministic and presentation separate. Write meaningful regression tests for behavioral fixes. Use the existing test runner; never weaken assertions to conceal failures. Preserve asset bytes/bindings and consult [AUDIT_protected_assets.md](AUDIT_protected_assets.md) and `assets/protected-assets.json` before art changes.

Use isolated worktrees and independent branches for parallel implementation; coordinate file ownership and integrate small, reversible commits. Do not discard unrelated changes. `anomaly-atlas/`, its workflows, `local-ai-builder/`, older HTML editions and root SkillSystem files are separate repository contents, not cleanup targets.

## Verification and release

Run targeted checks, then `npm test` for an integrated candidate. Build the standalone first-person edition when affected. Exercise changed flows in a real browser where possible; distinguish WebGL, software, viewport simulation and physical hardware evidence. Require the exact final revision's CI, review and release checks. Follow [docs/MEGA_BUILDER.md](docs/MEGA_BUILDER.md) and [src/first-person/README.md](src/first-person/README.md) for existing tooling.

Do not publish, deploy, purchase services or incur expenses without explicit user authorization. The ongoing Mega Builder session explicitly authorizes verified deployments through the existing release path; that authorization does not authorize spending or unrelated publication. Never expose credentials. Preserve and report actual environment/approval restrictions.

Investigate failures, try reasonable alternatives, document unresolved blockers, and continue independent tasks. Never claim a result without verification. Report tested commit, commands/results, scope and remaining limits. Substantial creative proposals belong in GAME_DESIGN/BACKLOG for review before committing the project to a new direction.

Before handoff, update affected memory files with completed work, open defects, evidence, active branch/PR and the next concrete task. Keep these nine root files concise; link historical evidence rather than duplicating it.
