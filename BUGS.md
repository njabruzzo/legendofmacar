# Defects and investigations

## Blank cache progress · codex/blank-cache-progress

A whitespace-only excavation record was treated as zero and reopened the reward. CacheProgress keeps unreadable records closed while accepting explicit zero, legacy booleans and numeric text. Missing records still start untouched.

## Final strike storage failure

On codex/victory-save-retry, VictorySave covers blocked storage at the seventh strike, a successful retry and changes in another tab. The ending now shows the save result above the story. Restore write access and retry before leaving. An unreadable or changed primary stays protected. On a phone, verify returning from a background tab updates the status and keeps the six-strike checkpoint intact.

## Candle trail arrival

On codex/candle-arrival, CandleArrival follows a candle clue to Froren’s Workshop. With room for a rune, open the map after the pin clears. Check the nearest brazier and turn toward either bowl. Drawing once spends both fires. The bearing follows the latest candle read on each floor during this play session and does not change saved progress. Check portrait touch controls on a physical phone.

## Finding the bronze tooth buyer

On codex/bronze-buyer, NozRoute follows the sale from Hourglass Vault to Camp. The pack gives a price and a clue before discovery. After visiting Camp, check the first exit, replace an existing marker explicitly and follow the local bearing after arrival. The sale must pay once and remove the directions. On another floor, check the return advice and confirm the current marker stays intact.

## Hourglass Vault arrival

On codex/hourglass-arrival, BronzeMap follows the hourglass clue north from King Hall. The optional clue lasts for this session. When the marker clears, check the local direction to the bronze tooth. Searching the barrel must leave the bearing in place. Taking the tooth removes it, and selling it to Noz must leave the altar empty.

## Directions while pursued

On codex/pursuit-map-guidance, PursuitMap covers first exits in Supplies while combat hides the compass. Flee Rat Run south to Supply Niche and compare the chest warning with the guarded Sealed Treasury. Search stays unavailable until combat ends.

## Patrols returning around corners

On codex/west-cut-return, ReturnPassage follows the Rat Run patrol through Supply Niche to West Cut. Wait for pursuit to end, then walk back and search once without restarting combat. A second check keeps skeletons from reversing into the entrance floor’s paired barrels. A stranded West Cut rat recovered on reload.

On codex/burning-halls-return, BeetleReturn restores a Floor VI beetle behind the north barrels in Burning Halls. With Macar out of sight, the beetle should reach Beetle North through Strongroom within 45 seconds. A player waiting in Strongroom can still be spotted. Some simulated corner starts remain stalled on both builds. Check those with full patrols before changing movement further.

## Chest bearings after a room search

On codex/local-chest-bearing, ChestMap distinguishes ordinary chests from the room search. In Supply Niche, search the tools and check that the map still points to the chest until opened. In Sealed Treasury, clear the defenders before following the bearing.

## Looking above supplies

On codex/ceiling-cask, CeilingCask covers the Deep Seam barrel with Talpor behind Macar and the tools in The Cave-In. Above 45 degrees the proximity shortcut yields to direct aim. Level Use and room-wide F still work. Check touch release after tilting up in both cameras on a phone.

## Unsearched supplies during combat

On codex/combat-map-supplies, the map counts the current room during pursuit. SupplyMap tests the blocked row, remote pin and return of Search here once safe. Check the warning on a phone while marking a second room.

## Keyboard navigation on the survey map

On codex/map-focus-rotation, the Floor II browser check tabs through all three lists at 150% text, rotates each time, opens the lists and scrolls away. Rotation keeps keyboard focus in view until the reader scrolls. Check the same sequence with an external keyboard on a phone.

## Dragon breath history on older checkpoints

DragonCounterText on codex/dragon-identity-recovery covers the camp warning on VIII and the daily limit on IX. Check missing and blank identities and a dead dragon preceding the living one. Leave explicit unknown identities alone and allow a fresh breath after dawn.

## Saved room numbers with surrounding whitespace

RoomHistory reproduced a second search payout and HammerRestore lost the Holy Hammer quest entry despite equipped gear and recorded loot. On codex/room-number-whitespace, trim outer whitespace before validating decimal room IDs. Preserve unknown entries and reject blank IDs. Both regressions passed locally.

## Pick beside the open vault

DistantPickVault on codex/pick-before-vault checks floor I room 13 from (69.035, 16.2). A downward look at distant tools could spend the vault interaction behind Macar. Keep level proximity and direct vault aim available in both cameras.

## Forge charge recovery

RoomMapFallback on codex/forge-map-recovery covers a malformed spentBraziers map. Preserve the damaged bytes using the existing recovery archive and prefer an intact slot before repairing a lone autosave. Missing maps and indexed arrays remain supported.

## Dragon breath counters

DragonCounterText on codex/dragon-breath-counts checks daily use across two reloads on VIII and IX. Decimal text in the dragon record could hide the camp warning and allow another breath before dawn.

## Delayed dialog dismissal

LateMapClose on codex/late-map-close reproduces a second Close clearing a newly raised Block after map dismissal. Ignore Close when no panel is active or the original button has been detached. Check keyboard and touch guard across a map-to-pack transition.

## Search tools moved as the poison warning cleared

At 460×350 with enlarged text, changing the button width moved its left edge about 23px. The tool prompt now keeps the same size and clearance through poison expiry and sneaking. West Rats taps worked before the change too. The pick-target browser test compares bounds and checks the bottom edge.

## Patrol choices shifted when poison expired

At 540×350, the final poison tick moved Sound and Approach down 23px. At 640×350 they moved 17px. Both choices now keep space for the warning, and the browser test checks each button’s bounds and original bottom tap after the warning clears.

## Patrol choices could spend a potion

At 640×300 with 150% text and 59px side insets, the bottom pixel of Sound triggered Guard and Approach drank a potion. Paired choices now reserve room above poison and the action row through 840px width on short phones. Check the final interior pixel in both cameras.

## Sound opened Train beside a patrol

At 460×250 with 150% text, the paired Sound and Approach buttons could stack under Train and touch the action row. The narrow landscape layout now keeps them side by side and reserves space for poison warnings. The browser smoke test checks Train, both left-quarter taps and the action boundary.

## Crystal prompts outside the entrance

Pordum’s directions could intercept Sound the stone in the Workshop. During the guide timer, usable crystals now take priority in any room. Crystals use the compact placement to clear the movement stick at 460×350. Pillars keep their existing behavior. StoneGuide exercises the entire walk with the movement stick and keyboard.

## Cave-In crystals during Pordum’s directions

Tapping the left side of Sound the stone could dismiss directions at either Cave-In crystal. Both use the entrance crystal’s prompt layout and temporarily hide directions. StoneGuide covers both walks, both views and the local clue with and without a map pin.

## Cave-In interaction edges

With enlarged text at 460×250, Search tools overlapped Guard and Power by a pixel. The prompt now clears the action row. Directions also yield to Examine bones while it is in reach. Turning away before reading restores unexpired guidance. Reading the clue ends the guide and keeps the map pin.

## Touch directions intercepted looking and attacking

After waking Pordum, the guide could capture a center drag or the first pixel of Strike. With no action prompt it now sits beside the reticle and above the action labels on landscape phones. The browser smoke test checks all three widths with 150% text. Awaken keeps its own placement.

## West crystal during first awakening directions

The guide could absorb a tap on Sound the stone in the Cave-In. The opening crystal now takes priority while in reach. Turning away restores unexpired directions. StoneGuide checks both cameras, map pins, touch and keyboard through the crystal story. Other floors keep their sneak hints.

## Cave-In dig during first awakening directions

Directions intercepted the left side of all three dig buttons. The guide now yields while the player digs. Compact touch screens show progress and the cache receipt above the controls. At 540×350 and 480×380, check that the button clears health and breath even with no allies. DigGuide covers the walk from Pordum in both cameras with touch and keyboard, map pins, turning away and a single reward.

## Movement tips after dismissing directions

The early touch tutorial crossed the stick on short landscape screens without an action prompt. The layout now tracks changes in prompt availability even when the words stay the same. MovementTip checks both views, the return to Awaken and changes at steps 9, 21 and 32.

## West seal and vault during first awakening directions

The guide intercepted seal and vault taps. The loot report also overlapped the controls in short landscape views. VaultGuide checks both cameras and inputs, guide dismissal, map pins, delayed access and single rewards. Keep the complete report available to screen readers.

## South beam during first awakening directions

The guide hid the knock cue and intercepted taps. On short landscape phones the reply also covered Knock. The guide now carries the approach cue and yields at reach. SouthKnockHint covers all four first awakenings, both cameras and inputs, map pins, the reply and restoring directions.

## Supply hints during first awakening directions

The guide hid the room search shortcut and spent-barrel feedback. It now shows the shortcut and yields to Search within reach. SupplyGuide covers pinned and unpinned guidance, one search per room, and Talpor sharing the aim cone with a searched barrel.

## Entrance candle after Pordum’s reply

The timed directions hid the existing candle approach hint. They now include that cue while the stand is in sight and yield to Read the flames within reach. Turning away restores unexpired directions. CandleApproach covers both views, both input modes and pinned routes.

## Pinned destination during recruitment

At 460×250 with enlarged text and 59px side insets, Froren’s Workshop wrapped under Pordum’s directions. The bearing uses the empty notice column during directions. The browser check pins and clears the workshop before recruiting Fendur.

## Pordum’s directions on short screens

With 150% text at 460×250 and 59/59/34 px insets, the directions started 24 px above the screen and covered Awaken Fendur. Keep both controls independently tappable while the guide is visible. The browser regression stages Fendur nearby before closing speech.

## Short phones with display cutouts

At 480×270 with 59px side insets and a 34px bottom inset the lone Awaken action intercepted taps on the reticle. Enlarged movement text crossed the stick. The action now sits to the right and the hint uses the free space beside the stick.

## Movement instructions crossed Awaken on short phones

At 540×250 the last seven pixels of the Awaken button covered the movement text. A lone Awaken prompt now leaves one line above the toolbar in short landscape views. The dismissal guide and battle overlays keep their own layout.

## Searching the Throne Room barrel could finish the rite

Looking down at the outer hoops could offer Strike on the altar behind Macar. The existing barrel sight test now covers its full assisted width in this case. Search once, repeat Use, then turn back to strike. Level aim keeps the shortcut.

## Returned teeth were invisible on Floor X

Before preparation the Journal counted the teeth that reached Grond ahead of Macar, but the altar mouth was empty. The two rows now show only returned teeth. Preparing the altar moves the full set to the seven burning sockets.

## A second rune press could trigger steam

In a cleared hall, looking down at spent coals could offer a plate beside or behind Macar. Keeping the sights on the fire now leaves the plate armed. Level aim, aiming below the coals and turning to the plate preserve Disarm.

## Hell Hound Pounce behind the combat HUD

Track and Block can cover the hound’s face on short screens. A pair of embers now frames the wind-up. Check the left tip near Track at point-blank range on hardware.

## Candlelight pointed nowhere

The clue described a lean, but every candle burned straight. In the current hall all five tips now follow the first passage to the nearest available rune, or the local brazier pair. Each wick stays anchored. Check upright flames after the last charge.

## Damage behind a phone cutout

At 460×250 in Camp, a right cutout could hide the HP cost of steam. At 640px wide, a look drag could also trigger the plate. Short landscape fights now keep the toolbar and roll inside the safe area and leave room for Sweep. Check the tightest layout with enlarged text on hardware, including the captain below long enemy names.

## Venom warnings outside the sights

Turning away from the priestess at 460×250 cut off the dodge instruction and obscured the toolbar. The incoming warning now takes the room title’s place during short landscape fights without a selected target. The painted Phase Den spider also signals its wind-up above the action row. Check both views on physical devices.

## Steam damage from a look gesture

A 48px drag from the reticle on 540×250 rolled Disarm and cost Macar 5 HP in Camp. Short landscape combat moves the button to the right and keeps the target controls above the reticle. Touch combat uses a short visible label with the full accessible name. Dragging entirely inside the button still follows the existing release behavior.

## Tracking over the reticle and hidden Pounce

At 480×280 and 150% text, tapping the centre could track the Eye Tyrant. Compact targets now use the room title space, keeping Track beside their stats. Giant and Matron framing stay separate. The Fire Beetle now signals Pounce on its shell as well as the floor. The creature can still leave the view near contact, so the text warning remains essential.

## Last stretch to the lift

On II and X a room pin cleared around 12.4 m from the return platform. The interaction appears only within 2.7 m. A crest now distinguishes these platforms and the local survey gives remaining distance and direction. Ordinary room pins still clear on arrival.

## Finding a way back

The survey omitted lift locations, including the return in Floor X’s Stair Chamber. Discovered routes now use current landmarks and ordinary compass pins. RoutesMap checks stale clicks, untouched quest state and the final floor. Physical touch testing remains open.

## Hidden wall clues and open-looking sealed stairs

At 480×280 with enlarged text, searching the barrels in The Widow’s Walk sent the north wall clue below the action bar. Landscape search reports now lead with the wall and preserve the full announcement. The map lists unsearched supplies in visited rooms and offers the same single roll here or a compass marker elsewhere. Stair Chamber on III previously looked identical before and after defeating the Spider Queen. Crossed iron bars and a brass lock now mark sealed descents. Return lifts stay clear.

## Poison outlasted the chase and the remedy was below the screen

With 150% text and 59/59/34px cutouts, the warning crossed the steering stick and Make camp was below the visible menu at 480×280 and 540×350. Noncombat poison now puts the remaining risk, camp and resume first. The camp preview takes focus before any rest. Graphics retry restores a safe focus target. The protected browser test checks warning bounds. In Ruby Den, the two actions stay to the right of Track through poison expiry at 480×280. Check very narrow screens under 480px separately.

## A steering drag sounded the Broken pillar

At 540×350 with 150% mobile text and 59/59/34px cutouts, Sound beside Approach covered 13.25px of the stick. A short drag opened The answering stone. Narrow landscape now keeps the pair on the right in both cameras. The protected browser test checks both targets and the movement boundary.

## The captain covered the joystick at 640×350

At 150% mobile text with one point to spend, the Chapel objective pushed Macar over the center of the movement pad. A short drag opened his sheet. The full company now uses a more compact objective and portrait row at 540–840px wide and 350–459px high. The protected browser check measures room for steering with the training button present and after it disappears.

## Short drags opened Macar after training

After the last point was spent, the full party could move into the upper part of the stick under a long objective. A short drag opened Macar instead of moving. Keep the compact layout for the assembled company after training. The protected browser check measures clearance with enlarged text, including the upper rim.

## Training intercepted portrait taps

At 540×250 through 279px tall in II South East Cleared, the objective crossed the room name and tapping Macar’s portrait hit Train. Extend the exploration grid down to 460×250, keep the full room name and give the party its own row below training. Apply the cutout offset to both the stick and action row so Strike remains reachable. At 150% text a wrapped Lantern Bridge pin and the three excavation buttons could cover Talpor. Reserve space for the pin and move digging beside the party.

## Search tools on short phones

At 480×280 with 150% text and 59px side and 34px bottom insets, Search tools started 52px left of the reticle and overlapped Moving quietly by 3px. The label now scales with landscape width, keeps its rightward offset and reserves room for the hint. The pick-target check now includes the real pre-search tip at short heights.

## Vault label and stick overlap

At 480×280 with 150% text and a 34px bottom inset, Loot the secret vault occupied two lines and covered the reticle by 44px. At 640px wide, part of the stick could activate the seal or vault. Single loot and seal buttons now use compact type on narrow or very short screens and move right only when their left edge would crowd a stick held at 22% of the width. Test with node tools/pick-target.js.

## Glowing seal after searching tools

At 640×381 with 150% text and a 34px bottom inset, the seal prompt overlapped the sneak hint by 4.8px. At 480×280 it wrapped over the reticle. A lone usable seal now reserves hint space and keeps the full label on narrow landscape phones. Passive tips yield through 380px. ToolPrompt checks the two actions separately, including inventory and XP.

## Enlarged Search buttons above the action bar

With a 34px bottom inset and 150% text at 640×381, Search tools overlapped Moving quietly by 3.09px and Search supplies by 4.8px. The browser check had missed the inset because the CSS uses a fallback in env(). Reserve a line above the action bar for single loot and tool prompts with visible hints on landscape touch screens 640px or wider and 380–580px high. Narrower layouts need separate testing because the vault label can wrap across the reticle.

## Loot prompts and sneak text

At 480×280 with a 34px bottom inset the crouch hint overlapped Search supplies and Open chest by 15px. Passive movement tips now yield to usable barrels, chests and vaults on short touch landscape screens. Three BarrelApproach cases reproduced the issue on a930de1e and passed with the fix.

## Missing teeth on Grond’s altar

The prepared altar drew flames without the seven teeth named in the rite. The renderer now draws one existing tooth sprite per live socket. RitualInventory failed with zero of seven on 5f459b4e and passed with the fix, including the restored ending. The ordinary forge keeps its original art.

## Aiming at tools

On II in South East Cleared a look at the exposed timber or pick handle opened the rear seal and awarded 120 XP. SidePickAim reproduced it on 608611a6 with E and touch. The tool check now follows the painted timber, shaft and head beyond the normal assist. The gap under the head and the lower rubble still allow the seal shortcut. Guarded seals retain their warning.

On II–IV looking down at an unsearched pick beyond reach could dig behind Macar, open a side vault for 120 XP or open the forge. Use the pick sight check before those assisted actions. SidePickAim covers six positions with keyboard and touch controls. At 480 × 280 with a bottom cutout, keep Search tools above the sneak hint and right of the pick.

## Guide recovery

GuideRecoveryStep on codex/guide-recovery-step checks Pordum at 30, 60 and 144 Hz. At 30 Hz he could take a full 0.148 m guide step with only 1 ms left after recovery. Reserve recovery time for the finishing turn before starting the guide step.

## Loaded attack turns

LoadedPivot on codex/restore-committed-turn checks the first return step when pursuit ends after loading a Slam with a stale planted turn. The warning retains its aim and 0.25 s remaining. Check beside the entrance doorway after loading an older checkpoint.

## Settled aim

SettledAim on codex/settled-aim measured five repeated Rune alignment checks over five 8 ms frames after one camera correction. Storing the checked angles reduced this to one while retaining the next turn and pursuer movement checks. Frame time on physical hardware remains unmeasured.

## Sidestepping across the reticle

LateralAim on codex/sidestep-reticle checks an orc leaving and returning to clear sight at 2.5 and 5 m between HUD updates. Repeat with two pursuers overlapping behind the entrance pillar. Pages 50896654946 deployed FlankSwipe and PaddedEncounter together.

## Padded encounter identities

PaddedEncounter on codex/trim-hall-role reproduces repeated ruby fights on I–X and stale boss victory on II–X when the saved key has surrounding whitespace. Restore only the role expected in that room before checking progress. Verify a mid-fight checkpoint through the lever on a phone.

## Prepared altar on first load

EscortRelics on codex/altar-escort-recovery reproduces a missing hammer and anvil after restoring a blank escort key and missing King victory marker. The first load now applies the prepared altar inventory rule after escort recovery. Verify a mid-rite checkpoint on a phone with a different weapon equipped.

## Saved enemy identity

SavedArtIdentity checks floors I–X when a missing enemy key coincides with spaces around the saved artwork identifier. Trim the identifier before comparing the guardian and boss records. Verify a mid-fight restore and lever use on a phone.

## Delayed toolbar clicks after a lost release

CancelledToolbar simulates a held movement stick and a second contact leaving the document or losing capture with no buttons down. A later click could spend Dodge stamina or open a panel. All 16 added cases failed before the fix. Verify missed releases on a physical touchscreen.

## Eastern pursuit of the Goblin King

EastCutoff on codex/east-cutoff follows the keyboard guidance with five stamina and a live escort. The east post and barrels trapped Macar until the King reached the exit. An intermediate heading between the posts lets Macar intercept him at 30, 60 and 144 Hz. Check the route with a touch stick next.

## Escape arrows through enemies

OccupiedExit reproduces a hell hound blocking the only sidestep beside the Holy Anvil. Recheck living bodies even while Macar stands still. In the simulator all four cardinal views previously pointed into the hound at 30, 60 and 144 Hz. Check movement and enemy defeat during dragon fire on a phone. BossIdentity covers lost boss keys in old saves on floors II–X (#1170, Pages 50878949395).

## Escape arrows near altars

AltarEscape checks the Floor VI tooth altar on touch and keyboard. Circular attack arrows now check solid items up to the safe endpoint. AnvilExit checks the open sidestep beside the Holy Anvil and refreshes the dragon lane after an item list change.

## Pausing during touch input

PauseDodge checks three contacts with the movement stick held. Opening a panel cancels pending Dodge, Rune and potion taps. Late clicks after closing preserve stamina, focus and potions. Check on a physical phone with the steering thumb held.

## Eye Tyrant bite

EyeDefense checks that an incoming bite replaces attack advice during suppression and blinks. Guard breaks keep their own recovery cue. Verify a turn out of the gaze during a bite on a physical phone.

## Ruby guardian identity

RubyIdentity reproduces a second required fight after a guardian loses its saved key on floors I–X. Restore the key only when the ruby room, guardian flag, name and artwork agree. SavedGuardianRole verifies that unrelated enemies cannot unlock the lever. Check a partially defeated group across two saves.

## Enemy identity on load

SavedEnemyKey covers a legacy pursuit with an omitted key through PlayHarness, page hide and reload. Name and artwork identify the orc without replacing the safe slot. Explicit null remains unknown for Bless. Browser validation still rejects object keys and protects the rejected save. Direct Expedition construction separately handles malformed keys before the first tick.

## Pressure plate edge crossings

PlateStride checks Floor II room 13 at seven rates from 30 to 240 Hz. Walking just inside the rim used to miss at 30 and 50 Hz. Check that a dodge can cross the plate and that landing on it still triggers the trap.

## Turning during a pillar search

SavedPursuit checks a rear sighting while moving toward the last known position, after arrival and while blocked. The moving orc previously ran backward for about 0.2 seconds. Check the first planted turn near the entrance on both sides of the pillar.

## Strike cue after recovery

OpeningExpiry checks both input modes on the frame an orc recovers or leaves the maul arc. Verify the opening clears before the next regular HUD update. Riposte retains its separate contact timing.

## Mouse look while holding touch Block

SharedGuard covers both mouse release orders. Releasing right first used to turn a left look tap into a maul strike and drop the touch guard. On a touchscreen laptop, check that Block stays up until the original finger lifts.

## Dragon breath after turning sideways

BreathHint checks turning across a committed lane on keyboard and touch. The warning switches from sidestepping to forward or backward movement. Check the transition while circling the dragon near a wall.

## Tracking the chief during Bless

HallOfNames checks the control for releasing a different target before aiming Rune strike at the shaman. On a phone verify the arrow and Release label fit together during the roar.

## Crossing enemies during Rune tracking

A goblin crossing the reticle could take a spell intended for a tracked orc. RuneAim checks all three offensive powers before and after alignment. Verify the wait cue during a moving group fight on touch.

## Older backup replacing recoverable progress

A single missing health limit and a legacy text level could select an older expedition. HealthLimitRecovery covers two reloads and explicit checkpoint restoration. Remaining brothers must agree with the text level. Conflicting evidence still takes the recovery path.

## Bones beside a pressure plate

In South Huge on Floor III, examining bones could roll a disarm check against a plate behind Macar. A direct look at the bones in a cleared hall now reveals the vault clue. Turning back still targets the armed plate. Remains.test.js covers both actions and hostile rooms. In the Wolf Den, aiming directly at a plate now beats a mound beside Macar even during combat. PlateAim checks both directions. Check both turns on a phone.

## Guard break guidance

A broken guard during an Eye blink could suggest an unavailable attack or block. The gaze meter now carries the guard warning until recovery. While a dodge is underway the warning says Dodging, then returns to Step clear as steering resumes. EyeCue and GuardBreakHint cover both input modes.

## Supplies beside a brother or seal

Aiming at the entrance barrel could wake Talpor. On Floor VI the seal beside a pick could open instead of searching. ReachSupply checks both turns. PlateRepeat checks a quick second tap over the seal after the pick disappears.

## Side-on quest targets

In King Hall, a tooth nearly 90 degrees from the reticle could spend gold while Macar aimed at a barrel. Direct supply aim now takes priority over quest items outside the usual use angle. Turning or looking away from the barrel restores the nearby action.

## Repeat taps after searching or drawing a rune

A quick second tap could open a hidden seal or the Field Forge behind Macar. Apply the same one-tap protection as pressure plates when the search or rune draw succeeds. Turning to the new target, using E or tapping again remains available.

## Interaction prompts during a drag

A held touch or mouse drag could leave the old action on screen until release or the next timed refresh. Refresh lost actions and approach hints on the first frame. Keep the second-finger safeguard between two actions. ReachSupply checks both directions in King Hall.

## Backing away from searched barrels

After F or a step back to 2.55 m, repeated Use could buy a tooth or strike the altar behind Macar. Keep the searched cue on visible barrels through 4 m of direct aim. Hidden picks stay silent. ReachSupply checks payment and altar state before and after turning.

## Out-of-reach supplies

At 2.55 m, Use could spend gold in King Hall or strike the Throne Room altar behind Macar. Direct sight of fresh supplies now cues a step closer through 4 m. Search still needs 2.4 m. ReachSupply covers turning, payment, preparation and strikes.

## Rune tap over a pressure plate

On VI, IX and X the Disarm button can replace Draw one rune under the same finger. PlateRepeat now verifies that the next rapid tap leaves a rear plate armed and Macar unharmed. Turning toward it or deliberately tapping later still attempts a disarm.

## Ending keyboard focus

Enter could trigger a hidden Retry or reopen the restart prompt after Cancel. Victory and defeat now focus the heading. Tab reaches the first enabled action. TerminalFocus covers checkpoint returns and safe Cancel defaults.

## Repeated Escape at the end of an expedition

A second native dismissal could hide victory or defeat while the game still waited for an action. Play now restores an active dialog after the browser closes it. EndingClose checks both outcomes and ordinary Pack dismissal.

## Ending and retry controls

On short phones, screen cutouts could cover the edges of restart and checkpoint controls. Victory, defeat and their confirmations now use the safe viewport. The browser smoke test scrolls to restart on both outcomes at 320×240 with 44 px side and 34 px bottom insets.

## Steam plate double tap

On VII the Disarm button can replace Search beneath the same fingertip. Ignore one rapid repeat on a rear plate within 250 ms and 12 CSS pixels after a successful barrel search. Turning to the plate or tapping later still disarms it. See PlateRepeat and PlateAim.

## Repeated barrel use

A second Use on a searched barrel could wake Talpor, cost a coin for a tooth, claim a relic or strike the altar behind Macar. Direct aim now keeps the searched hint outside combat. Looking past the barrel restores proximity selection. SpentAim, HallOfNames, HammerAim and ThroneAim cover both directions.

## Partial equipment records

A carried Holy Hammer with no matching quest entry could send players back to VIII. Recovery requires the Floor VIII pickup record. HammerRestore checks both worn and packed resumes through the altar on X. GearRestore covers direct game loads with absent packs or invalid slots. Browser validation still rejects malformed slots and preserves recovery copies.

## Boss damage on short screens

The damage roll could cover Draw at 568 × 208 or the poisoned guard hint at 480 × 480. Chrome now checks both with simulated insets. Check the die, Draw and guard text together on a phone with a home indicator.

## Touch prompts and the action bar

At 320 × 240 with a bottom inset, Chrome could redirect the joystick center to Strike. Reserve the left side of the action bar for movement and stack exploration controls above Use. The recruitment smoke test taps the stick with both side insets and checks the party, training, tools and six actions. Verify drag plus Dig and reverse movement near the home indicator on hardware.

With a bottom inset at 480 × 280, tapping the lower edge of Draw one rune could drink a potion. Keep Use and Approach above the bar, including while steering. Check both lower edges on hardware with either cutout orientation. Exploration hints and tiny-screen reticle overlap still need review.

## Shared brazier charge

Use now explains when runes are full or both braziers have already spent their shared rune. DrawRune covers both flames on Floor IX and stepping beyond reach. Check the Draw prompt near the action bar on landscape phones with a bottom inset.

## Matron Hall touch controls

At 540 × 280 and 841 × 270 the centered Track button covered the crouched view of the Matron. Split the target row up to 840px and stack it at the right beyond that width. The browser regression checks the center lane, party taps and both warning bands. Top insets above 20px below 540px wide can still put stats over the face.

On short portrait phones wrap the lightning escape arrow within the hint beside the stick. On small landscape touch screens move companions below Macar during non-giant targeting so Track cannot steal their taps. Recheck a full party on hardware. At 480 × 280 in Matron Hall, Track covered her eyes when crouched 8 m away during gallery lightning. The narrow landscape layout moves Track and Release to the left. Check the warning and both adjacent portraits on a phone with a cutout.

At 479 × 280 and 480 × 279 tapping Fendur, Orbo or Talpor toggled Track. Extend the party grid to 460 × 270 and reserve space below the reticle for spells during lightning. MatronHud reproduces the simultaneous cues. With a left cutout on VII check the Staff Elemental cast and Umber Hulk slam beside Macar’s health. Smaller viewports still need separate checks.

## Rest above a world action

At 480 × 280 a second tap on Rest could search a barrel or dig after camp closed. Ignore one primary touch on Use within 12 CSS pixels and 250 ms of a touch Rest confirmation. Check a fresh Use, movement while digging and keyboard activation on phones.

## Fire Giant tracking on narrow phones

At 480 × 280 the Track control and Slam warning obscured the painted face. Move both left in this encounter and keep the party between the warning and movement pad. Recheck Track, Release and parry with all companions and a display cutout.

## Hoard Watch face framing

At 1.7 m during Slam, the painted Fire Giant’s eyes rose beyond a level desktop view and behind the phone combat panel. Use the close stance for the painting and follow its crest and sword guard with stagger and impact effects. Recheck on hardware with Track and free look. GiantClose covers the separate Prototype rig.

## Pack equipment and drinks

At 330 × 568, two taps at the lower edge of Rune Hammer could equip it and drink ale. Reserve the same width for Equip and Equipped, and show the stock with each healing range. Repeat at large text sizes and check that the drink count stays unchanged.

## Camp ration cost

At 480 × 280 the ration count and Close button scrolled away before Rest came into view. CampPreview checks the cost, cancellation and repeated taps. Verify a long tale with poison and dragon warnings on a phone with a display cutout.

## Field crafting after equipping gear

At 480 × 280, tapping the bottom of Hide Cloak twice could spend ore on the hammer when the comparison line disappeared. Preserve recipe heights through crafting and keep the latest result visible in short landscape layouts. Check repeated edge taps after scrolling on a physical phone.

## Short landscape shop

At 480 × 280, scrolling to trade hid the balance and Close button. Keep them beside Noz with all four rows visible through a purchase and sale. Repeat on a physical phone with a display cutout.

## Bronze tooth sale on short screens

At 480 × 280 the sale button disappeared and a second tap bought starmetal for 25 gold. Keep a receipt in the sale row until the shop closes. Recheck rapid taps on a physical phone and confirm the balance after reload.

## Touch Use opening a dialog

At the Floor IX Field Forge, a single tap on Visit the forge also brewed a potion when Chrome redirected the click to the new recipe at 640 × 360. Check that opening leaves ingredients intact, a separate tap brews once and reloading preserves the result. Repeat on a physical phone.

## Landscape display cutouts

At 480 × 280 with a 44px left inset, the objective and training link lost 32px and the resting stick lost 3px. Keep the compass dial centered and wrap the destination between the objective and notices. Recheck five portraits, training and steering on a physical phone with a cutout.

## Companion taps on small landscape phones

At 540 × 280 in the Ruby Den, the talent link intercepted taps on Pordum and opened Macar’s sheet. Check all five portraits and training with wrapped objectives at 480 × 280 and 540 × 280. The stamina bar must clear the resting stick.

## Short landscape party controls

At 640 × 360 a wrapped objective put the training link over Macar’s portrait. Both open his sheet. Check the Ruby Den after returning with a talent point, then try the longer Chapel objective with a full party. Both controls should be legible and independently tappable.

## Finding unsearched tools

A stationary cyan wisp extends the painted glow above unsearched tools in the current room. ToolBundle checks quiet mode, combat, search and reload. Verify on a WebGL phone in II/9 at level aim and while looking down. The resting arm still covers much of the pick at level aim.

## Search tools in landscape

On short landscape phones the Search tools button could hide the pickaxe. Check the south approach in II/9, VIII/7 and IX/5 at level pitch. The prompt should clear the center of the pile and a single tap should search the pile. Verify on a phone with a display cutout.

## Approach hints on short phones

ApproachKin and the Chrome caption check cover the hint when a brother is out of reach. On a 320 × 480 phone, face Fendur from the entrance seal and check that the resting stick clears both lines. Turn away and verify ordinary captions return.

## Turning between nearby objects

FendurTurn checks both directions between Fendur and the seal in the Deep Seam. Verify on a phone that a quick turn before tapping updates the prompt without recruiting Fendur or opening the seal. A tap on the updated prompt should act immediately.

## Quick turns by a brazier

BrazierTurn checks both directions between a shared rune and a seal, toy, forge or chest. On a phone, turn from the seal in Froren’s Anvil to a flame and tap before the prompt updates. Only the next tap should draw the rune.

## Phone encounter stats

At 320 × 480 the health and range units wrapped when the Fire Giant attack cue cleared. The Chrome smoke test checks a two-digit range against the Ruby Guardian and the warded Undying King. At 640 × 360 it also checks that the rune ward fits between health and range. Verify on a phone while using Track during an attack.

## Short phone combat warnings

At 320 × 480 the resting joystick crossed the first word of poisoned block warnings. The Chrome smoke test checks five captions against the stick and action bar. It also checks that the Fire Giant damage notice clears Draw one rune. Repeat with a thumb on the stick during a slam on a phone.

## Bones beside a brazier

BrazierBones checks a quick turn between remains and an unspent brazier. Verify on touch that the first tap updates the prompt and only a second tap draws the rune.

## Touch movement on slow frames

HeldStick checks that a late push spends only its actual sprint time, including while walking with W. Recheck on a phone after a frame stall, then release and confirm Macar stops.

## Guard warnings while turning

GuardCostHint checks that crossing the guard arc updates the block cost on the next frame even when the attack stays in the same sector. Confirm on a phone while a companion calls out during an orc slam.

## Pending defeats

FoeHealth checks an interrupted save with a defeated ruby guardian but no combat marker. The first live step releases the lever and awards the kill once. Confirm that a second reload keeps the passage available.

FoePosition reproduced a cleanup crash after loading a defeated enemy with a damaged position. Recover the fall location from patrol data and verify one kill and one body across two loads.

## Companion contact order

KinSequence checks that two companions striking one or more foes roll in contact order. Verify a sweep after Talpor hits and Orbo misses at both 50 and 120 Hz, including after reload.

## Hall of Names and Throne Room

HallOfNames checks the electrum tooth beside supplies on touch. ThroneAim covers stale barrel prompts before altar preparation and each strike in both directions. Repeat with touch controls on a phone.

## Pressure plates and supplies

PlatePrompt checks fast turns between plates, barrels and braziers with E and Enter. Verify a two-finger turn and tap in Xorn West on a phone. The first stale tap should refresh the label without disarming or searching.

## Entrance targeting

AwakeningTarget checks that a turn between HUD frames cannot awaken the wrong brother. Verify a fast turn from Pordum to Orbo on a phone. The first stale tap should refresh the name and the next tap should raise Orbo.

## Wolf Den targeting · PR #937

WolfDigTrapAim checks deliberate aim between a mound and a pressure plate. WolfTouchUse covers changes during input, including a turn from guarded earth to an active plate. On a phone, check a held Use while turning and confirm a changed action refreshes before activation.

## Short touch drags

BetweenFrames checks movement completed between frames, cancellation and release without drift. Verify quick starts and stops on a phone while several enemies are attacking.

## Rapid turns and Use

On a fast touch turn the prompt could lag behind aim and Chrome could omit the next click. SwipePrompt and PrimaryUse check the release, cancellation and duplicate clicks. Verify rapid swipes between the West Rats crystal and dig site on a physical phone.

## Earned health · 18 December

ExperienceRecovery checks a stale numeric XP counter against a level V party. A missing level previously allowed the next XP point to replay health awards. Preserve legacy starting counters and use all four brothers to corroborate lost levels.

## Entrance directions · 18 December

AwakeningCompass reproduced conflicting instructions after turning slightly away from Talpor. Directions now follow the usable brother through the full interaction angle. Chromium verified the visible and accessible directions after awakening Pordum beside Orbo. The portrait guide clears the resting stick. Check spoken updates during a slow pan on a phone.

## Sprint recovery · 18 December

StaminaDelay found a 22 ms recovery penalty at 30 Hz when sprint ended 11 ms into a stride. Exhaustion and queued Block now start the delay at the final expense. Check the stamina meter during a sprint into Block on a phone.

## Turning stride · 18 December

TurningStride measured 12.89 mm drift in a 100 ms open-floor turn at 30 Hz. After integrating the arc, 56 samples at 30–240 Hz stayed within 1e-9 m of the expected position, including a guard transition. Wall sliding still resolves once per stride. Check tight doorways with keyboard turning on hardware.

## Enemy recovery · 18 December

SavedAttackCycle found a one-frame delay after cooldown, stagger or recovery on four of seven frame rates. All 42 boundary cases and 216 variable-step checks passed locally after aligning these timers with companion cooldowns. Check the first warning after loading a fight on hardware.

## Enemy contact · 18 December

WindOrder checks 499, 500 and 501 ms projectile contacts against a 500 ms swing. Ordering now shares the windup tolerance, preserving melee priority only on ties or earlier swings.

WindDeadline caught delayed melee and spell releases from floating-point residue. Snap contact within one nanosecond of frame end. All seven rates from 30 to 240 Hz passed locally. Check guard timing against a restored windup on hardware.

## Spell and poison order · 18 December

ReleaseDose covers a spell launched during the same step as lethal poison. An 18 ms hit now precedes a 19 ms dose at 30 and 50 Hz as well as faster rates. Poison retains exact ties.

DoseBolts reproduced a 5 ms hit disappearing under a lethal 12 ms dose at 30, 50 and 60 Hz. Resolve earlier bolts along the movement path and keep exact ties with poison. Check impact feedback on physical hardware during a poisoned retreat.

## Dodge release · P1 · 18 December

A spell could hit after Macar released movement during a dodge because collision spread his dash across the entire frame. Record the stop time even when he stands still afterward. BoltStride checks both sides of the dodge deadline at 30, 60, 120, 240 and 480 Hz. Verify the same release on a physical phone.

## Missing Holy Hammer · 18 December

InventoryRecovery reproduced a missing Holy Hammer after the floor VIII pickup was spent and only its gear entry was lost. Restore it once from the quest record, keeping the chosen weapon, existing pack order and XP through a second reload.

## Lingering poison · 18 December

SavedPoison reproduced a premature safe slot update after combat and a missing poison timer on reload. Preserve the original retry until camp or expiry. Check that a lethal last dose retries without poison and invalid timers are discarded. A second fight with missing retry history must never write null into the safe slot. Across reloads, fractional seconds delayed poison by one frame at 30, 60 and 120 Hz. After the timing correction both doses landed on time in ten simulations spanning 24–240 Hz.

## Touch Dodge · P1 · 18 December

TouchToolbar reproduced an incorrect right dodge when the thumb reversed left or returned to neutral between the last move and release. Sample the final position with the same dead zone as movement. Cancellation still discards the pending direction. Verify both release orders on physical touch hardware.

## Missing combat record · P0 · 18 December

ChaseRecovery reproduced a safe slot overwrite on the first autosave with a living pursuer and no combat record. Restore combat after validating existing shields. Keep the prior retry and pending slam, forbid camp and leave returning patrols alone. The combined suite passed 1,157 checks after resolving four shield and dodge failures.

## Audio device failure during awakening · 18 December

A simulated oscillator failure after startup interrupted the first awakening input. AudioFailure now reaches the ring dialog, saves the choice and verifies that later cues retry with one diagnostic. Hardware interruption remains untested.

## Dodge release order · P1 · 18 December

With two fingers down, releasing movement before Dodge lost the last direction. TouchToolbar now checks reversal mid-drag, releasing movement first, cancellation and a later stationary dodge. The harness passed all six cases. Chrome run 50248195618 also recorded the forward Dodge input with the movement thumb released first. Check on a physical phone during a windup.

## Replayed compass input · P1 · 18 December

Replaying a map choice cleared a new pin or dismissed an unrelated menu. PinDialog reproduced this through the input harness. Validate against the choices offered by the current view. The four cases passed locally after repair. Native duplicate delivery remains unconfirmed.

## Patrol movement after reload · P1 · 18 December

A missing patrol mode blocked stealth and skipped the opening turn. PatrolRecovery covers four malformed values, all three valid modes and a committed slam. The combined local suite passed 1,111 checks with unchanged encounter results.

Chrome run 50244030904 passed the 320 × 568 candle route and joystick drag with five portraits. Physical touch remains unverified.

## Vault position after reload · P1 · 18 December

A lost seal map closed a claimed vault and displaced Macar to room center. Recover the passage from a confirmed chest claim before validating the camera. Unrecognized seal values alone cannot unlock an unclaimed vault. VaultPositionRecovery reproduced both failures and passed after repair. A local audit restored all 52 claimed vault positions across ten cleared floors and walked to each room center without respawning a chest. Check the map and return walk on a physical device.

- REL-01 • CrownChoiceRecovery reproduced a skipped Bone Crown decision from malformed saved flags. Preserve wear and break, reject unknown commands and retain existing tooth checks. Combined staging passed 887 tests with unchanged encounter results. Verify Chrome CI and Pages.

## Enemy encounter ownership · P0 · 17 December

A saved goblin with room index 999 crashed the first alert while reading the room name. A stale valid index could also credit the wrong encounter. Restore the index from the owning floor group, independent of current chase position. FoeRoom tests missing, malformed and stale indices, a second reload and correct removal after a kill.

## Cover and touch controls · 17 December 2026

- Floor I entrance pier allowed a strike through solid stone between ray samples. PillarCover tests both directions and a legal near miss.
- At the Floor I stair, Bluff hid the touch action. Chrome also skipped click for a second finger while steering. PropPriority covers sealed and open stairs, cancel and release outside the prompt.

Record confirmed defects with reproduction, expected/actual behavior, scope, severity and regression evidence. Keep unverified concerns separate. The audit reproduced the defects below on baseline `3f25562`. SAVE-01/02/03 and COMBAT-01 merged in PR #377; independent review, all 211 test files and exact-head browser CI pass. Pages deployment and live blobs verified.

## Stair and lift information • 17 December 2026

- ROUTE-02, P1. Open the arrival lift on II before collecting the tooth and travel to I. The tooth goes to the altar, but the former panel gave no warning. The lift and descent panels now share the same eligibility check as travel. Cancelling, sending once, carrying a tooth and revisiting an already reached floor are covered by LiftWarning.test.
- ROUTE-03, P2. A sealed stair on I–IX used to invite an action that would fail. Its prompt and journal now name the lever or local boss until the stair opens. The journal also distinguishes visited floors from earlier floors.

## Merged recovery and terminal-state fixes

| ID | Priority | Reproduction / actual behavior | Expected / status |
| --- | --- | --- | --- |
| SAVE-01 | P0 | Store a truthy JSON primitive as the first-person `.options` value, then load the game: options initialization throws synchronously and startup fails. | Validate options shape and fall back to usable defaults. Implemented with deterministic recovery tests; verified in PR #377. |
| SAVE-02 | P0 | Keep a valid first-person `.safe` snapshot but provide an invalid primary save: startup silently starts a fresh expedition. | Recover valid safe progress without silently replacing it. Implemented with deterministic recovery tests; verified in PR #377. |

| SAVE-03 | P1 | An older save has a room index but no camera; loading places Macar at the entrance while rules retain another room. Partial camera fields can also become NaN. | Resume in the saved room and normalize camera components; all-floor migration regression. |
| COMBAT-01 | P1 | A lethal poison tick still moves Macar and queues a held attack; later actors/projectiles can continue within that frame. | Stop simulation stages after lethal damage, cancel queued melee, preserve death feedback; terminal-tick regression. |

## Shipped companion interception fixes

- **COMBAT-02 (P1):** choosing Walk alone left recruited hidden spirits eligible to receive incoming melee/projectile damage. PR #378 requires a deployed living actor, including the guide before formation update; explicit solo mode always excludes the party.
- **COMBAT-03 (P1):** an intercepted spider bite poisoned Macar even when the spirit took the hit. PR #378 applies the player poison timer only when Macar is the victim.
- Regression: actual melee and projectile contact, absent/down/unrecruited spirits, stale solo actors, all four deployed choices and unchanged 38% branch. 212/212 test files pass at `32b00fe`; independent QA found no blocker and checked eight guide-to-combat transitions. Shipped as `a354429`; CI `49840618867`, Pages `49841338691` and live source verified.

## Shipped keyboard fix

**CTRL-02 (P1):** Tab/Shift+Tab in the pack invoked its gameplay toggle, closing the modal and resuming simulation. Live browser reproduction confirmed; fixed by retaining native dialog focus navigation. 213 local tests and forward/reverse browser focus pass. PR #379 shipped as `e57ab2d`; CI `49843113067`, Pages `49843808859` and live source/browser verified.

## Active investigations

| ID | Scope | Status / next evidence |
| --- | --- | --- |
| REL-01 | First-person save validation/recovery | SAVE-01/02/03 candidate fixes above cover startup structure, fallback, storage failure and camera migration. Arbitrary semantic reconstruction is out of scope. |
| CTRL-01 | Input, focus and pause transitions | CTRL-03 reproduced: repeat keydown rearms cleared input after pause. PR #381 gates repeats on already-held keys; 215 tests, independent review, exact-head CI and live release passed (`ef306f2`). Physical input/device matrix remains; reproduce before changing behavior. |

## Resolved reference

| Issue | Resolution | Evidence |
| --- | --- | --- |
| Settled companion rotates toward stale march heading after collision slide | Shipped PR #376, merge `3f25562` | Base reproduction, independent QA, CompanionPivot/Company/SpiritCombat/Locomotion checks and exact-head CI; see PROGRESS |
| Original directional movement, upright pre-interaction spirits and one-handed torch/weapon presentation | Shipped initial Mega Builder batch and subsequent refinements | Historical [release evidence](docs/MEGA_BUILDER.md); do not treat old descriptions as current bugs |

The 2026-10-22 [protected-asset audit](AUDIT_protected_assets.md) describes historical classic bindings and intentional anchor restrictions. Revalidate current code before reopening its findings; do not restore intentionally excluded assets on inference. Missing target-hardware measurements and unfinished art are backlog items rather than invented crash reports.

## Spell threat cue candidate

**COMBAT-04 (P1):** spell warnings traced to Macar’s center while collision checks stop at the first trajectory contact. Cover beyond contact could hide a valid warning; cover on the trajectory could leave a false warning. PR #382 shares endpoint and clearance helpers with projectile collision. Synthetic clear/beyond-contact/path-blocked/endpoint-blocked fixtures compare windup cue, flight cue and actual impact. Damage, hit radius and timing unchanged. Shipped `495d622`, CI/Pages/live source verified; see PR #382.

## Talent recovery candidate

**SAVE-04 (P1):** primary or checkpoint saves with partial/non-object talents pass structural loading but the next tick makes stamina NaN, disabling dodge; missing might invalidates attack damage. Normalize only known ranks to integers 0–3 before simulation, retaining valid values and saved progress. No HP recalculation. Regression exercises real resume, first tick, dodge and melee across 24 primary/checkpoint malformed cases plus all 64 valid combinations. Shipped PR #384 as `2fd2df3`; 217 tests, independent review, Chrome recovery and live deployment verified.

**ANIM-01 (P3):** Prototype fallback humanoids marched in place because their gait used time instead of resolved movement. PR #385 shares travel-driven gait with skeletons and articulates lateral steps. Baseline reproduction and 218 tests pass; independent comparison preserves skeleton geometry. Shipped as `85c91d2`; CI `49914186360`, Pages `49914901756` and live source verified.

## Inventory recovery candidate

**SAVE-05 (P1):** a structurally valid primary save with an unknown or non-string inventory entry bypasses a valid safe backup. Opening the pack throws after setting the pause panel, leaving no visible dialog. Reject malformed item IDs through the existing recovery path, retaining the exact primary bytes and preserving valid inventory entries and duplicates. No evidence that normal play generates this damage. All 219 test files pass; independent review reproduced baseline failure and approved the guard. Exact-head browser CI and deployment pending.

## Checkpoint retry candidate

**SAVE-06 (P1):** save during combat, win, restore that checkpoint, die and choose Retry. Actual tick-driven reproduction returns the later victory (XP 4127, room cleared) rather than the saved fight’s history (XP 4101). Bind retry history to checkpoint/primary/death payloads; preserve legacy midfight saves by retrying their checkpoint with an accurate label. Candidate passes 220 tests and independent review; exact-head Chrome CI/release pending. SAVE-05 shipped in PR #386 (`fb823e5`), exact-head CI/Pages/live source verified.

## Settled mesh cache candidate

**RENDER-01 (P3):** after a settled mesh actor changes transform, reused CPU geometry can remain stale; PR #387 corrected that layer but WebGL still reused the old static GPU buffer. Reproduced with changed CPU vertices and no second upload through actual View.draw. Track mesh revisions for creatures and both figure layers, refresh static GPU data once, preserve unchanged reuse and moving streaming. Synthetic transform/restarted-fall regression and independent review pass; 221 integrated tests and standalone build pass; exact-head browser/release pending. No ordinary-play corpse repositioning claim. SAVE-06 shipped in PR #388 (`e0b29cb`), exact-head CI/Pages/live source verified.

## PR #390 integration

- **CTRL-04 (P1):** hold attack/guard then Shift and release the digit; shifted key labels can leave input held. Releasing one of two Shift keys can also clear sprint. Track physical key codes per action.
- **COMBAT-05 (P1):** a spell released partway through a tick traveled for the full tick. New bolts consume only post-release time on their first update.
- **ROUTE-02 (P1 recovery):** stale entrance loot markers can hide an unrecruited brother or show an already raised one. Use saved roster state and retain idempotent rewards/markers.
- **ANIM-02 (P3):** Prototype humanoid forearms/blade intersect the floor during collapse. Fold limbs and derive support height without adding faces; preserve skeleton geometry.

All reproduced against prior source and passed candidate regressions; 222 tests and independent review pass. Final Chrome CI/deployment pending. RENDER-01 shipped as `ccc99f7` with native WebGL and live source verification.

Release update: PR #390 and follow-ups #391–396 merged through `b54e63b`; main QA `49940723200` and Pages `49940720526` succeeded. CTRL-04/COMBAT-05/ROUTE-02/ANIM-02 are implemented; new Chrome controls regression is pending exact-head verification.

**AUDIO-02:** room-based lookup could emit a fallen-brother cue when the compass points to a pinned room. PR #397 uses the exact dormant goal. Baseline fails, independent review passes; exact-head release pending. Right/left target fixtures are synthetic; pinned-room behavior is reachable.

CTRL-05 (P1): stale manual mouse drag can continue rotating after a missed pointerup. Candidate reconciles left-button state on mouse movement; deterministic regression proves baseline failure. Native synthetic-loss Chrome check pending.

Release reconciliation: AUDIO-02 and CTRL-05 shipped in #397/#400 with exact-head Chrome checks and live-source verification. #401/#404 subsequently fix gesture/combat pointer ownership; #403 tightens guard hints. Main `119ea56` QA and Pages passed. Earlier candidate labels are historical. No new P0/P1 defect established by crown review.

## December 17 recovery

A reached pin could override directions after lift travel. Repeated Enter could act on a newly focused confirmation. A distant lock could keep allies from attacking reachable enemies. See #424 for reproductions and integration checks. The first Chrome run exposed an obsolete test pin in the current room. The fixture now uses the real map command and verifies the pending destination before checking silence.

Follow-up regressions cover an incapacitated guide, a stale spell target, malformed equipment slots and stale quest loot flags. Extreme close-ups still crop the giant and the face and materials need further work.

## Entrance, timing and recovery • 17 December 2026

- P1. From spawn, aiming at Fendur or Orbo used to let E awaken Pordum. The action now waits for an approach. EntranceAim covers each recruitment order with reloads.
- P1. The pillar and barrel at (36,59) could hide all but one actor after X. Keep the full roster even when no standard slot fits. TightRally checks four clear stations at the corner. Scenery can still obscure a turn and forced slot failure can temporarily stack spirits.
- P1. A late counter in the Chapel of Teeth killed the skeleton at 50 Hz but left it alive at 120 Hz. RiposteExpiry checks both sides of the contact deadline and RiposteHint checks that the double damage prompt closes in time.
- P1. A sweep delivered as small deltas could leave tracking locked. TrackingInput exercises mouse lock, manual drag, touch and jitter.
- P0 recovery. A damaged save with seven strikes and no victory could never finish the rite. RitualRecovery covers invalid and valid primary and checkpoint counts, victory reload and one XP award. Reproduced with constructed damage only.

## Return journey • c18c878

- Constructed damaged saves could hide the altar via stale loot or crash the journal via null XP. RitualRecovery and ExperienceRecovery cover both save paths. XP recovery uses the level minimum. When both values are missing, unanimous brother HP gains recover the level. Conflicting gains fall back to level 3.
- TrackingInput covers one held drag split by 300 ms after a counter. Independent pointer-lock sweeps still expire. GiantEncounter keeps a normal approach clear through Slam and preserves dodge and escape.
- CompassDistance covers routes on III and X where straight-line distance grew while following the arrow. The estimate uses room centers and excludes local obstacles. RitualInventory checks return lifts and altar status instead of a descending stair on X.

## Vault trail candidate • 37d0a27

- BarrelClearance covers casks clipping northern pillars and displaced saved actors. StealthSearch covers 42 guarded supply rooms where F could roll before combat but E had no prompt. The regression exercises the eastern guard on II and keeps ability checks first.
- GiantEncounter covers a stationary player after dodging through the Fire Giant. The previous overlap persisted through the next swing. Remains and VaultTrail cover bone interactions, solo exploration, optional pins and distinct guard post names.

## Creature and navigation candidate • 8727f05

- Movement from off-centre remains could snag on the pixie, toy, door or chest. VaultApproach checks walk and sprint at 30, 40, 50, 60 and 120 Hz. RelicReturn protects the near-straight path past the chest on IX.
- The full company intercepted stick movement on 1024 × 768 touch. Browser smoke now checks native emulated gestures on two tablet layouts. Physical devices still need testing.
- DrawRune covers invalid focus on primary and checkpoint reload. Preserve valid counts and digit strings, clamp finite values to whole slots, and default unreadable values to zero.

## Book I follow-up • 17 December 2026

- #443 at cf27f9d. Mixed cached versions could hide Pordum’s prompt with a script exception. The hint tolerates an older world module. PropPriority covers selecting bones without spending a flame in four halls and using the pressure plate beside the stealth check in Widow’s Walk.
- BagRecovery covers a partial inventory that credited missing counters as NaN and persisted null after spending a search. Only known counters are normalized. Missing supplies start at zero.
- RoyalGuard covers a maul contact in the same simulation tick as an earlier boss strike. Compare contact against the ward at tick start so the enemy update cannot subtract the elapsed time twice.

## Worg Pens • 17 December 2026

- A saved warg with XP “126” could concatenate a reward onto Macar’s experience and take him from level 7 to 10 in one action. Missing XP could spend food and save null experience. FoeXPRecovery restores malformed values from the campaign monster table for peaceful and combat rewards. Valid custom amounts survive.

## Room flag recovery

A non-null primitive in a saved floor's awake, traps, open or vaults map passes the former structural check. Writing a room flag on alert, disarm, opening a passage or taking treasure then throws in strict mode. Validate every floor before loading. Preserve missing and null legacy defaults, indexed arrays and existing recovery behavior. Candidate on codex/room-flag-recovery. Verify backup XP, rejected bytes and subsequent combat alert in CI.

## Companion timer recovery

A truthy primitive combat record or primitive combat.kin throws during kinStep when a companion joins combat. Reproduced with the original method for true and three invalid clock values. Reject unusable combat records via existing recovery. Repair individual cooldowns on reload, retaining valid timers and encounter progress. Branch codex/companion-clock-recovery. Verify backup bytes, retained cooldowns and the next companion step.

Independent review identified finite timers too large to decrement. Use the actual attack and prayer durations as upper bounds. Preserve exact endpoints and reset impossible timers on reload.

## Queen Hall and touch inputs • 17 December 2026

- ART-QUEEN, P3. Lock onto the Floor III Queen from either approach and step within pouncing distance. The previous aiming point sat above her eyes, hiding the bite. QueenTracking and QueenBite cover near and far tracking, attack poses and the fall.
- CTRL-TOUCH, P1. Coarse-pointer combat displayed keyboard hints. TouchHints covers the corrected hints. Before the touch ambush fix the only active Sneak modifier was C. Ordinary foes also detected sneaking players at 3.1 m, before the maul could reach them at 2.78 m. TouchSneak, SneakHelp and SneakAmbush now exercise the gesture, interruption, actual approach, surprise damage and alarm rules.

### WebGL loss during play · 17 December · P1

On 1a984aa1, dispatching context loss and dismissing the pause dialog advanced the simulation from 0.05 to 0.10 seconds before restoration. Keep play paused and block commands until the scene has rendered again. Leave the dialog open for deliberate resume. Deterministic listener regression failed before and passed after. This simulates the events without inducing a hardware reset.

### Manual checkpoints after a failed autosave · P1 · 17 December

On 71a15b6 a transient failure writing either automatic slot disabled Save checkpoint for the session even after storage recovered. Allow an explicit checkpoint attempt while retaining the guards for interrupted reads and unread checkpoint data. The menu warns about the automatic write failure. Both injected failures reproduced before the fix. All ten local checks across InterruptedRead, StorageRecovery and CheckpointRetry passed afterward.

### Missing enemy coordinates · P1 · 17 December

Deleting a saved goblin’s x coordinate left it unplaced after reload and twenty combat ticks. Reuse the encounter’s formation when a home position is damaged. Recover an invalid current position without moving a valid pursuer back to its room. Independent review caught stacked goblins in the first fallback. The revised paired test and all 122 living enemies in a ten-floor fixture recovered their original positions. Local campaign passed. No save format changes.

### Maul contact after combat ends · P0 · 17 December

A goblin beyond its pursuit limit turned back during the 0.2 second swing. Combat cleared before contact and a low roll tried to read pixie dust from null. Reproduced twice independently with seed 22. Only check the reroll when combat still exists. The regression checks an open miss and a sidestep into doorway cover. Local integrated subset passed 52 checks. The encounter matrix matched a1710fb.

### Stranded foes in damaged saves · 17 December 2026

On 997ea70, a Floor I goblin saved at (55, 23) inside stone or at (1648, 0) outside the map passed the room lookup. Another goblin missing a coordinate could reappear on top of a pursuer. Repair unwalkable positions after legacy scenery migration. Check only moved foes for occupied ground once the entire floor is loaded. Keep valid chasers, patrol points, health and rewards intact. StrandedFoe covers both save orders, player occupancy across all floors, fire giant clearance, a legacy brazier overlap and reload stability.

### Endless initiative rolls during retreat · P1 · 17 December

A goblin just beyond the 19 m pursuit limit rolled initiative 100 times in two seconds and never returned. Suppress passive detection during withdrawal while either actor is beyond that limit. Resume detection when both return. Direct attacks remain enabled. With the extra rolls gone, Chrome fixture seed 2 misses. Keep that miss and use seed 1 for the hit and covered swing. Local regression passed before and after reload. The 480 encounters and six campaigns matched a1710fb.

### Companion jumps during retreat from Goblin Watch

On f611de7 Fendur jumped on frame 93 at 30 Hz. Visible spirits with a formation slot now walk through disengagement, including the returning guide. A planted turn no longer counts as a blocked step. CI caught a missing-slot regression on 7965a89. Restored normal regrouping when no rank fits. All 80 local first-person tests including RankRetry and CompanionSprint passed and the encounter matrix matched baseline. Browser verification pending.

### Orbo's shield lost on combat reload

On 59edae8, hiding the page half a second after casting in Goblin Watch spent one focus and discarded four seconds of protection on resume. Optional combat.orboSeconds preserves remaining simulation time during combat only. Active area warnings retain their own validation and grace rules. Local tests covered consecutive reloads at 30/60/120 Hz, invalid and absent values, and immediate reload after a protected gallery impact. 87 local tests passed and encounter matrix output matched baseline.

## Shield on the first combat frame · 17 December 2026

Cast Orbo’s shield at the Ruby Door before walking into Goblin Watch. Saving as initiative began lost about three seconds of protection because the timer update ran before combat existed. Record the remaining duration when initiative creates combat. ShieldEntry exercises pagehide and startup at 30, 60 and 120 Hz and checks that the rune is paid for once.

### Entrance recruitment flags on resume

Text "false" and "0" counted as recruited, removing a fallen brother before the player could awaken him. Normalize explicit boolean strings and binary flags when loading. PlayHarness checks all four brothers, stale loot markers, the rising animation trigger, one XP award and a second load. Local integrated subset passed 194 checks and the encounter matrix matched baseline.

### Checkpoint replacement during load confirmation

A second tab could replace the checkpoint while confirmation was open and silently load that expedition instead. Missing, unreadable and interrupted reads gave no response. Compare the stored text with the confirmation snapshot and leave the active expedition unchanged on failure. Death-screen failures return to retry options. Five PlayHarness cases cover interruptions, external replacement and successful retries. Local integrated subset passed 214 checks. Browser verification pending.

### Rune selection during recovery

Opening the rune picker during a maul swing, dodge or stun showed enabled abilities that closed the dialog without casting. Use the same recovery timer as combat, explain how to resume and keep unavailable keyboard choices in the picker. Four new cases cover desktop shortcuts, touch portraits and casting once recovery ends. Integrated local subset passed 224 checks with the pending checkpoint changes. Encounter matrix unchanged.

### Quick rune feedback during recovery

Q and the Rune button silently ignored a cast during a swing, dodge or stun. Report the longest remaining delay rounded up to a tenth of a second. Keep held attacks quiet and leave focus untouched. QuickRune tests both controls, overlapping delays and normal targeting after recovery.

### Poison after retreat

The poison warning vanished when combat ended even though damage continued. Display the camp shortcut until the effect clears and explain the cure in the camp dialog. Keyboard and simulated touch checks cover a two-HP retreat with and without a ration. No change to poison or healing rules.

### Damaged camp story history

Non-array tale history could throw during camp preview or rest. Reset only malformed history on load. Four damaged saves and one valid history passed camp checks, including no duplicate Fendur tale. Local subset passed 276 checks and encounter matrix matched baseline.

### Saved compass markers

A damaged marker could cause a day 27 expedition to load as day 1. Text markers could disappear from the map while still controlling the compass. Validate the room before lookup, clear reached or invalid markers and retain valid numeric strings as room numbers. Seven regressions cover progress, map visibility, one-click removal and automatic guidance.

### Damaged retry history

A day 12 defeat with an invalid embedded retry could load a different expedition’s day 30 backup. Only legacy primary saves without retry metadata may use that backup. A living fight with invalid history retries its own checkpoint. A fallen party without a usable retry stays on the defeat screen. InvalidRetry covers both cases across reloads.

### Repeated save on tab closure

Chromium run 50188354597 reported a stale pagehide overwrite. Delayed reads reproduced redundant writes on closure, blur and visibility change. Independent QA caught an unchanged first blur too. Compare against the last observed primary before replaying identical snapshots. Quota tests now change the camera or inventory before forcing failure. The two-tab test is unchanged. Integrated subset passed 335 checks. Concurrent changed writes remain a risk.

### Maul aim on small enemies

A rat 1.4 metres away could show an in-range reticle while a level swing missed above it. Resolve maul aim once for the reticle, opening and riposte cues. Mouse and touch simulations verify lock-on brings the rat into reach. A suspended Matron cannot trigger a counter cue.

### Survey with an obsolete vault marker

A saved open seal in a room without a secret wall threw during map rendering. Check the room geometry before reading seal coordinates. Keyboard and simulated touch checks retained the real vault marker and both saved entries. Local subset passed 356 checks.

### Bronze tooth after reload

Noz paid 50 gold when a saved bronze tooth flag contained the text “false”. Decode the bronze, dust and toy flags alongside altar preparation. TradeFlags checks that two attempts at Noz pay exactly once for a real tooth and never for an absent one.

### Buried cache progress

Text stage “2” incremented to “21” and skipped the reward. Decode saved digit strings before digging. CacheProgress checks each stage across reloads, including completed caches. Previously exhausted records remain spent because reward history is unavailable.

### Safe slot after a failed primary write

Reset and timed autosave could replace the fallback despite a failed primary save. Battle entry also wrote the fallback first. SafeWriteOrder forces quota errors on all three paths and checks for no fallback writes until storage recovers. This does not make cross-tab writes atomic.

### Dispersed combat guide

Cycling after a guide fell in battle selected solo travel because the missing guide had no index in the living roster. Resume with the first living brother. CombatGuideCycle verifies keyboard and simulated touch selection, retained fighters and explicit solo travel.

### Legacy save flags

A padded or mixed-case false value could send a live expedition to the death or victory screen, prepare the altar or unlock stairs. Normalize recognized Boolean strings while retaining unknown values. Seven checks failed before the fix. All 438 first-person checks passed afterward with an unchanged encounter matrix.

### Saved enemy appearance

Reproduced a first-frame texture crash with a saved live orc missing its art key. The local Node canvas probe renders after recovery. Restore the campaign art and spawn size only when missing or invalid, with generic goblin art for unrecognized keys lacking art. Four enemy cases preserve wounds and custom appearances. Combined local staging passed 441 checks with unchanged encounter matrix.

### Combat timer recovery

A malformed stagger timer crashed the first enemy step after load. ResumeGuard reproduces it with a Slam due in 40 ms and a 125 ms frame. Keyboard and simulated touch taps now parry successfully. Preserve intact windows and absent optional fields. An initial repair added keys to valid saves and failed checkpoint and position checks. After restricting repairs to existing keys, all 455 combined checks passed and the encounter matrix matched.

### Enemy health recovery

A null HP value counted as a defeated ruby guardian on reload, unlocking the lever and granting XP. Missing HP could instead leave a foe unable to die. Rebuild unreadable health from the saved maximum or campaign defaults. Preserve valid wounds, explicit defeats and variant caps. FoeHealth checks lever progression and one-time XP. Combined staging passed 461 checks and the unchanged encounter matrix.

### Compass startup freeze

A saved yaw of 1e20 made the compass tick index equal to itself plus one. The first HUD loop could never finish. Normalize out-of-range headings on restore, keeping ordinary bearings unchanged. The regression checks tick advancement without running a potentially infinite loop. Four extreme values booted through PlayHarness and advanced frames. Combined staging passed 475 checks with unchanged encounter results.

- REL-01 • Extreme finite enemy cooldowns prevented attacks indefinitely after reload at 30, 60 and 120 Hz. SavedAttackCycle now checks recovery of cooldown, stagger, flash, recovery and reset step against normal Slam and Sweep timing. The restore path accepts up to 60 seconds for legacy variants. Local combined suite passed 767 checks with unchanged encounter results. Browser CI and Pages pending.

- REL-01 • An invalid Bless value crashed the HUD at startup outside floor IV. A numeric value also displayed a permanent false bonus. SavedRallyHud covers both cases and persistence after pagehide. ChiefRally retains the valid floor IV encounter. Combined staging passed 776 checks and unchanged encounter results. Pages 50211335804 deployed the extreme combat timer fix at 81d6bc1.

- FIGHT-01 • At 23 stamina a held block said Guarding against a 24-cost Slam. At low stamina a timed parry incorrectly advised releasing Block. GuardCostHint covers both layouts and the threshold. Eight failures before correction, 799 combined checks passing afterward with unchanged encounter results. Pages 50212895797 deployed saved actor pose recovery at 6e5f98d.

- NPC movement • ReturnPivot reproduced an immediate backward step at 30, 60 and 120 Hz after pursuit ended. Returning enemies now turn in place on reversals. HallReturn and PursuitReturn still pass alongside combat footwork. Combined staging passed 804 checks with unchanged encounter results. Pages 50213957783 deployed #608 and #610 at 5acdeb2. Local DNS prevented direct live file comparison.

- Maul animation • GuardToMaul reproduced a roughly 188 canvas pixel jump from full guard on attack or cast. The rig now follows guard release through windup and retains 115 units between grips. Eight red cases passed after correction. Combined staging passed 831 checks with unchanged encounters. Browser CI pending.

- CTRL-01 • Compact party layouts hide companion health text and bars. A CSS healing cross now identifies dispersed spirits without modifying artwork. Browser cue and tap checks pending. Chrome 50215995895 confirmed both hands and the maul head remained visible through guard, windup, release, contact and recovery on laptop and emulated phone.

## Excavation recovery and guard · 18 December

Fractional saved digs produced invalid soil geometry and could skip the cache payout. Restore whole completed scoops within 0–3 and keep unreadable spent records closed. Raising guard mid-scoop also displaced the head by 357 rig units in 10 ms. Blend guard over the active stroke. CacheProgress and DigSequence cover reloads, rewards and both motion settings. Verify simultaneous touch controls on a physical device.

## Portrait quest clearance · 18 December

At 320×568 the opening objective overlapped Macar by 22.8 px. Let quest lines and the optional talent button size the exploration HUD row above the party and notices. The Chrome guide check now measures clearance and restores its viewport. A seeded full party with a talent point left 6 px above the stick in the simulated 375×520 view. Verify with physical touch.

- REL-01 • AltarCount reproduced a journal reading of five altar teeth instead of one from a restored list with duplicates, overlap and invalid entries. Count distinct known teeth outside the pack before ritual preparation. Preserve both saved lists. Combined staging passed 866 checks with unchanged encounters. Verify Chrome CI and Pages.

- CTRL-01 • QueuedScoop reproduced invisible digging when the input landed during a longer attack or rune. Delay only the animation clock until the swing ends. Six regressions passed at 30, 60 and 120 Hz. Combined staging passed 876 checks with unchanged encounter results. Verify Chrome and Pages.

- REL-01 • ResetConflict reproduced an out-of-context reset command overwriting progress in the input harness. Accept it only in the reset dialog. Native stale event delivery remains unconfirmed. All 11 focused checks passed, including quota failure and changed saves. Verify Chrome CI and deployment.

### Dismissed checkpoint controls · 18 December

DismissedCheckpoint reproduced three stale commands in the harness. Save replaced a day-five checkpoint, while Restore and Retry rolled back a day-nine expedition. Require the matching dialog and a fallen hero for Retry. All three regressions pass in staging. Native stale delivery remains unconfirmed.

### Restored boss roles · REL-01

SavedBossRole reproduced false victory after killing a reloaded escort on floors 2 and 10. Deriving the boss role from the campaign key prevents that reward and restores victory when the actual king lacks the marker. Both cases pass locally.

### Movement after dodge

DodgeStride reproduced lost movement at 30, 50, 60, 120 and 144 Hz. Split the final step at dodge expiry. SprintRecovery verifies no sprint charge during the dodge and proportional cost afterward. Combined staging passed 1004 checks with unchanged encounters.

### Graphics restoration retry

ContextLoss reproduced two exceptions after a simulated WebGL restoration event. An interrupted prepare or render previously left the game paused indefinitely. Both now recover through Retry graphics and deliberate Resume. Physical device loss remains unverified.

### Canceled Rest and Bone Crown actions

DismissedChoices simulated delayed button commands on desktop and touch. They spent a ration or broke the crown after closing the dialog. Require the corresponding dialog before applying either choice. Four local cases pass. Native stale event delivery remains unconfirmed.

### Keyboard tracking · P1 · 18 December

TrackingChoice reproduces Track switching to a nearby goblin while displaying an orc. Prioritize the displayed foe within 14 m and keep wide acquisition otherwise. Refreshing the incoming warning discarded keyboard focus on Track. TrackingFocus exercises a moving fire giant warning and switching to Release without moving focus away from unrelated controls. Browser QA checks two Enter activations in a pursuit.

### Stale patrol mode during a committed attack · P0 · 18 December

ChaseRecovery reproduced a first autosave replacing the pre-fight retry for both idle and returning orcs with a valid pending Slam and missing combat state. Let a validated windup on a living foe restore pursuit before selecting the retry. Verify that a normal returning patrol still permits camp.

### Reconsider an encounter · 18 December

WorgBait reproduced stale actions through Play listeners after dismissal. Require the same open approach and room for a roll or ration. Mismatched actions leave the new offer open. Native delayed click delivery has not been observed.

- CTRL-01 · Holding Dodge across a stick release and regrip kept the earlier direction. TouchToolbar reproduced a wrong-way roll and stale direction after cancellation. New stick contact clears the snapshot. Check on a physical phone by reversing the stick before releasing Dodge.

- Shield wall · Reloading outside combat after casting lost protection while keeping the focus cost. ShieldResume now checks consecutive reloads and rest. Peaceful saves carry remaining seconds separately from combat and area warnings. Check on phone after backgrounding between cast and first enemy contact.

- CTRL-01 · A distant approach replaced the local touch prompt for the chest, Noz, the second tooth and the ruby even after clearing the room. PropPriority checks both keyboard and touch actions at all four positions. Confirm paired buttons fit on a narrow physical phone.

- WORLD-01 · Numeric or textual spent flags could relight both braziers after reload, granting a second rune. BrazierRune checks spent and available pairs. All 33 chambers across ten floors agreed with candle directions for eight flag encodings.

## Poison after a fight without retry history · 18 December

MissingRetry reproduced losing the only living autosave after a fatal dose. Keep the loaded state as Retry checkpoint when no history or eligible backup exists. Both primary and manual fixtures retain two HP, one second of poison and day 16 after defeat and reload. A one-millisecond dose killed Macar again before any input. Retry now opens the ordinary camp choice outside combat when remaining poison could kill him. Time and supplies stay unchanged until confirmation. Tested both ration states and 16 cancellation and retry paths from 30 to 240 Hz. Verify on a phone that the camp choice is reachable.

## Drow poison refresh · 18 December

On 7780d0a an earlier drow bolt could reset poison and still charge the previous dose. That killed Macar at 30 Hz while he survived at 120 Hz. DoseBolts covers both dose boundaries, three movement directions, resisted and successful poisoning, and ties at 24–480 Hz. All 540 cases now agree with the event order.

## Action recovery · 18 December

At exactly 1.45 seconds, a drink could still show 0.1 seconds and refuse input. Dodge also kept a fractional remainder in saves. ActionDeadline checks both the last blocked frame and the first available frame at 60–300 Hz. Apply the same rounding tolerance used for combat contacts before checking actions or writing saves.

## Final altar strike count · 18 December

RitualRecovery reproduced six completed strikes resetting to zero when a prepared save held “06”. Read digit strings consistently with other saved counts. Both primary saves and manual checkpoints preserve progress, require the final strike and award victory XP once. Unprepared altars ignore stale counts.

## Empty guard · 18 December

EmptyGuard checks two incoming bolts 12 ms apart. Spending the last 10 stamina now drops Block immediately, preventing a false stun at 30–60 Hz. Verify two rapid impacts with a held touch guard at 10, 11 and 20 stamina.

## Guard recovery · 18 December

GuardDeadline caught up to 15 ms of extra stun after a 5 ms impact. Melee and projectiles now use contact time when saving and ending the 560 ms guard break. Check a mid-stun reload while holding Block on hardware.

## Music fallback · 18 December

ScoreDevice reproduced a rejected startup promise when both the decoder and synthesizer failed. Missing voices can resume on the next score update. A completely unavailable synthesis graph leaves music silent until reload. Test a device route change during combat on hardware.

FullscreenFailure covers both directions with throws, rejected promises and legacy void results. Verify exit while browser permissions change and confirm Menu reopens on hardware.

PenRelease checks that lifting the tip ends an attack, guard or camera drag with the barrel held. Verify both release orders using a physical stylus.

TalentRecovery reproduced lost training when all three ranks were stored as single digits in text. Verify Iron lungs remains capped after loading a rank-three checkpoint. Existing numeric ranks are unchanged.

StaminaDelay reproduced missing recovery on the frame a rune finishes with Block held. Check the meter stops when the maul rises on a low-refresh display.

StaminaMeter checks crossing both Strike and Dodge marks in either direction within the HUD refresh interval. Verify meter and action hints while alternating sprint and recovery on hardware.

DoseBolts verifies the first poison dose two seconds after projectile contact across reloads at seven rates. Check the poison cue and health change after a spider bite or drow spell on hardware.

StorageRecovery covers a missing primary and truncated safe slot. Preserve the original safe bytes before autosaving, or pause writes if recovery is occupied. Check recovery messaging in a disposable browser profile.

LingeringPoison checks the remaining risk on the damage frame, including expiry 6 ms after a HUD update. Verify that the camp hint clears as the final dose lands on a phone.

- Held Block at zero stamina froze regeneration on a different fraction each frame rate. QueuedGuardPose checks the first visible point across seven rates, with and without sprint, and preserves fresh fractional parries. Verify the transition on a touch device.

- Ruby stair · QuestCompass and SavedGuardianRole cover contradictory exit flags and altered enemy keys. An occupied ruby room keeps the lever locked. If the occupants have lost their guardian identities, clear them and touch the ruby again to summon the guardians. Verify this recovery path on a physical phone.

## Ogre Cave · 18 December

On codex/nest-guard-recovery, GoldenNest reproduces an early 90 gold pickup after loading a stale clear marker with living guards. The nest now checks the surviving roster and retains the marker to prevent another room bonus. Standalone Chromium showed the pickup prompt only after clearance at desktop and emulated phone sizes. Next check the guarded approach on a physical phone.

## Patrol movement after loading

PatrolTurn and RestoredFoeGait reproduce oversized finite motion values that freeze patrol turns or erase a 5 cm stride. Restore the spawn phase and reset unreadable travel distance while preserving normal saves.

## Delayed pack actions

DrinkRecovery checks that a delayed ale or potion activation after leaving the pack preserves inventory, health and cooldown. The HUD potion shortcut remains available during play.

## Mixed browser caches

GalleryCue reproduces a missing canDodgeThrough during lightning, flare and breath. Keep movement advice until the world script provides dodge timing. Verify after a warm reload between releases.

## Checkpoint availability during conflicts

StaleTab checks menu advice when a newer autosave or write failure coincides with a failed checkpoint read. Reopen the menu to retry. Verify recovery with two browser tabs.

## Goblin escort sighting

GoblinFlight checks that the fleeing King reports Macar to his guard behind the south pillar and preserves the previous report when the north pillar hides Macar from both.

## Awakening beside a pinned route

AwakeningCompass checks visible and accessible directions when Talpor is within reach and the compass points to a map pin. Clearing the pin restores guidance to Fendur.

## Short stick movement with keyboard sneak

TouchSneak covers both release orders for C and a stick drag completed between frames. A 30 ms stride now travels 0.0504 m once without spending stamina. Check on a touchscreen with a keyboard attached.

## Brief strafes with keyboard movement

BetweenFrames checks a 30 ms touch strafe while holding W or Up. Displacement matches the same gesture with a frame at release. Check on a tablet with a keyboard.

## Changing pace during a short drag

BetweenFrames checks a 60 ms stick drag split between walking and sprinting before release. Both orders preserve distance and stamina. Cancelling discards the unsampled drag. A late sprint preserves recovery before and after the gesture when its timestamps fall inside the frame.

## Companion retry timing

SavedKinRecovery compares uninterrupted combat with reloading after a lost target or redundant prayer. The saved clock retains the full remaining recovery while the live retry timer stays at 350 ms.

## Combat checkpoint retries

SavedKinWind checks pagehide for embedded and fallback retries and manual loads from the menu and death screen. Validation consumes the saved companion actions when rebuilding the formation. Keep that expedition for play and capture its active attacks when remembering the retry state.

## Disabled drinks during lethal poison

The Pack put its cooldown below equipment while urgent drinks appeared above it. LingeringPoison checks that the warning explains recovery once before the buttons on both input layouts. Verify a manual Pack opening during drink recovery on a small phone.

## Held Dodge during pause

ConfirmKeys checks that repeated Space cannot arm a newly focused dialog button. Fresh Space still activates the button. Verify with keyboard focus on Reset and cancel the confirmation.

## Missing party health limit

HealthLimitRecovery checks two loads after one missing or null HP limit with a numeric level. Preserve current health and inventory. Multiple missing limits, missing current health, a missing level or an object limit still use backup recovery and retain the rejected bytes.

## Lost footsteps and impacts on partial stereo support

A browser exposing a failing stereo panner dropped the whole noise cue. Play now routes directly to the intended mixer bus if placement fails and releases partial nodes on playback failure. MonoAudio exercises the graph and mute behavior. Check spatial balance with headphones on a physical phone.

## Tracking feedback between HUD updates

TrackingFrame advances the controller in 8 ms steps and checks the first frame inside and outside the attack arc. Reticle and casting cues previously waited for the next timed refresh. Check the transition during live pursuit on a high refresh display.
