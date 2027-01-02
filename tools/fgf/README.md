# First Great Fight diagnostics

Run these opt-in tools from the repository root. Record the commit beside every output. No balance result is a release threshold.

## Check Chapel recovery through the renderer

From the diagnostics checkout, pass a trusted opt-in duel checkout containing FighterFixture and startChapelDuel.

```sh
node tools/fgf/recovery.cjs /path/to/duel > recovery.jsonl
node tools/fgf/recovery.cjs /path/to/duel --check > checked.jsonl
```

Each line follows one solo seed (22 or 44) at 20 ms steps. The script reacts to model commitments after 400 ms, uses a lateral dodge, and withholds Strike to see the full opening. It samples ordinary recovery (null offset), then the first earned opening through expiry (offset in ms). Keep both closing attacks represented if the seeds change.

The probe runs the actor dispatch from View.js on a flat floor. Hybrid and Prototype rows measure mesh radius from the actor, maximum height and blade tip height in metres at both mesh densities. Painted rows record lean, signed vertical scale, width scale and horizontal travel in metres for the sprite transform. Compare normal and reduced motion (quiet). These are geometry measurements without projection, lighting or visibility tests.

The optional check exits nonzero after emitting the records if a mesh exceeds 1.6 times actor size in radius or height, or a sprite moves over one actor size or has nonpositive scale. These generous diagnostic limits catch gross distortion on preview b42c66a1. They do not establish that the blade drops promptly or that a player recognizes the opening. Inspect the tip trajectory and compare with the visible-cue trials.

## Measure skeleton steps after a dodge

The stationary pose check can miss a sliding foot. Use the same trusted duel checkout and standalone for both commands, with the Chromium setup below. The default pair includes a stationary control on seed 22 and a moving approach on seed 44.

```sh
node tools/fgf/visible.cjs /tmp/chapel.html full 20 > full.jsonl
node tools/fgf/gait.cjs /path/to/duel full.jsonl /tmp/chapel.html > gait.jsonl
```

For repeated heavy attacks, append `--seed 876` to the first command before the redirect. Keep the build log separate from the JSON lines. The probe selects normal 20 ms solo wins under `full`, requires paired keyboard and touch records, checks the standalone hash and embedded Play, View and Underworld sources, then replays button edges in PlayHarness. It checks attack timing, outcomes, lethal contact and the final combat state. Touch uses simulated pointer handlers, so the original browser run supplies the input and layout evidence.

Each row covers both Hybrid mesh densities. The probe checks that each ankle connects to its shin and that both densities agree. Distances are horizontal world metres except for vertical lift. Times are frame ends in milliseconds.

- `windPath` gives body and both ankle paths during consecutive windup frames. `unflaggedPath` measures body travel while the walking flag is off.
- Each entry in `bouts` starts when the walking flag turns on. `firstMove` excludes movement up to 1e-9 m. A flag can precede real movement or end without any movement.
- For each foot, `lowPath` and `lowRoot` compare ankle and body travel on moving ticks where both ankle heights match their reduced-motion reference. This estimates support without proving ground contact. `relativePath` measures ankle travel relative to the body on all moving ticks.
- Compare `startShift` and `stopShift` with `startRoot` and `stopRoot` to find sudden changes when the body is still.

A missing moving sample across the file, walking without lift or relative stride, movement outside the walking flag, or drift during windup fails this fixture. Slide and transition distances are diagnostic. Review visible motion separately before setting an artistic threshold.

## Respond to visible Chapel warnings

Use a standalone built from the opt-in duel revision (first tested against #1554 b42c66a1). The probe lives on a separate branch. A normal campaign build without the practice dialog cannot run this trial. From a checkout with the duel code, build the standalone. Then run the probe from this checkout with Node 22+, Chromium and puppeteer-core 24.15.0.

```sh
# In the duel checkout
node tools/build-first-person.js /tmp/chapel.html
# In the diagnostics checkout
export CHROME_PATH="$(command -v chromium)"
export BUNDLE=/tmp/chapel.html
node tools/fgf/visible.cjs "$BUNDLE" all 20 > trials.jsonl
```

The first two optional arguments select one policy (default `all`) and a simulated frame step of 10, 20 or 50 ms (default 20). Each of the six standard policies runs seeds 22 and 44 with keyboard and emulated touch on both fixtures. Each trial launches a fresh offline page at `first-person.html?duel=chapel&graphicsOnce=software`. Solo uses the preview's locked target. Room restores both original Chapel actors from the floor after initialization, before the first simulation step. Only the locked target uses duel rules. This is a synthetic interference test, not an alternate campaign mode.

Use `--seed 876` to replace the default pair with one unsigned 32-bit expedition seed. The standard policies run both inputs and fixtures. Use the same seed across policies. Seed 876 was selected by screening solo simulations for failures of both alternating strategies. Treat it as a regression case and keep it separate from estimates of typical play.

Append `--depleted` after the frame step (for example, `full 20 --depleted`) to spend all 100 stamina just before the first simulation step. This uses the game's spend method, including its regeneration delay. The controller still responds to the same HUD cues even if an attempted dodge cannot commit. Compare Dodge presses in `controls` against `evade` in `combat`. These rows include `"setup":"--depleted"`. Omit the flag for the unchanged fresh start. Match the setup as well as the seed.

Append `--sprint` to match the forward run request across devices. For example, compare `skipBlock 50 --seed 404 --contacts --follow-target --rolls` with and without this flag. By default keyboard uses W and the full touch drag requests sprint. The flag adds Shift inside each keyboard W press and leaves touch unchanged. Both rows include `"sprint":true`. The probe checks trusted Shift events separately from the logical forward controls. The game still decides whether stamina and movement allow running. Retry and Fight Again are excluded.

- `held` holds Strike from the opening. `tap` presses and releases it every 200 ms.
- `full` responds to the center Sweep and Slam warnings after 400 ms by default. It holds Block until the warning changes or taps neutral Dodge for a right sidestep in the marked duel. After a dodge it moves forward using the target panel. A fresh Strike follows the center Counter prompt by 120 ms.
- `noBlock` and `noDodge` skip the named action. They also try a strike 820 ms after the latest attack warning, unless guarding or superseded by another warning. `noCounter` uses both defenses and never attacks.
- `skipBlock` and `skipDodge` isolate the missing defense. They use the full controller without the named press, including no forward step after a skipped dodge. A defense deadline still releases forward movement. After a Dodge attempt the usual range-based return remains. Only a visible Counter can schedule Strike. Compare each with `full 50 --seed 404 --contacts --follow-target --rolls` using the same flags. Repeat on seed 101. These opt-in trials leave `all` and `--comparison` unchanged.
- Run `counterExit 20` separately from `all` to defend both ways and tap Strike on the first sampled frame after each visible Counter prompt disappears. A Counter that moves to the second line under an incoming warning stays visible. A held guard takes priority over the tap.
- Run `lateCounter 20` to wait 1600 ms from the first visible Counter prompt before attempting Strike. Reappearing prompts leave a pending deadline unchanged. A held guard takes priority and skips that attempt. This delay is a test input only.

Compare both with `full 20` using the same seed and device. Check press time, swing aim and contact separately. The counter flag records the commitment at press time. A swing can still be deflected as it lands. A timeout, missed target or rejected press alone cannot prove a late hit was guarded.

Deadlines round up to the next frame. The controller reads in-viewport HUD text and warning meter resets, never the internal wind timer or counter flag. Logs verify trusted key and pointer events. Combat entries distinguish actual swing and dodge commitments, contacts, damage and attacker identity. Times are sampled at frame boundaries. Visibility checks cover DOM style and bounds, not pixel occlusion, human recognition or hardware latency. Keyboard W walks while a full stick drag can sprint. Compare outcomes separately by device.

Each JSON line includes the standalone SHA-256. Record both revisions too. Match by seed, fixture, input and frame step. Actor actions can change who consumes a random draw. Six seconds is a checkpoint. Count only `kill` as a target victory. Separate `death`, `other-kill` (the default probe stops on a different kill) and inconclusive `timeout` at 30 seconds. Check for a defended Sweep and dodged Slam before accepting a fresh counter. Keep human challenge, enjoyment and voluntary replay separate.

To compare earlier and later defenses on the same visible warnings, run `node tools/fgf/visible.cjs BUNDLE full 50 --seed 404 --contacts --follow-target --defense-ms 250`. Repeat with 300, 350 and 400 and with seed 101. Use this option with `full`, `aligned`, `alternateBlock` or `alternateDodge`. Supply a positive integer up to 1000 ms divisible by the frame step. Each row then records `defenseMs`. The option changes the wait before Block or Dodge only. The Counter delay remains 120 ms rounded up to the next simulation step.

To compare an ordinary block with a parry while keeping dodge timing fixed, run `node tools/fgf/visible.cjs BUNDLE full 50 --seed 101 --guard-ms 150 --defense-ms 400 --secondary --warnings --meter --stamina --contacts --follow-target --openings`. Run both 150 and 400 ms guard delays on each seed, 101 and 404. Only explicit `full` accepts `--guard-ms`. It overrides the guard response delay, uses the same limits as `--defense-ms` and adds `guardMs` to the row. Without this override both defenses use the shared delay. Check `stamina.contacts` for the marked foe’s block or parry and earned opening. A block can cost HP.

Repeat the same command with `--retry-counter` to test a Counter prompt that remains visible through a guard. By default the controller drops a strike due while holding guard. This optional `full` variant waits for guard release and taps once if the prompt is still visible, including when a secondary prompt becomes primary. Losing the prompt cancels both a pending deadline and a deferred tap. A new prompt starts its own delay. Rows record `retryCounter: true`. This changes only the probe. Compare the visible prompt with the actual attack press and resolution before attributing a missed opportunity to the game.

To compare Slam responses, run `node tools/fgf/visible.cjs BUNDLE full 20 --seed 3130 --warnings --warning-angles --meter --contacts --follow-target --rolls --stamina --compact --sprint --dodge-hint --defense-ms 100 --guard-ms 400 --pending-counter --slam-dodge-only`. Repeat without `--slam-dodge-only` and compare both at `--defense-ms 400` as well. By default the visible Slam name starts the wait even during “Stay clear”. With this option, only a continuous primary “Slam · Dodge” starts and sustains the wait. Losing the instruction cancels a pending response. Its return starts a fresh wait. After one attempt, another requires a new attack serial. Human recognition still needs separate testing. Use `full --warnings` without `--secondary` or `--slam-handoff`.

To test an explicit dodge instruction on a Sweep, run `node tools/fgf/visible.cjs BUNDLE full 50 --seed 404 --compact --warnings --meter --contacts --follow-target --rolls --stamina --dodge-hint`. Repeat without `--dodge-hint` on the same build. Compare the room trials on both inputs, then repeat with seed 101 as a control.

The default controller guards a Sweep and dodges a Slam. With `--dodge-hint`, a visible primary warning reading `Left · Sweep · Dodge` or the same instruction from another direction also schedules Dodge. The controller samples the instruction when it first detects the attack or sees the meter restart. A later change to the advice alone cannot reschedule the response. A replacement attack can cancel it. Dodge uses `--defense-ms` even if `--guard-ms` is set. Other advice, including `Step clear`, keeps the default move-based response.

This diagnostic requires `full` and `--warnings` and records `dodgeHint: true`. It excludes `--secondary` because a secondary warning can start earlier with different advice. Check the first differing press in `controls` against its `cues` serial and the resulting `combat` events. A dodge can also change subsequent movement, stamina and enemy actions. Keep deaths and timeouts separate.

Compare the visible warning in `cues` with the actual button press in `controls`, then check the incoming result and damage in `combat`. A cue replaced at the deadline can cancel the press. An early press can also miss the defensive window. In the room the first warning may belong to the other skeleton. Direction alone cannot identify the attacker. Compare outcomes separately from timeouts. These are scripted response delays, not measurements of human reaction time.

### Stamina and guard checks

Run `node tools/fgf/visible.cjs BUNDLE full 50 --seed 404 --depleted --stamina` and compare with and without `--depleted`. The optional `--stamina` report works on single fights, including policies that omit a defense. It does not change the starting balance. Add `--contacts --rolls --follow-target` to distinguish actual damage from a guard deflection or a secondary kill.

Compare `controls` with `stamina.attempts`. Each attempt is a call to Strike or Dodge with balances immediately before and after the call. A new pending swing or a newly active evade counts as committed. A button press can be filtered before the game calls either method. A held attack can make later attempts with no new press. Rejection alone does not establish why the move failed.

Each `stamina.contacts` entry reports the marked skeleton immediately after it resolves a defense. Check the move, result, guard flag, remaining counter window in seconds and stored Sweep and Slam credits. A block can cost HP and still earn credit. Check whether an unguarded hit or a clean miss leaves the guard closed and resets both credits. Earned openings consume both credits. This is post-fight diagnostic data. Only visible cues drive the controls.

### Opening critical checks

Run `node tools/fgf/visible.cjs BUNDLE held 20 --seed 102 --contacts --follow-target --rolls` and repeat with `tap`. For the secondary attacker, compare `noBlock 50 --seed 404` with the same flags. The optional `--rolls` requires `--contacts` or `--grips` and excludes retry and replay modes.

Each entry in `rolls` pairs with the same index in `resolutions`. Check the start and end times, aim and committed `counter` flag together. Just before the simulation step that resolves a maul strike, `nextD20` previews the next seeded value as a d20 without consuming it. An interrupted or pending swing may have no preview. A preview of 20 is only a potential critical. It does not mean a roll happened.

The separate `blows` list records actual player attack calls during that commitment. Each call includes its aim and the ordered `d20` values, including a possible reroll. Enemy rolls and damage dice are excluded. Verify an opening deflection with an empty list, zero damage and unchanged marked HP. A timely marked counter also bypasses the ordinary attack roll, so check its prior defenses and damage separately. These diagnostics are returned only after the fight and never choose a control.

With `--warnings`, each `dodgeDecisions` entry identifies the primary warning at the decision to press Dodge. Read `warnings[warningIndex].text` and use the decision's `ms`, `serial` and `attackSerial`. The index is zero-based. A subsequent warning change can share the same timestamp, including a change caused by the input itself. Compare attempts with `combat` to check acceptance. The separate `hints` timeline records changes in visible bottom hint text, including an empty string when absent or outside the viewport. Hints never drive controls. DOM bounds alone cannot establish occlusion or human readability.

For a separate timeline of the primary warning, run `node tools/fgf/visible.cjs BUNDLE full 20 --seed 101 --contacts --follow-target --defense-ms 300 --warnings`. Use `full` here, `aligned --meter` for the paired comparison, or a meter-only policy with `--meter --wind-path` for the Sweep audit. Compare seeds 101 and 404 at 10, 20 and 50 ms per step. Keep the same response delay across the comparison.

The optional `warnings` array starts at the first sample and records changes in visible primary text, diagnostic source or controller attack serial. Each record lasts until the next record or `end.ms`. For equal timestamps use the last record at that time. A press may hide a warning before impact, so distinguish time visible from time until resolution. The secondary Counter banner remains in `cues`. A change in advice alone does not restart a defense.

For a visible Sweep or Slam the observer samples `incoming()` separately. It reports `target` or `other` only when the actor belongs to the fixture and the move and direction match the rendered text. A mismatch gives `unknown`, and no visible attack gives `null`. The source is a diagnostic inference. The text itself cannot distinguish two identical attacks from the same direction. The controller never receives this field or the extra trace. Compare `controls`, `cues` and `combat` with a run without the flag before drawing conclusions.

To inspect the angle behind a warning, add `--warning-angles` to a `--warnings` run. For example, compare 10, 20 and 50 ms steps on the same build using

```sh
node tools/fgf/visible.cjs "$BUNDLE" full 20 --seed 3130 --sprint --compact \
  --contacts --follow-target --rolls --stamina --warnings --meter \
  --dodge-hint --defense-ms 400 --guard-ms 400 --pending-counter --warning-angles
```

To inspect movement during warning gaps, run the example above with `--wind-path` and change `--defense-ms 400` to `--defense-ms 100`. Repeat without `--wind-path` to check that the controls and outcomes match. This option requires `--warnings`. It works independently of `--warning-angles`.

`windPath` samples the original marked opponent once per simulation step while the windup is active, before the controller reacts. It includes frames with blank warnings and frames where another opponent has priority. `warningIndex` points into the raw warning timeline at that step. The two positions are world coordinates. `aim` is the committed attack direction and `offset` measures the signed angle from that aim to the player in radians. `sight` is the world line-of-sight check. `seconds` and `evade` report remaining windup and evade time. These diagnostics stay outside the input policy. Resolution frames are excluded. Use combat events for contact results.

With `--wind-path` and either `--openings` or `--compact`, the JSONL also includes `counterPath`. It follows the same marked opponent. `step` samples after a simulation step while the window is positive and includes the visible Counter state in `shown`. `strike` samples immediately before a Strike handler call, including attempts outside a window. `due` samples just before the melee step when a pending swing is due to land. It can still be canceled. Compare the committed target in `locked` with live `aim`. Check `combat` and `--contacts` for the actual result. The phases can share a timestamp.

Here `offset` is the signed horizontal angle from the player’s facing to the marked opponent. `pitchOffset` measures vertical aim error relative to the opponent’s height. Both use radians. Check `distance`, `sight`, `stamina`, `evade`, `strikeDelay`, `window` and `stagger` alongside `ready` (the same eligibility check as `openings`). The timing fields are seconds except for `ms`. A positive window alone does not establish reach. To check that sampling is passive, repeat without `--wind-path` and compare controls, combat and end state.

Pipe the trace to `node tools/fgf/returns.cjs`. For confirmed returns from the marked opponent, `movement` measures the interval from the first lost frame through the return frame. Compare distances at loss and return with the maximum distance and its first timestamp. `playerTravel` and `attackerTravel` sum each actor’s sampled movement. `maxAimError` is the largest absolute attack offset in radians. `clearSight` requires sight throughout that interval.

When `counterPath` is present, the offline report includes `counterWindows`. For each marked opening, compare `firstReadyMs`, `firstShownMs` and `firstBothMs`. These are absolute simulation timestamps. Null means the condition was never observed during that window. A null `endMs` means the window remained active at the final sample. An empty array means no active window was observed.

`both`, `readyOnly`, `shownOnly` and `neither` count simulation steps and sum to `steps`. Only the post-step sample before the controller responds counts. A Strike can change the HUD at the same timestamp. The report ignores `strike` and `due` samples for visibility and rejects gaps or duplicate steps. A visible prompt can be secondary. A readiness mismatch alone cannot identify the reason or measure human reaction time.

To compare approaches, use the compact seed 3130 example with `--defense-ms 100`, `--guard-ms 400` and `--wind-path --approach-ms 260` and pipe it to `node tools/fgf/returns.cjs`. Repeat with approach delays of 280, 300, 320 and 520 ms, then repeat this set with `--defense-ms 400`. Changing this delay affects every approach after Dodge. Check the actual windups and outcomes before comparing times.

With `--warning-angles`, each visible Sweep or Slam entry gains a diagnostic `geometry` snapshot. An unmatched source gives `null`. For a matched source, `offset` is the signed bearing from the player’s facing in radians, positive to the right. `guardable` and `seconds` come from the simulation’s current incoming threat. `stamina` is the player’s balance at that sample. A guardable attack can still call for Dodge if the guard is late or stamina is low. The displayed label may lag the simulation. Samples occur only on warning records, so they cannot establish the angle at impact. The controller never receives these fields. Strip `geometry` and compare against the same run without this option before interpreting the trace.

### Measure primary warnings that disappear and return

Use a full replay with `--warnings`. This example deliberately dodges early. Run each seed (101, 404 and 3130) with both approach delays, keeping the build and other options fixed.

```sh
seed=3130
for delay in 280 520; do
  node tools/fgf/visible.cjs "$BUNDLE" full 20 --seed "$seed" --compact --sprint \
    --warnings --warning-angles --meter --contacts --follow-target --rolls --stamina \
    --dodge-hint --defense-ms 100 --guard-ms 400 --pending-counter --slam-handoff \
    --grips --gauntlets --approach-ms "$delay" > "trials-$seed-$delay.jsonl"
  node tools/fgf/returns.cjs < "trials-$seed-$delay.jsonl"
done
node tools/fgf/returns-check.cjs
```

`--approach-ms` sets the delay from a Dodge tap to the next attempt to walk forward. The replay still checks held controls, distance and the visible counter prompt before pressing forward. It schedules the attempt even if stamina prevented a roll. A new Dodge tap replaces a pending attempt. Check the actual forward edges in `controls`. The option accepts a positive whole number of frames up to 1000 ms for `full` only. Omitting it preserves the 280 ms schedule, rounded up to the next sampled frame when necessary. Changing this delay affects every dodge and may change later encounters.

To test a release prompted by visible advice, repeat the command above with the default approach and add `--clear-stop-ms 60` or `--clear-stop-ms 80`. Keep a run without this option as the control. Compare the first differing forward release and the same swing’s resolution before comparing final HP. These short offsets isolate individual frames and do not estimate human reaction time.

When the primary Sweep or Slam warning ends in “Stay clear” while the replay moves forward, the replay schedules a release after the specified delay. This can shorten the current approach. It never extends movement or restarts a defense. A scheduled release still applies if the warning changes before the deadline. Earlier distance, defense and counter stops still apply. Only `full` with `--warnings` accepts this option. Use a whole number of frames from 0 to 1000 ms, with 0 for immediate release. The trace and offline report include `clearStopMs` only when requested.

When the replay includes `dodgeDecisions`, the offline report also lists `dodges` in press order. Older traces omit this field. Each press retains the indexed primary text even if the HUD changed again at the same timestamp. A match requires the same inferred actor and move, with the warning and press both inside the windup. A press at resolution is too late. Unknown sources and stale labels remain `unmatched`. A windup still active at cutoff is `pending` with null contact and result.

Group matched presses by `source` and `wind`. The `attempt` number restarts at one for each physical windup, even when a warning gap changes the visible attack serial mid-swing. `evadeStarted` records whether the player began an evade that tick. A press can fail to start one. The `result` for a resolved attack belongs to the whole swing. Count it once across repeated attempts. Use the seed 3130 command under “To compare Slam responses” with and without `--slam-dodge-only`. Omit `--slam-handoff` from both trials. Pipe each run separately into `node tools/fgf/returns.cjs`.

With `--stamina`, each entry in `dodges` includes `stamina` from the Dodge handler at that exact simulation time. Check `before`, `after`, `spent` and `committed`. A rejected attempt has `committed: false`. A null value means there was no matching handler record or evade start. The report rejects orphaned calls, missing records for evades and contradictions between spending, commitment and evade starts. Without stamina logging the field is omitted. Avoid inferring why an input failed from the hint alone.

For a compact keyboard and touch comparison, run `node tools/fgf/visible.cjs BUNDLE full 50 --seed 3401 --warnings --warning-angles --meter --contacts --follow-target --rolls --stamina --compact --sprint --dodge-hint --defense-ms 400 --guard-ms 400 | node tools/fgf/returns.cjs`. Repeat with `--slam-dodge-only` on the visible.cjs command. Compare the same two runs on seeds 3229, 3047 and 1373. Keep the 50 ms results separate from the 20 ms comparison.

The offline report counts the first confirmed return per resolved windup. `wind`, `lost`, `back` and `contact` are simulation timestamps in milliseconds. `remainingMs` measures the interval from the return to resolution. Damage comes from a matching incoming event for that actor and timestamp. Compare resolved counts and outcomes alongside returns because longer fights expose more attacks.

A return means the same inferred attacker and move regained the primary slot. Compare `beforeText` and `backText`. When `textChanged` is false the intervening samples retained the same text despite the source change. A return with “Stay clear” can describe an attack outside the current swing. Continuous changes between “Dodge” and “Stay clear” do not count as returns. The full controller still schedules defenses by move on a new attack serial. By default it keeps approaching during “Stay clear”. The opt-in `--clear-stop-ms` trial can release forward movement early.

`clearFinishes` tracks the final uninterrupted “Stay clear” span of a resolved Slam when that advice persists to contact or changes directly to “Dodge” through contact. A primary return is optional. `clear` and `dodge` are onset timestamps. `dodgeMs` counts milliseconds from that final Dodge onset to resolution. Both Dodge fields are null if Stay clear persists. A bearing change preserves the span. A different source, attack serial, move or intervening warning breaks it. Only the last change at each timestamp counts, and a label arriving at contact is too late. These durations measure sampled primary HUD advice. They cannot establish physical range, secondary cue visibility or human reaction time.

Only a change away from a matching primary warning for at least one sampled interval counts as a gap. An advice change, another sample on the same tick or a new commitment with the same label does not qualify. The observer infers the source from the current threat, sector and move. A stale HUD can make attribution uncertain. An unknown source breaks continuity, and `uncertain` counts resolved windups with such a sample before the first confirmed return or resolution. `pending` counts unresolved windups at cutoff. A gap in the primary label can coincide with a secondary warning or a visible body cue. These intervals alone cannot establish what a player saw.

### Carry secondary notice for Slam only

Use `--slam-handoff` to test whether an earlier visible Chapel Slam warning gives enough time to react when it replaces the primary warning. Run this pair with the same build and seed. Repeat on 101, 404 and 3130 at 10, 20 and 50 ms per step.

```sh
for mode in primary handoff; do
  set -- full 50 --seed 3130 --warnings --meter --follow-target --sprint --compact \
    --dodge-hint --contacts --rolls --stamina --pending-counter
  if [ "$mode" = handoff ]; then set -- "$@" --slam-handoff; fi
  node tools/fgf/visible.cjs "$BUNDLE" "$@" > "$mode.jsonl"
done
```

The option requires `full --warnings` and excludes `--secondary`. Only Slam inherits earlier notice under the continuity rules below. This mode also requires unchanged Slam advice throughout the transfer. For example, a change from Dodge to Step clear restarts the clock even if direction and meter still match. Sweep keeps its primary reaction clock, including when `--dodge-hint` selects Dodge. The controller waits until the Slam becomes primary to act, even if the delay has elapsed. It uses the displayed direction, move and meter. Actor identity and angle diagnostics stay outside the decision.

The option adds `slamHandoff: true` and `secondaryTrace`. On a handoff, compare the trace start plus the defense delay with the primary cue time. The later time is the earliest scheduled response. Check for intervening cue changes, held controls and rejected stamina costs before interpreting contact. Compare the first differing control on each input. Later attacks can diverge. Keep living timeouts separate, including any post-cutoff hits.

### Respond to both incoming attacks

Run `node tools/fgf/visible.cjs BUNDLE full 50 --seed 404 --warnings --secondary --stamina --contacts --follow-target`. Repeat without `--secondary` for the primary-only control. Compare seed 101 as well. This opt-in changes the response policy. Use `full --warnings` for this comparison or the paired `aligned --meter --warnings` procedure below. On builds without the second incoming warning it falls back to the primary cue.

The controller handles the first threat while remembering the visible Chapel direction, move and meter. If a new primary attack starts while the Chapel warning remains visible, the new attack gets its own full reaction delay. For example, with a 400 ms delay, a fresh primary Sweep at 250 ms schedules Guard at 650 ms even if the secondary Slam has been visible since 0 ms. When that label disappears and the primary attack changes on the same sample, a matching direction and move with a continuing meter keep the earlier reaction start. A missing or rewound meter cancels that carryover. The response waits for the later of the handoff and the reaction deadline. The controller uses no attacker identity. Identical attacks can be ambiguous if the primary meter does not visibly reset.

Both modes require a recognized direction, move and defense label. The general `--secondary` comparison tracks direction and move across changes of recognized advice. Neither mode can identify a replacement with identical text and a meter that appears continuous.

In `secondaryTrace`, `ms` marks a label change, a meter gap or renewed notice. An empty label with an earlier `start` records an observed transfer. A promoted Sweep can show this even when the Slam-only option keeps primary timing.

With `--meter` and either transfer option, `noticeMeters` records each HUD sample with a secondary label or a previous active notice. Each row gives the simulation time `ms`, secondary `label` and `bar`, primary `text` and `meter`, observed start `start` and the timestamp supplied to the response policy `applied`. Meter values are rounded visible percentages. A missing or unrecognized secondary cue has a null bar. For a recognized secondary label whose meter cannot be read, `missingBar.reason` gives the first failed check. The reader checks for `absent-element`, `css-hidden`, `zero-width`, `zero-height`, `outside-viewport` and `disjoint-warning`, in that order. The last four include `width` and `height` in CSS pixels. A positive width can round to 0 percent and still count as a visible reading. A zero-width bar gives no timing credit. These observations use the same bounds as the timing check and do not test occlusion by other elements. Equal meter readings alone do not prove continuity. Samples can share a timestamp. Use the row at the primary onset to check the clock, since later samples do not reschedule the same attack.

Check `controls` and `stamina.contacts` for the actual defense. A committed dodge can avoid damage without earning Slam credit if the attack resolves as a miss. Keep deaths, kills and timeouts separate. These scripted trials cannot measure human recognition or enjoyment.

To see what happens after the other attacker dies, keep the same policy running with `--follow-target`. For example, run `CHROME_PATH="$(command -v chromium)" node tools/fgf/visible.cjs /tmp/chapel.html noBlock 50 --seed 404 --contacts --follow-target`. Repeat without the flag for the original stopping rule. This option applies to single fights, including batches. It cannot be combined with `again` or `retry`.

The marked opponent stays the one locked at setup. The controller keeps using the displayed warnings and range. A secondary kill does not release held controls or restart the clock. The final outcome is death, marked kill or timeout, in that order of precedence. Each `followTarget.secondary` entry records the state at the end of a frame where the other actor’s HP crossed zero. In every snapshot `foeHp` belongs to the original marked opponent. Kill and XP deltas are cumulative since setup. Each entry and the final `followTarget.cleared` report whether the Chapel clearance flag is true. Count secondary events separately from outcomes, even on the final frame. A kill count or XP increase alone does not prove clearance.


### Separate the visible Counter from the simulation window

Run `node tools/fgf/visible.cjs /tmp/chapel.html counterExit 50 --openings --contacts` and compare with `full 50 --openings --contacts`. The report works with single fights, including `all`. Leave it off for Retry and Fight again.

The controller reads both warning lines. In `cues`, the primary warning keeps its `cue` and `text`. A simultaneous Counter appears in `opening`. Changes to that second line advance the event serial without restarting the incoming attack response or releasing Block. Moving Counter between lines does not count as losing or regaining it.

The optional `openings` trace records changes at sampled times. `active` means the marked opponent has time remaining in the counter window. `aim` identifies the current maul target. `ready` also requires aim on the marked opponent and enough time and resources to riposte. `shown` means the Counter text passed the HUD visibility and bounds check. `dual` means an incoming warning passed that check too. Neither simulation flag drives the controls. A Counter can disappear before the window expires. Check `resolutions` to see whether a strike landed. Text bounds alone cannot rule out another HUD element covering a warning.

### Check the Counter banner against the health bar

Run `node tools/fgf/visible.cjs /tmp/chapel.html counterExit 50 --seed 22 --compact`. Compare with the same command replacing `--compact` with `--openings`. Both include the opening trace above and keep keyboard at 960×540. Compact uses 460×250 emulated touch instead of 640×280. The room trial exercises both one-line and wrapped incoming warnings on build 4e58ffc2.

`viewport` gives CSS width and height. Each `warningLayout` sample is taken after a staged frame with a second opening banner in the DOM. Compare `primary` (incoming warning), `banner` (secondary box) and its text `lines` against the captain’s HP `track` and remaining `fill`. Rectangles are left, top, right and bottom in viewport CSS pixels. A null box means missing or hidden. An empty sample list cannot establish clearance.

Count an overlap only when both axes intersect with positive length. A banner touching the empty end of the track can leave the remaining fill clear. Skew and antialiasing can make bounding boxes conservative. Check screenshots for actual occlusion. These measurements never feed input decisions.

### Distinguish hits, misses and interrupted swings

Run `node tools/fgf/visible.cjs /tmp/chapel.html lateCounter 50 --seed 22 --contacts` to inspect delayed swings. Try `held` on the same seed for a lethal interruption. The flag works with single fights, including `all`, and leaves the original combat events unchanged. Omit it for `again` and `retry`.

Each row adds `resolutions` in swing order. Compare `startMs` and `ms` (sampled frame times), `aim` (target, other or none), `result` and HP lost by the aimed actor, capped at its prior HP. A press that never commits has no row in this list.

- `hit` records observed HP loss. `guard` requires a new deflection on the aimed actor.
- `miss` combines empty swings, lost targets and other impacts without damage or guard. It cannot identify a geometric cause by itself.
- `cancel` means the windup was interrupted, including by a lethal incoming hit. `pending` means observation ended with the swing still committed.

A legacy `contact` event only records a cleared strike inside the melee step. It can include a miss or cancellation and can omit a cancellation outside that step. A counter flag at commitment does not establish a successful hit.

### Check the two maul anchors against the painted shaft

Run `node tools/fgf/visible.cjs /tmp/chapel.html full 20 --seed 22 --grips` in the browser setup above. This includes `--contacts` and adds `grips` to each single-fight record. The browser uses no motion preference by default for this check. Append `--reduced` to request reduced motion with `--grips`. Each row reports the emulated preference in `reduced`. Match each resolution to a sample at the same `ms`. Use the resolution time even when the phase name rounds to the adjacent phase.

Each sample records the head center and two grip anchors. Coordinates `x,y` include the weapon drop in canvas pixels. `screenX,screenY` use the canvas client rectangle in CSS pixels. `alpha` is the bitmap alpha byte at that point, or null outside the bitmap. `inView` checks canvas visibility and viewport bounds independently of alpha. Both an in-view point and paint are needed. Overlapping HUD elements and human recognition are outside this check.

The probe samples rendered poses, retaining all nonzero-opacity frames and changes in hidden phase or evade state. A missing sample is unknown. Bitmap reads add overhead, so exclude these runs from performance measurements. The two anchors describe positions on the shaft. They do not prove hands are drawn, that fingers wrap the shaft or that the weapon touches a monster in world space.

### Check the painted gauntlets

Run `node tools/fgf/visible.cjs BUNDLE full 50 --seed 404 --grips --gauntlets --follow-target --warnings --secondary`. Repeat with `--reduced`, then compare against `held 50 --seed 404 --grips --gauntlets --follow-target` for guarded contacts.

The optional `--gauntlets` requires `--grips`. On fully opaque samples it adds two entries in grip order to `sample.gauntlets`. Each entry measures 3×3 pixel patches projected from the current gauntlet geometry. The shaft alone can give both centers alpha 255. Look for the palm, metal cuff, thumb and all four leather fingers, plus transparent space opposite the cuff. Each fraction measures matching pixels out of nine. Material colors allow four levels per RGB channel and require alpha at least 250. The blank patch requires zero alpha. For a fully visible hand, treat fewer than seven matches in any patch as a reason to inspect the render. A rising hand can start entirely below the frame. Update these reference colors and offsets deliberately when the art changes.

Check `offViewport` separately. It counts patch pixels outside the visible canvas or viewport out of 72 per hand. Match samples to `resolutions` by time, excluding canceled or pending swings. Missing gauntlet values on translucent or absent poses cannot establish visibility. These checks do not measure HUD coverage, arm continuity or 3D contact.

### Check both gauntlets on the counter hit

Run the following from the diagnostics checkout with BUNDLE set to the standalone Chapel preview. Repeat with seeds 404 and 3130 and with `--reduced` on the first command. Keep each run separate.

```sh
node tools/fgf/visible.cjs "$BUNDLE" full 20 --seed 101 --warnings --warning-angles \
  --meter --follow-target --contacts --rolls --stamina --compact --sprint --dodge-hint \
  --defense-ms 400 --guard-ms 400 --pending-counter --slam-handoff \
  --grips --gauntlets > counter.jsonl
node tools/fgf/impact.cjs < counter.jsonl
node tools/fgf/impact-check.cjs < counter.jsonl
```

This focused regression expects one successful solo and room replay per input, all from one build, seed and motion preference. Each must finish with a single marked counter for 12 damage, 200 ms after commitment. The audit requires both defense credits, a visible opening, a recorded attack and a single kill worth 46 XP. It matches the swing, roll record, resolution, damage event and one rendered contact pose at the exact hit time. It rejects missing samples instead of substituting a neighboring frame.

For this 20 ms profile the checker follows each 580 ms marked windup through resolution. A blocked or parried Sweep stores Sweep credit. A dodged Slam stores Slam credit. A failed marked defense clears both credits and keeps guard closed. A flanker hit does not count as a marked resolution. The first opening requires both credits, clears them and lasts at most 1.6 seconds. The checker matches guard input and committed Dodge events against their contacts, including the 270 ms evade duration and stamina costs of 22 for Dodge and 9 for Strike. These values describe the tested Chapel build.

To check early evasion, repeat the first command with only `--defense-ms` changed to 100. Keep `--guard-ms 400`. Compare each marked Slam’s windup, actual input, committed attempt, evade event and result against the 400 ms run. An early roll can move Macar outside the swing without earning dodge credit. A request can also be rejected before the roll starts. Use the JSONL records for this comparison since the impact checker requires a single successful counter at the first opening.

The second checker alters copies of the room touch record to verify that broken poses and conflicting combat events fail. It also checks row order and the seven-pixel threshold.

The report gives the gap between grips in CSS pixels and the weakest patch count out of nine for each hand. Both anchors and the head must be painted and in view. Their spacing and order must follow the shaft offsets in Maul.pose in both canvas and screen coordinates. Each hand must pass all eight patch checks above. This measures the weapon bitmap. A passing result leaves HUD overlap, 3D collision, post-hit recovery and human readability unverified. Use the ordinary replay reports for deaths, timeouts and other combat paths.

### Measure grip opacity through recovery

Use the Chapel preview and a nonlethal deflection to keep the renderer running after contact. Keep any standalone build output separate from the browser JSON lines.

```sh
node tools/fgf/visible.cjs /tmp/chapel.html noDodge 50 --seed 404 --grips --reduced > grips.jsonl
node tools/fgf/fade.cjs grips.jsonl --check
```

The report covers the first guarded attack against the marked opponent in each of four trials. It samples both grip centers from 50 ms in 50 ms steps through the first idle frame at 600 ms. Times are relative to the start of the strike. The reference follows the combat rig’s 120 ms rise and 290 ms fall on a 570 ms stroke. Each sampled grip center must be in view. The report rejects incomplete or mixed trials, unexpected pose timing and missing alpha bytes.

Each row includes the expected alpha byte, the upper and lower grip bytes in that order and the number of frames where either grip misses the target. Omit `--check` to inspect a rendering regression without failing on opacity differences. With `--check`, any mismatch returns a nonzero exit status after printing the rows. Partial fades allow one byte for rounding. Fully opaque and clear frames must match exactly. Overlapping layers can make grip centers more opaque than intended during both fade-in and fade-out. A matching center sample alone cannot prove that fingers, cuffs or arms are visible or connected.

### Check solo Retry after defeat

Run `node tools/fgf/visible.cjs /tmp/chapel.html retry 20 --seed 22` with the browser setup above. Omit the seed to include 44. This opt-in check runs only on the solo practice build with normal stamina. Each replacement Expedition restarts the seed. No enemy is added or removed by the check.

Hold Strike to defeat, release, activate Retry, then turn left and hold Strike again. Keyboard turns for 500 ms and presses Z. Touch drags 185 CSS pixels left at normal sensitivity, waits 500 ms and taps Track if offered. The replay clock starts after the first restored frame. Both legs have a 30 s simulation limit.

The outer record describes the opener. A nonfatal opener leaves `replay` null. Inspect `replay.start`, `aim`, trusted `inputs` and `end` for the second attempt. Replay XP is absolute. The check expects one fresh locked opponent, continued isolation and a second defeat without guard loss, damage to the opponent or rewards at the end. Unexpected outcomes exit nonzero. Count timeouts separately. An `other-kill` means the kill count rose while the duel opponent survived. The check stops before any delayed victory dialog.

### Win twice using Fight again

Run `node tools/fgf/visible.cjs /tmp/chapel.html again 20 --seed 876` with the same Chromium setup. Omit the seed for 22 and 44. This solo check uses normal stamina and disables WebGL for both rounds because the game removes the one-time graphics setting on first load.

Each trial uses the same control for Begin duel and Fight again. Mouse, Enter and Space use keyboard combat. Touch uses emulated touch throughout. The visible-cue controller must defend a Sweep, dodge a Slam in either order, commit a counter, win, reload the same tab using the focused victory button, and repeat the win with identical controls, cues and combat results. A loss or timeout fails the prerequisite and prints the available rounds. Each success emits one JSON line with the activation method, trusted dialog clicks, sentinel count and two full traces.

Both dialogs must release pointer lock and have a focused button that passes a center hit test. The simulation must stay paused behind the victory dialog. The check also compares six campaign storage entries in a disposable offline context and watches localStorage method calls. This does not exercise real saves, physical devices or human willingness to replay.

### Check for missing Sweep warnings during Dodge

Run the same meter-only policy twice on the same standalone. The first
recording is the control. The second samples both visible warning labels
and marked attack geometry after each simulation step, before new input.
The controller still sees generic attack onsets. Both `alternateDodge`
and `alternateBlock` support this diagnostic with `--warnings --wind-path --meter`. It cannot be combined with `--secondary`.

```sh
set -e
log=$(mktemp)
for seed in 17955 17956 17957 17951
do
  for flags in '' '--warnings --wind-path'
  do
    node tools/fgf/visible.cjs "$BUNDLE" alternateDodge 20 --seed "$seed" \
      --sprint --meter --follow-target --contacts --rolls --stamina $flags >> "$log"
  done
done
node tools/fgf/sweep.cjs < "$log"
node tools/fgf/sweep-check.cjs
```

The audit compares all shared fields, including controls, meter cues and
outcomes. It reports each damaging marked Sweep under `hits`. Only count
frames with line of sight, distance below 2.72, absolute offset below
1.05 radians, no shield and a roll lasting beyond the remaining windup.
`frames.blank` counts eligible samples with both labels empty.
`blankFrames` counts only the consecutive blank samples ending one
step before impact. The report retains the final sample. No geometry
is sampled at impact. `markedPrimary` requires a primary Sweep with a
matching marked source in the observation. `unconfirmedSweep` includes
flanker and unknown primary Sweep labels. `secondarySweep` requires the
Chapel prefix. A nonblank display alone cannot establish attribution.
A clear escape or a protected Slam is excluded from these Sweep totals.

### Give all three strategies the same secondary meter timing

Use a separate log. Each seed needs 24 recordings for both fixtures, both
input modes, three strategies and two timing rules.

```sh
set -e
log=$(mktemp)
for seed in 17955 17951
do
  for policy in aligned alternateBlock alternateDodge
  do
    for mode in '' --secondary
    do
      node tools/fgf/visible.cjs "$BUNDLE" "$policy" 20 --seed "$seed" \
        --sprint --meter --warnings --meter-handoff --follow-target \
        --contacts --rolls --stamina $mode >> "$log"
    done
  done
done
node tools/fgf/notice.cjs 17955 17951 < "$log"
node tools/fgf/notice-check.cjs
```

With `--meter-handoff`, all three strategies track the visible secondary
bar while its width fraction holds steady or grows. A missing bar breaks
continuity. A smaller fraction starts a fresh observation. When the
secondary label disappears and a new primary attack meter appears at
least as far along, `--secondary` counts that prior observation toward
the 400 ms response. A defense always waits for the primary cue. This
rule can link unrelated attacks. It ignores direction, advice, move names
and actor identity. Only `aligned` reads the primary move to choose a
defense. The alternators still switch at every primary attack onset.

Each result key includes the policy. Compare `control` and `early` within
each pair, then compare strategies within the same timing rule. Outcomes
refer to the marked opponent. Keep living timeouts separate from deaths.
The report checks matched initial responses across strategies and verifies
the first earlier defense against the recorded meter history.

For each alternator, look up its result key under `comparisons`.
`control` and `early` each compare that strategy with `aligned` under
the same timing rule. `sharedPresses` counts common Guard and Dodge
presses before the first different input, including rejected attempts.
`difference` gives the press time, cue serial and two commands. Its
`cueText` comes from that cue serial. Advice or the move name can
change before the press without a meter reset. A null difference
means every input and all recorded
observations matched apart from the policy name. This can happen by
chance. It does not prove the player recognized a move.

The first disagreement must be a Guard versus Dodge press at the same
time and cue serial. The report checks every earlier input edge, cues
through the press serial and prior combat, meter observations, warnings,
strike results, rolls and stamina events. It excludes events on the
press frame from the time-based checks because the press can immediately
cause an evade or hide a warning. Subsequent choices and attacks can diverge.

Use `comparisons[key][mode].winds` to inspect the attacks that both
controllers faced together. With a differing press, the report includes
only commitments and resolutions strictly before `pressMs`. Otherwise
`pressMs` is null and both complete recordings must agree. `endMs` is the
press time or trial end. An unresolved marked windup counts as a move
and sets `pending`, even when the resolution occurs on the press frame.

- `firstWindMs` and `moves` describe the marked opponent. `repeats` counts
  adjacent identical moves. Three Sweeps in a row give two repeats.
  With zero `transitions`, no second attack was observed. A single move
  cannot establish alternation.
- `gapsMs` measures from a marked resolution to the next marked windup,
  including any movement or recovery.
- `flankerWinds` counts flanker commitments. Each `overlapMs` entry is the
  time that the corresponding marked windup overlapped a flanker windup,
  clipped at the observation boundary and flanker death. Touching endpoints
  contribute zero. Overlap alone cannot establish which warning was visible
  or whether the flanker interrupted a defense.

Compare the two policies within each pair. Disagreement can shorten the
observation window, so repeat counts from these windows do not estimate
the opponent's overall attack distribution.

### Measure damage on the first different defense

In the matched report, `comparisons[key][mode].impact` is null for
identical controls. Otherwise the report uses the Dodge decision's
pre-press warning index, even if the roll hides the label on that frame.
It checks the same warning history in the other recording. The source
is inferred from the displayed move, direction and simulation. Identical
labels can be ambiguous. Only the offline comparison uses this source.

- `dodgeStarted` separates accepted rolls from rejected attempts.
- `unknown` indicates no usable source or move. `outsideWind` means the
  inferred attack did not span the press strictly on both recordings
  or the warning predates that windup.
  A same-frame start or resolution cannot establish ordering.
- `unresolved` means at least one recording lacks the matching resolution.
  An interrupted swing without an outcome has no damage estimate.
- `paired` gives the outcomes of the same committed attack in both runs.
  `extraDamage` is damage taken by the alternator minus damage taken by
  the cue reader, including any block chip. A flanker resolution cannot
  substitute for a marked attack. Zero damage does not prove a defense
  earned credit.

`laterInput` flags subsequent presses or non-Dodge releases before
resolution. `otherResolution` flags a second actor resolving an attack
from the press frame through the contact frame. Treat these comparisons
as observations. They cannot isolate the effect of one button press.

### Compare primary and secondary warning timing

Use the same aligned controller for both recordings. The control logs
the secondary meter without acting on it. The second recording includes
time spent watching that meter if it transfers continuously to the primary
warning. Both wait 400 ms and act only on a named primary attack.

```sh
set -e
log=$(mktemp)
for seed in 15803 15804 15805 15806
do
  for mode in '' '--secondary'
  do
    node tools/fgf/visible.cjs "$BUNDLE" aligned 20 --seed "$seed" \
      --sprint --meter --warnings --follow-target --contacts --rolls --stamina \
      $mode >> "$log"
  done
done
node tools/fgf/notice.cjs 15803 15804 15805 15806 < "$log"
node tools/fgf/notice-check.cjs
```

Keep these diagnostic rows separate from the alternation batch. Each
seed needs eight rows, with the same step and build throughout. The
report checks matched input prefixes and the displayed cue history up
to the first earlier defense. `changed` is null for identical inputs.
Otherwise it gives the secondary onset, primary onset, actual press
and nominal primary deadline. A later cue may cancel that deadline.
Compare `control` and `early` first impacts, marked hits, openings and
outcomes. Later actions can diverge after the first different press.

A missing or shrinking meter breaks continuity. A zero-width bar
cannot start the response clock. The observer logs simulation source
for diagnosis only. Identical labels and continuous meters cannot prove
actor identity or whether a human recognized the animation.

### Identify the primary warning at a defense

Record each 20 ms run twice with the default 400 ms response delay. The
second run saves primary warning changes and the observation indices for
each Guard or Dodge press. Only the offline report reads the inferred
attacker. A mismatch in any shared field fails the comparison. To include
grip samples, add `--grips` to both runs.

```sh
set -e
log=$(mktemp)
for seed in 17955 17951
do
  for policy in aligned alternateBlock alternateDodge
  do
    for extra in '' --sources
    do
      node tools/fgf/visible.cjs "$BUNDLE" "$policy" 20 --seed "$seed" \
        --sprint --meter --follow-target --contacts --rolls --stamina $extra >> "$log"
    done
  done
done
node tools/fgf/sources.cjs 17955 17951 < "$log"
node tools/fgf/sources-check.cjs
```

`responses` pairs the primary warning at meter onset with the last
observation before each press, including rejected dodges. An opening can
change the cue serial during one attack. A press can also hide the warning
in the same frame. An attacker change between the two samples does not
restart the response clock.

`firstWind.duration` splits the first resolved marked windup into
milliseconds of primary warning exposure. `target` requires the marked
move, `other` identifies the flanker, `unknown` covers uncertain or stale
matches and `blank` means no named attack. Attribution infers the source
from the simulation's incoming attacker, move and displayed sector.
Identical labels can remain ambiguous. `leadMs` measures time from the
first positive interval of marked exposure until resolution, even if the
warning disappears again. It is null without such exposure. The contact
frame is excluded. These measurements establish neither human recognition
nor which blow a defense stopped.

### Audit decisions at matched meter onsets

Use a standalone with the marked Chapel duel. Run from the repository root
with Chromium configured as above. Each seed needs 12 rows covering both
fixtures, both input modes and three strategies.

```sh
set -e
log=$(mktemp)
for seed in 15803 15804 15805 15806
do
  for policy in aligned alternateBlock alternateDodge
  do
    node tools/fgf/visible.cjs "$BUNDLE" "$policy" 20 --seed "$seed" \
      --sprint --meter --follow-target --contacts --rolls --stamina >> "$log"
  done
done
node tools/fgf/alternation.cjs 15803 15804 15805 15806 < "$log"
node tools/fgf/alternation-check.cjs
```

To compare a shorter reaction, repeat the batch with `--defense-ms 300`
on each visible.cjs call and a fresh log. Use one build, step and delay
per batch. The report checks the first displayed warning and first response
timing within each seed, fixture and input. When every warning expires
before a response, both response times in `first` are null. Later warnings can diverge
as the player moves. `aligned` reads the attack name. The other two
choose by alternating at each new meter onset, even if the warning
disappears before the response (400 ms by default). All three still use visible timing,
distance and counter cues.

`matched` counts presses that chose Block for a displayed Sweep or Dodge
for a displayed Slam. `canceled` counts onsets without a press before
reset or termination. A press can hide its own cue on the same frame.
`rejectedDodges` counts attempted rolls the game did not start.

Read `firstImpact` for the marked opponent's first resolution and earlier
primary warnings. A room warning can belong to the flanker. Lead times
measure the interval to the marked resolution regardless of source.
`resets` counts lost partial defense credit. The existing matrix checks
verify earned openings and counter damage. `winsAfterHit` counts wins
after damaging marked hits, excluding block chip and flanker damage.
A living 30 s timeout stays separate from death, including when only the
flanker died. Keyboard and emulated touch on one seed are paired observations.

Read each group's `hp` as final player HP. `loss` separates damage from
marked hits, marked blocks and all other incoming attacks. When the last
marked hit precedes the winning opening, `recovery` gives the hit, opening
and counter impact times in milliseconds from trial start. Otherwise it is
null. A win after a mistake can still require two new successful defenses.

In alternation and notice summaries, `winPath` is null for deaths and
timeouts. For a win, `firstCounter` requires the first attempt against
the marked opponent during the first earned opening to land the lethal
blow at trial end. `allDefended` requires a block or parry for every
marked Sweep and a dodge for every marked Slam. A miss fails that check
even if the player took no damage. `twoDefenseWin` requires both checks
and exactly two marked contacts, one of each move. Flanker defenses
can add button presses. `damageFree` checks all recorded incoming
damage, including flanker hits and block chip.

Use `afterHits` in each strategy summary (also `defense.afterHits` in
the matrix) to separate rebuilding defenses from landing the counter.
Each damaging marked hit starts an interval ending at the next marked
hit or trial end. Flanker damage and block chip do not start intervals.

- `ms`, `move` and `taken` describe the hit. `lostCredit` names the
  previously defended move whose credit was cleared, or is null.
- `nextHitMs` is the next damaging marked hit time, or null.
- `firstOpenDelayMs` measures the time to the first newly earned opening
  in that interval, or is null when none was earned. `openings` counts
  all such openings, including those with no counter attempt.
- `counterHitMs` is the absolute time of a verified marked counter impact
  from one of those openings, or null. A trial can end in death or a
  living timeout after the player earned an opening. Report the trial
  outcome separately.

Count each trial once when comparing wins after damage. Report the
number of trials with a marked hit alongside that count. Pair keyboard
and touch by seed within each fixture, policy and timing rule.

Add `--grips` to every recording for a batch to include the matrix grip
report per trial. Keep motion settings consistent. The grip counts cover
all recorded swing resolutions, including attacks aimed at the flanker.
They measure painted grip centers, not hand anatomy or weapon collision.

In both alternation and matrix reports, `grip.markedCounter` gives the
verified lethal counter's impact time (`ms`) and exact-frame grip `status`.
Use `--stamina --contacts --grips` together. Without a verified lethal
counter this field is null. A missing sample at impact reports `missing`
even when nearby frames or a flanker hit show both anchors. A status of
`both` requires distinct opaque grip centers at impact. Use the separate
outcome field to distinguish victory from a simultaneous death.

### Compare against alternating defenses

Run `node tools/fgf/visible.cjs /tmp/chapel.html all 50 --comparison` to compare reading the attack name with alternating from Block or Dodge. The flag selects only `full`, `alternateBlock` and `alternateDodge` on four additional seeds (101, 202, 303, 404). It requires the default policy argument or `all` and rejects `--seed`. For a single replay, omit the flag and specify the policy and seed directly, for example `alternateBlock 50 --seed 101`.

Expect 48 rows per run. Match by build, frame step, seed, fixture and input. Count timeouts separately from deaths. Compare kill times only for pairs where both won. The initial random stream matches, but later draws can diverge as the fights unfold. The masked strategies also depend on visible meter timing, so these trials alone cannot isolate the benefit of reading a name.

For the original seeds 22 and 44, omit `--comparison` and run `alternateBlock 20` and `alternateDodge 20` separately. These two diagnostic controls are opt-in. The default `all` still covers the six policies above.

The controller sees a generic Attack only when the first visible warning has a visible, nonempty progress bar. A zero-width bar can delay this masked response until the first nonempty sample. The standard named defenses still respond to the visible Sweep or Slam text immediately when scheduling the default 400 ms response. Meter restarts compare rendered width as a percentage of the warning, rounded to whole percent. A hidden bar cannot itself restart a defense. For `alternateBlock` and `alternateDodge`, every onset or meter restart alternates the planned response, starting with the named defense. A warning that disappears before 400 ms still counts but cancels its response. An attack name change alone cannot trigger a new decision. Raw HUD text is retained in the log for review. The controller still uses the displayed range to approach and presses Strike 120 ms after the visible Counter cue, as in `full`.

Compare the first defended Sweep and dodged Slam, remaining HP, stamina, duration and terminal outcome on matched seeds. A win with this policy tests whether a fixed order can succeed without distinguishing the two attacks. It still requires warning timing and an earned counter.

### Replay fixed inputs without reacting to the next cue

Record one complete quartet on the same standalone and replay it first on its source seed. Keep the JSON lines separate from build output.

```sh
node tools/fgf/visible.cjs BUNDLE aligned 50 --seed 101 --sprint --follow-target --meter --contacts --rolls --stamina > aligned-101.log
node tools/fgf/visible.cjs BUNDLE frozen 50 --seed 101 --tape aligned-101.log --sprint --follow-target --meter --contacts --rolls --stamina
node tools/fgf/visible.cjs BUNDLE frozen 50 --seed 303 --tape aligned-101.log --sprint --follow-target --meter --contacts --rolls --stamina
```

Each destination uses the ordered button times and presses for its own fixture and input. The recorded seed must be consistent across all four rows. The build digest, frame step and sprint setting must match. Both runs require `--follow-target`, normal stamina and standard viewports. Playback requires an explicit destination seed. Use a separate output file for every run.

Compare the source replay with the original except for policy, `sourceSeed` and the trusted event log in `events`. Touch events cover down and up. The stick uses the controller's standard drag. HUD serials describe the destination. No warning, range or opening changes a recorded choice. If combat ends early, pending commands are dropped and a held button is released. After the last command the player takes no further actions. A later death can reflect that inactivity. Check the recorded strike and the marked opponent's credits separately from the final result. A living timeout at 30 seconds is inconclusive.

### Distinguish a new attack from a Counter label change

Run `node tools/fgf/visible.cjs BUNDLE aligned 50 --seed 404 --sprint --meter`. Compare the room rows with `committedBlock` and `committedDodge`. The optional `--meter` adds three fields to each `cues` entry for post-fight analysis. It excludes retry and Fight Again.

- `meter` is the visible primary bar width as a rounded percentage of its warning box. An unavailable reading is null.
- `previousMeter` is the preceding value held for comparison, often from a frame between logged cues.
- `attackSerial` increments on a primary cue change, including clearance, or a meter rewind within a nonempty cue. A secondary Counter appearing or disappearing alone advances `serial` while leaving `attackSerial` unchanged. Count only transitions into or within Attack when auditing generic warning onsets.

### Match the meter onset while reading the name

Run `node tools/fgf/visible.cjs /tmp/chapel.html aligned 50 --seed 101`. Repeat for 202, 303 and 404 to pair all 16 rows with the alternating strategies from `--comparison`. Match the standalone hash, step, setup, seed, fixture and input. This opt-in policy leaves `all` and `--comparison` unchanged.

Unlike `full`, which can respond to text while the bar is empty, `aligned` waits for the same generic Attack onset or meter restart as the alternating strategies. At that sample it reads Sweep or Slam from the visible warning to choose Block or Dodge. A missing name fails the trial. A name change alone neither replaces the choice nor resets the configured delay. The logged cue remains Attack and the text records the displayed name. Compare the first warning and press before comparing outcomes. Once the controls differ, later warnings and meter timings may also differ.

### Alternate only after a defensive press

Run `node tools/fgf/visible.cjs /tmp/chapel.html committedDodge 50 --seed 404` and compare with `alternateDodge` using the same build, step, fixture and input. For Block first, compare `committedBlock` with `alternateBlock`. These opt-in policies leave `all` and `--comparison` unchanged.

Both pairs use the same generic meter cue and default 400 ms response delay. A brief warning can disappear before the response. The committed policies then keep the same defense for the next cue. They switch only on a Block or Dodge down event, even if stamina prevents the action. Releases, movement, strikes and secondary Counter updates never advance the sequence. Compare the ordered defense presses in `controls` separately from accepted actions in `combat`.

## Check defense feedback and checkpoint credit

Use a standalone with partial defense feedback. Run both orders and keep the
interrupted checkpoint trials separate from completed fights.

```sh
set -e
for seed in 17955 17951
do
  node tools/fgf/visible.cjs "$BUNDLE" full 20 --seed "$seed" --progress --stamina --contacts --rolls --follow-target --sprint
  node tools/fgf/visible.cjs "$BUNDLE" full 20 --seed "$seed" --progress --stamina --contacts --rolls --follow-target --sprint --reload-credit
done
```

The first command samples the visible notice and opening label immediately
after each marked contact. One defense should leave the guard up. Repeating
that defense must not offer a counter. Successful contacts also round-trip
a JSON snapshot into a separate Expedition. The four restore fields are
Sweep credit, Slam credit, remaining counter seconds and guard state.
The first credited contact additionally checks malformed flags, impossible
double credit, credit consumed by an open window and an oversized window.
No stored checkpoint is modified by those injected cases.

The second command stops at the first partial defense and uses the practice
menu to save and load. It checks that the new Expedition locks onto the one
marked opponent with the same defense credit. Its row has a sample and
restore result instead of a win, death or timeout. Room practice reloads as
a solo duel. These tests use the practice session's in-memory checkpoint.
They do not exercise campaign storage, measure notice duration or establish
that a human could read the message.

### Check feedback after a failed defense

Run `node tools/fgf/visible.cjs "$BUNDLE" alternateBlock 20 --seed 15804 --meter --progress --stamina --contacts --rolls --follow-target --sprint`.
Repeat on seed 17955 and with `alternateDodge`. These controllers alternate
from visible meter onsets. They never use the recorded defense credit.
They can die without earning a defense, so the restore checks run only
when credit or an opening occurs. Keep these diagnostic rows separate
from the strict alternation comparison. Reload remains exclusive to full.

Each feedback entry marks a lost partial defense with `lostCredit`.
A failed defense must not leave a visible success notice. The report
marks `defeat` only when the game is dead and the defeat dialog is open.
A defeat can hide even a successful block when chip damage is lethal.
The probe still checks defense credit and skips the snapshot on that frame.
A spatial miss can have no notice. These samples do not measure duration.

### Check visible advice when pursuit ends

Run `node tools/fgf/visible.cjs "$BUNDLE" disengage 20 --seed 15807`.
Expect eight fresh solo contexts covering keyboard and emulated touch,
with and without prior Slam credit, and continued pursuit versus retreat.
The probe stages a Sweep 40 ms from contact and uses real Guard input.
After the earned notice appears, the retreat case moves the enemy 19 m
from the player to force the distance check on the next 20 ms step.
This isolates the state change. It does not measure ordinary escape speed.

For the other defense, run
`node tools/fgf/visible.cjs "$BUNDLE" disengageDodge 20 --seed 15807`.
Each of eight fresh contexts starts with a staged 580 ms Slam, with or
without prior Sweep credit. The probe checks that “Ahead · Slam · Dodge”
is visible after the first step and throughout a 400 ms simulated wait,
then taps Space or the touch Dodge button. It requires the game to
record a dodge, spend 22 stamina and leave HP unchanged. It checks
the earned advice at 600 ms and uses the same retreat and pursuit
controls as the Guard probe. The setup supplies the attack and prior
credit. Only the visible instruction and fixed delay trigger input.

Compare `defended` and `after`. The probe rejects missing initial advice,
lost credit in the pursuit control and retained credit after retreat.
A completed recording is diagnostic. **Any `stale: true` row fails the
visible advice check.** It means the previous success or counter notice
remained visible after the simulation restored guard and revoked credit.
Inspect `after.notice` for replacement text. A hidden notice is recorded
as an empty string. This probe measures the next frame only.

### Check the counter deadline

Run `node tools/fgf/visible.cjs "$BUNDLE" deadline 20 --seed 17955`.
Each keyboard and emulated touch trial uses a fresh solo practice context.
The probe positions the opponent in reach and sets different stagger and
counter timers. It checks readiness before a fresh press, verifies the
pending strike through 180 ms and measures damage and deflection at 200 ms.
With 199 or 200 ms left the strike must be deflected. With 201 ms left
it must clear the duel. A fresh press against the initial guard and a
strike held through recovery into a 500 ms opening must both fail.
In the held case readiness is sampled during recovery. These staged
cases test input and impact timing, not whether a human can react in 1 ms.

## Check who takes a Chapel hit

Run this separate diagnostic on a build with the marked melee sharing fix.
It stages an awakened first companion in the original two-enemy room and
calls the game's scout selection. Standard practice starts with no kin.
The trial holds attack and lets the game manage positioning, spirit attacks
and random draws. It does not test recruitment or change a campaign save.

```sh
set -e
log=$(mktemp)
for seed in 101 3130 17951 17955
do
  node tools/fgf/visible.cjs "$BUNDLE" held 20 --seed "$seed" --company --sprint >> "$log"
done
node tools/fgf/company.cjs < "$log"
node tools/fgf/company-check.cjs
```

The input log needs both keyboard and emulated touch per seed. Keep
`--sprint` consistent across runs. Every incoming melee event includes
the party HP arrays immediately before and after resolution. The report
counts hits with a deployed spirit. Every trial must include at least one
marked hit while the spirit is deployed. Each input mode must include marked
Sweep and Slam damage to Macar alone (8 and 12 HP, capped by remaining
health) and at least one ordinary hit that damages the companion.
A missing positive control means the batch lacks coverage. Changing who
can share damage can also shift later random draws. Compare recipients
at contact, not just the final outcome.

## Check matched strategies

Use the default viewport and approach for this comparison. Supply the expected seeds explicitly so a missing batch fails validation. Each seed contributes 32 trials across solo and room, keyboard and emulated touch, and eight policies.

```sh
(
  set -e
  for seed in 101 202 303 404; do
    for policy in all skipBlock skipDodge; do
      node tools/fgf/visible.cjs "$BUNDLE" "$policy" 20 --seed "$seed" --grips --contacts --rolls --stamina
    done
  done
) > matrix.jsonl &&
node tools/fgf/matrix.cjs 101 202 303 404 < matrix.jsonl > matrix-report.json
node tools/fgf/matrix-check.cjs
```

The report checks the build digest, motion preference, time step, complete trial set, input pairing, held and 200 ms tap cadence, forbidden controls and terminal state. It counts marked kills, other kills, deaths and living 30 s timeouts separately. Each trial distinguishes presses from committed swings and evades. A counter swing can miss. Inspect the original combat and contact traces to confirm damage or an earned opening. An omitted action is informative only if the fight offered that opportunity. Keep the fallback strikes in `noBlock` and `noDodge` separate from the counter-only `skipBlock` and `skipDodge` trials. A valid report imposes no win-rate threshold.

To match the forward sprint request, repeat the entire batch with `--sprint` on every visible.cjs command, saving the traces and report under separate names. The default keyboard approach uses W, while the full touch drag requests sprint. The flag adds Shift on keyboard and leaves the touch drag unchanged. The matrix rejects mixed sprint settings. Stationary trials such as held and tapped attacks are valid and must carry the same setting.

Each entry in `comparisons` pairs keyboard and emulated touch by seed, fixture and policy. Check `forward` to see which devices actually pressed forward. `firstControl` and `firstCombat` give the first differing event on each timeline and its zero-based index. A null comparison means the timelines matched. A null device event means that trace ended first. Control comparisons use time, command and press or release, ignoring serial numbers and device-specific events. `sameOutcome` compares the result category and `sameEnd` compares the complete end snapshot, including timing, HP and stamina. Differences are observations, not validation failures.

Read `openers` by seed and fixture. It lists distinct first moves and first windup times across the eight policies and two inputs. `absent` counts trials without a marked windup. Check the individual trials when values differ. Repeating the same seed does not supply independent samples of the opener distribution.

Each trial’s `commitments` follows the marked opponent alone. `moves` lists windups in order, `firstWindMs` measures the first start from trial time zero, and `windMs` lists completed windup durations. `gapsMs` measures each interval from resolution to the next windup, including movement, stagger and competing attacks. `repeats` counts consecutive identical moves, so three Slams contribute two repeats. A final unfinished windup sets `pending` and contributes a move and any preceding gap, without a fabricated duration. Measurements are quantized to the frame step. Later choices can diverge as combat consumes random draws. Agreement at the opener cannot establish that the AI ignores inputs or that a player can read the animation.

With `--stamina --contacts`, each trial includes a `defense` report. Keep those options consistent across the batch. Without both traces the report is null. Only the marked opponent contributes credit. A Sweep block or parry and a Slam dodge must occur in either order. Repeating one defense preserves that credit. Any failed marked defense clears it. A block can cost HP. The checker compares this sequence with the recorded guard, credits and remaining opening time after each marked contact.

Each opening records the first credited move, opening time, available milliseconds, committed counter attempts against the marked foe and the hit time if one landed. Unused openings still count. A counter can miss or expire during its swing. This audit targets the 12 HP Chapel fixture. Marked damage requires a fresh counter press during the earned opening and a matching 12-damage impact 200 ms later, strictly before expiry. These checks inspect the completed trace and never feed simulation state into the controller.

With `--grips`, the matrix reports grip-center samples for each trial. Keep the option consistent across the batch. Without it, `grip` is null. The `raised` count covers samples at zero drop and full opacity. Its subset `both` requires both sampled anchors to be in view with bitmap alpha 255 in the same frame, at least one CSS pixel apart. If a compacted trace retains only the two visibility flags and alpha bytes, qualifying pairs count as `missingPositions` instead. The weapon can enter and leave the viewport during lift and recovery.

The `hit`, `guard` and `miss` counts use the exact simulation time in each swing resolution. Each one records `both`, `missingPositions`, `offscreenOrNotOpaque`, `loweredOrFaded` or `missing`. A missing sample provides no visibility evidence. Adjacent frames never substitute for it. Cancellations and strikes still pending at trial end have their own counts. A miss measures the pose when the swing resolved. These checks cannot establish hand anatomy, physical contact, HUD occlusion or what a player noticed.

## Compare like openings

```sh
node tools/fgf/replay.cjs > room.json
node tools/fgf/replay.cjs --solo > solo.json
node tools/fgf/replay.cjs --solo --opener > three-way.json
```

The room run preserves the Chapel of Teeth encounter. The solo run filters the other Chapel inhabitant from the active mob list after expedition creation. Use solo to isolate the first fanged skeleton and room to check interference. Both stop at target death, player death or six seconds. A target kill need not clear the room.

Each group starts in the same pose, with the same random stream and timestep. Held requests a strike every tick. Timed guards during the last 150 ms of the target windup and holds Strike after the first parry. With `--opener`, each group adds a third run after Held and Timed. It requests Strike for just the first tick, releases it, then follows Timed. Compare this sequence to Held to isolate the choice after an opening swing. Separate lethal first hits from surviving enemies when counting parries. Both defensive policies have exact timer access. It cannot measure what a person can see or react to.

Each run repeats and must reproduce its trace. Fixed rolls probe boundaries. The three seeded streams can consume different numbers of draws after the policies diverge. Compare each seed separately. Multiple timestep samples of one seed are correlated.

Times are milliseconds at tick boundaries. Wind and recovery durations are seconds. Incoming events identify the actor by initial mob index and whether it is the pinned foe. Strike end reports the swing effect, including possible misses. Guard events track changes in the target flag across ticks. A guard at tick start can expire before contact. Feedback is the last message at tick end. Use HP changes for effective damage capped at remaining health. Stamina minima are sampled after ticks. Kills and XP are expedition deltas.

## Measure a response to the first warning

```sh
node tools/fgf/replay.cjs --response > room-response.json
node tools/fgf/replay.cjs --response --solo > solo-response.json
```

This separate timing probe starts with one strike, then holds Block after a requested delay from the first `incoming()` warning supplied to the HUD. It stops when that warned swing resolves, the encounter ends or six seconds elapse. It never uses remaining windup to choose an input. The response mode already includes the opening strike, so omit `--opener`.

Compare the same pose, step and random stream across delays. `cueMs` is simulation time when the warning becomes available. The actual frame a player sees can differ. `source` distinguishes the target from another attacker. `pressedMs` is the first input boundary at or after the requested delay. It is null when the probe ends before a press. `guardSeenMs` is the first tick ending with an active guard, which can lag a press during swing recovery. `resolvedMs` gives the end of the resolution tick. Damage covers the whole interval, including other enemies.

A late attack can miss an armored dwarf without a block. Use the reported result to distinguish parries, ordinary blocks and unguarded outcomes. The samples measure simulation timing and do not establish human reaction times.

## Compare a single Dodge with standing still

```sh
node tools/fgf/visible.cjs BUNDLE escape 20 --seed 270 --compact
node tools/fgf/visible.cjs BUNDLE escape 20 --seed 270 --compact --reduced
```

Each command prints 24 partial recordings. Repeat the sidestep below with
40, 60, 180, 260, 270 or 280 ms left before contact. The 200 ms move leaves
the player under the visible Dodge warning. At 220 ms the cue says Stay clear.
The recording chooses neither timing nor movement from hidden state.

Each keyboard or emulated touch case saves in the two-actor fixture after
the flanker misses. It rolls backward with S + Space or a downward stick
and a second finger on Dodge (`direct`),
loads the checkpoint and repeats the roll against the marked opponent alone
(`replay`), then loads again and waits (`idle`). The idle control includes
any restore pause. It must lose 12 HP inside and none outside. The probe
checks trusted input, stamina, committed aim, path agreement and expiry of
the 270 ms evade at contact. The last step can be 10 ms to hit the exact tie.

Read `contact.evaded` for defense credit. `exposedSamples` counts positions
from press through impact with clear sight, distance below 2.44 and absolute
aim offset below 0.41 radians for this Slam. Both starts are still in reach
at impact with 40 ms left at press and beyond reach with 60 ms left.
The probe rejects credit without exposure. It checks the loss of travel
against the pier on longer retreats and records net displacement in `travel`.
These fixed recordings are separate from full-fight wins, deaths and timeouts.

## Check neutral and lateral Dodge

```sh
node tools/fgf/visible.cjs BUNDLE directions 20 --seed 270 --compact
node tools/fgf/visible.cjs BUNDLE directions 20 --seed 270 --compact --reduced
```

Each run prints 24 recordings using the same saves and idle controls as
`escape`, with 40 or 180 ms remaining. These checks target the marked
Chapel build with neutral right sidestep and roll-start exposure rules.
`direction` is `neutral` for Space or Dodge alone, `a` for left and `d`
for right. On touch, hold a horizontal stick while a second finger taps
Dodge. The backward control in `escape` uses `s`.

The probe records the axes passed to the Dodge command and verifies that
the Dodge finger lifts before the stick finger. It checks the initial dash against the player's yaw, the first 20 ms of
movement and unobstructed lateral travel. From the safe start, left
reaches the sector at 40 ms and earns credit. At 180 ms it passes
through and finishes safe, earning none. A positive `exposedSamples`
alone cannot establish credit. Check the positions at press and contact.
Neutral and right both stay outside from the safe start.

## Restore a sidestep during a committed Slam

From the same browser setup, run both recordings against a build with practice checkpoints and the near-miss HUD.

```sh
node tools/fgf/visible.cjs BUNDLE sidestep 20 --seed 270 --compact
node tools/fgf/visible.cjs BUNDLE sidestep 20 --seed 270 --compact --reduced
```

The seed, step and compact touch layout are fixed. Each run uses keyboard and touch in fresh practice contexts. Both recordings wait until 6.50 s, then move right for 220 or 200 ms. The probe checks trusted movement events and the warning order as the flanker misses. At 6.90 s it uses the menu to save and restore within the same page. Practice loads just the marked opponent. The probe verifies that Macar’s position and the opponent’s committed aim survive the restore.

The longer step ends outside the Slam. Stay clear should accompany an immediate return to play. The shorter step ends inside the Slam. Dodge should remain visible as the game grants a 450 ms pause on restore. The probe advances idle frames and records the game clock immediately before and after contact. Both branches should keep the guard up without awarding either defense. A hit costs 12 HP. These partial recordings test checkpoint behavior and warning priority. Exclude them from kill, death and timeout totals.

After the idle hit, the probe loads the same in-arc checkpoint twice more. Each time it waits 440 ms without input. The first run holds Block through impact. The second taps Dodge. Both inputs must advance the next frame by 20 ms, while the idle control advances only 10 ms as the pause expires. The `interruptions` array records trusted input edges and defense samples. Block should break on the Slam and leave 2 HP. Dodge should spend 22 stamina, preserve 14 HP and earn only the Slam credit. The marked foe should stay guarded throughout. The near-miss recording has an empty array.

## Check both sides of the resume threshold

```sh
node tools/fgf/visible.cjs BUNDLE cutoff 20 --seed 270 --compact
node tools/fgf/visible.cjs BUNDLE cutoff 20 --seed 270 --compact --reduced
```

Each command runs the same sidesteps and menu operations at three points in the same Slam. The `windMs` field gives nominal time remaining when saved. The 20 ms recording uses a final 10 ms step where needed to reach an exact sample. The game computes the actual windup. The probe checks that the raw value survives restoration, including the nominal 200 ms tie that countdown subtraction puts just below 0.2 seconds.

| Save at | Remaining | Inside arc | Outside arc |
| --- | --- | --- | --- |
| 6870 ms | 210 ms | Resume | Resume |
| 6880 ms | 200 ms | Resume | Resume |
| 6890 ms | 190 ms | Pause 450 ms | Resume |

The paused case also replays both interruptions. Use `clock` and `rawWind` for unrounded seconds and `ms` and `wind` for rounded milliseconds. Contact records show the first sampled frame at or after impact. Compare these partial trials separately from the fight results.

## Check simultaneous Chapel warnings in Chromium

Use a duel build with the marked near-miss warning. Run both commands in the browser setup above.

```sh
node tools/fgf/visible.cjs BUNDLE priority 20 --seed 3130 --compact
node tools/fgf/visible.cjs BUNDLE priority 20 --seed 3130 --compact --reduced
```

Each command starts a desktop and an emulated touch session. Omit `--compact` for the wider touch viewport. This mode requires a single seed and a 20 ms step. Only the two switches shown are optional.

This staged room check freezes simulation after entering practice and sets combat poses around the southeast Chapel post. The game selects threats and draws the HUD. The probe checks both actor orders and earlier, tied and later flank hits. It moves the pair behind cover and back, tests shield and evade expiry, and shifts Macar across locked Slam and Sweep arcs. A real flank hit must keep Block above the marked Stay clear warning. Crossing back into an earlier Slam must show Dodge on the next frame.

During a roll, the marked Sweep must still show Step clear when it can connect, even with an earlier ordinary attack covered by the roll. Without the roll, that earlier attacker takes priority and the marked Sweep moves to the secondary warning. A ward, cover or an angular miss suppresses the rolling Sweep warning. A roll that covers a Slam suppresses its warning too. A separate Slam preview shows Stay clear at 3.1 m and disappears at 4 m. The two-Sweep check also delays Block with a swing lasting 120 or 121 ms against hits due in 80 and 120 ms. At full stamina the ordinary flanker calls for Dodge, while the marked attack changes from Block at the tie to Step clear one millisecond later. At the tie, 9 stamina is insufficient and 10 allows Block. These fixed poses test the HUD only.

Held Block cases check the guard reticle and visible hint text at 9 and 100 stamina. A marked near miss should keep the usual guard or stamina advice alongside Stay clear. In-arc controls check Slam avoidance, Sweep cost and parry readiness. These poses set the guard and parry state directly.

Each JSON line records one viewport with expected transitions checked against rendered labels, warning rectangles and windup bars. The probe exits with an error on a mismatch. Samples are synthetic states, including changes in protection and pose. They do not measure reaction times, actual damage, controller performance or player preference. Keep them separate from fight results.

## Check competing warnings after a parry

Run `node tools/fgf/replay.cjs --window` and repeat with `--solo`. This uses the counter probe’s opening and block timing, then releases both buttons without attacking. Each of 36 cases repeats. A missing target parry gives a null window.

Intervals start at the observed parry (zero) and end at the first sample outside the interval. Sampling stops on stagger expiry, death or a six-second limit. Each input boundary counts for one simulation step. Compare `eligibleMs` (the target passes `canRiposte`) with `unopposedMs` (eligible with no incoming warning). The difference measures overlap. Inspect individual intervals for interrupted openings. A null source means no warning. Sector 0 is ahead, with successive sectors clockwise in 45° increments. Damage covers the observation through the final tick, including time after eligibility ends.

Incoming warnings take priority over opening prompts in the HUD. These samples describe what the simulation offers. Verify actual label changes in a browser before drawing conclusions about readability.

## Follow the second attacker through contact

Run `node tools/fgf/replay.cjs --follow-through` with and without `--solo`. Starting at the same observed parry as `--window`, each case compares three decisions for 1,500 ms, including time after the first skeleton dies.

* `hold` keeps Block down.
* `strike` issues one immediate attack command and releases Block.
* `reblock` does the same, then requests Block one step later and keeps it down. The swing can delay guard activation.

A missing parry yields a null follow-up. Within `follow`, times count from the observed parry. `impactMs` marks the tick when the pending swing ends, even on a miss. `guardMs` is the first post-parry tick ending with guard active. For continuous Block this is the first sample. Incoming events give resolution tick, attacker, outcome and HP loss. Stamina minima use tick boundaries. Damage, kills and XP cover only the follow-up. Death or victory can end it early.

Compare each pose and roll stream separately. An attack can change which roll the second skeleton gets and when it reaches Macar. A missing event may fall outside the observation period. These policies make decisions at simulation boundaries and do not measure human reactions.

## Inspect the skeleton

```sh
node tools/fgf/rig.cjs /tmp/fgf-poses > poses.jsonl
```

The probe follows a real hit, nonfatal response and kill with a fixed 0.75 roll at 50 Hz. When present, the optional guard column samples the first quiet guard frame. Deflect requires the target guard flag and the current “Skeleton guards” response at the end of a targeted swing. A wording change can remove this sample. It projects the procedural Hybrid fighter quads from three angles for full and simplified meshes. Each PNG shows depth-tested colors without textures, perspective or arena lighting. The floor guide marks world ground. The JSON reports local XYZ in metres, blade reach timing, and horizontal motion of low vertices during the stationary interval. The `footGapZ` field tracks the lowest point of the two foot bones relative to the floor. The probe identifies foot sectors from the standing mesh and follows the same face indices, which assumes consistent limb ordering. The `minZ` field covers the whole mesh.

For each view, `vsGround` compares the contact, guard and deflection body cells with the standing pose. A missing phase is null. Silhouette XOR counts pixels covered in only one pose, using four depth samples per pixel. RGB changes count all differences in final color, including the overlapping region reported separately. Contact must visibly change the silhouette in each view as a check on the comparison. Identical guard pixels indicate a missing body cue at the sampled instant. These projections omit HUD and audio cues. The side view recenters for the fall. Painted uses a separate path.

The optional WIND DEFLECT column shows the last recorded deflection during a sweep windup. Compare `windDeflectVsGuardOff` to separate any visual effect of the guard flag from the sweep itself. The control renders a copy of that same frame with only `skeletonGuard` set to false. It is excluded from the sheet. A zero difference means the flag has no separate visible effect in that sampled mesh. It cannot rule out earlier changes to animation state or feedback from the HUD.

## Measure the counter after a parry

Run `node tools/fgf/replay.cjs --counter` for the room or append `--solo` to isolate the first skeleton. Each run repeats 576 cases. A one-tick opener precedes Block at the first input boundary at least 450 ms after the first incoming warning. Release on the observed target parry. Request one counter at 0, 750, 800, 820, 830, 840, 860 or 1050 ms from that observation, rounding up to the next input boundary.

* `command` dispatches the attack immediately as a button down does. `tick` supplies one frame of attack input. Both use the same tick opener. Compare actual `pressMs - parryMs` before counting distinct delays.
* `eligible` samples `canRiposte` just before input. It does not establish that the HUD painted a cue or that a delayed swing landed in time. Times are observation boundaries. `impactMs` marks the end of the tick with a player damage roll against this target, including misses.
* `base` is the returned roll damage. `raw` measures target HP loss through that tick including overkill and `applied` caps it at remaining HP. Check for simultaneous damage before attributing a multiplier. A miss or absent roll cannot establish the cutoff. A null press means the requested input never occurred. A second actor can change the roll sequence even with an identical seed.

## Compare controls

Use Node 22 or newer, Chromium and puppeteer-core 24.15.0 available to Node. Keep the build outside the tracked edition.

```sh
node tools/build-first-person.js /tmp/fgf.html
CHROME_PATH="$(command -v chromium)" node tools/fgf/touch.cjs /tmp/fgf.html
```

Append `--opener` after the HTML path to include the one-frame opening strike. The offline browser probe stages the south opening in the original room with fixed 0.30 and 0.60 rolls. It compares trusted keyboard and emulated touch events in separate contexts at 20 ms per frame. A down event can start a swing before the next frame. Direct simulation polls held input at the end of a tick. Check the reported timing difference separately from keyboard versus touch parity.

### Inspect repeated swings and guard feedback

Append `--deflect` to the browser command. Hold Strike from the initial down event in the original south room, with fixed 0.60 rolls and seed 22. Each trial ends at target death, player death or six seconds. Compare keyboard and simulated touch at 10, 20 and 50 ms frame intervals. The game splits a 50 ms frame into smaller simulation steps.

Each `trace` entry records the target’s guard before and after a swing resolves, HP, and the immediate combat message. Its timestamp is the end of the containing frame. Compare that message with `hud` at the same time. The HUD log also records changes to the guard flag or visible notice between strikes. `guarded` describes the model at frame end. A notice can outlast the guard, and a miss can leave HP unchanged. Use the resolution message to identify deflections.

Parity checks compare swing records and final combat state. Read device hints and wall-clock notices separately. The probe does not require a particular number of deflections or assume a winning policy.

### Release Strike while the target guards

Run the same browser command twice, first with `--deflect` and then with `--deflect --release`. The second run releases Strike at the first frame showing the target’s internal guard flag and presses again when it clears. This is an immediate simulation response. It does not establish that a person can see or react to a guard change. Builds without that flag should behave like the held run.

Compare records with the same roll stream, frame interval and input device. `changes` records button decisions and whether each press committed a swing before the next tick. `end.incoming` attributes enemy contacts to the pinned target or the other attacker. `end.minStamina` samples frame boundaries and presses. The six-second limit still applies. Changing swing timing can change which actor consumes the next random draw, even on the same seed. Compare remaining HP, stamina, XP and time together.

### Delay the next Strike after guard drops

Use `--reaction` alone to compare held Strike (`delayMs: null`) with releasing during guard and pressing again 120, 220 or 320 ms after it drops. Each run starts with Strike down. At 20 ms per frame the delays correspond to 100, 200 or 300 ms after the first projected retreat observed on 907d7ba5. This uses the internal flag. It does not test human reaction or apply Block.

The probe runs both roll streams on keyboard and emulated touch. For `solo: true` it removes the other Chapel attacker after expedition setup. The original room keeps both. Compare guard changes in `hud`, presses in `changes`, resolution in `trace` and costs in `end`. Removing an attacker can change who uses each random draw. A kill counts the target only. Builds without a guard keep Strike held throughout.

### Compare target HP with the hit frame

Append `--contact` instead of `--opener` to the browser command. This separate trial isolates the first skeleton after expedition creation and uses seed 22 for expedition rolls. It taps Strike, holds Block from the first incoming warning plus 450 ms rounded up to a frame, releases at parry and taps Strike again after 780 to 900 ms in 20 ms increments. Both attacks use real browser down events. The target can die or survive on adjacent delays.

For each delay, compare `foeHp`, `corpse`, `xp` and `kills` with the displayed `enemy` HP, `notice` and `hint` from 180 through 300 ms after the second press. Empty text means the element was absent, hidden or outside the viewport. Compare the first frame with changed HP to the first frame with an updated or cleared panel. A matched keyboard and touch trace can still show the same stale HP on both. Parity covers inputs, simulation and target panel. Device-specific hints and wall-clock notices are retained separately. These are DOM samples at staged frame times, not display latency measurements.

Collect blind challenge, fairness, enjoyment and voluntary replay separately. These scripts do not measure human preference, physical device performance or release readiness.

### Pending counter at the observation cutoff

To investigate a living timeout, add `--pending-counter` to a single-fight run with `--contacts --rolls --follow-target`. For example, on the Chapel draft e0846e59 run

```sh
node tools/fgf/visible.cjs "$BUNDLE" full 50 --seed 3130 --sprint --compact \
  --warnings --meter --dodge-hint --defense-ms 400 --guard-ms 400 \
  --contacts --rolls --stamina --follow-target --pending-counter
```

The browser serializes the official result at the usual cutoff. The last resolution can remain `pending` and the outcome stays `timeout`. Only a committed counter aimed at the marked opponent at 30 seconds triggers extra observation. The harness advances at the selected frame step without new controls until that attack ends, either actor dies or 200 ms elapse. Other rows have `extra: null`.

Read `extra.trace` for state after each additional frame, `extra.inputCount` for the zero-input check, and `extra.contact` and `extra.roll` for the tracked swing. Both records are null if still unresolved. Match start time and target before attributing damage. A preview roll alone does not show that a die was consumed. Exclude the extra observations from win, death and timeout counts. Frozen playback and repeat-menu probes do not support this option.
