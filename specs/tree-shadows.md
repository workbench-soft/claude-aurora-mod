# Tree shadows

## One-pager

- **What** each tree lays a shadow on the ground in both views, so it stands on the land.
- **Flight view** the shadow has the tree's outline. It points away from the sun, is long with a low sun and short at noon, and follows the slope.
- **Fixed view** each tree gets a shadow that leans away from the sun and grows as the sun sinks. It is baked once and revealed by the hour.
- **Colour** the shaded ground keeps its own colour and turns to the blue of the sky. On snow it is a clear blue-grey.
- **No shadow in shade** a slope turned away from the light, or ground in a peak's shadow, gets no tree shadow.

## What it does for the person

Trees no longer look pasted on. At noon a short blue wedge lies beside each foot.
In the morning and evening long shadows run across the snow, and by a full moon faint ones.

## Why the old shadow did not show

Measured in the flight demo at noon, in a close pass over spruces (flight slider 0.4):

- **Strength** the shadow's cover averaged 0.10 and peaked at 0.41. The cap was 0.5, cut again by noise and by distance.
- **Size** the shadow covered 2421 pixels against 33281 for the trees. At noon it was 0.39 of the tree's height long and thinner than the crown, so most of it lay behind the tree.
- **Blur** the soft edge was wider than the shadow, so its middle did not reach full strength.
- **Colour** the ground was mixed toward black and haze. On snow that reads as grey dirt.
- **Low sun** at the Sunrise and Sunset buttons the strength fell to 0.15 and 0.21.

## How it works: modules, files, data

- **Flight, shape** `shader/treeshadow.ts`. `shadowOf` finds the pixel's place on the ground around the tree's foot. Along the shadow is up the tree, across it is out from the trunk. A cone with tiers stands for the spruce, the larch and the snag, a round crown for the pine, the birch and the broadleaf.
- **Flight, length** `SHADOW_RUN` is the shadow's length in tree heights, from 0.8 to 2.4. The floor of 0.8 keeps the noon shadow out from under the boughs.
- **Flight, light** `SHADOW_LIGHT` is the sun, or the moon once the sun is 0.02 under the horizon. The moon's shadow scales with the moon's phase.
- **Flight, strength** full where the sun's light reaches the ground, by the same line of light the land uses. A low sun gives 0.45 below that line.
- **Flight, colour** `shader/pinelight.ts`. A pixel of the tree picture with no leaf shade is a shadow. There the land's colour is multiplied by a cool tint, scaled by how far the ground faces the light.
- **Flight, card** `shader/pines.ts` stretches each tree's card to hold the shadow, up the screen too when the shadow falls away from the camera.
- **Fixed, bake** `shader-fixed/treeshadow.ts`. The `treeshade` buffer is drawn once at half size. For each pixel it walks, in 96 steps, sideways and up through the `pines` buffer. A tree pixel whose height above its foot matches the walk casts on this pixel. x holds the long shadow thrown to the left and y the one thrown to the right, as nearness to the trunk. z and w hold the short noon shadows.
- **Fixed, by the hour** `groundShade` picks the side away from the sun. At noon it shows the short shadow. As the sun sinks the long one grows out from the trunk and the short one fades. `sunOn` from `shadows.ts` removes it in a peak's shadow.
- **Fixed, colour** `shader-fixed/pinelight.ts` multiplies the land under the trees by the same cool tint.
- **Demo** `demo/drone/src/passes.glsl` and `demo/drone/build.mjs` hold the flight maths in GLSL.

## Limits

- **Fixed view** the bake holds two lengths per side. Between them the long shadow is cut soft at the length the sun gives.
- **Buildings** they cast their own shadows, see `specs/buildings.md`.
- **Tree on tree** a shadow darkens ground. A tree standing in another tree's shadow keeps its light.
- **Sunrise and Sunset buttons** the forest is below the line of light then, so only the faint low-sun shadow shows. The long shadows come once the sun reaches the trees, near 0.31 and 0.69 of the day.

## Checks

- Build, `--check`, `tsc`, `claude plugin validate .` and `claude plugin test .` pass.
- The fixed view keeps sharpness at 1.0 or above, the flight view 0.6 or above, memory under 160 MB.
- The flight demo is compared before and after at sunrise, noon and sunset at the same slider positions.
- The fixed view renders only inside the Claude app, so its look is checked there by the owner.

## Changes

### 2026-12-21 Tree shadows the owner can see

- **Why** the owner said "I still don't see any shadows from trees". Spruces on a pale slope at midday looked pasted on.
- **Changes** `shader/treeshadow.ts`, `shader/pines.ts`, `shader/pinelight.ts`, a new `shader-fixed/treeshadow.ts`, `shader-fixed/pinelight.ts`, `shader-fixed/main.ts`, `scripts/build-shader.mts`, the demo's `passes.glsl` and `build.mjs`.
- **Steps** the spec, the flight view with its demo, the fixed view.
- **Docs** this spec.
- **After the merge** the fixed view fell to 0.99 with the newer `main`. `groundShade` now takes the sun lookup the tree light already made and blends the two shadow sides before the shadow rule, which brings it back to 1.00.

## 2026-12-24, the flight has no tree shadows for now

- **Removed** `shader/treeshadow.ts` and the stretch of each card that held the shadow: they took the tree draw past its `cover`, and the app dropped the whole draw. See "the flight's trees are back" in `specs/panorama.md`. The 2D view keeps its shadows.

### 2026-12-25 No dots from thin trunks

- **Why** a birch trunk in the 2D view threw a diagonal row of dark dots. The walk took 28 steps of about 8 pixels, and a trunk is 1 to 3 pixels wide, so most steps missed it.
- **Changes** `shader-fixed/treeshadow.ts` takes 96 steps. The bake runs once, so only the first frame pays: about 7 ms on a fast GPU, from 2.4.
