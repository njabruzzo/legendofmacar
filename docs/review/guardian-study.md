# Ruby Guardian · Offline study, 21 December 2026

**Hold.** This branch is for local geometry testing only. Both game rosters are unchanged. The candidate uses the existing painting and an isolated model cache. Run `node src/first-person/GuardianGeometry.test.js` to verify roster isolation, contact, support and collapse. The two detail levels use 1,268 and 2,536 triangles.

## Rejection and next experiment

The geometry checks pass across 960 sampled poses. Near-camera review failed. A level camera at 1.46 m and a guardian at 1.5 m cut through the mesh during 26 of 121 frontal slam frames and 8 of 121 sweep frames at 16:9. Oblique views also fail. At 2.3 m the tested angles cleared the near plane, but a hard switch back to the painting risks a visible jump. Keep actual engagement distances and dodge rules unchanged.

Review the gem duplication at oblique angles and the material seam at the back. Recheck both detail levels in perspective with camera pitch, contact markers, attack transitions and collapse before proposing any change to the game renderer.
