# Current development state

## Last verified shipped checkpoint

As of 2026-12-16: `3f25562`, merge of [PR #376](https://github.com/njabruzzo/legendofmacar/pull/376). The release fixes settled followers turning back toward a stale march heading after collision-sliding into formation, while preserving explicit pivots, rally and combat aim.

Release evidence carried forward from the completed release session:

- 208/208 local test files passed; the repository contains 208 test files at this baseline.
- Standalone first-person build succeeded (10,782,458 bytes for gameplay candidate `b3d091e`).
- Final [CI run 49835432933](https://github.com/njabruzzo/legendofmacar/actions/runs/49835432933) and [Pages run 49836032535](https://github.com/njabruzzo/legendofmacar/actions/runs/49836032535) succeeded; release session verified the live code.
- Independent QA reproduced the base defect and verified the fix; desktop in-app browser exercised rally/follow/orientation.

These are recorded release results, not newly rerun checks during the documentation audit. Earlier release evidence and limitations live in [MEGA_BUILDER](docs/MEGA_BUILDER.md). Its PR #376 “pending final checks” sentence is historical and superseded by this checkpoint.

## Current work

Persistent-development branch: `codex/persistent-development`, started from `3f25562`.
Nine root memory files are established. Candidate fixes cover damaged options,
primary-to-safe/checkpoint recovery with rejected data retention, legacy/partial
camera migration and immediate stop after lethal damage. Integrated candidate `c3aca64` passed all 211 test files. Standalone build succeeded
(10,786,046 bytes). Browser recovery restored Pordum,
123 gold and room 1 and retained the exact damaged primary string. Independent QA
reproduced and verified the partial-camera fix, checked nine missing/null/string
field cases through resume plus tick, and reviewed death feedback/preservation.
No blocker found. Release and deployment status are tracked in [PR #377](https://github.com/njabruzzo/legendofmacar/pull/377).
Check that PR and current main on resume; this document records local evidence
without predicting the outcome of external release checks.

The repository inventory covers default first-person, classic, campaign/combat/saves/assets/test modules, build/QA tooling and unrelated hosted applications. This structural audit is not a claim to have manually tested every source path.

## Remaining limits

No representative physical touch-device performance numbers, full motion/audio blind comparison or complete long-session compatibility matrix is recorded here. More humanoid/material/animation polish remains. The game is playable and incrementally verified; production/AAA quality is not established.
