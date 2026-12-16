# Resume development

1. Read AGENTS, PROGRESS, BUGS and BACKLOG. Check `git status`, current main, existing worktrees, open PRs and exact-head CI before editing. Preserve uncommitted and unrelated work.
2. PR #377 merged as `0b78cfc`: 211 tests, exact-head CI `49839099189`. Pages run `49839743109` and live source blobs verified. Recheck current main for later releases. Earlier release PR #376 is documented in PROGRESS. Independent audit found PR #355 superseded; preserve it without merging.
3. Current [PR #378](https://github.com/njabruzzo/legendofmacar/pull/378), branch `codex/deployed-interception`, fixes COMBAT-02/03 (hidden companion damage and wrong-victim poison). Gameplay commit `32b00fe`: 212 tests and independent QA pass. Includes browser fixture correction `01b6b51`. Inspect its PR/current main before repeating work.
4. Finish interception candidate CI/release verification, then advance ROUTE-01 reunion/return-route transitions or FIGHT-02 spatial interception review. Do not spend the session repeatedly revising plans.
5. For an integrated candidate, run targeted suites and `npm test`, build the standalone edition, exercise changed browser flows and obtain independent review where supported. Preserve classic/protected-asset checks. Report untested platforms explicitly.
6. Continue to the next meaningful authorized task after each completed increment. Existing session authorization permits verified deployment through the established release path; confirm exact candidate CI, merge/deployment result and live content. Spending and unrelated publication remain unauthorized.
7. Before ending at a limit/blocker, update PROGRESS, BUGS, BACKLOG and CHANGELOG with actual results, commit/PR/check IDs and one concrete next action. Update design/architecture/roadmap only when changed. Do not leave an unverified feature marked shipped.

Current evidence gaps: real touch-device play, representative frame-time percentiles, full moving/audio independent comparison and long-session compatibility. Reference [MEGA_BUILDER](docs/MEGA_BUILDER.md) and the [player/engineering guide](src/first-person/README.md) for historical detail.
