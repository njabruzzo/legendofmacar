# Architecture

CheckpointReaction on codex/checkpoint-slam-warning uses the opening reaction window for manual loads and retries too. Pause simulation for up to 450 ms when a restored melee hit is less than 200 ms away. Input resumes play immediately. The saved windup is unchanged.

ReopenedSave on codex/reopened-save-confirmation rejects detached save, restore, retry and reset controls even when a replacement panel offers the same command. Existing snapshot checks still protect against changes in other tabs.

RankWhitespace on codex/restore-padded-ranks validates a single digit from 0 through 3 after trimming saved rune and talent text. Decode Vigor before repairing health limits. Both primary and checkpoint probes include a second load.

EyeTurnWindow on codex/eye-turn-window uses the pursuit turn time after recovery for the Eye’s body. Its gaze cone stays fixed. Six tests cover exact release and 1 ms of free movement at 30, 60 and 144 Hz.

RetreatWindow on codex/retreat-window applies the same overlapping stagger and recovery clocks to caster and fire giant retreats as to pursuit. Cooldowns still advance for the whole frame. In the 480-encounter matrix only floor IV mixed seeds 508, 642 and 1178 changed, each taking 20 ms longer.

GuardAim on codex/guard-aim-tracking keeps pursuer aim active while a defensive hint owns the text. The usual visibility test still excludes orcs behind pillars.

Free look · FlankSwipe on codex/flank-strike-swipe checks the gap between close target acquisition and the wider maul swing. During a swipe the HUD compares the indicated foe’s direction and aim against the existing attack rules. It refreshes the arrow when the target changes sides or leaves the swing.

[Camera comparison](docs/review/macar-camera.jpg) on codex/macar-chase-view. Maul.js draws only the weapon during strikes. View.js positions the optional rear camera with Underworld.behindCamera and draws the armored player through Figures.hero in both renderers. The camera returns to the eyes when the helmet would obstruct aim or a wall leaves too little room. Play.js keeps the choice in options. Combat and interaction distances still use Macar’s position. BehindCamera, CameraPreference, HeroFigure and MaulLayer cover these changes. Next check movement in tight passages on a physical phone.

FlareExit checks that shield and dodge cues skip the escape route when it cannot appear. The visible arrow still checks terrain through the edge of the ring.

Aim selection checks horizontal alignment before sampling floor heights. AimPitchCost checks that enemies behind and beside Macar require no pitch samples until he turns.

Following spirits resolve glancing strides against round props before checking the turn angle. Only Macar uses the extra chest and enemy collision checks. FollowerGlide covers reaching the rear rank while sneaking.

On expedition reload, trim saved enemy artwork keys before the campaign fallback. Keep nonempty variant keys independent of enemy stats. SavedFoeArt checks both mesh detail settings.

## Entry points and boundaries

| Area | Responsibility |
| --- | --- |
| `index.html` | Default first-person entry; `?classic=1` preserves the top-down game and its integrated UI/runtime |
| `first-person.html`, `src/first-person/` | Static browser application, ordered global scripts; modules commonly expose CommonJS exports for Node tests |
| `src/campaign/`, `src/crafting/` | Shared campaign records, rules, progression and recipes; preserve established quest/exit identities |
| Other `src/` domains | Classic combat, dungeon, loot, packs, props, audio, systems, saves, UI, assets and regression coverage; not obsolete merely because first-person is default |
| `assets/`, `art/` | Existing illustrations, textures/audio and provenance/protection constraints |
| `tools/` and `src/qa/` | Standalone packing, asset conversion/captures, recursive test runner and browser smoke |

## First-person flow

PillarSight checks Rune prompts behind both edges of the entrance pillar. The simulation records changes in pursuer visibility using existing sight checks. The HUD responds to changes after the first observation. Visibility history stays outside saved enemy records. Check moving cover during touch aim on a phone.

Incoming attack warnings filter protected and later impacts before tracing cover. WarningCover checks a blocked earlier bolt and a shielded volley. Damage resolution uses the original projectile path.

`Chambers.js` builds connected chamber layouts. `Adventure.js` owns campaign/rules/state; `Underworld.js` extends it with continuous simulation, world collision, actors, interaction and combat. Use injected/seeded randomness for deterministic tests. Coordinates are +X east, +Y south, +Z up; keep navigation, facing and rendering conventions consistent.

`Play.js` translates browser input to commands/ticks, controls modal pause, HUD, storage and audio. `View.js` renders scene/presentation through WebGL or `Software.js`; `Stonework.js` builds geometry. `Figures.js`, `Creatures.js`, Skin scripts and Models supply actors/props; `Maul.js` supplies weapon presentation; `Score.js` handles musical behavior. Preserve this simulation/presentation separation when extracting modules.

First-person state uses `legendofmacar.underworld.book1.v2`, with `.checkpoint`, `.safe`, `.recovery` and `.options` keys in Play. Rejected primary data is retained exactly in `.recovery`; if retention cannot succeed, primary autosave pauses and the menu directs the player to a checkpoint. Valid primary state has precedence, then safe state, then checkpoint. Camera migration preserves the saved room and finite orientation/stamina. Live animation/actor state must not silently become persistence authority. Classic `src/saves/GameSave.js` has separate v1/v2 keys and pending/good recovery handling; do not merge or reuse its slots implicitly. Validate old-save compatibility and interruption behavior when changing either path.

## Build and checks

`npm test` invokes `src/qa/run-tests.js`, discovering every `src/**/*.test.js` and executing it in a separate Node process. Node 20 is configured in `.github/workflows/qa.yml`. CI also installs Chrome and Puppeteer Core for `protected-assets-render-smoke.js`. Browser dependencies are development tooling, not game runtime dependencies.

`node tools/build-first-person.js <output.html>` bundles the offline edition. Normal play serves static files. The repository uses GitHub Pages with `CNAME` set to `www.legendofmacar.com`; exact tested revision and deployed content must be checked during release. For commands, rendering modes, licensing and detailed tests, see the [first-person README](src/first-person/README.md).

## Unrelated repository contents

`anomaly-atlas/` is the Anomaly Observatory static dashboard with separately dated public-source datasets and Python refresh scripts. `observatory-refresh.yml` and `observatory-uap-probe.yml` are its workflows, not game release infrastructure. Preserve its provenance/data-integrity rules and scheduled updates. `local-ai-builder/` is a separate static hardware decision guide. Root SkillSystem JS/TS and older HTML editions also remain outside routine first-person edits. No dependency-removal or deletion is authorized by this audit.

## Checkpoint retry history candidate

Optional `_retry: {kind, state}` metadata in combat/death save payloads binds retry history atomically to the saved expedition. Strip it before simulation and from nested snapshots; validate retry targets without rejecting an otherwise usable primary. `beforeFight` targets are peaceful living states; legacy combat checkpoints can use `checkpoint` targets and an accurate Retry checkpoint label. Preserve existing save version, `.safe` compatibility and exact `.recovery` retention. Shipped PR #388 with deterministic regression, independent review, Chrome CI and live deployment verified. See SAVE-06.

Settled creature/figure batches expose a geometry revision (shipped PR #387). WebGL static slots retain buffer ID and uploaded revision; a changed revision updates existing GPU storage once. Moving batches use the shared streaming buffer. Reset deletes cached static IDs and clears slots. Unversioned static dungeon batches retain existing identity-based reuse.

### Orbo protection during combat

Optional combat.orboSeconds stores remaining simulation seconds, bounded to (0, 4.5] for a living, recruited Orbo in a valid combat round. Active area warnings use their own shield and deadline checks. Once a warning resolves, only the explicit combat timer can carry the remaining protection through a reload. Legacy saves without either source resume unprotected. The resolved attack is never replayed. No wall clock or animation state is persisted.

### Manual checkpoint writes

The menu captures the checkpoint text on open. Save checks the slot again before writing. A changed or unreadable checkpoint stays untouched until the player reopens the menu and selects Save again. This detects changes during the menu session. The storage API does not make the final comparison and write atomic across tabs. Automatic saves retain their existing behavior.

### Manual drag release

When pointer lock is unavailable, count the final displacement between the last delivered position and pointerup toward the six-pixel tap threshold. Apply that remaining look delta once on a drag. Cancellation never synthesizes a tap. A missing pointermove previously turned a 140-pixel drag into a maul swing costing nine stamina. Mouse, pen and touch regressions passed locally.

### Stylus controls

Ignore pen eraser contact before clearing gestures or routing combat input. Only a pen tip can toggle tracking. Preserve barrel guard and hover recovery. Four synthetic pointer regressions cover attack, guard, turn and tracking. Physical stylus verification remains open.

### Blocked sprint movement

Determine sprint speed from available stamina before sliding. Spend stamina and delay recovery only if the player moved. This preserves diagonal wall slides and prevents a stationary drain of 17 stamina per second. Solid entrance wall tests cover 30, 60 and 120 Hz.

### Chronicle recovery

Render only text entries in the journal and escape them as usual. Keep unrecognized entries intact in storage. Keyboard and simulated touch tests verify that valid entries remain visible in order and the history survives saving.

### Idle patrol reversals

Use the resolved slide direction and the existing planted turn for idle enemies. The pivot keeps the feet still while the body turns at up to four radians per second. Pursuit, returns and combat backsteps retain their own timing. Independent two-minute patrols covered 47.85–47.90 m at 30, 60 and 120 Hz. All 480 encounter records matched baseline. All six campaign runs won, with a one-pace difference on three routes.

### Recovery slot protection

When the original save cannot be backed up, pause writes to both automatic slots. Loading an earlier checkpoint must not overwrite the only readable fallback. Explicit checkpoint saves remain available. Regression checks cover day 42 recovery after a day 7 checkpoint load and after a timer write.

### Touch stick center

Use the same six-pixel tolerance for movement and tap recognition. A resting thumb cannot redirect the default backward dodge. Leaving the center cancels tap recognition for the whole gesture. Returning to center immediately stops movement. Simulated touch checks cover six and seven pixels and tap-to-sneak.

### Drink recovery

Optional `brewSeconds` holds remaining simulation time shared by ale and healing potions, in or out of combat. Accept only finite numbers above zero through 1.45 seconds. Missing and invalid values start ready. Rest and expiry remove the field. SavedDrink covers pagehide, reload, stock conservation and camp. The save version is unchanged.

### Software lighting and small facets · 18 December

Software.js rejects empty projected bounds before fetching tints and UVs. Near-plane cuts still load all attributes first and preserve the original spirit rim. LightBlend checks additive light and attenuated shadows. Scanline guards empty spans in both windings. Recheck Floor II and IV with still and turning cameras whenever changing these paths. Cloud timings vary, so compare identical pixels and record device measurements separately.

### Steering phase · 18 December

Skeleton foot lift derives the stride sign by projecting forward and lateral steps onto the movement direction. This keeps the support leg stable through reversals without a third sine. Run Skeleton alongside FighterRenderBudget to check mesh contacts and the existing trigonometry limit.

### Restoring enemy movement
Saved direction components allow eight machine epsilons of roundoff around ±1. Normalizing a backstep and projecting it onto the facing axes can produce −1.0000000000000002. Preserve that sign for the first frame. Discard impossible components and reset invalid travel distances before the renderer computes gait phase. RestoredFoeGait covers both detail levels and valid and damaged saves.

During a validated attack windup, saved aim determines the body heading and hit direction. Plant the feet before rendering and retain travel distance for the next stride. Invalid windups still restart their warning. SavedWindup compares copied vertex buffers because the figure renderer reuses storage.

### Looping creature clips
Idle, walk and run sample a fraction in [0, 1) within their own clip. Preserve ordinary positive remainders. Wrap negative cycles and use the first frame if addition rounds to one or the cycle overflows. One-shot attacks, flinches and deaths can still reach their final frame. Creatures.test.js checks the packed skins.

### Companion actions in combat saves

Play requests an Expedition combat snapshot at storage time. Optional combat.kinWind records are keyed by party index. Attack records identify the foe by room, slot, key and spawn position. Talpor’s prayer needs only the caster pose and remaining time because the recipient is selected at contact. Reload consumes these records after rebuilding the formation. Invalid entries are skipped independently. Older saves continue with their existing cooldowns.

A companion attack whose target has died carries lostTarget in combat.kinWind. Reload resumes the remaining windup without a target, so normal contact checks resolve the miss and start recovery. Living targets retain their identity while returning or idle, with pursuit and sight checked at contact.
