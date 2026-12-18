# Current development state

## Recovery release

[PR #377](https://github.com/njabruzzo/legendofmacar/pull/377) merged as `0b78cfc` on 2026-12-16.
Exact head `0832a5a` passed [CI 49839099189](https://github.com/njabruzzo/legendofmacar/actions/runs/49839099189): 211/211 test files, desktop WebGL and phone-size software recovery, party/audio and protected classic assets. Pages deployment `49839743109` succeeded. Live Play.js and Underworld.js match the merged blobs (`15f6c6e` and `fcdf591`).

The release establishes all nine root memory files, recovers safe/checkpoint progress after damaged primary saves while retaining rejected bytes, normalizes options and legacy/partial cameras, and stops later simulation stages after lethal damage. Independent review found no blocker. Real in-app browser recovery restored Pordum, 123 gold and room 1, retaining the exact damaged string. Standalone build: 10,786,046 bytes. The browser harness's original reload race was corrected before merging; assertions remain intact.

Earlier settled-heading release: PR #376 / `3f25562`, 208 tests, CI `49835432933`, Pages `49836032535`. Historical detail remains in [MEGA_BUILDER](docs/MEGA_BUILDER.md).

## Companion interception release

[PR #378](https://github.com/njabruzzo/legendofmacar/pull/378), branch `codex/deployed-interception`: COMBAT-02/03 require deployed living companions for incoming damage interception and apply poison only to Macar when he receives the bite. Gameplay commit `32b00fe` passed 212/212 test files and built standalone (10,786,278 bytes). Independent QA verified eight real guide-to-combat transitions across four spirits and melee/projectile contacts; no blocker. Shipped as `a354429`: exact-head CI `49840618867` and Pages `49841338691` succeeded; live Underworld.js matches `ddc1d27`. Live desktop boot passed.

FIGHT-01 audit: nine deterministic 18-second mixed goblin/orc/spider/shaman simulations (30/60/90 Hz × seeds 7/79/311) passed outgoing ally range/LOS, live HP and navigation invariants. Nine 30-second low-HP cleanup runs killed 3–4 foes each and passed corpse/navigation checks. Eight complete campaign seeds reached victory. These are simulation evidence, not a visual or balance evaluation. Spatial interception rules remain a separate review (FIGHT-02).

ROUTE-01 audit: all four recruits survived mid-rise reloads without duplicate rewards; five dialogue save boundaries retained recruitment, deferred ring choice and one-time camp dialogue. A deterministic run skipped all seven teeth and both relics, returned from floor 10 to recover the relics on floors 8–9, and completed the ritual with reloads after each smash. No defect reproduced. Browser presentation/input during interrupted dialogue remains untested.

INTEGRATE-01 complete: independent read-only audit of PR #355 (`9a52c3d`/`aa5014a`, base `5125e7a`) found its spawn/guide/follower heading behavior superseded by main. Its exact regression passes against the candidate, alongside Company, CompanionPivot, Underworld and Locomotion. Preserve the old PR/branch; no cherry-pick or merge is needed.

Repository inventory covers first-person, classic, campaign/combat/saves/assets/tests, build/QA tooling and unrelated hosted applications. This is not a claim to have manually tested every source path.

## Remaining limits

No representative physical touch-device performance numbers, full motion/audio blind comparison or complete long-session compatibility matrix is recorded here. More humanoid/material/animation polish remains. The game is playable and incrementally verified; production/AAA quality is not established.

## Keyboard release

CTRL-02 reproduced in live browser on `a354429`: pressing Tab in the pack closed the dialog and resumed gameplay. Branch `codex/modal-keyboard` leaves Tab/Shift+Tab to native dialog focus navigation; gameplay Tab still opens the pack and I/P still toggle it. Actual browser test with an injured synthetic character moved focus Close → Drink ale → Close without closing. All 213 test files pass; standalone build 10,786,366 bytes. Independent review found no blocker. PR #379 shipped as `e57ab2d`; final CI `49843113067`, Pages `49843808859` and live Play.js/browser verification passed. Initial CI found an unsupported Puppeteer Shift+Tab chord in the test harness; replaced it with Shift down/Tab/Shift up without changing assertions.

Additional interruption audit executed actual show/close/pause with recruitment: dialogue clears held movement/guard/attack/touch input, blur retains speech and XP, close resets timing/relocks once. No additional defect reproduced; native browser interrupted-dialogue sequence remains a gap.

Desktop browser follow-up: reloaded during Pordum’s awakening dialogue, recovered both ring choices in the journal, selected Macar’s reward and reloaded again. Recruitment stayed 1/4, XP stayed 4,251 and the reward appeared once. Other native blur/touch interruption cases remain unverified.

## Current renderer integration

PR #380 (`codex/fighter-trig-reuse`) was pending on an older base. Combined with `e57ab2d` in isolated branch `codex/fighter-verify`. Fighter fall transforms and ring direction trigonometry are reused per draw. Independent exact serialization comparison: 560 cases, seven art variants and both detail modes, 416,000 quads identical in geometry/material/tone; sin/cos calls 3,791,520 → 11,680. This is an operation count, not an FPS measurement.

Combined gameplay candidate `2fd4d33`: 214/214 tests pass, standalone 10,786,510 bytes. Real desktop browser synthetic skeleton/fanged-skeleton encounter rendered successfully. Independent QA found no blocker. Shipped as `b30119d`: final-head CI `49854662721`, Pages `49855421069` and live View.js blob verified.

## Held-key pause recovery

PR #381 combined with `b30119d`. CTRL-03: after input is cleared by pause/focus loss, repeated keydown could rearm movement, attack or guard without a fresh press. Only already-held keys now accept repeat events. Independent review reproduced the failure on main and passed candidate KeyboardPause/ModalKeyboard/Mouse/GuardPointer checks. All 215 test files pass; standalone 10,786,638 bytes. Browser CI now holds W/attack/guard across Escape/resume, verifies repeated keydown stays inactive, then verifies release/fresh press works. Shipped as `ef306f2`: CI `49868083433`, Pages `49868808122` and live Play.js verified. Physical OS focus-return repeat delivery remains unverified.

## Spell warning integration

PR #382 merged with `ef306f2` in isolated verification branch. Incoming spell warnings now use the same first-contact endpoint and clearance predicate as projectile collision; damage and timing remain unchanged. BoltWarning regression passes four synthetic cover cases before/after launch and actual impact. Standalone builds at 10,786,884 bytes. Added browser HUD fixture for visible valid warning and absent blocked-path warning. All 216 test files pass. Independent review reproduced the baseline failure and found zero warning/impact mismatches in 1,666 stationary-player trials across actual geometry on all ten floors (1,405 hits). This finite simulation sample is not a visual encounter evaluation. Shipped `495d622`: CI `49880201406`, Pages `49880840164`, live source verified. Physical-device and natural encounter visual review remain separate gaps.

## Partial talent save recovery

Independent audit reproduced SAVE-04 through actual resume: malformed primary talents bypassed a valid safe backup and poisoned stamina on the first tick. Candidate `aa901f4` normalizes only known ranks before simulation, preserves saved progress and all 64 valid rank combinations, and does not recalculate HP. Integrated with `495d622`; standalone 10,787,252 bytes. Browser recovery fixture now includes partial talents and checks normalized ranks plus finite saved camera/stamina after autosave. All 217 test files pass; independent review found no blockers and passed six relevant suites. Shipped PR #384 as `2fd2df3`: CI `49881222517`, Pages `49881996501`, live source verified.

## Grounded dormant markers

PR #383 integrated with `2fd2df3`. Dormant aura/glint stays within 0.30 m of the floor; reduced motion freezes pulse. Concurrent author revision retained both grounded layers in the existing aura pass; adopted it and restored the original GhostVisibility assertions. No artwork bytes, recruitment logic or saves changed. Desktop browser entrance showed four fallen bodies and the Pordum interaction prompt; clicking it produced a rising spirit followed by the established ring-choice dialogue. Standalone 10,787,264 bytes. Final aura-pass revision passed all 218 test files. Independent code/still-image review found no blocker; stills do not establish rise timing or a blind comparison. Shipped `a92d4f4`: CI `49893514273`, Pages `49894312922`, live View.js verified. The final local preview initially hit an image decode startup error; one reload succeeded. No production asset change or reproducible source defect established.

Prior independent audit on `495d622`: all 24 recruitment orders × both ring choices passed 192 stages and 1,008 JSON save/reloads. Verified once-only XP, unique actors, retained bodies, remaining-recruit guidance, deferred ring reward and no awakening/dialogue replay. This is simulation evidence, not a blind visual evaluation.

## Procedural humanoid locomotion

PR #385 integrated main `ce80425` without changing unrelated Observatory data. Prototype humanoid legs now use resolved travel and forward/lateral components rather than wall-clock gait; stationary actors plant their feet. All 218 test files pass; standalone 10,787,354 bytes. Independent QA reproduced baseline idle marching, compared 200 skeleton poses exactly with baseline and checked 360 humanoid gait cases with one grounded foot. Desktop browser rendered idle and lateral poses in a clearly labeled synthetic Prototype ogre fixture. This does not establish natural encounter animation quality or physical-device performance. The initial fixture lacked an art identifier; corrected the fixture, not production source. Shipped as `85c91d2`: exact-head CI `49914186360`, Pages `49914901756` and live View.js verified.

## Inventory save validation

Independent audit on `85c91d2` reproduced SAVE-05 through actual resume and pack opening: unknown saved gear passes validation, then throws with `panel=pack` and no modal. Candidate branch `codex/inventory-release` uses existing recovery rather than silently removing items. Browser smoke now exercises both malformed JSON and inventory, exact rejected-byte retention, recovered progress and usable pack. All 219 test files pass; standalone 10,787,426 bytes. Independent review reproduced baseline failure, passed three recovery suites and found no blocker. Exact-head Chrome CI/release pending.

PR #386 first Chrome run `49917662876` exposed a harness race: damaged inventory already matched gold/party predicates before recovery autosave. Wait now requires primary bytes to differ from the rejected payload before checking normalized camera/talents; assertions unchanged. Production fix unchanged. Final CI rerun pending.

## Inventory recovery release and checkpoint follow-up

PR #386 shipped as `fb823e5`: final head `848c8d1` passed 219 tests and Chrome laptop WebGL/phone-size software recovery and pack flows in CI `49922394919`. Pages `49923130347` succeeded; live Play.js matches `be7251e`. The initial test wait race was corrected before release; production validation was unchanged.

Independent normal-flow audit found SAVE-06: walk rooms 0→1→4→3→7, save during goblin combat at XP 4101, win to XP 4127/HP 42/room cleared, restore the combat checkpoint, die, Retry. Actual dispatch/frame/simulation restores the future victory instead of pre-fight progress because `replace()` retains unrelated `lastSafe`. Candidate `codex/checkpoint-release` will embed retry history in save payloads, with accurate legacy checkpoint fallback. Verification pending. Separate checkpoint save/restore, new-expedition checkpoint retention and paused-autosave preservation VM checks passed.

SAVE-06 candidate `91c7faa` integrated on `fb823e5`. All 220 test files pass; standalone 10,788,859 bytes. Independent review passed five suites and reproduced the future-state failure against parent source. Tests cover eight new/legacy checkpoint live/dead reload variants, real encounter death/retry, invalid/nested metadata and retained rejected bytes. Browser fixture now reloads a dead save with its own retry history and an unrelated future safe backup, then clicks the real Retry action. Exact-head Chrome CI/deployment pending. Save payloads now include one retry snapshot during combat/death; no storage timing or physical-device performance claim.

## Checkpoint release and settled mesh integration

PR #388 shipped as `e0b29cb`: exact head `67ed282`, CI `49924004688`, Pages `49924688459`, live Play.js `21bb91d` verified. Chrome laptop WebGL/phone-size software both passed death reload and Retry against unrelated future safe progress. Legacy checkpoint, metadata validation and actual encounter regressions pass; 220 total test files.

Pending PR #387 originally invalidated CPU creature corpse geometry but retained stale GPU data because static buffers were keyed only by batch identity. Independent actual-View GL-spy reproduction showed changed CPU vertices with one upload and unchanged GPU data. Added creature/figure batch revisions and static-slot revision tracking: rebuilt settled data uploads once to the existing buffer, unchanged settled data reuses it, moving data streams and reset deletes correct buffer IDs. Preserved original PR changes, integrated on `e0b29cb` in `codex/mesh-release`. Independent review passed seven suites; browser fixture observes actual WebGL uploads for rat and both dwarf layers. All 221 integrated test files pass; standalone 10,789,498 bytes. Final exact-head Chrome CI/release pending. Transform changes are synthetic; ordinary gameplay repositioning of corpses has not been established, and no frame-time improvement is claimed.

## Recruitment, controls, spell timing and collapse integration

PR #387 shipped as `ccc99f7`: CI `49925090224`, Pages `49925702735`, live Creatures/Figures/View blobs verified; native WebGL upload fixture passed. Pending PR #390 head `c0b949f` fast-forwards that main and includes PR #389 history. Fixes shifted keyup leaving attack/guard held, dual-Shift release stopping sprint, full-tick travel for newly released bolts, stale entrance loot markers and Prototype corpse floor clipping. Guide motion is existing behavior with added coverage. Two independent reviews found no blocker; 222 tests pass, standalone 10,791,063 bytes. One review compared 64 skeleton meshes unchanged and 12,120 humanoid collapse samples with no floor penetration (maximum contact gap 0.002327 m). These are geometric checks, not visual quality evidence. Added Chrome shifted-release/dual-Shift flow; final CI/deployment pending. Physical keyboard and natural encounter appearance remain unverified.

## Concurrent releases reconciled

Remote advanced from `ccc99f7` to `b54e63b` while PR #390 was under review. PRs #389–396 merged without conflicts: grounded/buckling humanoid collapse, sprint-first/shifted combat controls, stale roster recovery, partial-tick bolts, projectile-heading guard defense, resolved companion pivots, clearer camera/portrait maul framing and lower-detail software humanoids. Preserved all changes by merging current main into the verification worktree. Main QA `49940723200` and Pages `49940720526` succeeded. Earlier PR #390 pending language above records the earlier review stage, not current release state. Added Chrome shifted-release/dual-Shift regression remains the only new executable change in this verification increment. No new visual quality or target-hardware performance claim.

Verification increment on `b54e63b`: 223/223 local test files pass; standalone 10,792,879 bytes. Final Chrome CI pending.

## Music startup and fallback

PR #593 checks both arrangements through their shared loop end before scheduling either. The initial scan took 86 ms on a cold Chromium run. Check elapsed time between blocks and yield to browser input and paint after about 4 ms of work. The budget is a target, not a timing guarantee. ScoreInvalidLoop checks corruption after several yields. Chromium offline audio rendered both original tracks normally and switched to synthesized music for six injected faults. Verify live speakers and physical phone responsiveness.

## Compass audio integration

PR #399 shipped `c9246d6`; 223 tests, Chrome CI `49941965408`, Pages `49942731038`, live Play/View/harness hashes verified. PR #397 integrated on that main in isolated `codex/audio-guidance-release`. Baseline KinCall regression fails; patched KinCall/Revival/Story pass independent review. Actual guide.goal is the dormant item and changes after recruitment. Pinning the entrance room incorrectly emitted a brother call; candidate suppresses room-target calls and uses exact goal panning. Added browser signal-boundary checks with synthetic clock advancement; no listening/device claim. All 224 test files pass; standalone is 10,792,986 bytes. Final exact-head Chrome/release checks pending. Independent control audit also found retained manual drag after a missed pointerup; investigate native reachability next.

PR #398 integration: preserves alternating campaign and adds full lift/kin plus stair/Macar routes through all 137 rooms, seven teeth, per-floor JSON reload and victory. Independent review and targeted Adventure test pass against current audio integration. These are two paired room-rules scenarios, not a full route/ring cross product or native ten-floor spatial playthrough. Final combined full suite and exact-head CI pending.

Manual drag candidate CTRL-05: actual-handler baseline fails after a missed pointerup then buttons=0 movement. Mouse-only reconciliation clears stale turn; touch/pointer-lock behavior preserved. Five targeted tests pass. Chrome fixture suppresses one native pointerup, checks no-button moves stop turning and fresh drag rearms; this is synthetic event loss, not physical outside-window reproduction. Integrated on audio/route candidates; final checks pending.

PR #400 first CI `49943877835`: all 225 test files and laptop drag assertions passed, then harness cleanup double-released the mouse. Track pressed state before cleanup; production fix unchanged. PR #397 merged `201f49e` after CI `49943446413`; #398 merged `6248372` after CI `49943610279`. Final #400 CI/release pending.

## Crown integration and release reconciliation

PRs #397–400 shipped: audio CI `49943446413`, campaign CI `49943610279`, final drag CI `49944331865` (225 files), Pages `49945089264`, live Play/harness verified at `dc198bf`. Concurrent PRs #401–404 advanced main to `119ea56`; QA `49951640295` and Pages `49951638463` succeeded. Preserve their touch ownership, guard guidance and graphics changes. Earlier pending language above is historical.

PR #405 crown integration on `119ea56`: independent baseline failure, face counts 640→656 WebGL and 480→492 software (+2.5%), 101-angle collapse audit without new floor penetration. Added permanent 656/492 face budgets and full-detail collapse regression. Local 225-file suite passed before additional geometry assertions; final checks pending. In-app browser fixture rendered crown front/side in WebGL and front in forced software; one transient software fixture script-load failure cleared on reload. This is synthetic placement, not a natural boss encounter or frame-time test. Blank face/repeated materials remain visibly unfinished. No protected bytes changed.

Concurrent release reconciliation: #405 merged as `4cda4c7` during review; QA `49956801560` and Pages `49956800796` passed. Immutable-base tree verification caught an obsolete-base follow-up before any merge. Corrected follow-up #407 exactly matches the local tree and preserves released crown geometry. The closed #405 branch was also repaired; no deployed regression. Separate P0/P1 audit found no new issue across seven handler/recovery suites.

## Software rig integration

#407 shipped `211fd9e`, CI `49958120877`, Pages `49958728178`, live View blob `e1c49cca988dca7eb0ee383561ff76000c0ec176` verified. #406 candidate reconstructed from connector patch on exact released main because shell Git DNS failed. Adds software Prototype selection for existing goblin/orc/duergar geometry; preserves Hybrid/Painted and crown budgets. Added actual software canvas pixel-visibility fixture with synthetic actors. No frame-time/physical-device or natural encounter quality claim. Final tests/review/CI pending.

## Recovery, 17 December 2026 UTC

The primary run finished at 05:12 UTC with the campaign unfinished. The recovery lead found no live owner and resumed the three open candidates. The superseded #355 branch is preserved. Later PR timelines contain exact integration and deployment records.

- Guide invalidation #422 landed at 3257dd70 and pose traversal #423 at aa753528. QA runs 49981380107 and 49985293652 passed. Pages runs 49985249908 and 49985819940 succeeded.
- Fire Giant #421 landed at c77a9666. QA 49985848657 passed 244 test files and Chrome on both viewports. Pages 49986406561 succeeded. The rig is in Prototype. Moving braziers cleared three boss rooms. Independent blind review favored the new layout in six of six views.
- Companion targeting, reached map pins and safe confirmation shortcuts #424 merged at 8e3c94a5. QA 49986839532 passed on cb6e1206, including Chrome. All 51 matched software frame pairs were identical. Workflow 49986446380 initially found an obsolete audio fixture. The fix exercises the map command with an unreached destination.
- Follow-up owners covered gear recovery, quest loot, canceled casts, leader handoff, incoming spell audio and giant grip. Independent QA passed 74 first-person files, 120 valid gear saves, 370 invalid pairings, 960 leader cases and 256 listener angles. Blind review preferred the revised grip in six views. See the integration PR for full CI and Pages status. Software frame comparisons do not establish physical-device timing or listening quality.

## Party, rite and combat verification

- #424 Pages 49987422755 succeeded. #425 landed as bff05216 after 253 tests and Chrome in 49987468397. Pages 49987953511 succeeded. It covers living guides, cast targets, spatial impact audio, giant grip, loot and equipment recovery.
- #426 landed as 797f7690 after QA 49987980629 including the held-key and first-awakening checks. See its timeline for deployment. Ward and dodge contact, missing relic directions, sprint commands, the giant swing and iron braziers are included.
- The next candidate protects unread saves, including legacy retries, and leaves an unreachable manual checkpoint intact. Independent QA rejected the initial legacy death case and passed the repair. A failed checkpoint write reports the error and permits a new manual attempt after storage recovers.
- The company faces threats through formation changes. Finishing impacts persist for recovery. An independent reviewer preferred the revised turns in the sampled group sequence. Guard only activates after recovery. Mono devices retain sound effects. The rite tracks every tooth and draws the Holy Hammer. The software scanline change matched 51 reference frames. Paired local landscape renders fell from 21.28 to 18.91 ms median, with one slower maximum. No hardware frame-rate claim.
- The combined tree passed 84 first-person files and standalone build. Scripted campaigns won 32 standard seeds, seven independent lift runs with reloads and 15 alternate routes. These exercise simulation with map and targeting data. Human difficulty, listening, touch devices and motion acceptance remain open. See the PR for branch ownership, workflow and release status.

## 17 December 2026 • entrance and counterattacks

- #430 removed stale hit sparks. QA 49991467330 and Pages 49994027907 passed for the release at 3fa7f35a.
- #431 kept four recruits present through failed slot searches. QA 49994320685 and Pages 49994894045 passed for 035ac114.
- #432 fixed aim selection, late fourth recruitment, maul impact order and accessible party details. QA 49994958143 passed 272 files. Pages 49995551462 succeeded at 3f86afc3.
- #433 improved tight rallies, the Goblin King's face, interrupted audio and skeleton fall direction. Integrated QA 49995880630 passed 276 files plus laptop WebGL and phone-size software Chrome checks. Both walked up to all four brothers, recruited, reloaded and rallied. Grip checks cover guard, contact and recovery. Main 8f42724f.
- Recovery lead integrated separate combat timing, campaign save recovery, tracking controls, movement and software rendering work. QA identified stale HUD timing and a stale counter before altar preparation. Both were repaired and retested. See the integration PR for final heads, checks and handoff. Physical input, listening, full hardware profiling and broader combat review remain open.

## 17 December 2026 • returning to the altar

- #438 merged as aa3950e after CI 50003548032, 293 local test files and a Chromium keyboard pass. Eight Enter presses cycled creature style, look speed and motion with focus and accessible names intact.
- Branch codex/macar-continuity, gameplay c18c878. Standalone build 10,841,707 bytes. Chromium software tests on constructed saves opened the updated journal on X and finished the rite from both primary and checkpoint, retaining seven strikes and one 10,000 XP award after reload. Scripted mouse and touch drags released tracking after a parry and 18 damage counter. Independent review passed.
- Floor IX Fire Giant at tick 565 in a staged Prototype WebGL software capture moved from 0.651 to 1.736 m away. Both eyes and weapon visible. The HUD in that capture belongs to the entrance. Verify the full encounter on hardware. See the branch PR for integrated checks and deployment.

## 17 December 2026 • blind corners

- d3793e0 passed 297 test files, independent review and a 10,842,614-byte standalone build. Scripted Chromium walks reached Queen Hall and the Throne Room within 1.16 m of the tooth and altar. All 2,002 ordered chamber-center pin routes completed with enemies suppressed in simulation.
- An extended-health orc kept combat active through a blind retreat. Orbo previously jumped about nine metres. At 30, 60 and 120 Hz all four now walked back within 3.2 m after three seconds in scripted software Chromium.
- #439 merged at c36488f after CI 50109155214. Pages 50110215085 succeeded and the three deployed game modules matched the merged blobs.
- codex/dungeon-turns gameplay e0f0e64. All 97 barrel groups could be searched in cleared rooms. A single 16-triangle lattice marks the fresh cluster. The seal disappears after the shared room roll via E or F. Removed fixed books and potion props from casks. Standalone build 10,844,571 bytes. See branch PR for final integrated results.

## 17 December 2026 • weapon contact

- #441 merged as 12a1abf after 299 local files and CI 50111003212. Chromium E and F each awarded one search, persisted it and rejected the alternate key after reload.
- #440, codex/skeleton-blade-contact. The impact fixture now supplies proceduralContact and checks recoil and the next hit. Blade contacts matched 64 poses. The fanged skeleton in the Chapel of Teeth struck below a level camera at 1.8 m. de617d8 raises its attacking wrist and flattens the swing. A scripted software Chromium parry at that distance now shows the burst on the sword. Confirm the combined checks and live View.js before handoff.

## Vault trails and giant recovery • 17 December 2026

- #440 merged at fb22805. Main QA 50113878873, Pages 50113875789 and deployed View.js verified. The existing 10-minute schedule is enabled. Its history did not show an independent run at the last check.
- codex/vault-traces gameplay 37d0a27. The 45 bone piles across Book I point toward 52 vaults by connected passages. Browser checks on 7739cf8 accepted the optional marker on laptop and simulated touch, then reloaded with the same pin. Review added solo behavior and directions for duplicate room names. Guarded supply searches now offer the same roll while undetected. Clearance checks covered 147 barrels and 76 legacy player and enemy positions.
- Crossing the Fire Giant left Macar about a metre from its centre after three seconds. The giant now steps back during cooldown. Scripted Chromium at 30, 60 and 120 Hz restored 1.7 m by 0.65 s after landing. See the PR for integrated checks.

## Ember runes and combat readability • 17 December 2026

- #442 merged as 89e9239 following QA 50116955129 and 304 local test files. Bone piles provide optional vault trails on all ten floors. Walking from the actual piles exposed tight turns near solid objects.
- codex/fire-runes, gameplay 8727f05. A fixed clearance allowance led to a repeat turn at the Strongroom chest during RelicReturn. Directional clearance now passes that return as well as 40 route cases across five rates. Full retest and deployment evidence belong to the PR.
- Both fire bowls in each of 33 chambers offer the same single rune. Recovery covers missing, partial and digit-string focus. Browser checks used keyboard and simulated touch and verified the spent state on reload. The fire remains lit.
- Skeleton skulls use fewer facets overall and preserve sword anchors and fall support. The landscape giant status panel moves off the face during battle. Emulated touch found portrait interception on tablets. A new Chromium check uses the actual stick after recruiting all four brothers.

## Repeatable Book I playtests • 17 December 2026

- #454 Pages 50130384773 served matching scripts at 500acea. Live Chromium on keyboard and emulated touch verified the cut web and mined seam through reload and the isolated flare with 74 HP before and after entering water.
- #456 passed 351 local files and the standalone build. Rechecked its balance with [the encounter runner](src/qa/ENCOUNTERS.md). Six campaigns finished with 47 kills, 612–614 paces and all seven teeth and strikes. All 480 solo arenas cleared. Quick output matched the corresponding full cases.
- The first draft counted only targets in the current rune radius. The runner now tracks the full room roster, with a regression for outlying enemies. Trained sub-two-second results match the original independent scripts at 19, 2 and 1 on II, III and IX. These figures count entire encounters, including escorts.

## Flanking guards and boss animation • 17 December 2026

- #453 passed CI 50129012512, merged at 3116bc6 and deployed in 50129927889. The live retreat cue appeared and cleared through reload on both Chromium paths. #454 passed 347 local files and CI 50129207200, merged at 500acea. Parallel room flag recovery from #452 is present in both.
- The first lift integration dropped the name “arrival lift” from the descent warning. KingWarning and MatronWarning caught it. cf84493 restored that name and all ten warning and inventory checks passed. Keyboard and simulated touch verified cancellation, confirmation and a carried tooth across reload.
- 052cbd7 moves the escorts on II, III and IX beyond the opening rune radius. Draw them closer to hit both. Six campaigns and 144 focused trials passed. Trained sub-two-second wins fell from 59 of 72 to 22, including 1 of 24 on IX. Floor II still allows 19 quick wins. Existing saves retain their positions.
- 873c8ca keeps the Ember Lord’s face in view and binds cast light to his hands. 942d10d adds jaw motion, ivory hooks, secondary eyes and chitin to the Spider Queen in one existing batch. Verified WebGL and software at rest, windup and contact. At the closest impact the tips pass below the frame. Protected artwork remains unchanged.

## The return lift • 17 December 2026

- Pages 50128958052 published #451. Three live scripts matched 4f3f1ce. Interrupting the shaman worked with emulated touch and keyboard in live Chromium. #453 passed 342 local test files. #454 passed repeated web, ore and water interactions on the standalone build. An isolated flare left 74 of 74 HP on both renderers. The nearby salamander can still attack in the pool.
- 4775d26 explains closed stairs on I–IX and warns before a lift sends a missed tooth to the altar. Only accepting a new destination moves the tooth. Verified cancellation, travel and revisiting the floor with and without the tooth. Existing save format and final ritual rules remain intact.

## Web, water and stone • 17 December 2026

- #451 merged at 4f3f1ce after CI 50127838825. #453 adds the King Hall retreat. Independent QA restored six older hall saves and checked the passage on 535 valid half-metre starts.
- III’s pixie now hangs in the web you cut. VII’s seam yields three ironstone and three starmetal on a maul strike. Spent marks survive reload and the separate digging cache remains intact. Both interactions passed Chromium keyboard and emulated touch with a second attempt after reload. Torch brackets sit closer to walls and posts, and bridge ends no longer flicker against the stone at Vein Cut.
- VI’s pool bars the Ember Lord and stops the 1.3-second flare below a quarter of his health. Back away, sidestep into water, shield, evade or finish him first. The salamander can still reach the pool. In 72 solo simulations, 68 charges began and 23 erupted. Independent review covered 165 pre-pool saves and crossings from four sides.
- 4fa630d passed six simulated campaigns through seven strikes, 611–614 paces apiece, and 480 solo arena victories. These scripts measure reachability and risk. They leave player enjoyment, hardware frame pacing, speakers and physical touch open. Trained rune users finished II, III and IX in under two seconds in 23, 15 and 21 of 24 trials respectively. Test flanking positions before changing damage.

## King Hall • 17 December 2026

- #450 merged at d1cdc59 with parallel fixes from #446 and #448 preserved. Pages 50127306090 served the expected scripts and stylesheet. A live blocked cast followed by a blink spent one rune overall on both keyboard and emulated touch. #451’s additional malformed-key fix at b8aa0c8 passed the eleven rally checks.
- The Goblin King now checks morale on the first nonlethal hit that puts him below 30% HP. A once-per-second check missed most fast ranged exchanges. On a failed roll he calls his living guard and runs toward the north passage. A body block ends the retreat. The king, XP and tooth remain tied to the original hall. His words come from L2. The crown flashes when morale breaks, and his scepter carries the cast cue.
- 144 seeded fights produced 28 retreats and 46 holds. Other strikes skipped the threshold with a killing blow. A quarter-metre grid covered 2,061 valid starting positions. The browser showed the cutoff arrow on a staged retreat, then saved the cornered state and restored it without another flight. 341 local files passed before integrating parallel diagnostics, score cleanup and the malformed-key follow-up.

## Hall of Names • 17 December 2026

- #449 passed main QA 50125688786. Pages 50125684762 delivered 303afa7, including the faster resolution controller. Verified all three changed scripts and a full-health sidestep through real keyboard and emulated touchscreen inputs on the live game. Parallel #446 merged with the entrance timing checks.
- #450 at b862a2d passed 335 local test files. A late blink save now preserves Orbo’s shield and shows incoming threats that would land after suppression resumes. The follow-up catches an incoming hit just six simulation steps past the blink.
- Floor IV’s Chief roars for 0.8 seconds, then the shaman casts for one second. Target him directly to interrupt. Otherwise, orcs in sight and within ten metres gain +1 to hit for six seconds. No new spawns or HP increase. The Chief calls out at the roar or broken blessing, never after death. Winding up, impact and enchanted gear have separate visual cues.
- 4eb39a8 passed all 338 local test files. Chromium keyboard and emulated touch both interrupted the ritual and recorded the Chief’s reply. Across 72 seeded solo trials, average time to clear was 4.48 s with Lore, 7.01 s untrained and 8.72 s with Might and melee. Hold Person and Silence are still absent.

## Eye Tyrant • 17 December 2026

- #447 live hashes matched 1061ab5 via Pages 50124481038. The saved mark cleared when walking out in both Chromium renderers. Post-merge QA 50124485812 timed out on the laptop recruitment check. The separate diagnostics branch #446 is tracking that failure. #449 merged as 303afa7 after head CI 50124684553 and includes earlier resolution adjustment for very slow WebGL frames.
- Floor VIII gives the Eye Tyrant two seconds of fixed anti-magic gaze followed by a two-second blink. The brass shutter and violet boundary show the timing and cover. Cast from a flank or during the blink, or close with the maul. The journal and equipment views explain temporary suppression. Individual named rays and retreat remain outside this pass.
- At level 8, 72 seeded solo simulations with untrained, Lore and melee builds all won. Average encounter times were 7.01, 4.22 and 9.32 seconds respectively. Browser checks on touch software and desktop WebGL blocked Q or the rune button without spending a charge, then spent exactly one charge on the blink.
- DragonDamageHud captures party involvement when the fire lands. A 144 Hz case where the last deployed companion fell previously showed all 34 damage as Macar’s. The inventory and healing fixtures now load the same gaze helpers as gameplay.

## Red Hoard • 17 December 2026

- #445 passed main QA 50123048672 and Pages 50123045566. Live hashes and Chromium confirmed the food trade and reload with keyboard and emulated touch. #447 merged at 1061ab5 after 324 local files and CI 50123371022. #444’s historical push check timed out twice during recruitment. #445 subsequently passed the same smoke on main. Parallel #446 owns diagnostics.
- Floor IX’s dragon now telegraphs a fixed opening cone. Fire uses its HP at impact and allows a breath save. Damage can be prevented with cover, movement, a timed dodge, Shield Wall or interruption. Deployed kin save separately. Giants ignore fire. This implements the opener, leaving the campaign’s takeoff phase for future work.
- At aeb450b, 329 local test files passed. In the standalone browser, touch sidestep and keyboard strafe cleared a saved cone and retained 90/90 HP. A late save with Macar safe but his kin exposed uncovered lost shield time. AreaShield covers restoring valid remaining protection against both breath and Gallery lightning.
- The desktop software GPU took seconds per frame in a contended cloud run. The WebGL scaler now reduces world resolution after three consecutive frames at 90 ms or more. HUD and software-canvas resolution remain unchanged. SlowFrames tests isolated stalls, sustained load and recovery. Hardware timing and listening tests remain open.

## The Gallery mage and the Matron • 17 December 2026

- #444 merged at a664231. Pages 50121786533, live file hashes, desktop WebGL and mobile-size software ward checks passed. Main QA 50121789951 timed out after Pordum and was retried. Leave the separate #446 diagnostics work intact. #445 merged as ffb0110 after CI 50121838578.
- Floor V’s living Gallery mage now intervenes once when the Matron falls below 30% health. To keep one actor and one reward, she channels from her gallery instead of walking across the floor. The ring targets the original spot. Walk clear, take cover or defend at contact. Clearing the Gallery prevents the rescue. Returning inside a late mark grants at least 0.65 s to move.
- In 96 seeded 50 Hz trials, all 48 moving characters escaped the bolt and all 48 stationary characters took damage. The contact tests compare 30–120 Hz and earlier maul kills. A staged saved warning in Chromium changed to Stay clear after forward movement in software and WebGL.
- Wargs open their jaws on windup and snap shut on contact. 22 triangles added to the existing batch, followed by a material adjustment for enamel glare. The Matron and Priestess cast from their hands without painting over their faces. The 324-file local suite passed before the enamel adjustment. Recheck final CI and the live build.

## Throne Room • 17 December 2026

- #442 main QA 50118113242 and Pages 50118110625 passed. #443 merged at cf27f9d after 310 local files and CI 50119268805. The last interaction pass exercised keyboard and emulated touch in cleared Throne Room and on the Widow’s Walk plate, with stealth held before the first simulation step.
- codex/royal-guard dc8c144. The King’s amber staff signals 1.8 seconds of half rune damage. Wait for it or land a maul hit. The first descent warns both groups and solo players. The journal repeats the counter until victory. His cold spell now gathers at his open hand. The close pose and boss panel keep his eyes visible. The original painting is unchanged.
- Level 9, Lore 3, both bowls, solo and party, twelve seeds per combination. In 50 Hz simulations with ideal aim, rapid fire cleared 10/48 encounters inside three seconds, formerly 48/48. Spaced casts cleared 48/48 by 5.42 seconds. These are balance probes, not human completion times.
- 315 files passed on 8f060b4. Additional HUD and timing checks cover both attack orders, portrait phone and landscape touch, and desktop WebGL. Chromium used staged saves and a scripted walk from the lift. Physical input, audio and hardware performance remain open.

## The Worg Pens • 17 December 2026

- #443 main QA 50120281038 passed. Its first Pages job was superseded by an unrelated data refresh. Pages 50120346553 on 2b9ee6c succeeded. All six live files matched and Chromium verified rune recovery, consumption and reload with keyboard and emulated touch.
- #444 at 5c4ce62 passed 315 local files. The first attempt placed new portrait styles after the maul section, which disrupted Maul.test’s last-query lookup. Grouped the styles with the other HUD rules, preserving the test. Follow-up 3b17947 separates the boss cue and party at narrow widths. The active ward, spell cue, Track and Release were checked on 13 touch viewports.
- Floor IV now has three recognizable pens. A ration buys a peaceful bypass with the usual XP and no hides. The Strength check remains available. Seven places on IV, VIII and IX have names tied to nearby landmarks. Chromium keyboard and touch exercised the first offer, confirmed 252 XP and one ration spent, and reloaded. The three pens in sequence have deterministic coverage.
- Render checks for the pens used Chromium WebGL and software. Added fewer than 15% static triangles in each affected room with no extra draw batches. In the first pen, 64 software frames per build at 560×315 measured 15.6/50.4 ms median/p95 before and 12.6/45.0 ms after. Shared cloud CPU load varied widely. Treat this as a smoke test, not a hardware benchmark.

## Entrance dialogue check

Main QA 50121789951 attempt 1 timed out waiting for dialogue during laptop recruitment after Pordum. #445 passed QA 50121838578 and merged at ffb0110. The smoke test now reports the intended brother, current interaction, party size, revival timing, focus and modal state on timeout. Keep the 20-second deadline and inspect these details on recurrence. No confirmed gameplay defect or root cause yet.

QA 50123167605 captured Orbo with four allies, the speech panel open and no pending revivals immediately after the wall timeout. This establishes completion by diagnostic capture only. Check the 1.4-second rise plus one simulation tick from native keydown, retaining a 45-second wall watchdog for slow CI. No gameplay timing change. Verify both recruitment orders on the revised head.

Revised #446 head 784274f passed 318 files and both Chrome recruitment orders in 50124035627. Main 1061ab5 passed 324 files but timed out in the previous laptop check (50124485812). Verify the combined revision before release.

## Walk alone through Book I

#455 and #456 deployed through 7ce81bd. Against that game code the #457 runner cleared 480 solo arenas and six scripted campaigns. A staged full-party variant cleared 480 arenas with four deployed in every encounter. Six additional campaign trials using scout 0 after recruitment reached victory with seven strikes. These are simulations. Floor II averaged 2.29 seconds solo and 2.16 with companions in staged fights. Human difficulty remains open.

The permanent regression chooses Walk alone via the scout command, checks the selection after combat reloads and checks the empty company at each floor objective through victory. Local Underworld suite passed with seed 482. Verify integrated browser CI.

## Queen Hall framing • 17 December 2026

- #457 passed post-merge CI 50132134566 at 55f8210. #458’s Walk alone campaign passed 50133483111 at 6f5d17a. #459 added the arrival lift and restored journal to laptop Chrome smoke. Head 49ff8a4 passed 50133454940 and Pages deployed e92ec68 in 50134989963.
- The existing ten-minute automation independently woke this thread at 19:09 UTC. Its recorded last run was 19:09:45 UTC. No second schedule was created.
- The old lock aimed at 1.904 m while the Queen’s eyes dropped to 0.925 m at impact. Across 140 pounces, contact followed a 0.52–0.533 s windup. The revised camera tracks a stable eye line, and the Queen raises her front legs at close range. Shadow and threat cues follow the pose through recoil. No change to hit timing, range, collision or saves.
- An 844×390 Chromium capture showed keyboard combat hints under touch controls. Touch players now get instructions for Block, Dodge and Rune. Keyboard controls and higher-priority status cues remain available. Independent projection checks covered 902 frames with neutral and tracked views. The 216 comparison renders of other creatures were byte-identical.

## First ambush • 17 December 2026

- #459 main QA passed. #460 merged at dc73188 after CI 50135934662 and 355 local files. Lock, release and reload worked in Chromium with keyboard and emulated touch. The Queen’s outer legs can briefly leave the frame as she flips onto her back.
- Tap the movement stick, then touch it again within 300 ms and drag. The rim turns teal. Keep holding while tapping Strike. Release to stand. A normal drag uses the previous walk and sprint rules. On keyboard, hold C.
- Fresh ordinary sentries spot a sneaking player at 1.9 m. The maul still reaches 2.78 m. Walking in from East Cut now gives roughly half a second for the opening attack. Alarmed rooms, guards, bosses and their escorts retain their detection range. A failed attack roll can still miss.
- Real approaches at 30, 60 and 120 Hz reached the Bluff choice and a double-damage blow. Chromium at 844×390 showed the touch hint and landed a 16-damage ambush with a second finger. An earlier trial rolled a natural one and missed. Physical timing remains unverified.

### Portrait guide regression · 17 December

Main 1a984aa1 passed QA 50138050103 and Pages 50138046888. Added a phone Chrome check for Menu → How to play, touch sneak and solo instructions, horizontal overflow, initial scroll position and tapping the bottom return action. Script syntax checked locally. Await exact revision browser CI. Physical touch and live file hashes remain separate checks.

## Repeated graphics recovery • 17 December 2026

- Confirmed #460–462 shipped through 1a984aa. The deployed scripts matched and Chromium verified Queen tracking, a 12-damage touch ambush, and primary versus secondary mouse input. All 358 local files and both final main checks passed.
- Testing the #465 pause candidate in Chromium with WEBGL_lose_context revealed a separate renderer failure. The second preparation threw “Material shares a sprite name: ashlar” and left the player paused. Rebuild the atlas registry on each preparation. Keep collision checks within that pass and retain the decoded CPU textures.
- DigView reproduced the error before the fix and now draws identical wall batches after two preparations. With the pause candidate, Chromium SwiftShader recovered twice, once in play and once in the journal. Escape and resize could not advance the game while the context was lost. Both cycles waited for deliberate resume and then rendered without WebGL errors. A physical GPU reset remains untested.

## Pillar cover and touch interactions · 17 December

- Main 51605e5 passed QA 50143865873 and Pages 50143863482. Live Play and View matched. Chrome recovered twice after simulated graphics loss, including in the journal. Portrait guide navigation passed.
- On codex/reach-check a Floor I pier now stops a maul strike through its corner. Six centimetres farther out the strike lands. Independent slab tests agreed on 92,983 rays. Exact cover initially obscured the Floor III spider from the south. Moving its fresh spawn 15 cm north restores both sightlines without moving saved foes.
- All 480 arena runs cleared. Only III changed (12 timings, three swing counts and three HP losses, peak loss still 19). All six campaign results matched. Chromium verified 0 and 10 damage at the pier. Simulated touch checked both stair states and Bluff in portrait and landscape. Secondary touches can use prompts while steering.
- PR #467, bea9d12 passed 360 local test files. Follow-up audit found grazing rays through candle stands on all ten floors. A finite segment check reduced misses from 1,071 to zero in 67,615 targeted ray checks. Independent review found a reachable rim on all 213 barrels and braziers. Arena and campaign output matched bea9d12 exactly.

## Navigation and release checks · 17 December

- #467 merged as a2008f2. QA 50149034126 and Pages 50149031247 passed. Live Play and Underworld matched Git. Chromium verified blocked and clear strikes (0 and 10 damage), sealed and open stairs plus Bluff using direct taps and held sneak, and single-use supplies through E and F after reload.
- #468 initially failed InterruptedRead when pagehide was called without an event. Require an explicit persisted flag to pause. All other exits preserve the save-only path. The combined candidate passed 362 local test files and independent input and save review. Chromium restored a real cached page with the menu open after navigating away with W held. Standalone builds matched. Physical devices remain unverified.

## Candlelight and discarded tools · 17 December 2026

- #468 reached main f6aef0c. QA 50151277917 and Pages 50151274826 passed. Live Play and Underworld matched. Chromium restored a cached game with its menu open.
- The five lit wicks on each tall stand share one light. Read the flames in a clear hall for the nearest charged brazier by passage count. Marking the compass is optional. The clue respects spent rooms and existing pins.
- Replaced repeated decorative tool piles with 40 searchable bundles across I–X. Room search spends the bundle in either renderer. No extra reward rolls, collision changes or save fields.
- Candle and SearchTools check every floor. Independent Chromium checks covered the entry stand, marking Froren’s Workshop, saving the pin, searching the Supply Niche and reloading without a second award. Simulated touch and software graphics remain distinct from physical-device testing.

### Cave scenery · 17 December

The ten-floor mesh audit found 288 decorative copies of the Rune icon in 36 cave rooms, alongside existing three-dimensional crystals. Removed those scenery cards and their shadow calls. The local mesh test found zero remaining cards and raised blue facets on both sides of all 36 rooms. Mining interactions, wall seams and protected sheets are unchanged. No frame rate measurement or physical device review.

### Moving touch controls · 17 December

The secondary pointer path handled prompts and held attacks but dropped Dodge, Rune, Drink and Spells while steering. Require release over the matching action and preserve the direction held by the movement thumb. Two input tests failed before the change. Seven touch checks passed afterward including cancellation and toolbar replacement. Chrome emulation pending, physical hardware untested.

### Retreat and doorway verification · 17 December

#476 merged at 721ee68 after CI 50159951032. Local scripted retreat trials with seeds 1–120 gave 73 open hits, 47 misses and no damage in 120 covered swings. Added a Chrome regression for both renderer paths with a rolled miss, a hit and that same hit blocked by a sidestep. The simulation passed locally with stubbed rendering. Verify both browser logs before merging.

## Safe ground on reload · 17 December

- Verified #473–476 on 721ee68. Pages 50161070713 and main QA 50161067816 passed. Live Chromium restored missing goblins, dodged with a second touch at two widths, resumed a figure fall in both renderers and resolved both retreat strikes without a crash. Entry candle and Supply Niche reloads passed.
- The follow-up save repair checks terrain and reserves space around living foes and the player. Four failing Floor I cases now pass. Independent review caught the giant and brazier cases, now covered. Chromium recovered both wounded goblins with their HP intact through two reloads.

### Returning patrols · 17 December

#482 passed 50164542339 including both Chrome renderers for backup recovery and retreat. Three of 296 staged return routes left foes stranded. Route returning hall guards through the center once and steer around nearby allies. Independent review caught repeated reversals and the orc chief pinned by his guard. After revision, all 296 tested routes reached idle within 30 seconds at each of 30, 60 and 120 simulation steps per second with other actors stationary. Local subset passed 68 checks. The encounter matrix matched a1710fb.

### CTRL-01 · Stylus release recovery

At 6e7e0e3, hovering after a missed pen release could continue rotating the camera, guarding or attacking. Four PlayHarness cases failed before the change and passed after it, including simultaneous keyboard guard. Local subset passed 87 checks. Chrome coverage uses synthetic pen events. Physical stylus verification remains open.

### Save recovery · Campaign counters

Missing counters produced Day NaN after camping. A decimal string day could bypass the dragon's daily breath limit. Both PlayHarness regressions failed before recovery and passed after it. Preserve nonnegative integer counts and decimal strings, default an invalid day to one and invalid kills or steps to zero. The integrated local suite passed 159 checks with the pending room history and initiative shield patches. Encounter matrix output matched baseline.

### Entrance dialogue · Touch controls

Touch players saw a keyboard E hint when replying to an awakened brother. Keep the reply itself on touch and preserve desktop shortcuts. PlayHarness covered both control modes across all four awakenings. 200 integrated local checks passed. Chrome smoke now taps the primary reply on phone and uses E on laptop. Physical touch verification remains open.

### Checkpoint recovery after defeat

A failed checkpoint read on the death screen previously left a disabled button without an explanation. Check again retries the read without replacing the current expedition. Load confirmation now previews the saved room, HP and combat state. Local integrated subset passed 220 checks. Independent review prompted a stronger Chrome check for an enabled load action after retry.

### Sprint stamina during recovery

Holding sprint after a guard break consumed stamina at stunned walking speed. The final dodge frame also charged sprint despite using dash movement. Gate sprint on both conditions and resume automatically on the next eligible frame. Six guard break and dodge regressions at 30/60/120 Hz passed, with 235 integrated checks and unchanged encounter matrix output.

### Concurrent browser sessions

An older tab could erase three days of newer progress on blur or pagehide. Compare the primary save before writing either automatic slot. On conflict, pause autosaves and offer checkpoint guidance. Four deterministic cases cover both events, manual checkpoint preservation and a failed reset. Integrated subset passed 254 checks. Simultaneous writes between comparison and storage can still race. Next verify two browser tabs with real shared storage.

### Remembering vault walls on the map

A search that uncovers a draught now leaves a directional arrow beside the room name. The map identifies the wall in the current room until its seal opens. Previously searched rooms are marked in the pause menu. Existing search, visit and seal records supply all state. No new save fields. DraughtMap covers both input modes across all ten floors. Independent checks covered 52 secret chambers and mixed-format saves. Recheck live mobile and desktop after deployment.

### Saved ending flags

Text false and zero could show defeat or victory on load, or count unearned ritual strikes. Decode the same values as companion recruitment before health and altar recovery. Six cases now survive two save cycles. Genuine endings and five legitimate strikes on a prepared altar remain intact. Thirteen focused checks passed with camp recovery.

### Talpor’s prayer

Healing the last injury during Talpor’s cast consumed a 12-second cooldown for zero healing. Recheck the party at contact and preserve the prayer if everyone has recovered. Tests cover another wounded target and a new injury after cancellation. Integrated subset passed 304 checks with unchanged encounter matrix.

### Player-cast Stone prayer

Casting at full health spent a rune and started attack recovery without healing anyone. The picker and portrait now explain full health. Preserve shortcut activation, report the unused rune and still restore fallen companions. Integrated subset passed 326 checks with unchanged encounter matrix.

### Rune range guidance

The combat hint recommended Rune strike at 15 metres despite its 14-metre reach. Share the range with spell targeting and show when to move closer. Keyboard and simulated touch checks confirmed a cast works at 14 metres and costs no focus at 15. Integrated subset passed 346 checks and the encounter matrix was unchanged.

### December 18 UTC · Touch recovery and saved progress

Pages run 50194416207 succeeded on f6a5ebf through #541. Fresh touch sequences release abandoned movement, look, attack and guard contacts. Physical device verification remains open. Exact QA passed for #542 and #543, merged at 6ae7398 and a35f167. They preserve spent brazier history and buried cache payouts on reload. Verify descendant Pages before announcing those changes.

A deflected bolt at full focus previously claimed a rune was restored. Deflection checks cover zero, two and three charges and the melee counter cue. Combined staging with the hall and chronicle fixes passed 380 tests and matched the encounter matrix.

### December 18 UTC · Recovery and navigation

Pages succeeded through #554 at 083282d (50198008695). #553 subsequently merged at 0f8e001 after passing corrected exact CI. Combined save code matched the staged source. Retry history, terminal saves and fallback failures have deterministic regressions. Concurrent writes can still race. Verify descendant Pages.

CompassActions checks clearing a pin by selecting the current room or the destination. Four keyboard and simulated touch cases passed. Physical touch verification remains open.

### Close combat sightlines

Shields can cover a nearby enemy even when a spirit stands beside it. Fade across the width of the shield and soften a direct overlap at the reticle. A blind reviewer preferred the revised web-072, web-084 and hall-066 software captures. The shield bearer loses some armor detail in web-096. CompanionOverlap covers both flanks, cover and defeated enemies. Check the transition on physical devices.

### Movement at lightning impact

Floor V patrols lost their stride when the Matron’s strike left a fraction of a millisecond in a tick. Scale the distance threshold for those short steps across walking, pivoting and guide recovery. ImpactStride checks three impact offsets, travel distance and a turn with planted feet. Verify moving encounters on hardware. Attack order and timing stay unchanged.

### Preview crafted equipment

The Star-Peen Hammer costs starmetal even when a better hammer is equipped. Recipes now show what the new gear replaces or which stronger item stays equipped. The preview and automatic equipment change use the same comparison. Accessible names include costs and availability. On load, a valid worn item missing from the pack is restored so it cannot be crafted twice. ForgePreview covers both slots, keyboard and touch, and repeat spending. Chromium exercised all eight stations on desktop and a simulated 360 px phone. Check legibility on physical phones.

### Forge and strongroom banners

Across 15 rooms on Floors II–X, pointed hems mark a Field Forge and forked hems mark a Strongroom. Each floor has its own thread colors. A blind review favored the restrained embroidery over the first brighter version. Standards checks UV continuity, cut and unchanged room mesh budget. Chromium captured every affected room in software and SwiftShader WebGL. Verify recognition from moving approaches on target hardware.

In the Floor VIII Strongroom the wall trim crossed both hammer crests. Recessed the molding behind the cloth on solid masonry walls. The depth regression failed on the previous mesh and passes with the repair. Nine approach positions per room passed in both browser renderers. Recheck physical device pacing.

### Software spirit silhouettes

A blind review of seven matched software stills favored the candidate for clearer helmets and shields in 03-rally and hall-096. The reviewer found web-072 nearly tied and the overlapping spirit hard to identify. Keep that case open. SpiritRim covers grazing light, winding, fade and opaque shading. No target hardware timing or moving comparison yet.

### Counterattacks in a crowd

When tracking a distant foe, a closer attacker may be the one the maul will hit. Point to that opening and show Strike while keeping the tracked health bar. Incoming attacks take priority. CrowdRiposte checks both flanks, lock, stamina and warning priority. Chromium desktop and simulated touch confirmed the cue and pending strike on the nearer orc. Check the brief opening during live movement on physical touch hardware.

### Matched capture timing

On 7a35747, binding the VM's own Math once in the gauntlet preserved all 51 PNGs on both sides. With 6 warmups and 22 alternating pairs per pose, median draw time in the local Node harness fell from 246.31 to 22.77 ms in hall-072 and 230.53 to 24.04 ms in web-072. This measures capture overhead only. A separate renderer edit showed no gain outside the VM and was discarded. Next compare web-072 in motion.

### Camera recovery coverage correction

The legacy camera loop requested ten floors but stayed on floor I for all ten iterations because travel was locked. Set the prerequisite for each descent and assert the actual floor. Local checks now cover missing and off-map camera recovery in all 137 rooms across ten floors. Combined staging passed 440 first-person checks with unchanged encounter results.

### Melee parry feedback

The parry notice told players to strike immediately even when the maul would hit another foe. Check the actual riposte after restoring stamina. Report the stagger alone when the attacker is outside aim, another foe has priority or the maul is recovering. Deflection covers all three plus a parry that restores enough stamina. Combined staging passed 452 checks and the encounter matrix stayed unchanged.

### Parry timing

At 1.35 seconds the combat notice outlasted the 0.85-second window to start a riposte. Retire only the immediate instruction when turning away, starting a swing or running out of time. Preserve other feedback on the same line. Three PlayHarness cases failed before the change and passed after. Updated the isolated checkpoint frame harness. Combined staging passed 458 checks with unchanged encounter matrix.

- REL-01 • Reproduced three first-step chase crashes with damaged lost time, last sighting or rune guard and a prolonged chase with negative lost time. SavedPursuit covers all four and a valid return to patrol. Combined staging with #599 and #600 passed 772 checks and unchanged encounter results. Await browser CI before release. Chrome run 50209817298 confirmed portrait revival saves health and spends one rune in laptop and emulated phone views. Pages run 50210266662 included portrait camp #597.

- REL-01 • SavedWindup reproduced a first-frame HUD crash when a malformed attack label had valid timing. Unknown attacks now restart with a full warning. A simulated 10 ms strike no longer lands before the player can respond. Combined local checks passed 777 tests and unchanged encounters. Pages 50211591243 deployed #601 and #593 at ebd30ef. Verify #602 onward and Chrome recovery coverage in #604.

- CTRL-01 • Solo combat now offers Call the company back on each living companion’s portrait, keeping the existing rune button. CombatRecall checks both input layouts, deployment at zero runes, exclusion of dispersed and buried spirits, dismissal and saved guide choice. Local combined suite passed 786 checks with unchanged encounter results. Browser CI and Pages pending.

- NPC movement • FrameStride reproduced a moving patrol switching to its standing pose at 20.001, 40.001, 60.1, 100.001 and 140.001 ms. The frame loop now shares a sub-millisecond remainder across the final two ticks. Tests preserve total time, step count and the 20 ms ceiling. Combined staging passed 819 checks with unchanged encounters. Browser CI and physical pacing checks pending.

- CTRL-01 • SecondaryDirections reproduced an ignored second-finger tap on the awakening guide while steering. Require release on the same guide and retain the movement thumb. Combined staging passed 840 checks with unchanged encounter results. Chrome two-touch verification pending. Pages 50215976034 deployed guard release at 31870d6.

- CTRL-01 • GuidePortrait checks a leader switch, solo travel and automatic succession on both input layouts. The portrait cache now tracks guide changes. Combined staging passed 852 checks and unchanged encounter results. Verify Chrome diamond after reload. Pages 50216965429 deployed #622 and #624 at 96bcd6a.

- REL-01 • MapHeadingRecovery reproduced a crash and stale headings before the first tick. #630 derives the map direction from restored yaw. CI 50217929843 passed at e0c2662. Pages 50218748363 deployed de50ce3. #627 Chrome run 50217745324 confirmed saved guide diamonds on laptop and emulated phone. Combined staging including #629 passed 860 first-person checks with unchanged encounter results.

- CTRL-01 • #634 fixed right clicks ignored during drag-look. GuardPointer checks both release orders. CI 50219217124 passed at ee199b9. Verify the native mouse chord in Chrome. #631 Chrome run 50218645150 confirmed journal tracking with laptop clicks and emulated phone taps.

- RENDER-01 • DigToStrike reproduced a head and grip snap when cancelling excavation with a maul attack or rune. Blend from the interrupted pose through windup. Combined staging passed 870 checks with unchanged encounters. Verify Chrome samples in both motion settings. #637 run 50220127661 confirmed native right-button guard during drag on laptop and emulated phone.

- REL-01 • CombatRoundRecovery reproduced a TypeError on both maul and rune contact after reloading a malformed combat counter. A second TypeError occurred when another group joined combat with malformed initiative. Repair both after shield validation. Thirteen focused tests and 900 combined checks passed with unchanged encounters. Pages 50222117915 deployed queued scoop timing at 63a3588. Verify Chrome CI and Pages for the round repair.

- CTRL-01 • StrikeCost covers the maul stamina threshold and the need to release Block to recover. Four cases failed before repair. Combined staging passed 919 checks with unchanged encounters. Pages 50223134704 deployed restored combat recovery through #646. Verify subsequent Chrome runs and Pages.

- CTRL-01 • BrewingInventory covers stored potion and ale totals across three recipes, rejected repeat crafting and reloads. Combined staging passed 924 checks with unchanged encounters. Chrome 50223304872 verified restored combat counters and Crown assist on laptop and emulated phone. Verify pack crafting, keyboard focus and field inventory after integration.

- FIGHT-01 • DragonCamp covers the camp warning after the dragon spends breath, including retreat to another floor. Cancelling preserves the day. Rest and defeating the dragon clear the warning. Combined staging passed 934 tests with unchanged encounters. Verify Chrome and Pages. Native keyboard brewing passed 50224481390 on laptop and emulated phone.
