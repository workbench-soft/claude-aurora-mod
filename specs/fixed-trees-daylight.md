# Fixed view: trees, their shadows and the daylight

## One-pager

- **What** the fixed view's spruces, their shadows and the daytime colour look natural.
- **Trees** wider crowns at the foot, more spread in height, and more room between trees, so the forest reads as single spruces and not as a wall of thin columns.
- **Shadows** a tree's shadow on snow is a soft blue-grey, not a saturated blue blob, and it is weaker where it shows through gaps in the crowns.
- **Long shadows** at low sun a shadow is dark at the trunk, then blurs and thins out to its tip.
- **Daylight** by day the haze and the exposure come down, so the land keeps its colour and contrast and is no longer washed pale.
- **Night and dusk** they stay as they were: each change fades in with the daylight.

## What it does for the person

The owner sent two crops of the fixed view: "aurora mod trees are still not perfect, the color is unnatural too overexposured during the day",
and "the shadows below them also look strange sometimes".

- **Day** a winter noon showed pale grey-green columns with bright blue spots between them.
- **Sunset** an orange slope showed dark trees with strange shapes under them.

## Why it looked wrong

- **Thin trees** a crown's half width averaged about 0.11 of its height, and the trees stood 0.11 apart in each slice, so the rows merged into a wall of columns.
- **Blue blobs** the shadow tint on bright ground was `(0.42, 0.52, 0.76)`. On white snow that multiplies to a saturated blue, which showed through every gap in the needles.
- **Pale day** the haze took `1 - exp(-0.04 t)` of the sky colour and the veil up to 0.42 more. At noon the sky near the horizon is bright, so a slope 20 away kept less than half its own colour. The tone curve `1 - exp(-1.5 x)` then pushed the lit snow and the haze to near white.

## How it works: modules, files, data

- **Trees** `shader-fixed/pines.ts`: `SPACING` 0.11 to 0.13, half width `0.18 + 0.07 a` to `0.21 + 0.09 a`, height `0.22 + 0.3 b² + 0.1 c`.
- **Shadow colour** `shader-fixed/treeshadow.ts`: `groundShade` tints toward `(0.6, 0.65, 0.76)` on bright ground and `(0.55, 0.58, 0.64)` on dark ground, and its strength tops out at 0.8.
- **Day haze** `shader-fixed/landlight.ts` and `shader-fixed/pinelight.ts` share the same rule: the haze rate falls from 0.04 to 0.03 and the veil from 0.42 to 0.3 as `DAYLIGHT` rises. The tone curve's gain falls from 1.5 to 1.25 by day.
- **Grade** `shader-fixed/film.ts` keeps full colour by day in place of 0.95 of it.
- **Built file** `hooks/fixed.ts` from `node scripts/build-shader.mts`.

## Limits

- **Flight view** unchanged. It has its own trees and shadows in `shader/`.
- **Shadow shape** the baked shadow walk stays as it is. Only its colour and strength change.

## Checks

- Build, `--check`, `tsc`, `claude plugin validate .` and `claude plugin test .` pass.
- The fixed view keeps sharpness at 1.0 or above.
- The live backdrop in the Claude app is captured every 20 seconds through a whole day, before and after, and the noon and sunset frames are compared.

## Changes

### 2026-12-22 Natural trees, soft shadows, a less washed day

- **Why** the owner's two crops above.
- **Changes** `shader-fixed/pines.ts`, `shader-fixed/treeshadow.ts`, `shader-fixed/landlight.ts`, `shader-fixed/pinelight.ts`, `shader-fixed/film.ts`, the built `hooks/fixed.ts`.
- **Docs** this spec.

### 2026-12-22 A thinner forest with clearings

- **Why** the live capture still showed a dense wall of spruces, and the owner said "thin the forest".
- **Changes** `shader-fixed/pines.ts`: about 3 trees in 10 are left out at random, and the clumping noise is wider and stricter, so clearings open between groups. The built `hooks/fixed.ts`.
