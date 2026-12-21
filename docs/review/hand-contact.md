# Two-handed maul · Grip review, 21 December 2026

**Hold for further work.** A is the thumb and finger trial in this branch. B is 9015372f. The parent is a held experiment with an older game build. Do not use it as a release branch.

[Portrait motion](review-390.mp4) · [Desktop motion](review-1024.mp4) · [Matched frames](hand-contact.jpg)

![Paired maul poses from idle through recovery](hand-contact.jpg)

## What changed

The thumb crosses the index finger and rests against the middle finger. Knuckles fan out, with the little finger tucked closer to the shaft. The existing palm motion, two grip anchors and shaft depth treatment are unchanged. MaulOpposition.test.js samples the curved pad outlines at 25 points across each grip and checks the thumb's contact with the index and middle fingers.

## Review

Three reviewers saw randomized samples before the key was disclosed. Two preferred A for a clearer thumb and contact shadow, particularly at windup. One preferred B because A's fingertips can read as separate stubs. A's raised thumb looks hooked at full guard. Finger detail merges on a small screen. All three withheld final acceptance. Compare frames 7, 10, 24 and 27 for these differences. The desktop interaction prompt masks the forward hand at contact and recovery.

A separate early trial put the full shaft over the bracer while bending the pads along the haft. Both reviewers rejected it. The handle appeared to pass through the wrist. Keep it out of this branch. Further work should address the disappearing pommel during guard lift and check depth in aimed mining before changing the draw order.

## Reproduction

Load both Maul renderers into a single Chromium software scene at the entrance with seed 218. At 390 × 844 and 1024 × 576, run 42 frames at a controlled 30 Hz. Hold 2 from frame 6 to frame 15, then press 1 on frame 22. Draw both renderers using each same-frame pose and camera. The comparison uses keyboard input and simulated viewports. The sampled frames establish appearance only. Physical touch, motion weight and commercial benchmark parity remain unverified.
