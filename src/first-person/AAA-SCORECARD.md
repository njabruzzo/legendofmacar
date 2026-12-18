# Legend of Macar — AAA quality scorecard
Protocol v1.0 · 17 December 2026 · baseline evaluation pending

## Fixed reference set
These references establish quality targets, not content or asset sources.
- V: Warhammer: Vermintide 2 (2018), PC, official gameplay trailer: https://www.youtube.com/watch?v=GfYBSWAOcZs ; developer reference https://www.fatshark.se/vermintide2 . Primary target for visuals, motion, combat readability, group tactics and audio.
- D: Dark Messiah of Might & Magic (2006), PC, https://store.steampowered.com/app/2100/Dark_Messiah_of_Might_Magic/ . Secondary target for first-person weapon interaction, physical dungeon traversal, player agency and navigation. Not a modern graphics target.
- A: Macar-Awakened.png (Master Development Page), internal art-direction reference only. Not a commercial benchmark.
Freeze exact reference game version, graphics settings, route, timestamp and capture digest before assigning a score. Trailers are discovery references, not matched raw playthrough evidence. Do not score from marketing descriptions. Record commercial gameplay privately; never add third-party assets to the game.

## Eight equally weighted dimensions
Score each dimension from 0 to 10 in half-point increments. 0 = absent/unusable; 2 = rudimentary; 4 = functional but visibly rough; 6 = polished indie-level implementation with substantial benchmark gaps; 8 = close to commercial reference with noticeable deficits; 10 = demonstrable parity on agreed matched scenarios. Odd numbers interpolate. Use the same anchors across versions; evidence overrides aspiration. Untested = unknown (not zero). Each dimension weighs 12.5%. Report overall arithmetic mean only when all eight dimensions have valid scores; otherwise show coverage and no overall score. Do not carry a prior score forward as if it were measured on the current build. Report deltas only for matched protocol/scenarios; do not mask regression by averaging.

| Dimension (12.5% each) | Fixed reference | Evidence to collect |
| --- | --- | --- |
| Visuals / lighting | V | Entrance and three dungeon biomes: material depth, light contrast, shadow continuity, target readability; matched frames and native footage. |
| Models / animation | V | Front/side/rear orbit, all four awakenings, L-turn, skeleton/fanged skeleton and other creature windup/contact/recovery/fall; grounded feet, joint and weapon alignment, silhouettes and texture detail. |
| Combat feel | V, D | Ten hits, misses, blocks, parries, dodges and rune strikes plus two mixed packs; input-to-contact times, visible recoil, no duplicate damage, human/independent play judgment. |
| Enemy / companion AI | V | Pursuit, cover, flanking, retreat, incapacitated guide, rejoin and mixed pack; per-actor traces, wall/door collision, meaningful ally contributions and all recruitment orders. |
| Audio | V | Orchestral exploration-to-battle/boss/rest transitions, spatial attack direction, mute and mix controls; listening captures and device checks, signal continuity and no doubled loops. |
| Exploration / level design | D | Entrance to Ruby Door, each floor theme, a vault, return lift and final ritual; readable exits, discoveries, navigation, meaningful choices, complete route and save recovery. |
| UI / immersion | V, D | First-run prompt, journal, map, target lock, inventory, keyboard and touch; task success, focus, legibility, overlays and reduced-motion controls. |
| Performance / stability | V (same PC when feasible); Macar fixed budgets | 3 repeated 60s routes per device after warm-up; median/p95/p99 frame time, long frames, memory, errors, save/restore, graphics fallback and offline mode. Browser/desktop technology differences must be stated. |

## Repeatable gauntlet
Use Master Development Page https://chatgpt.com/space/page_6b21a725640c819195fd0bc36e13a423 shots A–E (threshold, awakening, pursuit, impact, return). Add F: mixed hall/web fight with full party; G: floor transitions and boss/ritual; H: audio and physical touch; I: frame pacing under dense combat. Pin the build SHA, baseline SHA, seed/save, fixed inputs, camera/FOV, viewport, graphics settings, device/OS/browser, warmup and capture duration. Repeat each scenario three times. Desktop 1920×1080; portrait touch 390×844; record actual device pixels and renderer. The existing tools/gauntlet.js is a deterministic 560×315 software pose capture, not a browser/real-time/audio test. Each fresh scenario resets seed 219 to avoid contamination from prior encounters (the associated candidate tests unequal preceding random consumption). Use matched seeds and inputs for native runs, too.
Keep A/B build provenance and capture hashes in a private key, separate from review frames. Independent reviewers commit rankings, observed shortcomings, scores and confidence before opening key. Review commercial footage in a separate pass; recognizability makes complete blinding impossible. Record reviewer identity/role, whether independent and whether prior exposure occurred. No builder self-certifies. Confidence high = reproducible measurements plus independent matched review; medium = matched repeatable evidence but limited reviewer/device coverage; low = limited direct evidence. Missing evidence = unknown, confidence n/a. Record independent disagreements and preserve original votes.

Proposed performance target (not measured): desktop p95 frame time ≤16.7ms; touch p95 ≤33.3ms at specified settings. Report p99 and long-frame counts separately, zero crashes, and no progress loss in the scripted acceptance routes. Validate target device configurations before comparing or gating; a CI pass is not a frame-rate measurement.

## Baseline register
Baseline selected: `18c6c36f7765a46b358fd5a686c33b4ed0b17361` (main, merged #555). Exact-SHA Pages deployment succeeded: https://github.com/njabruzzo/legendofmacar/actions/runs/50199008644 . Deployment success does not establish frame rate, audio quality or benchmark parity. No new native capture or independent scoring performed for this baseline. Previous reports and source/tests establish candidate mechanisms only, not scores. Baseline is deliberately pinned even if main advances.

| Dimension | Baseline score | Confidence | Evidence / gap | Delta |
| --- | --- | --- | --- | --- |
| Visuals / lighting | unknown | n/a | No matched footage | — |
| Models / animation | unknown | n/a | Figures/Creatures tests exist; no matched pose and motion review | — |
| Combat feel | unknown | n/a | Melee tests exist; no independent feel review | — |
| Enemy / companion AI | unknown | n/a | SpiritCombat/Tactics/Company tests exist; no matched play review | — |
| Audio | unknown | n/a | Score tests exist; no listening capture | — |
| Exploration / level design | unknown | n/a | Campaign rules and passage tests exist; no commercial route comparison | — |
| UI / immersion | unknown | n/a | Scripted keyboard/touch tests exist; physical controls not evaluated here | — |
| Performance / stability | unknown | n/a | Deployment succeeded; no physical frame-time or long-session measurement | — |

Coverage 0/8 scored; total unknown. Release HOLD. Prioritize P0 entrance, companion facing and two-hand grip native evidence, then benchmark combat and visuals, physical performance/audio, complete route. Once scores exist, prioritize lowest dimension and any regression first, without ignoring release blockers.

## Version history and handoff
Append one dated record per reviewed build: protocol version, exact commit, baseline, source URLs and clip time ranges, evidence paths/digests, dimensions with scores/confidence/delta, measurable outcomes, reviewers, blockers and next assignment. Use immutable revision links, not only main links. No score until evidence exists. Store original footage/screenshots as trusted CI artifacts or private review files, link from this record. If review is not possible, add unknown status only when there is substantive new evidence; do not manufacture progress. Do not change the benchmark set mid-series; a protocol change starts a separate baseline.
- 17 Dec 2026: baseline pinned and scorecard created; deterministic scene initialization candidate. Actual modified factory evaluated in isolated JavaScript runtime with four seeds and unequal prior consumption; pre-fix direct-source reproduction diverged. Full capture, native tests, independent scoring and integrated CI not yet run by this author. Next owner: QA to execute node --test src/qa/Gauntlet.test.js, full suites/build, paired capture and native benchmark scenes; integration lead verifies exact main+candidate and CI before merge. No worker or independent reviewer launched by this author. Local Git DNS unavailable. Original development branch diverges; preserve it and use isolated candidate branch.

### Evidence checkpoint: d91377f (17 December 2026 local / 18 December UTC)
Protocol v1.0; production build [d91377f](https://github.com/njabruzzo/legendofmacar/commit/d91377f952e912b10ef75878b954c365a05b2773), deployed by [Pages 50207115631](https://github.com/njabruzzo/legendofmacar/actions/runs/50207115631) (success). Fixed baseline unchanged. No matched commercial captures reviewed by this author; no scores, confidence grades or deltas awarded.

| Dimension | Score / confidence / delta | New evidence and limitation |
| --- | --- | --- |
| Visuals / lighting | unknown / n/a / — | #584 adds distinct forge and strongroom banners; [candidate QA 50206333010](https://github.com/njabruzzo/legendofmacar/actions/runs/50206333010) passed native tests and Chrome render smoke. PROGRESS.md reports 15 affected rooms captured in software and SwiftShader and a blind preference for restrained colors; raw captures and reviewer independence not verified here. |
| Models / animation | unknown / n/a / — | #562 merged, giant sword contact mechanism; no new matched motion or commercial review. #589 remains candidate only. |
| Combat feel | unknown / n/a / — | No matched independent play judgment collected. |
| Enemy / companion AI | unknown / n/a / — | No new matched actor traces collected. |
| Audio | unknown / n/a / — | No new listening capture. |
| Exploration / level design | unknown / n/a / — | #584 differentiates room types across floors II–X; no live route-recognition benchmark. |
| UI / immersion | unknown / n/a / — | #583 names the fallen brother under the reticle before interaction range; [candidate QA 50206299080](https://github.com/njabruzzo/legendofmacar/actions/runs/50206299080) passed tests and Chrome smoke. Physical touch and independent play not verified. |
| Performance / stability | unknown / n/a / — | Exact Pages deployment succeeded. Main push QA 50207117163 was running at inspection. No physical frame-time measurement. |

Coverage 0/8; total and deltas unknown. HOLD. Next: capture moving approaches and group combat on fixed devices, then blind matched review. Candidate #589 compares 864 exact source poses and 252 additional actor-isolation assertions in an isolated JS runtime; no native FPS claim. Keep review separate from builder evidence. No independent reviewer was dispatched in this session.

### Evidence checkpoint: 1426871 (17 December 2026 local / 18 December UTC)
Protocol v1.0; exact main [1426871](https://github.com/njabruzzo/legendofmacar/commit/1426871158decd6564e07379b68f5d9e7d46eedf) deployed by [Pages 50215132231](https://github.com/njabruzzo/legendofmacar/actions/runs/50215132231), all three jobs successful. Fixed baseline unchanged. Main push QA 50215133610 was in progress at inspection. Ancestry check confirms the #589, #593 and #611 merge revisions are included in this build. No commercial footage or independent review evaluated in this cycle.

| Dimension | Score / confidence / delta | New evidence and limitation |
| --- | --- | --- |
| Visuals / lighting | unknown / n/a / — | No new matched capture reviewed. |
| Models / animation | unknown / n/a / — | #589 joint matrix reuse merged; [QA 50207221086](https://github.com/njabruzzo/legendofmacar/actions/runs/50207221086) succeeded on fcb879b. #612 adds planted homeward turns; [QA 50214152186](https://github.com/njabruzzo/legendofmacar/actions/runs/50214152186) succeeded on 0339502. Candidate #617 (d64709e) improves distance-driven support-foot continuity; 144/288 baseline vs 288/288 corrected steering/idle scenarios and 576 committed regression assertions in isolated JS. Not yet released or visually judged. |
| Combat feel | unknown / n/a / — | No independent matched play judgment. |
| Enemy / companion AI | unknown / n/a / — | #613 restored flank steering after save corruption; [QA 50214350494](https://github.com/njabruzzo/legendofmacar/actions/runs/50214350494) succeeded on c5862e7. The regression covers saved pursuit around a blocking ally at 30, 60 and 120 Hz. No matched independent play review. |
| Audio | unknown / n/a / — | #593 validates interior decoded samples and falls back on corruption; [QA 50210676413](https://github.com/njabruzzo/legendofmacar/actions/runs/50210676413) succeeded on 3f94039. No listening capture. |
| Exploration / level design | unknown / n/a / — | No new matched route capture reviewed. |
| UI / immersion | unknown / n/a / — | #611 displays potion recovery on Drink; [QA 50213795029](https://github.com/njabruzzo/legendofmacar/actions/runs/50213795029) succeeded on b937e7c. Physical touch still unverified. |
| Performance / stability | unknown / n/a / — | Exact Pages deployment succeeded. Joint matrix reuse is an optimization, not a measured frame-time improvement. No new hardware measurements. |

Coverage 0/8; total and deltas unknown. HOLD. Next: run #617 on the exact integrated base, check continuous diagonal steering, planted turns and reversed strides in native footage, then independent motion/combat review. Keep the commercial references and scenario protocol fixed. Local Git DNS failed; this cycle used repository reads and isolated candidate branches. No separately launched Codex worker or independent reviewer is claimed. Watchdog record at 02:45 UTC indicated live development and no recovery launch; active PRs were left to their owners.

### Evidence checkpoint: 0ea75c3 (17 December 2026 local / 18 December UTC)
Protocol v1.0; exact main [0ea75c3](https://github.com/njabruzzo/legendofmacar/commit/0ea75c3c5065fa89da81ea0a9ceb0291c7b80a01) deployed by [Pages 50223134704](https://github.com/njabruzzo/legendofmacar/actions/runs/50223134704) (build, report and deploy jobs successful). Main push QA [50223136482](https://github.com/njabruzzo/legendofmacar/actions/runs/50223136482) in progress at inspection. Fixed baseline and benchmark references unchanged.

| Dimension | Score / confidence / delta | New evidence and limitation |
| --- | --- | --- |
| Visuals / lighting | unknown / n/a / — | #647 dragon silhouette cleanup is a candidate, not yet deployed at inspection. PR records software and SwiftShader captures; this author did not inspect the raw evidence or establish reviewer independence. |
| Models / animation | unknown / n/a / — | #617 merged; #641 blends a dig stroke into maul and rune attacks. New candidate #651 fixes procedural skeleton support-foot swaps under steering: 172 failures before and 0 after over 18,537 assertions in actual-source isolated JS with assertion/file shim; 256 new knee/ankle checks. No native comparison or independent judging for #651. |
| Combat feel | unknown / n/a / — | #643 exposes Bone Crown damage; #646 corrects malformed restored rounds. No matched independent play judgment. |
| Enemy / companion AI | unknown / n/a / — | No new independent actor-trace comparison. |
| Audio | unknown / n/a / — | #621 constant-signal fallback merged. No matched listening capture. |
| Exploration / level design | unknown / n/a / — | #640 clarifies altar preparation and ritual strike guidance, #645 restores invalid Bone Crown choices. No commercial route comparison. |
| UI / immersion | unknown / n/a / — | #634 guards during drag-look and #635 separates mobile quest text and controls; no physical-device usability review here. |
| Performance / stability | unknown / n/a / — | #644 optimizes software rendering; no new physical hardware benchmark reviewed. Deployment succeeded. |

Coverage 0/8; total and deltas unknown. HOLD. New provenance candidate makes the private gauntlet key contain exact clean checkout SHAs, per-frame SHA-256 hashes and matching scenario counts, rejecting dirty/moving roots and output within a checkout. It does not itself capture or score benchmark evidence. Next: execute full paired capture on native clean worktrees and independent review; verify #651 plus fresh main in native QA before merge. Watchdog at 03:44 UTC verified live work, no recovery launched. No separately dispatched workers or independent judges by this author; local Git network DNS failed.


### Evidence checkpoint: dab27d3 (18 December 2026)
Protocol v1.0; production [dab27d3](https://github.com/njabruzzo/legendofmacar/commit/dab27d3e57f922d351b56cee10d498b987417f93) deployed by [Pages 50246304242](https://github.com/njabruzzo/legendofmacar/actions/runs/50246304242), all three jobs successful. Main push QA 50246305975 was still running at inspection; no review artifacts returned at that point. Baseline and reference set unchanged.

| Dimension | Score / confidence / delta | New evidence and limitation |
| --- | --- | --- |
| Visuals / lighting | unknown / n/a / — | No new matched frames or commercial visual review. |
| Models / animation | unknown / n/a / — | #701 restored gait bounds, candidate QA [50239316408](https://github.com/njabruzzo/legendofmacar/actions/runs/50239316408) passed. #715 times both maul grips from guard availability, candidate QA [50244766942](https://github.com/njabruzzo/legendofmacar/actions/runs/50244766942) passed. New unmerged #719 normalizes negative creature loop fractions: actual packed skins, exact candidate 7a0b359d2d8d6781aac2e2d94e0503899da8a71a, 100/140 baseline vs 140/140 candidate in-range cycles; both 140/140 finite meshes, 300/300 ordinary positive-phase geometry comparisons identical. No independent motion review. |
| Combat feel | unknown / n/a / — | #715 passes candidate QA; no independent tactile or timing comparison to commercial footage. |
| Enemy / companion AI | unknown / n/a / — | #716 repairs incomplete patrol state, candidate QA [50245181103](https://github.com/njabruzzo/legendofmacar/actions/runs/50245181103) passed, deployed as dab27d3. No matched independent actor play review. |
| Audio | unknown / n/a / — | No matched listening capture. |
| Exploration / level design | unknown / n/a / — | #714 vault passage recovery merged; no new matched route capture. |
| UI / immersion | unknown / n/a / — | #710 exit and remaining passage hints; #713 adds narrow viewport coverage; no physical-device review. |
| Performance / stability | unknown / n/a / — | Production deployment verified; no new physical frame pacing or memory measurements. |

Coverage 0/8, overall and deltas unknown. HOLD. No new benchmark scores inferred from functional evidence. Next: native capture of threshold/awakening, L-turn and reversal, maul hits and blocks, and full-party group combat against the fixed commercial references. Independent judges and physical-device timing/listening remain essential. Watchdog at 06:36 UTC observed active development, no recovery. Original development branch diverged (2 ahead, 1125 behind at inspection); preserved. Local git DNS failed; code candidate #719 and this evidence checkpoint isolated from active navigation/UI PRs. No separately dispatched workers or independent reviewers by this author.


### Evidence checkpoint: 871c7aa (18 December 2026)
Protocol v1.0 score rubric and fixed benchmark set unchanged. Exact deployed [871c7aa](https://github.com/njabruzzo/legendofmacar/commit/871c7aa3b612776dcad091e2870681c5194836cc): [Pages 50253878720](https://github.com/njabruzzo/legendofmacar/actions/runs/50253878720), build/deploy/report all passed; [main push QA 50253880783](https://github.com/njabruzzo/legendofmacar/actions/runs/50253880783) npm test and Chrome protected-asset render smoke passed. No captured media or independent scores reviewed by this author.

| Dimension | Score / confidence / delta | Evidence or remaining gap |
| --- | --- | --- |
| Visuals / lighting | unknown / n/a / — | No matched commercial frames reviewed. |
| Models / animation | unknown / n/a / — | #719 merged as 097df57; exact head 9a5ea68 [QA 50247423945](https://github.com/njabruzzo/legendofmacar/actions/runs/50247423945) native tests and Chrome passed. New #736 plans six additional poses for each skeleton variant, not yet rendered. |
| Combat feel | unknown / n/a / — | Exact #736 candidate c94e840 isolated-JS simulation captured six callback samples for each of seven foes; both skeleton variants have .58s windup and one impact. No images captured and no independent play review. |
| Enemy / companion AI | unknown / n/a / — | No matched actor traces or independent review. |
| Audio | unknown / n/a / — | No matched listening review. |
| Exploration / level design | unknown / n/a / — | No matched route review. |
| UI / immersion | unknown / n/a / — | #733 final thumb position drives dodge, deployed in 871c7aa; physical touch not reviewed. #734 merged later, deployment unconfirmed at inspection. |
| Performance / stability | unknown / n/a / — | Native suite and Chrome passed; no physical frame timing or memory measurements. |

Coverage 0/8. HOLD. Candidate [#736](https://github.com/njabruzzo/legendofmacar/pull/736) expands software-pose-v1 to software-pose-v2 (51 existing frames plus 12 planned skeleton frames = 63); [QA 50254861237](https://github.com/njabruzzo/legendofmacar/actions/runs/50254861237) in progress at checkpoint. Run both pinned builds under the same v2 harness before any new comparison; do not mix v1 and v2 frame sets. Next: native paired capture with skeleton attacks, then entrance awakening, player weapon and turning views; preserve private provenance. No additional Codex agents or independent critics were launched by this author. Local Git DNS unavailable; original branch diverged 2 ahead/1164 behind at inspection. Separate candidate branches preserve active UI work.


### Evidence checkpoint: dd59995 (18 December 2026)
Rubric v1.0 and commercial reference set unchanged. [dd59995](https://github.com/njabruzzo/legendofmacar/commit/dd599958f1887ad43e678b222a12b479a3d627fe) was deployed successfully ([Pages 50264890580](https://github.com/njabruzzo/legendofmacar/actions/runs/50264890580), build/deploy/report all successful); candidate #750 native tests and Chrome passed [50263438240](https://github.com/njabruzzo/legendofmacar/actions/runs/50263438240). Main push QA was still running at inspection. Public game could not be opened from this session. Fixed benchmark parity has not been measured.

| Dimension | Score / confidence / delta | Evidence or remaining gap |
| --- | --- | --- |
| Visuals / lighting | unknown / n/a / — | Native paired-capture job proposed in #754; no actual review frames yet. |
| Models / animation | unknown / n/a / — | #744 reversed creature backsteps and #739 jaw articulation merged. Candidate #753 exact 850d70be0a4980990cb7b3374ff339fe6f3e364e improves Prototype support feet; 220/704 baseline vs 704/704 corrected ankle caps across 11 arts, both densities, two stride phases and eight steering vectors. Isolated JS with assertion/file shim: Skeleton 19,721 checks and FighterRenderBudget 591,011 checks passed; native QA [50264944564](https://github.com/njabruzzo/legendofmacar/actions/runs/50264944564) pending. No visual judgment. |
| Combat feel | unknown / n/a / — | #741 preserves recovery after contact. #752 exact 5430f28aac0570bb7f0524547df2e3c8f9f8d194 adds 30 collapse samples to the 63-frame protocol (93 planned per build). Actual Expedition cleanup and callback checks passed for both skeletons at three headings and five times; scripted lethal fixture, not a strike timing test. Native npm test step passed [50264629507](https://github.com/njabruzzo/legendofmacar/actions/runs/50264629507); browser pending. No pixels or independent feel review. |
| Enemy / companion AI | unknown / n/a / — | #750 returning patrols target doorway/formation slots; exact candidate QA passed and merge deployed. No matched independent actor review. |
| Audio | unknown / n/a / — | No new matched listening capture. |
| Exploration / level design | unknown / n/a / — | #747 restores ring-choice reminder after interrupted awakening; no matched route review. |
| UI / immersion | unknown / n/a / — | #749 handles dodge thumb replacement; #745 warns about poison on reload. No physical-device review. |
| Performance / stability | unknown / n/a / — | #748 preserves peaceful fallback on a second poisoned encounter; no new hardware frame/memory data. Geometry assertion counts are not FPS or review scores. |

Coverage 0/8. HOLD. New native capture workflow [#754](https://github.com/njabruzzo/legendofmacar/pull/754), exact head 58e526358abc4fc12d7c32434c53fe708b67cfb5, run [50265205360](https://github.com/njabruzzo/legendofmacar/actions/runs/50265205360) started. Uses existing pinned baseline, two clean worktrees, pinned canvas in temporary storage, separate anonymous frame and curator-key artifacts (separate artifacts do not enforce blinding; provide only review frames to critics). On success inspect artifacts and obtain independent comparison before scoring. First run uses v2; use v3 for collapse after #752 merges, never mix protocols. Local git DNS failed, original dev branch was 2 ahead/1204 behind and preserved; watchdog confirmed no recovery needed. This author executed QA tooling and rigging sequentially, no separately dispatched Codex workers or independent critics. Concurrent repository work verified; new candidates are unmerged and must be reconciled against fresh main.


Native capture completion (09:21 UTC): [run 50265205360](https://github.com/njabruzzo/legendofmacar/actions/runs/50265205360) succeeded for exact #754 head 58e526358abc4fc12d7c32434c53fe708b67cfb5. Logs pin the two clean checkout SHAs (18c6c36f and 58e52635); 126 PNG files uploaded (63 matched names per build, software-pose-v2). [Anonymous review archive](https://github.com/njabruzzo/legendofmacar/actions/runs/50265205360/artifacts/17212428528), SHA-256 a3b9f0f31f96d87622ab0d99c4afdd3a581f8a54bd76955e2891b691b514030f, retained until 25 December. Curator key is separate; do not send it to reviewers. The author inspected eight pairs at 560×315 without opening the key. This is a builder observation, not independent judging: both sets show strong environmental texture and warm/cool entrance lighting, but skeletons have comparatively flat untextured surfaces and dense fights have substantial silhouette overlap. The scripted rally retains a visible fallen body; the fixture does not reproduce the real recruitment route and is not evidence of a live-game duplicate. No HUD/weapon layer, actual motion footage, listening capture, matched commercial comparison, or physical-device benchmark from this job. Scores remain unknown.

Response to observed skeleton material gap: #757 exact 4f7061453ef69c0067bf6d94c4bd25527003c6bf creates a cached opaque mottled material, preserving the original geometry and emissive eyes. Revised FighterRenderBudget isolated-JS test passed 664,754 assertions (including deterministic pixel and cache checks), Skeleton passed 19,017. Native integration and visual comparison of this candidate pending. Do not claim a quality score or visual victory until the new candidate is captured and evaluated.


### Evidence checkpoint: dadcc352 (18 December 2026)
Protocol v1.0, fixed baseline unchanged. Production [dadcc352](https://github.com/njabruzzo/legendofmacar/commit/dadcc3528837a58d40667afc1d24287331e8763e) verified by [Pages 50273371805](https://github.com/njabruzzo/legendofmacar/actions/runs/50273371805), all three jobs successful. Subsequent main ea2ffefe was awaiting deployment at inspection.

| Dimension | Score / confidence / delta | Evidence or remaining gap |
| --- | --- | --- |
| Visuals / lighting | unknown / n/a / — | Mottled skeleton material #757 deployed ([079e4947, 50268133413](https://github.com/njabruzzo/legendofmacar/actions/runs/50268133413)); no new matched rendered comparison of that material. |
| Models / animation | unknown / n/a / — | Prior anonymous v2 entrance sheet shows opaque fallen bodies below the rallied ghosts. Reinspection of current View.js confirms the physical render pass draws kinRemains regardless of the recruited roster. #772 candidate 566d0b8629232714358f0698ed0f701ddb927a7d filters that pass, preserving revival origin records. Actual extracted render pass failed baseline at first recruited state; 129 candidate assertions passed across all 16 roster states in modeled and painted paths. This interprets the requested body-to-ghost transition as replacing rather than retaining the corpse. Integrated [QA 50274251685](https://github.com/njabruzzo/legendofmacar/actions/runs/50274251685) queued; no new pixels reviewed. |
| Combat feel | unknown / n/a / — | #762 committed maul contact before poison and #764 dodge contact deadline fixes merged; [23105bbc deployment 50271679267](https://github.com/njabruzzo/legendofmacar/actions/runs/50271679267) successful. No independent feel review. |
| Enemy / companion AI | unknown / n/a / — | #768 replaces manually seeded rally flags with real recruitment interactions and captures the four rises. Exact 1d4aafdb7e5f53b2e66fc0ed6f7a21fb0258bf07 helper exercised in isolated JS on both pinned baseline and candidate simulation: 150 assertions each, 24 named frame callbacks each, distinct surviving roster and restored four recruits. [QA 50273381318](https://github.com/njabruzzo/legendofmacar/actions/runs/50273381318) pending. Protocol software-pose-v4 changes group fixtures and plans 117 world-only frames per build; do not compare those group shots directly with v2/v3. Camera positions are staged; no continuous walking or native new frames. |
| Audio | unknown / n/a / — | No new matched listening capture. |
| Exploration / level design | unknown / n/a / — | #760 Holy Hammer inventory recovery merged, #765 protects a living poisoned retry; no full independent route review. |
| UI / immersion | unknown / n/a / — | #758 restores local interactions in cleared rooms despite distant encounters; #767 pointer reuse merged after this deployed revision. No physical-device verification. |
| Performance / stability | unknown / n/a / — | Exact production deployment passed; no new hardware frame-time or memory measurements. |

Coverage 0/8, HOLD. Builder's visual assessment only; no reviewer independence or commercial parity established. Rejected #771: initial flicker expression-only test mistakenly treated t as raw game time. Expanded actual DigView render harness passed 17,254 assertions on BOTH baseline and candidate because quiet already pins t=0; closed unmerged. Keep normal reduced-motion behavior. Next: reconcile #754 native workflow (open; prior v2 capture succeeded, fresh-main QA required), #768 and #772 against current main, then render real revival before/after pairs, including all 4 fallen and awakened states and fallback. Verify physical-device controls and benchmark footage. Watchdog last check reported active work and no recovery. Local Git DNS failed; isolated branches preserve original diverged dev head. No extra Codex workers or independent critics available for dispatch. Exact candidate PRs retain ownership, test evidence, and recovery instructions.


### Evidence checkpoint: 41415b03 (18 December 2026)
Protocol v1.0; pinned baseline unchanged. [Production 41415b03](https://github.com/njabruzzo/legendofmacar/commit/41415b031d7d69f92ba0f9320d788ab72c57c2a4) verified by [Pages 50292802666](https://github.com/njabruzzo/legendofmacar/actions/runs/50292802666), all three jobs successful. No scores or independent verdicts.

| Dimension | Score / confidence / delta | Evidence / gap |
| --- | --- | --- |
| Visuals / lighting | unknown / n/a / — | #785 merged, matching final revival and party particle phase, guide lighting and proximity opacity; exact candidate QA 50291325388 successful. Native capture on integrated workflow candidate a61fa1f3 succeeded ([50293342502](https://github.com/njabruzzo/legendofmacar/actions/runs/50293342502)), [anonymous artifact](https://github.com/njabruzzo/legendofmacar/actions/runs/50293342502/artifacts/17225067283) SHA-256 55669c19a05eeeea01b4b636be0c453ceab612e8fd6b92bccf158eb30bcda7d5, expires 25 December. New archive not visually reviewed by this author. |
| Models / animation | unknown / n/a / — | #782 positional handoff and #783 hover settling merged. #786 candidate 1a712ee40b8606dee93b76bd4f5f7590d5af6bdc adds ticks 82–86 around the transition and a full real-interaction regression: 1,248 assertions in isolated JS on pinned main modules, all 24 orders and 96 handoffs plus reloads. 44 awakening samples checked; protocol v5 plans 137 frames per build; not rendered yet. |
| Combat feel | unknown / n/a / — | Prior combat timing fixes deployed; no matched independent play evaluation. |
| Enemy / companion AI | unknown / n/a / — | All four companions retained through each handoff in targeted regression. No independent movement review. |
| Audio | unknown / n/a / — | No new listening comparison. |
| Exploration / level design | unknown / n/a / — | #785 aimed rune recovery in Bronze Hall merged; no matched full route review. |
| UI / immersion | unknown / n/a / — | Native QA for #785 passed; physical touch still outstanding. |
| Performance / stability | unknown / n/a / — | #784 merged, candidate 960b917c exact QA 50288378737 successful. PR and BACKLOG.md report 2,200 paired Chromium frames pixel-identical and improved moving medians on nine floors; floor II 29.0→26.8 ms, III 21.5→20.3 ms at 844×390, but floor III moving p95 worsened 32.6→44.4 ms. These are reported draw measurements, not independently repeated by this author or full frame latency; investigate before performance acceptance. |

Coverage 0/8; HOLD. #754 refreshed by two-parent non-forced update to a61fa1f388cb23fe276e45ce1d96aea7f651f82a, integrated main 41415b031d7d69f92ba0f9320d788ab72c57c2a4; exact visual capture succeeded and npm test step passed, Chrome still pending. #786 exact QA 50293738666 pending. Do not merge stale heads. Next: finish native QA, compare actual handoff and mixed combat frames, measure long-frame regression and obtain independent review. Watchdog reported active work, no recovery needed; no additional Codex agents/critics available. Local Git DNS failed; use isolated branches, no force. No new commercial reference footage or physical-device testing.


### Evidence checkpoint: a7190c19 (18 December 2026)
Protocol v1.0; fixed baseline unchanged. [Production a7190c19](https://github.com/njabruzzo/legendofmacar/commit/a7190c19a00c2b730ff24a1ec4cfbd95a616740f), [Pages 50310296139](https://github.com/njabruzzo/legendofmacar/actions/runs/50310296139), build/deploy/report jobs successful. #793 shrine, #794 rune bowl and #795 Xorn West cask interaction corrections integrated.

| Dimension | Score / confidence / delta | Evidence / gap |
| --- | --- | --- |
| Visuals / lighting | unknown / n/a / — | Anonymous native v6 comparison [50312390150](https://github.com/njabruzzo/legendofmacar/actions/runs/50312390150) on exact #792 head 94ccff8828c24363620ce18f6ee82efc6d86befb. Downloaded review-only [artifact 17234415336](https://github.com/njabruzzo/legendofmacar/actions/runs/50312390150/artifacts/17234415336) (expires 25 Dec); verified archive SHA-256 b815e015e176daf03eacb26aa02d634d52ed77863713079b29100aa2a55ec398, 150 matching image names per anonymous build (300 total), 13 matched weapon-overlay scenes. Curator key not opened. Close awakening spirits in prior native v5 stills can be excessively faint; #796 corrected candidate bb6a7cfd6cdc8f89941e730998e2d3495dbf0aa3 narrows exploration-only opacity recovery while preserving combat fade, 1,089 extracted-render checks passed; native QA pending. |
| Models / animation | unknown / n/a / — | Inspected all 26 weapon-overlay images in v6: both fists visibly grip the same shaft in arrival/walk, orc windup/contact/guard and mixed hall frames, no handheld torch apparent. Weapon material still looks flatter than the dungeon; no motion playback or mobile acceptance. #791 refreshed to 448120fc26d41bc910f19caa2db69c8b6a7e0be0; native full npm test step passed, Chrome pending. |
| Combat feel | unknown / n/a / — | Mixed hall stills show considerable overlap among foes, weapon and spirits. Need player-led attacks, misses, recovery in motion. Official reference located: [Fatshark Vermintide 2 gameplay trailer, 28 Feb 2018](https://www.youtube.com/watch?v=GfYBSWAOcZs); no matched playback or fresh comparison completed. |
| Enemy / companion AI | unknown / n/a / — | Weapon overlays show four fallen bodies at arrival and spirits in combat; stills cannot establish turns or motion. Need actual multi-angle follow and combat review. |
| Audio | unknown / n/a / — | No new listening comparison. |
| Exploration / level design | unknown / n/a / — | #795 deployed: cask search takes precedence over a rear trap when aimed; #794 bowl and #793 shrine corrections merged. No independent full route review by this author. |
| UI / immersion | unknown / n/a / — | 26 desktop native weapon compositions inspected; both grips and no hand torch visible, but DOM HUD, CSS filters, actual browser and physical touch are excluded. |
| Performance / stability | unknown / n/a / — | Exact production deployment successful. Floor III p95 regression remains unresolved; no new physical hardware results. |

Coverage 0/8; HOLD. Reviewer is the implementing assistant, anonymous A/B inspection only; no independent critic, no commercial benchmark scores. #792 visual workflow success and npm test step passed, Chrome pending at checkpoint. #796 initial revision overwrote the existing GhostVisibility.test.js; caught on diff review, restored all original cases and reduced fade steepness to retain its smoothness bound before any merge. #796 exact native QA 50312908294 in progress. #787, #791 and #792 integrated fresh a7190c19 with unchanged upstream candidate files; no force. Next: capture actual ghost candidate at close distances and compare player swing/guard/miss in motion, verify fresh base and all QA. Original development branch remains diverged (2 ahead/1,311 behind at checkpoint), so isolated branches preserve its unique edits. Watchdog reported active work; no recovery necessary. Local git DNS failure; no direct Codex worker dispatch or independent critic available.


### Evidence checkpoint: ee090173 (18 December 2026, 15:17 UTC)
Rubric v1.0 unchanged. [Production ee090173](https://github.com/njabruzzo/legendofmacar/commit/ee0901738e001708c11f9b00a392ebfad6fb352f) deployed successfully ([Pages 50324047481](https://github.com/njabruzzo/legendofmacar/actions/runs/50324047481)); previous cb252593 deployment 50319936460 also succeeded. #800 improves Throne Room aim and escort defenses; #801 preserves numeric-string altar strike counts on restore.

| Dimension | Score / confidence / delta | Evidence or outstanding gap |
| --- | --- | --- |
| Visuals / lighting | unknown / n/a / — | #803 native exact intermediate candidate c7c0a76fe74bc6b08457027c6b5b32949d089ff0, [run 50323999046](https://github.com/njabruzzo/legendofmacar/actions/runs/50323999046), captured 300 images, 150 matching names per build. Downloaded [review artifact 17239465313](https://github.com/njabruzzo/legendofmacar/actions/runs/50323999046/artifacts/17239465313), verified archive SHA-256 dcaeca2f20431607804d0d5dd576591885c9ccb3825cbb204f113fa98685c962. The author inspected six matched weapon scenes, without opening curator key: A has stronger dwarven proportions, but both retain illustration-like surfaces and wrist/thumb transition needs motion review. Not independent. |
| Models / animation | unknown / n/a / — | #803 projected wrist heel aligned to each animated forearm, broadened bracers, distinct tapered pads. Actual-source isolated JS: 60,600 grip geometry assertions, 2,292 unchanged pose comparisons, 8 deterministic draw cases. Native stills above. Full motion and independent visual acceptance outstanding. |
| Combat feel | unknown / n/a / — | #803 intentionally leaves contact timing and all pose positions unchanged. Reference located: [Brawler Bardin, 2-handed hammer section at 10:06](https://www.youtube.com/watch?v=oxgup-hwBa0); not played, reviewed or scored. Full combat playthrough/feel outstanding. |
| Enemy / companion AI | unknown / n/a / — | Prior revival and heading regressions retained. #796 still pending exact fresh-main and visual review. |
| Audio | unknown / n/a / — | No matched listening capture. |
| Exploration / level design | unknown / n/a / — | #800 and #801 integrated and deployed; no independent full route review. |
| UI / immersion | unknown / n/a / — | #803 adds isolated deterministic 60-fps, 132-frame, desktop 560×315 and portrait 390×844 motion protocol, one common dungeon backdrop. Includes idle, guard, windup, release, contact and recovery; deliberately excludes HUD/physical device and actual player input. Protocol regression passed in isolated JS; no motion rendered successfully yet. |
| Performance / stability | unknown / n/a / — | No new performance measurements. Floor III p95 issue outstanding. Native stills completed for 6fb5a4a8 but motion encoding failed because ffmpeg was missing (run 50324382447, job 155235296185). #803 corrected workflow to provision ffmpeg and retain verified stills on encoding failure, exact head 679bff1ef7933ec981afe7e85bf29e0502f12ff5; native QA 50324724056 and capture 50324723883 pending. |

Coverage 0/8; HOLD. #803 integrated latest main without force and preserved its five scoped files, separate from #798 hammer-face texture. #362, #359 and #361 verified merged. #796, #791, #798 remain open, exact earlier native QA succeeded but stale base and visual gate outstanding; no bypass. Watchdog latest result indicated active concurrent work; no recovery. No direct dispatch or independent QA worker capability; this author performed rigging, review tooling and integration sequentially. Local git ls-remote failed DNS. Next: verify corrected native capture, inspect matched full motion, obtain independent criticism and physical-device measurements, refresh main and retest before merging. Do not certify commercial parity.


### Evidence checkpoint: b59deb04 (18 December 2026, 16:14 UTC)
Rubric v1.0, fixed commercial benchmarks unchanged. Exact [b59deb04](https://github.com/njabruzzo/legendofmacar/commit/b59deb040c191e9adadedd79de6139d8bd38aea9) production [50334369752](https://github.com/njabruzzo/legendofmacar/actions/runs/50334369752) succeeded; #816 hands rising brothers off on their final animation frame. Subsequent main 9058b03f deployment was superseded/cancelled, b720a7c9 deployment pending at inspection.

| Dimension | Score / confidence / delta | Evidence / gap |
| --- | --- | --- |
| Visuals / lighting | unknown / n/a / — | #803 native comparison succeeded twice: exact 679bff1ef7933ec981afe7e85bf29e0502f12ff5 [50324723883](https://github.com/njabruzzo/legendofmacar/actions/runs/50324723883), then rounded-contour candidate ed700461f584c274b8694100ac382683bc9eff19 [50334920796](https://github.com/njabruzzo/legendofmacar/actions/runs/50334920796), [review archive 17242654447](https://github.com/njabruzzo/legendofmacar/actions/runs/50334920796/artifacts/17242654447) verified SHA-256 593935f50330813954d07cefbdbc605ff2abaa2c4a7863f183d0f3d3517f25d6. Separate curator key not opened. Both remain illustrated relative to the environment. |
| Models / animation | unknown / n/a / — | Added bounded curved palm, thumb and finger contours in #803 with diagonal skin shading. Isolated actual-source regression rejects previous straight-edge rig; 38,796 finite curve coordinates checks (one check per curve), 732 draw-state/count checks across 366 poses; all 366 prior pose/grip comparisons unchanged. Native stills and four isolated motion clips confirmed, 132 frames each at 60 fps, desktop and portrait. Anonymous builder inspected sampled frames across idle, guard, windup, contact, recovery. A has fuller knuckles; no independent verdict or final anatomy acceptance. |
| Combat feel | unknown / n/a / — | Geometry and timing preserved; native clips isolate the weapon on static backdrop, not player-led combat. Reference: [Bardin two-handed hammer, 10:06](https://www.youtube.com/watch?v=oxgup-hwBa0); footage not played or scored here. |
| Enemy / companion AI | unknown / n/a / — | #816 deployed final-frame awakening handoff; #817 merged names the rising brother, deployment superseded at inspection. Multi-angle companion movement review outstanding. |
| Audio | unknown / n/a / — | No new matched listening capture. |
| Exploration / level design | unknown / n/a / — | No independent full-route acceptance. |
| UI / immersion | unknown / n/a / — | Four native 2.2s clips per capture (528 total video frames), actual decoded 560×316 desktop (padding) and 390×844 portrait, sampled at 12 timestamps per build and orientation in earlier capture. No HUD, physical device or live input review. |
| Performance / stability | unknown / n/a / — | Exact 679bff1 native QA 50324724056 succeeded; new curves require frame cost profiling. Floor III p95 concern still open. |

Coverage 0/8; HOLD. #803 integrated 9058b03f5cf7d274ad52de1eee7216cffd107450 in df930aa1a4f02afa52ea7984e73d4b5d19509d44, six scoped files verified, non-forced; [QA 50335391910](https://github.com/njabruzzo/legendofmacar/actions/runs/50335391910) and [capture 50335391868](https://github.com/njabruzzo/legendofmacar/actions/runs/50335391868) running; main advanced again. Preserve separate hammer face #798. Original requested dev branch diverged 2 ahead/1,356 behind at run entry; preserve its unique changes. Watchdog showed active work/no recovery. No direct Codex dispatch or independent QA/critic available; this author implemented rigging, integration, visual inspection and evidence sequentially. Local Git DNS failed. Next: refresh exact main, verify native motion with curved contours, obtain independent review and benchmark frame cost. #791 and #796 both touch View.js and need serial reconciliation, not concurrent overwrite.


### Evidence checkpoint: 8bdecb7e (18 December 2026, 18:22 UTC)
Protocol v1.0, fixed reference set and baseline unchanged. Exact main [8bdecb7e](https://github.com/njabruzzo/legendofmacar/commit/8bdecb7e8692aa6572998319ee39d8a488097bf3) (merge #855, finish dodge before actor collision returns) deployed by [Pages 50359469268](https://github.com/njabruzzo/legendofmacar/actions/runs/50359469268) successfully. Previous main c675dacc deployment 50359023692 succeeded. Candidate #803 prior head 2a4bef84182c9ac01f4170a9f8e6aff2d78d37e1: [native QA 50349322425](https://github.com/njabruzzo/legendofmacar/actions/runs/50349322425) npm test and Chrome smoke both passed; [native capture 50349322436](https://github.com/njabruzzo/legendofmacar/actions/runs/50349322436) all steps passed. Artifact metadata pins [anonymous review archive 17250411550](https://github.com/njabruzzo/legendofmacar/actions/runs/50349322436/artifacts/17250411550) to that exact candidate, SHA-256 e906aed4288489ae51ffc43e2f7a0f54d711434604577500cee9995f74f0b00c, expires 25 December; archive not downloaded or visually scored this run.

| Dimension | Score / confidence / delta | Evidence / gap |
| --- | --- | --- |
| Visuals / lighting | unknown / n/a / — | Earlier matched bracer stills re-inspected; arm overlay remains illustrated relative to dungeon. New elbow shading candidate not rendered yet. |
| Models / animation | unknown / n/a / — | #803 d0f396accfd3ff1516ddf9d6c6875be853c3560a aligns sleeve cross-sections perpendicular to projected shoulder/elbow, tangent cap and continuous shading. 3,232 new geometric cases; existing grip, bracer, skin and material tests retained; 245,988 checks in isolated actual-source JS across five test files. Baseline rejected. New stills/motion and independent acceptance outstanding. |
| Combat feel | unknown / n/a / — | #855 merged and deployed; no independent playthrough. New sleeve does not change maul pose/contact timing. Additional private reference located: [Morris Belfrage animation reel](https://vimeo.com/733048315), scene 8 two-handed hammer; not watched or scored. |
| Enemy / companion AI | unknown / n/a / — | Active awakening work left to its owners; multi-angle movement review outstanding. |
| Audio | unknown / n/a / — | No matched listening capture. |
| Exploration / level design | unknown / n/a / — | No independent campaign playthrough. |
| UI / immersion | unknown / n/a / — | Prior native isolated motion capture succeeded, not a live game or touch input test. New sleeve candidate must pass desktop and portrait motion review. |
| Performance / stability | unknown / n/a / — | Prior native isolated draw-cost capture completed; no numeric samples retrieved yet. No live FPS claim. Floor III p95 concern remains. |

Coverage 0/8; HOLD. #803 fresh integrated head 43a3bada024630f60f64f77199844b148b5f97e1 based on main 8bdecb7e8692aa6572998319ee39d8a488097bf3, exact diff eight owned files; sole overlap MaulMaterial.test.js byte-identical. [QA 50359637024](https://github.com/njabruzzo/legendofmacar/actions/runs/50359637024) and [capture 50359637253](https://github.com/njabruzzo/legendofmacar/actions/runs/50359637253) in progress at inspection. Local git ls-remote failed DNS; repository non-forced branch update succeeded. No separate Codex worker/independent reviewer available. Active combat and awakening branches not touched. Original requested branch preserved. Watchdog history checked. Next: retrieve actual frame-cost numbers, inspect matched idle/guard/swing clips, obtain independent review, then fresh-main exact QA and deployment. Do not accept a merely passing geometry test as artistic quality.


### Evidence checkpoint: 4483702f (18 December 2026, 19:16 UTC)
Rubric v1.0 unchanged; no independent commercial benchmark scores. [Main 4483702f](https://github.com/njabruzzo/legendofmacar/commit/4483702feaa1d88de456cc7d9f25bfc038185e49) deployed successfully ([Pages 50369228467](https://github.com/njabruzzo/legendofmacar/actions/runs/50369228467)). #803 exact candidate 43a3bada024630f60f64f77199844b148b5f97e1 passed [native QA 50359637024](https://github.com/njabruzzo/legendofmacar/actions/runs/50359637024), including npm test and protected-asset Chrome rendering, and [native visual capture 50359637253](https://github.com/njabruzzo/legendofmacar/actions/runs/50359637253). Matched review archive 17255426125 metadata pins exact head; images not yet downloaded this run.

**Measured cost regression — isolated native weapon pose + canvas draw, 1280×960, 528 measured frames per build, four alternating warmed rounds.** Curator evidence artifact [17253564761](https://github.com/njabruzzo/legendofmacar/actions/runs/50359637253/artifacts/17253564761) downloaded and SHA-256 verified (243a536186e38d04799c88319f9812f1b3c3367b3785150065d64ee3d23ad0cd). Baseline 8bdecb7e vs candidate 43a3bada:

| Metric | Baseline ms | Candidate ms | Delta |
| --- | ---: | ---: | ---: |
| Median | 4.6731 | 5.1447 | +10.09% |
| p95 | 5.1370 | 5.7263 | +11.47% |
| p99 | 5.7311 | 6.0164 | +4.98% |
| Max | 6.1132 | 6.1149 | +0.03% |

Every round median was higher on candidate (baseline 4.659–4.720 ms, candidate 5.105–5.222 ms). Not a live game FPS measurement; compositing and encoding excluded. Treat as performance regression requiring profiling and optimization before quality closure. Floor III p95 issue still open.

New #803 candidate [327aa0d](https://github.com/njabruzzo/legendofmacar/commit/327aa0d091a4c96f592d49c2680f05f14eba4835) adds four soft shaft contact shadows beneath fists; regression rejects previous source, passes 496 pose/draw scenarios in isolated JS, preserves existing grip, skin, sleeve, bracer, material checks and 484 identical weapon poses. No native timing or visual acceptance for this new candidate yet. Integrated main 4483702f with no overlap, exact comparison nine scoped files and zero behind. Separate reviewers and dispatch unavailable; local git DNS failure; no force. The earlier visual assessment was self-review, not independent; no new commercial footage watched. All eight dimensions remain unknown, coverage 0/8, HOLD. Next: actual matched contact/idle/guard/swing review, profile and reduce arm draw cost, fresh exact native QA, full motion and independent artistic acceptance. Preserve concurrent campaign/combat writers' work.


### Evidence checkpoint: ef34c546 (18 December 2026, 21:20 UTC)
Rubric v1.0 unchanged; all eight commercial-parity scores unknown, coverage 0/8, HOLD. [Main ef34c546](https://github.com/njabruzzo/legendofmacar/commit/ef34c5466ce59fadacc053afac22c034949eade5) merged #887, distinct gold Holy Anvil pickup art and baseline correction. Exact [Pages run 50387300744](https://github.com/njabruzzo/legendofmacar/actions/runs/50387300744) succeeded. #887 reports local software/SwiftShader captures and AnvilIdentity regression; no independent full-campaign visual acceptance.

- Visuals / lighting: recovery reviewer reported blind preference for #796 ghost flank contrast, with identical center-combat stills (prior head 2d6a908d). Prior exact QA [50385736780](https://github.com/njabruzzo/legendofmacar/actions/runs/50385736780) passed npm and Chrome. Integrated Anvil hunk into View.js without overwriting either change, exact new head c17115bdb86ee00e8bd03c1824926fa44805afc9, zero behind main, two scoped files. [QA 50389964539](https://github.com/njabruzzo/legendofmacar/actions/runs/50389964539) running at checkpoint. Staged stills, not live motion.
- Models / animation: #878 recovery reviewer preferred shorter grips in masked stills but identified an angular wrist wedge in guard. New stacked #891 at daf3e8ff54296d711d24e396e679379a747b00c2 softens heel corners (small radius); baseline failed updated regression, actual-source JS passed 42,456 skin and 60,600 grip checks with 726 unchanged poses/anchors. [Native QA 50390672251](https://github.com/njabruzzo/legendofmacar/actions/runs/50390672251), [capture 50390672205](https://github.com/njabruzzo/legendofmacar/actions/runs/50390672205) queued. No new actual visual verdict, cuff seam and incremental cost need review. Stack on #888 only; preserve original #878 comparison.
- Combat feel: new #890 at 72fcd6548c56e1e14959d4f62fcc1f1de80d9f2e anchors goblin, orc, duergar impact effects to authored tool-section points on actual meshes; baseline rejected, 156 actual-source JS checks passed including both LODs and four yaw angles. [Native QA 50390414841](https://github.com/njabruzzo/legendofmacar/actions/runs/50390414841) running. Actual in-game contact visuals and timing review remain required; no timing changed. #886 recovery melee/touch fixes integrated main with disjoint files at 97f2956c4fddbc138c8f26c3902755c810ae4451, [QA 50390009393](https://github.com/njabruzzo/legendofmacar/actions/runs/50390009393) running; previous 50385715813 succeeded, not a verdict on new head.
- Enemy / companion AI: #796 fixes contrast without changing AI, multi-angle facing remains unaccepted. Original #359/#361/#362 verified merged. 
- Audio: no new listening review or measurement.
- Exploration / level design: deployed anvil identity correction, no full independent route verdict.
- UI / immersion: #886 applies final touch rotation on pointer release, physical touch and live play outstanding.
- Performance / stability: recovery QA rejected #884; #878 vs #884 retained path 132/132 frame pairs differ by up to 105 pixels (max channel difference 8), cached medians 8.339 vs 8.305 ms, p95 15.135 vs 15.393 ms. No demonstrated steady-state gain, do not merge. #888 alternative reports 528 pixel-identical pairs, geometry-only median 1.31→0.43 µs, but cached draw 8.51→8.48 ms / uncached 8.04→8.15 ms; no FPS claim. Exact #888 QA 50386085478 and visual 50386085447 succeeded; still requires fresh integration and real browser performance. #891 adds eight curve calls in each dynamic draw; measure before acceptance. Floor III p95 issue remains.

Checked watchdog handoff and master page; #889 concurrent campaign lane not touched. Local git ls-remote failed DNS, repository tree/commit and expected-head nonforced writes succeeded. Zero specialists directly dispatched in this run; no independent reviewer directly assigned; recovery reviewer reports attributed, not this author's certification. New work isolated on #890 and #891. Next: finish exact native checks, recheck main, independently verify visual/cost of wrist stack and impacts, merge only passing fresh revisions; do not combine rejected #884. No full-release claim.
