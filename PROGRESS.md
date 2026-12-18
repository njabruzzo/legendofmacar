# Current development state

## Book I · 18 December 2026

Keep classic, other projects, protected paintings and existing saves intact. Read [next steps](NEXT_SESSION.md), [open work](BACKLOG.md) and [defect evidence](BUGS.md) before choosing an increment. Check the current main commit and its Pages run before reporting a release.

- Entrance interactions awaken four fallen brothers. Reloads retain the roster and selected guide. Chrome run 50217745324 confirmed guide markers on laptop and emulated phone.
- The two-handed maul blends between excavation, guard and strike. Chrome 50221029284 sampled both grips and the head through a dig interruption with full and reduced motion. Queued scoops now wait for swing recovery.
- Restored combat tolerates damaged round and initiative fields. Chrome 50223304872 exercised maul and rune contacts and the Bone Crown assist on both viewports. Recheck recovery after changes to encounter state.
- Pack crafting and saved costs passed Chrome 50224141601. Keyboard brewing kept focus until supplies ran out in 50224481390. Recheck Tab, Enter and ingredient counts after modal changes.
- Physical touch, sustained hardware pacing, speaker and headphone listening, full blind comparisons and long-session compatibility remain open. Browser automation and software rendering times do not establish production quality.

## Recent verification

Pages run [50226024783](https://github.com/njabruzzo/legendofmacar/actions/runs/50226024783) deployed `e95f48c`, including the capped healing preview and I/P/K shortcuts between pack and crafting. Chrome run 50225172831 checked the shortcuts on both viewports. The skeleton support-foot correction passed Skeleton and FighterRenderBudget locally.

The combined first-person staging suite passed 937 checks, including the reset guard and Shield wall warning, with unchanged encounter matrix output. Check individual PR and Pages status for #659–661 before treating those changes as released.

## Save recovery · REL-01

Malformed death, victory, altar and recruitment flags failed 28 new EndingFlags and RecruitmentFlags cases. After requiring explicit true values, all 974 combined staging checks passed with unchanged encounters. Check exact commit CI and Pages before reporting deployment.

## Melee recovery · REL-01

SavedWard reproduced a TypeError in melee damage for Macar and a companion after loading a malformed ward. Both checks passed after recovery. Combined staging reached 988 checks with unchanged encounter output. Verify the exact commit and Pages before reporting release.

## History

[Full development record through cc4da5f](docs/PROGRESS-through-cc4da5f.md) preserves the release history, measurements, earlier limits and test evidence. Check later entries before treating an older open item as current.
