# First-person arms and maul review · 21 December 2026

**Preview only.** The integrated build preserves the Book I combat, audio and save changes from 73cf3cc8. The new arm artwork and motion still need visual acceptance. The classic edition is unchanged.

[Play the matched guard and swing clip](wrist-motion.mp4) · [Open the full comparison](wrist-guard.jpg)

![Matched idle, guard, swing contact pose and recovery at the entrance](wrist-guard.jpg)

## What changed

A uses 73cf3cc8. B includes the fitted rear plate, a rounded palm, new shaft clipping and a resting stick that passes behind the maul. The active stick and sneak feedback stay in front. The view can draw an ordinary mining stroke if a cached weapon script lacks aim correction.

Two reviewers saw randomized labels before the key was disclosed. Both preferred B for guard readability. During recovery, the rune stays easier to see behind the resting control. The raised weapon approaches the interaction prompt at 320 pixels. Idle and windup were close. A separate elbow adjustment was withheld after higher acceleration in the guard transition.

## How to reproduce

1. Run `node tools/build-first-person.js /tmp/Macar.html` in each checkout. Load each standalone at the entrance in Chromium. Use random seed 218 and the opening camera. The capture harness extended the opening notification timeout from 6,300 to 120,000 ms to keep the text identical. The JPG uses separate phase samples. No enemy is present.
2. At 390 × 844 use Canvas and a controlled 30 Hz animation clock. In a 42-frame sequence hold 2 from frame 6, release on 15 and press 1 on 22. Frame numbers start at zero. Compare both fists and the shaft at lift, full guard and recovery. The clip shows one cycle. It uses keyboard input with a phone layout and a resting stick.
3. Repeat at 320 × 568 and 1024 × 576. Test actual drag, sneak and a second contact for Strike separately. Check the knob, both grips, the interaction prompt and the action bar. Verify mining on a portrait screen with mixed cached scripts.

## Remaining checks

- The end of the shaft still passes wholly behind the wrist for about 26 ms in normal guard and 21 ms at the altar. Inspect the wrist angle and upper sleeve edge in motion.
- Check thumb clearance on a physical device and compare active steering against the resting stick. Test the giant encounters during play.
- Isolated draw timings were mixed. No frame-rate or benchmark score increase is claimed. These samples use a simulated viewport and a controlled clock.
