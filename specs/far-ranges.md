# Far ranges

## One-pager

- **What** the flight view draws 7 hazy ridgelines behind the main ridge. Each one stands at a fixed place in the world.
- **Steady** a far peak keeps its compass bearing and its height above the horizon while the drone flies.
- **Parallax** a far range shifts only as much as its distance allows, far less than the near land.
- **Look** the misty layers stay: each farther range is paler, and the farthest is barely darker than the sky.
- **Cost** the placing runs in the `crests` buffer of 2048 by 2 texels. The picture pass does no extra work.

## What it does for the person

The far mountains hold still against the horizon, as they do from a real aircraft.
They turn with the camera and stay behind the main ridge from every point of the path.

## How it works: modules, files, data

- **Place** range `k` stands on a circle round the home view, with a radius of `480 - 55 k` scene units. Range 0 is the farthest.
- **Profile** the height of a range is a ridged noise along the circle. The numbers are picked so the home view matches the old picture.
- **Projection** `crestAt` in `shader/ranges.ts` sends a level ray through each screen column and finds where the ray meets the circle. The crest's screen height is `0.29 + (height - camera height) / ray length`, the same lens as the near land.
- **Buffer** `crests` holds the 7 crest heights per screen column. Its spare channel holds the column's bearing, so the fog bands at the foot of each range turn with the ranges.
- **Demo** `demo/drone/build.mjs` patches the same maths into the demo's sky shader as GLSL, worked out per pixel.
- **Fixed view** `shader-fixed/` has a still camera and keeps its screen-space ranges.

## Limits

- **Camera** the flight camera turns but has no pitch or roll, so the horizon stays at 0.29 of the screen height.
- **Stars** the stars still slide with the heading at one rate across the screen. At the screen's edge they drift a little against the ranges in a turn.

## Changes

### 2026-12-21 Far ranges hold still while the drone flies

- **Why** the far ranges went up and down in flight. Their crests were a function of the screen column, with a 0.06 dip toward the left of the screen that did not turn with the camera. The pattern also slid at one rate per radian of heading, while a real bearing moves faster toward the screen's edge.
- **Measured before** in the demo, the skyline at one bearing moved between 5.2° and 8.0° above the horizon along the path. The mean spread over all bearings was 2.1°, 41 px on a 725 px canvas.
- **Measured after** the same skyline stays between 7.9° and 8.6°. The mean spread is 0.4°, 7.5 px, and it is the true parallax of the path.
- **Guard** `farRanges` skips the screen above 0.64 in place of 0.56, since a crest stands higher toward the edge of a wide window. The flight view keeps sharpness 0.66.
- **Changes** `shader/ranges.ts` places each range on a world circle. `shader/main.ts` drops the screen `X` it passed to `farRanges`. `demo/drone/build.mjs` patches the demo the same way.
- **Steps** the spec, then the mod and the demo with rebuilt `hooks/sky.ts` and `demo/drone/aurora-drone.html`.
- **Docs** this spec. The README has no line on the far ranges.
