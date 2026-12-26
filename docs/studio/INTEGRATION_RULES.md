# Integration

1. Follow root AGENTS.md and existing release rules. Read PROGRESS.md, NEXT_SESSION.md, BUGS.md, BACKLOG.md, docs/MEGA_BUILDER.md and src/first-person/README.md. Check current main, PRs and #1294 before claiming files. Use separate worktrees off current main. Never overwrite an existing branch.
2. Record ID, owner, UTC, SHA, files, next check and evidence. Use ready → claimed → review → verified → merged → deployed. Mark blocked with reason. A merged PR alone proves no deployment.
3. Keep changes small and reversible. Preserve deterministic simulation, controls, classic mode, saves and protected assets. No secrets, private account data, purchases or unrelated changes. No extra scheduling or paid API use.
4. Run focused tests then npm test. For affected builds run node tools/build-first-person.js Macar-Underworld.html and exercise first-person.html and the standalone in a browser. Keep generated files out of the PR. Distinguish software rendering and emulation from physical hardware.
5. Submit a PR to main referencing #1294 without closing it. Include base and tested SHA, changed files, commands, actual results, skipped checks, before/after evidence and rollback. Codex checks current integration, required CI, review and release rules. Contributors never self-merge or deploy. If access fails, return a patch or findings to Nick and state the limitation.
