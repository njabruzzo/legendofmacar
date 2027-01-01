# Current development state

#1565–1570 repaired boss recovery, synchronized pursuit labels, protected Retry from later-day saves and added a warning before replacing a retry with a fallen checkpoint. Track explains the 14 m limit. Physical touch remains unverified.

Controls and saves · #1558–1560 restored keyboard controls and protected volume levels after Escape. #1561 fixed pressing Strike while holding Block. #1562 and #1564 keep Track aligned with the displayed enemy during turns and strafes. #1563 restored ruby lift progression after a damaged guardian save. Physical touch and hybrid controls still need hardware checks.

Boss recovery · codex/boss-name-recovery covers damaged names and false victory flags on floors II–X. BlankBoss checks one reward and correct patrol identity. Thirty valid floor restores matched the previous implementation.

Chapel duel · codex/fgf-reactive-duel on #1552 at 528c90d0. Open first-person.html?duel=chapel for temporary solo practice. Sweep and overhead Slam share a commitment duration. Defend both in either order and press Strike during the opening. No campaign save writes in practice. Matched simulated reactions won 18/18, controls 0/144. Next verify body readability, keyboard and physical touch, stamina and difficulty with human players before release. See #1294 comment 8242431505.

Crystal directions · codex/crystal-last-steps

Sound a crystal in the cache room for the distance, bearing and next digging step. The map counts finished digs. A pursuit from another hall now explains why Use cannot dig. XornCache covers mining at Vein Cut, Xorn West through reload, and a single reward on Floor VII. Check that the clue and Leave are readable on a physical phone next.

Buried cache · codex/crystal-mound

After a crystal points to loose earth, open the map in the named room to see the direction before digging. The initial hint lasts for the session. Partial digs retain their saved progress. CrystalMound follows the West Rats clue through three digs and checks the reward leaves the room search available. Try the route on a physical phone next.

Noz · codex/noz-forge-return

In Noz’s shop on Floor II, open Field crafting and choose Back to Noz after checking a recipe or brewing. The bronze tooth receipt stays until the visit ends. NozForgeReturn checks stale offers, rapid repeats, trade costs and returning only while the trader is in reach. Try double taps and the return trip on a physical phone next.

Map · codex/map-exit-insets

Close stays visible while scrolling the survey, inside the phone’s safe area. Staged Chromium checks at all ten arrivals covered the room label, player marker and exit on 480×270 with 59 px side insets and a 34 px bottom inset. Verify on physical devices with a pinned room next.

Camp · codex/camp-exit-reach

Camp keeps the day, ration count and Close visible while scrolling on small screens and touch devices. In Chromium at 480×270 with side and bottom insets, Close and Rest both took taps at the bottom. Closing preserved the day and supplies. Verify long stories on a physical phone with enlarged text next.

Room search · codex/room-search-reach

Touch players can search beside Resume in the pause menu. Poison keeps Make camp first. Close stays in reach while scrolling. MenuSearchReach checks repeat, stale and disabled searches. Chromium touch emulation covered narrow portrait and short landscape. Check large text and safe areas on physical phones next.

Eye Tyrant · codex/distant-hammer-cask

DragonCaskAim checks the barrel at 4.66 m. Looking down at the barrel no longer claims the Holy Hammer beside Macar. Turn toward the relic to collect it.

Arrival halls · codex/arrival-halls

Floors II–X carry the local forge colors on paired lift banners with distinct hems. ArrivalBanners checks the north passage and deferred mesh. ArrivalPursuit follows the West Rats back to the Goblin Warrens lift. Open Lifts and stairs to see the first exit and distance to a visited route. At the lift, check the warning until pursuit ends. Compare silhouettes at phone size and check native WebGL frame times.

Supply map · codex/supply-distances

SupplyMap covers passage counts and local bearings after a pin clears. Walk to a marked room, turn toward the nearest barrel or tools and check the one shared search on a phone.

Dragon Lair · codex/distant-anvil-cask

DragonCaskAim checks the barrel at 4.28 m. Looking down at the barrel no longer claims the Holy Anvil beside Macar. Turn toward the relic to collect it.

Guide selection · codex/restore-solo-choice

GuideSelectionRecovery checks all four spirits and Walk alone through two saves. A padded zero previously summoned the company during a restored fight. Keep blank and malformed choices on the existing fallback path.

Pillar pursuit · codex/pillar-pair

After Macar sidesteps behind either western entrance pillar, the trailing orc now follows the edge toward its last sighting. PostPair failed all 12 cases before the fix and passed at 30, 60 and 144 Hz. Check both pursuers in motion on a phone.

MapDigGuard on codex/guarded-dig-map keeps progress and direction visible while West Rats is hostile. After the fight, check that Clear rubble or Unearth cache returns without spending a dig action. Pages 52209777451 deployed forge map recovery and independent aim tracking.

ExperienceRecovery on codex/preserve-text-xp tests 18,000 XP and level IV with outer whitespace. A primary or checkpoint with one missing companion health cap must still reach level V on the next point and award health once.

MapVaultBearing on codex/map-open-vault checks the entrance seal before opening, after reload and after claiming its chest. The map shows a local bearing only while the vault is open and unclaimed. Check enlarged text on a phone.

MapStairBearing on codex/stair-room-bearing adds distance and direction to the current room’s stair entry while keeping the seal requirement visible. Check both states on a narrow phone with enlarged text.

27 December · The map names a visited room with an unfinished dig and shows the next action and progress. It uses the existing dig stage and room pin. Searching tools does not clear the reminder. MapExcavation covers touch and desktop after reload.

HybridTracking on codex/independent-aim-drift keeps mouse and stylus or finger motion separate during target tracking. A deliberate sweep releases the target using only that device’s movement.

21 December · KinStrideWindow on codex/kin-recovery-stride compares whole and split recovery frames for all four brothers. Check the first stride toward a new combat station after a bash. SlamPivot deployed via Pages 50903499341.

21 December · SlamPivot on codex/finish-slam-turn checks both 60° return paths after a rear turn interrupted by a close Slam. Tests at 30, 60 and 144 Hz verify the first return stride and turning limit. Check the transition at a doorway.

21 December · StanceAim on codex/stance-maul-aim checks rats at 1.4 and 2 m on keyboard and touch. Crouch and stand now refresh the reticle on the first frame. Verify a tap-and-hold beside a rat on a phone.

21 December · FarSwipe on codex/distant-swipe checks first-frame reticle loss and recovery at 14.2, 15 and 16 m. Verify with a physical phone while closing to Rune range. Pages 50895726155 deployed CloseSwipe and the landscape Pordum prompt together.

21 December · CloseSwipe on codex/close-swipe-reticle clears and reacquires the melee indicator during a single touch drag at 1.8 and 2.5 m. Four mirrored tests failed before the fix and passed afterwards. Check a fast reversal on a physical phone. SwingHint deployed via Pages 50892942914.

21 December · RecoveryStride on codex/after-stagger-step checks orc sidesteps at 30, 60 and 144 Hz after reload. Movement now uses the time left after both recovery and stagger expire. This also covers switching from a sidestep to pursuit. Two matrix runs matched and all 480 encounters cleared. Versus the sidestep-only fix, floor VI mixed seed 441 lost 33 HP instead of 31, and two King clears took 0.02 s longer. PillarParry checks both sides of a post at three rates. When a post blocks the lateral step, try the opposite shoulder and retain the resolved direction. This change preserved the preceding matrix. Verify on a phone.

21 December · RetreatRange on codex/retreat-rune-range checks a retreating orc crossing 14 m twice, then giving way to a goblin beyond 16 m. Both free aim modes previously offered an unavailable Rune. Approaching pursuers now trigger a fresh visibility check at 16 and 14 metres. Verify the Track button during retreat on a phone. ClosePitch and TrackingCast deployed in 90ee5b3 through Pages 50885367881.

21 December · ClosePitch on codex/close-pitch-refresh checks correcting aim on a rat and reversing within 16 ms. Mouse and touch simulations both retained Aim down after entering maul reach before the fix. TrackingCast checks both sides of Rune alignment at 2.9 and 3 metres, including a reversal within 16 ms. Check the reticle on a physical phone while a second foe attacks.

21 December · DiagonalAim on codex/downhill-turn-hint checks a downhill swipe reversing from Turn left to Aim down while standing or sneaking. Both failed before the change. Check the same motion on a physical phone. Two-pursuer entrance simulations found no visible stalls or excessive turns in 108 cases at 30, 60 and 144 Hz.

21 December · CancelledToolbar verifies that sliding off a toolbar command with a steering thumb held discards the follow-up click. The same pointer can immediately start a fresh Dodge or panel tap.

21 December · WarningSource checks a saved orc swing with unexpected owner data. The first HUD uses the attacker for melee and cast warnings. Only airborne bolts use a separate owner. PlayHarness verified resume and safe slot preservation.

21 December · RearThreat and SpellWindow check a rear sweep and a bolt while aiming five metres ahead. A bolt interrupts ranged advice when a dodge would last through impact. The cue updates on the next frame and clears when the threat ends.

21 December · FlankStrike checks both sides of the maul sweep on touch and keyboard, including low stamina, incoming attacks and recovery. Check a moving enemy crossing the reticle on a physical phone.

21 December · DelayedDodge checks that a late click after two touch releases cannot spend a second 22 stamina when Dodge becomes ready. A fresh tap with a reused pointer ID still works.

21 December · AimVisibility checks target selection with cover and tracking. A seeded 3,000-query comparison in twelve-orc layouts kept every target and cut cover checks from 11,971 to 6,029. Frame time remains unmeasured. Pages 50857656806 deployed ruby lift and stylus fixes at 333504e.

21 December · PenLookTap checks both stylus release orders after pointer lock fails. Verify on hardware that lifting the barrel before the tip cannot swing the maul or interrupt touch Block. ChestGlide merged at 88a7966 after Chrome and Node run 50853392224 passed.

21 December · ChestGlide checks glancing movement and direct stops against the Floor I chest at 30, 60 and 144 Hz. Repeat by walking diagonally along the chest, then facing it to interact.

21 December · SavedWindup checks extreme saved enemy headings. A restored slam now tests the same direction the model faces. Check the first turn and warning after reloading a fight.

21 December · GuardCostHint checks both flanks while blocking at 5 and 80 stamina. Verify the warning changes from Step clear or Dodge to the block cost when turning to face a sweep on touch.

21 December · GuideMenu checks delayed guide and rally presses after Menu closes. On device, cancel with a second finger and verify that the guide diamond and marching order stay unchanged.

21 December · TrackingCast covers left and right corrections at 2.9 and 3 m with both control layouts. On a phone, drag across the edge and check that the turn hint changes to Tap Rune before casting.

21 December · ScoreVoiceCleanup checks that later harp notes keep their timing if the first awakening note fails. Verify the three-note answer and four-note reunion on device.

21 December · ExperienceRecovery checks legacy text levels with one damaged companion health limit. Three intact brothers must agree before recovery raises stale XP to the earned threshold. Primary saves and checkpoints cover all four positions.

21 December · In the entrance, aim directly at the tall candle to read the flames with Fendur beside you. Turn toward him to awaken him. CandleAim covers both positions and the combat restrictions.

21 December · Floor I guide knocks now fall back to mono when stereo fails during wind startup, wind movement or the call itself. WindFallback and MinerSignalFallback cover the mixer and three-tap cadence. Check physical playback with a sleeping brother nearby.

21 December · During the opening on short touch screens the story takes the objective row until it fades. Ordinary portrait combat keeps the party clear of the stick on 320×450 and 480×480. Wide desktops move a single awakening prompt above the maul. Check the contact pose, then large fonts on a phone. Boss captions still need a separate pass.

21 December · On short portrait screens, the exploration stick now leaves room for Use and the six action buttons. Check the resting centre on a physical phone with a bottom inset. Very large fonts and combat warnings still need work.

21 December · A prepared final altar can recover missing relic records without losing strikes. RitualRecovery checks primary and checkpoint saves. Verify the final three blows on a phone.

21 December · Portrait touch combat puts the three focus diamonds below Macar’s portrait and stamina below his health. Check three-digit health with larger text and a full party on a phone. Long attack warnings can still cover the party at large font sizes.

21 December · Portrait action labels now account for browser minimum fonts. At 280–320 px, browsers with CSS typed division can condense enlarged words. CSS anchor positioning keeps the held knob above the taller row. Check enlarged text and sneak on a physical phone.

21 December · A failed synthesized note no longer pulls the next beat forward. Verify rhythm after interruptions on a phone.

21 December · Companion attacks resolve in order before later poison, maul strikes and enemy swings, even when fighters target different foes at low frame rates. Bolts arriving exactly with a companion attack keep enemy priority across frame boundaries. Froren’s toy no longer repeats its warning on a restored save missing the room marker. If both soundtrack paths fail to start, synthesized music retries on the audio clock with delays from one to thirty seconds. Verify phone audio recovery after an interruption.

21 December · If fallback music fails during setup, the game disconnects the unfinished audio nodes while keeping the shared mixer available for another attempt. Check recovery after a phone audio interruption.

21 December · Starting a portrait drag near the bottom keeps the held movement ring and knob above the action buttons. Movement still uses the original touch point. Check downward drags and sneak beside Strike on a phone.

21 December · If a note of a brother’s knock or answering harp fails during setup, that note is stopped and disconnected. Earlier notes keep their shared stereo position until they finish. Check the next call after an audio interruption on a phone.

21 December · If a synthesized note fails to start or stop on schedule, the game attempts to stop and disconnect that note while preserving the shared mix. Check recovery after an audio interruption on a phone.

21 December · On portrait touchscreens the held movement stick now shows the maul through two rings. The display stays clear of the left edge without changing drag distance. Boss and landscape controls keep their filled centers. Check backpedaling and sneaking with a physical thumb.

21 December · Interrupted audio cleanup now continues for the brothers’ signals, footsteps, combat effects and chimes when an individual disconnect fails. Check repeated strikes and the answering harp after switching audio devices on a phone.

21 December · The movement stick now follows changes in drag distance between frames. If a touch ends without its usual release event, a contact-free pointer exit or loss of capture stops the stick while the other thumb can still look. Check short sneak drags and interrupted sprints on a phone.

21 December · If the orchestra starts only partway, the game stops the tracks it opened before switching to synthesized music. Chromium tests covered failed audio connections and cleanup. Check on a physical audio device after an interruption.

21 December · When the next object is still out of reach, its approach hint now clears a previous refusal. Test by turning from a searched barrel toward Fendur at the entrance or between the fires, barrels and chest in the Floor V treasury.

21 December · A warning about a guard, searched supplies or a spent or full rune fire clears when you turn to a usable object or face a different restriction. Tested with Fendur landing the last hit after a restored room clear, including a single chest reward. Physical touch verification remains open.

21 December · First-person movement advice clears when Use appears or a guard, searched supply or rune limit explains why Use is unavailable. Desktop and phone simulation covered the chest approach. Check on a physical phone next.

21 December · Aim at an unopened treasure chest from up to six metres away to see whether to move closer or clear the hall. Secret vaults and buried caches keep their own clues. Check the approach on a phone.

21 December · Aim at an unspent brazier within four metres while missing a rune for a move-closer hint. Draw still requires normal reach and both fires share one charge. Check the handoff on a phone.

21 December · A pinned route can turn along the open aisle when a candelabrum blocks the diagonal from a starting room corner. Check the northwest turn on III at walking speed on a phone.

21 December · From behind the northeast barrels on II, a pinned route can use the outside aisle if the pier blocks the way back to the lift room centre. Check the turn on a phone while sprinting.

21 December · If you circle a pillar in the Floor X throne room, the compass can recover a blocked path to the altar or the return lift without reopening the map. Try backing up or strafing along the east pier and clearing a pin near the broken column to the west. The distance estimate may rise when a longer route becomes necessary.

21 December · The compass now guides you around the northern throne room pillars when the route to the lift is blocked. Check the return to the lift from the northeast corner of the throne room after defeating the King without both holy relics.

21 December · Face the altar on Floor X from up to six metres away to see whether the hall is guarded, which relics are missing or when to move closer. Preparation and strikes still require normal reach.

21 December · Aim at the Holy Hammer on VIII or Holy Anvil on IX from up to six metres away to see whether defenders remain or the relic is safe to approach. Check narrow phone readability in the boss halls.

21 December · Aiming at a guarded altar or an unclaimed electrum tooth on I–VII gives guidance within six metres. The Chapel hint follows either Bone Crown choice. Check readability on a physical phone.

21 December · Face the golden eggs in Ogre Cave from up to six metres away for a guarded or move-closer hint. Taking them still requires normal reach. Check the transition on a physical phone.

20 December · Reopening a combat save with lethal poison and a ready drink now pauses in Pack before the first dose. Press 4 or choose a drink. Closing spends nothing. Automatic loads outside combat still resume normally. Check heading focus after graphics recovery on a phone.

20 December · From the centre of North Web or Vein Cut, aim at the captive pixie or ore seam to see how to interact. Walk into reach to cut or mine. The hint leaves combat and encounter choices visible and disappears after use. Check both wall details on a phone.

20 December · Press 4 in the pack to drink a ready potion before poison resumes. DrinkRecovery covers Shift+4 while sprinting and keeps the pack paused at full health, during recovery or with only ale left. Check a physical keyboard after restoring a Matron fight.

20 December · Macar’s health bar marks HP at risk from poison even during a guard break or field warning. A lethal combat checkpoint or retry opens the pack if a drink is ready. LingeringPoison checks declining a drink and surviving on retry. Check the hatch during the Matron fight on a phone.

20 December · NozForge checks a direct route from Noz to Field crafting with K or a tap. The ore offer checks missing materials and warns of a weaker hammer. Check the balance and Close button while scrolling on phones.

20 December · PackCamp covers Make camp beside rations, returning without resting, and a confirmed dawn with or without food. Try T from the pack and I or P to return. Check short screens with the poison and dragon warnings visible.

20 December · CrystalAim and CandleAim check deliberate aim at Floor I clues with a seal or brother behind Macar. AltarPrompt checks the missing relics and lift directions on X. Verify on a phone that turning back still selects the seal or brother.

20 December · TradeStock covers the one piece of starmetal needed for the Star-Peen Hammer. Noz stops selling ore when the party has enough or owns the hammer. Found ore and saved stacks stay intact. Check the trader and forge with a display cutout on either side.

20 December · PackCraft checks that Field crafting reports the latest recipe result inside the dialog and clears it on reopening. Check repeated brewing on a small phone after finding the Floor X secret-wall clue.

20 December · Six forge rooms now offer Search tools from Field crafting. FieldForgeUse covers Floor IX. It shares the room search reward and updates recipes immediately. Repeat on a phone at the Field Forge and check the Floor X draught clue.

20 December · StoneHallPassage checks the Stone Lord slam across reload, a single reward, Tooth VII and travel to VIII at 30, 60 and 120 Hz. This uses fixed rolls and scripted movement. Repeat on a WebGL phone with the full party.

19 December · LateBashWindow covers the stagger cutoff with and without reload. BoneSealAim and OgreBones cover inspecting bones on floors II, IV and VII. ToolBundle checks the pickaxe before and after search. Confirm visibility and depth on a WebGL phone.

19 December · KinContactOrder checks companion strikes, healing and stagger at six rates. FieldForgeAim and FieldForgeUse verify deliberate tool searches, saved loot and fast turns on Floor IX. Repeat the turn between crafting and searching on a phone.

18 December · GroupWindup checks the 120 ms warning and 320 ms impact gaps for grouped melee at nine exact frame rates and both update orders at 14 rates. PortraitDrag checks the last turn on pointer release while preserving cancellation and capture loss. Verify the miniature on a physical touch device and compare crowded attacks at variable refresh rates.

PoisonPreview reproduces fatal poison on the first frame after explicit checkpoint loads from the menu and defeat screen. Both now offer camp before time resumes outside combat. Rest costs one ration in the fixture and leaves the manual checkpoint intact. Automatic boot behavior is unchanged.

## Book I · 18 December 2026

- QuestCompass checks that a pulled lever and an empty guardian group restore the ruby lift when a save loses the guard flag. A living group prevents this repair.

- BoltAudio checks the maul impact pan for left, center and right contacts after a target moves during windup. Compare hits and misses on headphones in the entrance hall. The automated check measures Web Audio parameters only.

- CameraSettle checks the walk response at 100 ms and both maul grip positions at seven rates. The 30 Hz start now matches the 60 Hz reference. Compare starting and stopping on a phone with motion enabled and reduced.

- Skeleton swords now catch light along opposing steel bevels. SkeletonBladeContact checks the bevels and contact point through the swing. Blind Canvas and software WebGL review favored the steel against torchlight. Next check blade visibility in the Chapel of Teeth on a physical phone, especially edge-on.

- CreatureBackstep checks reverse stride phase and generated vertices for four creature types after combat contact. Preserve heading, total distance and reduced motion. Inspect diagonal resets beside walls in motion on device.

- RuneCountdown checks keyboard and touch guidance while recovering from a cast. The Rune and Drink controls share countdown formatting. Verify that both timers remain legible on a narrow phone.

- AutosaveStatus exercises primary and backup quota failures and recovery. The room label shows failed or paused saves during exploration. A menu badge and accessible name carry the warning into combat when the room label is hidden. Verify narrow phone readability on hardware.

Keep classic, other projects, protected paintings and existing saves intact. Read [next steps](NEXT_SESSION.md), [open work](BACKLOG.md) and [defect evidence](BUGS.md) before choosing an increment. Check the current main commit and its Pages run before reporting a release.

- MaulContactStride reproduced a retreat losing a valid hit at 30 and 60 Hz. Resolve contact before the remaining stride or turn. All five focused checks passed, including the 120 Hz comparison and misses before impact. The same boundary affected enemy sweeps. Six cases failed at 30 and 60 Hz on late approach, retreat and turning during a parry. SweepContact covers all three at 30, 60 and 120 Hz. MeleeCues now checks exact recovery time after moving through impact. Combined staging passed 1,153 checks with an unchanged encounter matrix. Check slow devices while backing through a doorway.
- Held sprint after exhaustion now recovers to the first stamina mark before restarting. The first recovered sprint lasted 16, 32 and 63 frames at 30, 60 and 120 Hz in a cleared hall with base vigor. SprintRestart also covers maximum vigor.
- Chrome run 50247786823 reached the talent button at 320 × 568 with five portraits. The party cleared the link by 8 CSS pixels and the movement stick by 27.2. Physical touch remains unverified.
- RuneAim counts one aim scan per offensive spell and none for healing or shielding in a four-orc encounter. Previously these casts scanned three or four times. The encounter matrix matched the local baseline. Frame timing remains unmeasured.
- Queued Block previously raised both grips during the last frame of a swing, stun or dodge. QueuedGuardPose checks the same grip positions at 30, 60 and 120 Hz after recovery, including reduced motion. Check the transition under real touch input.
- From the south, walking toward tools stalled against a brazier on II, VIII and IX. Ordinary movement now follows the rim when both axes block a glancing step. GlancingWalk failed before and passed after at 30, 50, 60 and 120 Hz. Combined local staging with the candle route and barrel feedback passed 1,100 tests with identical encounter matrix output. Check stick feel on a physical phone.
- Clue panels give heading and exit count (#708, Pages 50242592562). Pose and doorway checks are recorded in #709 (Pages 50242730477).
- Holding Strike and pressing right click queues Block (#702, Pages 50240343711). After a guard break, sprint now costs stamina only for the recovered fraction of a stride (#704, Pages 50240911443). Five rates from 30 to 144 Hz and a dodge overlap are covered.
- Saved windups face their locked aim immediately (#707). Local comparisons matched all 32 restored orc meshes against healthy saves, with reversed headings as negative controls. Physical display and controller checks remain open.
- Successful camps clear pending attacks and movement (#696, Pages 50237935594). Dodge help covers the stationary backstep (#697, Pages 50238395236).
- Dismissed choices cannot assign the ring, switch formation or spend supplies and talents (#698–700). Combined staging passed 1,074 checks with unchanged encounter results. Browser fixtures simulate a delayed activation after cancel, then exercise a valid selection. Check physical touch and assistive input separately.
- Two-handed casting passed both Chrome motion settings (#690, Pages 50235155125). King ward guidance now considers range, stamina and a committed maul blow (#691, Pages 50236000291).
- Reload preserves the rune brace, stamina delay and active dodge (#692–694). SavedGuardBreak covers immediate, partial and expired stuns. CombinedRecovery checks two consecutive page hides against uninterrupted play across 36 timing and input combinations. The Chrome fixture reconstructs a serialized expedition during a dodge. Physical device suspension remains open.
- Camp lists returning brothers and capped dawn HP (#686, Pages 50233795884). Portraits account for empty runes and recovery after battle (#687, bd084c5). Chrome CI 50233526981 checked revival and cue removal on laptop and emulated phone. Physical touch remains open.
- Poison persists during guard and companion chatter (#688, baca60f). The stamina meter rounds down and marks Strike and Dodge costs (#689, 74c5e3c). CI 50234038454 checked both thresholds on laptop and emulated phone.
- Entrance interactions awaken four fallen brothers. Reloads retain the roster and selected guide. Chrome run 50217745324 confirmed guide markers on laptop and emulated phone.
- The two-handed maul blends between excavation, guard and strike. Chrome 50221029284 sampled both grips and the head through a dig interruption with full and reduced motion. Queued scoops now wait for swing recovery.
- Restored combat tolerates damaged round and initiative fields. Chrome 50223304872 exercised maul and rune contacts and the Bone Crown assist on both viewports. Recheck recovery after changes to encounter state.
- Pack crafting and saved costs passed Chrome 50224141601. Keyboard brewing kept focus until supplies ran out in 50224481390. Recheck Tab, Enter and ingredient counts after modal changes.
- Physical touch, sustained hardware pacing, speaker and headphone listening, full blind comparisons and long-session compatibility remain open. Browser automation and software rendering times do not establish production quality.

## Recent verification

[Pages 50229892453](https://github.com/njabruzzo/legendofmacar/actions/runs/50229892453) deployed `f278219` through #673. The Pack shows healing and drink recovery. Chrome 50228237667 checked both in landscape at 844 × 390. Rest previews dawn HP and warns about renewed dragon breath. Shield wall leaves poison visible.

REL-01 now covers canceled reset and checkpoint actions, malformed ending and recruitment flags, boss and ruby guardian roles, melee wards and creature pounce rendering. SavedGuardianRole exercises all ten floors. SavedWard and Creatures reproduced separate TypeErrors before recovery.

[Pages 50232144035](https://github.com/njabruzzo/legendofmacar/actions/runs/50232144035) deployed `4c94b59` through #681. This includes royal ward feedback, Stone prayer totals, dodge movement and recovery, audio retry, tracking and graphics retry. Chrome 50231008769 verified the camp warning fit after 112 px overflow. Chrome 50231543377 exercised simulated graphics retry on laptop and emulated phone. Physical device failures and live file comparison remain open.

#682 limits opening pivots to ordinary patrols. All 480 arena records matched. One of six campaign runs took 612 instead of 613 paces. Subsequent staging passed 1,029 checks including dismissed choices, lift confirmations and negative spirit health. NegativeSpiritHealth reproduced missing portrait controls before clamping damaged HP to zero. Verify pending CI and Pages separately.

## History

[Full development record through cc4da5f](docs/PROGRESS-through-cc4da5f.md) preserves the release history, measurements, earlier limits and test evidence. Check later entries before treating an older open item as current.

- REL-01 · SavedPoison reproduced a second fight during poison overwriting the peaceful fallback with a combat checkpoint. Reuse needsRetry at the safe write boundary. The primary keeps its checkpoint. Combined local suite passed 1,196 tests with unchanged encounter matrix. Verify recovery after an interrupted second fight on device.

- Patrol return · Offset starts at ±0.65 and ±1.3 left 25/24/24 foes away from patrol after 30 seconds at 30/60/120 Hz. With doorway approach and fixed return slots, no failures across 456 offset packs, 114 centered packs and 232 offset solo starts per rate. HallReturn covers four regression routes. Check retreat past the floor II shaman in play.

- Spell flight · A save 351 ms before contact lost a shaman bolt on reload at 30, 60 and 120 Hz. BoltResume verifies warning timing, single impact, malformed records and active defenses. Only shots tied to a living caster resume. Verify imminent unguarded contacts on a physical device before considering changes to reaction time.

- FIGHT-01 · InterceptionHud reproduced an unnamed six-point loss when only Pordum was hit. Damage notices now name a single wounded brother and label mixed damage as a party total, including simultaneous poison. FIGHT-02 spatial rules and probability are unchanged.

- FIGHT-01 · PoisonOrder reproduced a stationary 5 ms maul strike disappearing under a 12 ms lethal dose at 30 and 60 Hz. On dose frames, resolve earlier melee contacts even while stationary. Ties still favor poison. Checked both doses with and without movement at 30, 60, 120 and 240 Hz.

- CampTales · A text ID for Fendur replayed his story and delayed Talpor. Both numeric and text IDs now count as heard. Checked all 1,296 party and story combinations and reloaded between rests through Pordum’s final tale. Unknown entries remain intact.

- BoltWarning · A bolt on a clear 17.02 m line from the entrance hit at 144 and 240 Hz on its exact expiry. Windup, flight, impact and removal now agree at 24–480 Hz. The regression checks one millisecond before and after the boundary as well as ties.

- StaminaMeter · A second of recovery from two stamina could leave the meter at 21 and reject Dodge. Ten frame rates now agree on 22 and a zero balance after Dodge. Checked 144 cost boundaries including fractional balances 0.001 above and below each threshold.

- CreatureLookup · A malformed key on a saved body threw during animation lookup. Only registered string keys select animal models. Tested eight key forms across Hybrid, Prototype and Painted with the saved records unchanged. The browser smoke now checks a mixed pair after JSON restoration on laptop and emulated phone. Verify an actual slot reload on hardware.

- RuntimeDraw · A thrown draw, adaptive scaling or resize error now pauses play and offers Retry graphics. The expedition stays paused after a successful retry until explicit resume. Check hardware recovery during a fight and a phone rotation.

- RevivalHandoff · Each entrance spirit reaches dialogue on the first frame at or after 1.4 seconds. Checked all four at seven rates, including position and facing at the transition. Verify on a high-refresh phone with reduced motion enabled.

- MixerFailure · Mute and volume settings survive a rejected gain ramp. Direct application is best effort if the device also rejects level writes. Verify audible output and settings persistence after switching audio routes on hardware.

GalleryFallback checks the painted hero portrait and closing the sheet after failed initial rendering or rotation. Verify on hardware after a graphics context interruption.

ExperienceRecovery reproduced loss of 9,999 XP on loading a text counter. Both slots now retain 18,000 and grant the next level once at 18,001. Verify journal progress on a device after resuming.

ReadyFrame verifies Rune and Drink labels clear on the first usable frame after a cooldown. Check badge timing during combat on touch hardware.

EmberFlare verifies 16 pool-edge crossings on Floor VI. A bolt now uses the impact position for water protection. Check the quench cue when strafing out of the pool on hardware.

MaulMaterial found a missing quadratic path operation when integrating #803 df930aa with #798. All 80 material assertions pass with the updated recorder. Native canvas drew 132 nonempty frames at each of two widths.

18 December visual review · Two independent AI reviewers per comparison saw randomized static pairs. Both preferred the production grip over #803 at five desktop and portrait poses for thumb and fingertip separation. Both preferred the production spirit fade over #796 across four exploration distances for clearer floor and doorway visibility. The combat control matched pixel for pixel. Retain both production versions pending revised candidates and full motion review.

MaulCombat checks held strikes starting at the stamina threshold after weapon recovery. Test guard transitions and continuous Strike on hardware at low stamina.

- SprintRestart verifies distance and remaining stamina after exhaustion at seven frame rates and two Vigor ranks. Check simultaneous Block and sprint on hardware.

- DeflectionCooldown checks caster recovery when a poison dose follows a parried bolt in the same frame. Both event orders now match split ticks in local tests.

- Bronze tooth · Restoring a carried tooth repairs missing pickup history before a sale. TradeFlags verifies that the tooth stays sold across reload and that uncollected teeth remain available.

- Enemy melee · BoltAudio checks both listener turns during a windup. Missed and dodged swings share one directional cue per tick. Check its balance against hit sounds on headphones.

- Combat saves · SavedWard checks a restored goblin against its campaign damage and preserves custom dice and fixed damage. A missing roll previously limited even a maximum hit to one HP. Nonempty dice strings still use the existing bounded parser.

- Target selection · RuneAim checks all three offensive runes with a defeated enemy still in front of a living group. Lock and secondary targets now skip the pending defeat.

- Shaman spells · FallenBolt verifies an existing spell survives a save immediately before defeat cleanup. The warning retains its deadline, the spell lands once and a second reload awards no extra kill. Tested at 30, 60 and 120 Hz.

- Death screen · DeathCheckpointRead verifies the manual save preview shows location, health and combat status without writing either slot. Check portrait layout with a poison warning and both retry options.

- Directional sound · BoltAudio checks both listener turns, centered overlaps and muted effects for dragon breath, ember flare and gallery impacts. Listen on headphones for balance against the warning tones.

- Gallery lightning · GalleryCue checks the escape arrow after moving off center and turning on both input modes. Check warning width in portrait and exit near a wall on floor V.

- Keyboard and captured mouse turns · SwipePrompt checks the first frame of a target change in West Rats. Verify Arrow Left or a captured turn followed immediately by Use at the crystal.

- Reset confirmation · ResetConflict checks unread primary and backup warnings, cancellation and recovery. Check phone layout with storage unavailable.

- Concurrent expeditions · ResetConflict checks a newer save arriving before confirmation opens. Verify in two tabs that Cancel preserves the newer expedition and a current tab sees no extra warning.

- Guard recovery · GuardBreakHint verifies the first recovered frame on keyboard and touch. Check the transition while holding Block after a slam.

- Gallery · MaulReachHint checks keyboard and touch guidance against the levitating Matron four metres away. Check notice readability while escaping lightning.

- Empty runes · RuneRecovery checks recharge advice on combat sheets and in Spells during a maul swing. Check portrait layout with the Eye blocking magic.

- Eye targeting · GazeAim measured two maul scans per suppressed HUD refresh before reuse and one after. Check rapid turns on device. Frame time remains unmeasured.

- Pursuit · SavedPursuit checks rear reacquisition around an entrance pillar at 30, 60 and 144 Hz. Watch the feet as the orc turns and verify that a forward sighting resumes immediately.

- Obstructed search · SavedPursuit covers rear reacquisition when an entrance pillar stops the orc before its destination. Verify on device with Macar doubling back around cover.

- Search duration · SavedPursuit verifies that a saved alert behind an entrance pillar expires at five seconds at six rates from 30 to 240 Hz.

- South brazier · GoblinFlight checks the escort reaches attack range without crossing props or exceeding stride speed at 30, 60 and 144 Hz during the King’s flight.

- Guard cues · GuardCostHint checks that companion captions yield to parry and block-cost warnings for Slam and Sweep, then resume while still active. Check portrait layout during a crowded fight.

- Entrance · ApproachKin checks the first 16 ms stride into Fendur’s reach with W and the touch stick. Verify the prompt while walking between two bodies on a phone.

- Mixed controls · TouchToolbar checks both release orders for a diagonal dodge using W or Up with the touch stick. Check the same gesture with a tablet keyboard.

- Stick sprint · HeldStick checks distance and stamina when a held thumb crosses the sprint threshold in either direction late in a 100 ms frame. Repeated crossings while holding the stick retain their individual durations, including before the first movement frame. Check a quick walk, sprint and walk sequence on a phone.

- Combat saves · SavedKinWind checks pagehide before Orbo and Talpor land attacks, including ties, separate targets, legacy saves and damaged records. Verify the final pose before impact on device. Optional combat.kinWind stores only pending actions and is consumed on load.

- QuestHint checks the open stair and unthrown lever together. Verify wrapping on small landscape phones. ScoreRecovery checks interrupted music fades in recorded and synthesized playback. Recheck after an audio device change.

- PinDetour covers the floor VI stair and the floor X lift on the way to the rite. Walk around the back of the lift with both relics, follow the compass, then repeat after reloading. Check on touch that the bearing clears the lift without losing the altar objective.
