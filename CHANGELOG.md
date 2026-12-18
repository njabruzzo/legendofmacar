# Changelog

This concise log starts with the persistent-development directive. Git history and [MEGA_BUILDER](docs/MEGA_BUILDER.md) retain earlier details.

## Unreleased — fighter rendering computation

- Reuse identical fall/ring trigonometry per procedural fighter draw.
- Combined with current main; 214 tests, independent 560-case exact geometry comparison and desktop skeleton rendering pass. Exact-head release pending.
- No measured FPS gain claimed.

## 2026-12-16 — PR #379 (`e57ab2d`)

- Keep the pack open during Tab/Shift+Tab focus navigation; retain gameplay Tab and I/P shortcuts.
- Added native-browser focus regression and deterministic key-handler coverage. 213 local test files and desktop browser pass; CI `49843113067`, Pages `49843808859` and live source/browser verified.

## 2026-12-16 — PR #378 (`a354429`)

- Walk alone now excludes hidden companions from incoming damage interception.
- Intercepted bites no longer poison Macar when a spirit received the hit.
- Preserved deployed guide transition, living-party eligibility and existing interception probability.
- 212 local test files and independent QA pass; exact-head CI `49840618867`, Pages `49841338691` and live source verified.

## 2026-12-16 — PR #377 (`0b78cfc`)

- Added standing instructions, design constraints, roadmap, prioritized backlog, progress, defect tracking, architecture and next-session handoff.
- Recorded verified release baseline and preserved unrelated repository applications.
- Recover valid safe snapshots/checkpoints after a damaged primary save and retain exact rejected bytes before autosave.
- Normalize malformed options and legacy/partial camera state; resume the saved room.
- Stop later simulation actions immediately after lethal damage.
- Add storage, camera, terminal-tick and real-browser recovery regressions. 211 test files, independent review and exact-head CI `49839099189` pass; Pages `49839743109` and live source blobs verified.

## 2026-12-16 — PR #376 (`3f25562`)

- Settled followers retain actual travel heading after collision slides instead of turning toward stale march direction.
- Preserved deliberate pivots, rally and combat aim; added regression coverage.
- 208-test local suite, exact-head CI and Pages deployment verified in the release session.

## Earlier Mega Builder releases

Directional movement/turning, fallen dwarves and ghost awakening, two-handed maul/contact, encounter tactics, digging, audio/revival refinements and software skeleton animation shipped across successive revisions. Consult Git history, the [first-person guide](src/first-person/README.md) and [release record](docs/MEGA_BUILDER.md) for exact scope and evidence rather than assuming they landed together.

### Pending PR #381 — held input after pause

Movement, attack and guard cleared by pause/focus loss require a fresh press before rearming. Normal held-key repeats remain supported. Added deterministic regression and actual-browser pause/repeat/repress coverage; 215 local tests pass. Shipped as `ef306f2`; CI `49868083433`, Pages `49868808122` and live source verified. PR #380 previously shipped as `b30119d` with verified Pages deployment.

### Pending PR #382 — spell warning contact path

Match spell threat cues to collision clearance up to first contact. Cover beyond contact no longer hides a real threat; blocked trajectories no longer produce a false warning. Deterministic collision/cue regression and synthetic browser HUD coverage added. Release verification pending.

### Pending talent recovery

Repair partial or malformed saved talent ranks before simulation so stamina, dodge and attack remain usable. Valid ranks and saved progress are preserved. Deterministic resume/combat coverage and browser recovery fixture added; final verification pending.

### Grounded marker candidate — PR #383

Keep unrecruited brothers’ interaction aura and glint at the fallen body rather than standing-spirit height; freeze pulse in reduced motion. Recruitment, artwork and save behavior unchanged. Browser entrance and Pordum awakening reviewed; final release checks pending. PRs #382 and #384 are deployed and live-source verified.

### Pending PR #385 — procedural stride

Prototype humanoids plant their feet while stationary and use resolved forward/lateral travel for steps. Skeleton behavior, combat rules, artwork and saves are preserved. PR #383 is deployed and live-source verified.

### Inventory recovery candidate

Recover from a damaged inventory entry using a valid backup before the pack can crash. Preserve rejected save bytes and valid inventory. All 219 tests and independent review pass; exact-head Chrome CI/release pending. PR #385 shipped as `85c91d2`; CI `49914186360`, Pages `49914901756` and live View.js verified.

### Combat checkpoint retry candidate

Keep retry history with a combat checkpoint so restoring it cannot retry unrelated later progress. Legacy combat checkpoints retain a playable retry to the checkpoint, labeled accordingly. All 220 tests and independent review pass; final Chrome CI/release pending. Inventory recovery PR #386 shipped with 219 tests, Chrome CI and live deployment verified.

### Settled mesh cache candidate — PR #387

Refresh settled creature and dwarf geometry in WebGL when its transform or pose changes, retaining unchanged static-buffer reuse. Adds actual renderer upload/reset regression and real-WebGL fixture. Final verification pending. PR #388 checkpoint retry is deployed and live-source verified.

### PR #390 candidate

Release attack/guard correctly when Shift changes key labels, retain sprint while either Shift remains held, move new spells only for elapsed post-cast time, recover stale recruitment markers and ground Prototype humanoid collapse. 222 tests and independent review pass; browser/release pending. PR #387 is deployed and live-source verified.

PR #390 and follow-ups through #396 are merged on `b54e63b`, with successful main QA and Pages deployment. Added browser regression for shifted combat-key release and dual-Shift sprint; verification pending.

- PR #399 shipped: Chrome assertions for shifted combat-key release and dual-Shift sprint.
- Candidate PR #397: fallen-brother cues follow the exact dormant compass target; room pins no longer produce misleading calls.

Candidate: stop manual mouse look when the next move reports the left button released; preserve fresh drag, touch and pointer capture.

- Verified #397–400 releases: exact compass audio, complete route/ring rules tests, and released-button drag recovery.
- Integrated concurrent #401–404 pointer ownership, guard guidance and graphics fixes.
- Candidate #405: crown silhouette for the existing Prototype goblin king, preserving Painted/Hybrid art and limiting geometry to 656/492 faces.
