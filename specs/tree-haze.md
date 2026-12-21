# Tree haze

## One-pager

- **What** a tree sits in the same air as the ground at its foot, in both views.
- **Near** a near tree keeps its detail and contrast.
- **Far** contrast and edges fall off with distance, until a far tree is a soft tone on its slope.
- **Cost** no new pass and no new texture read.

## What it does for the person

At sunset the slopes glow orange in the haze, and the trees on them glow with them.
The forest reads as part of the land at every hour, and the far trees no longer look cut out.

## Why the trees stood out

The owner sent a crop at sunset: "the trees are too distinctive here - they should blend more with the landscape. like the fog or haze doesn't cover them correctly".

- **Darker haze** a tree was mixed toward 0.8 of the haze colour. The ground is mixed toward the full haze colour.
- **No veil** the ground on the lower slopes gets a mist veil of up to 0.42 past a distance of 6. The trees got none, so from 10 away a tree was far clearer than its slope.
- **Depth** a tree's haze used its depth along the view. The ground uses the true distance along the ray, which is longer at the sides of the picture.
- **Fixed view** the tree haze was capped at 0.51 with a weaker falloff, and had no veil either.
- **Edges** a far tree had the same crisp edge as a near one.

## How it works: modules, files, data

- **Flight, air** `shader/pinelight.ts`. A tree takes the haze, the veil and the fog by the same three rules as `shader/landlight.ts`, at the tree's own distance along the ray and its own height.
- **Flight, melt** past a distance of 8 a tree lets up to 0.15 of the ground behind it show through, in full from 24.
- **Flight, shadow** a tree's shadow fades by the same air, so a far shadow is no darker than its tree.
- **Flight, edges** `shader/treeshape.ts`. The soft edge of the outline is 2.5 pixels wide near and grows to 1.8 times that from a depth of 7 to 22.
- **Fixed view** `shader-fixed/pinelight.ts` uses the same haze, veil and fog as `shader-fixed/landlight.ts`.
- **Demo** `demo/drone/build.mjs` and `demo/drone/src/passes.glsl` hold the flight maths in GLSL.

## Limits

- **Ridge trees** a far tree against the sky shows a little sky through it.
- **Thick haze** at sunrise and sunset with valley fog the slope past the lake is almost one flat colour, so the trees on it are faint.
- **Tree light** a tree is still lit by its own rule, so a near tree is darker than the grass beside it.

## Checks

- Build, `--check`, `tsc`, `claude plugin validate .` and `claude plugin test .` pass.
- The flight view keeps sharpness at 0.60 or above and stays at 24 passes.
- The flight demo is compared before and after at sunset, sunrise, noon and night at the same slider positions.
- The fixed view renders only inside the Claude app, so its look is checked there by the owner.

## Changes

### 2026-12-21 Trees in the same air as their slope

- **Why** the owner's sunset crop showed dark, crisp trees on a slope washed in orange haze.
- **Changes** `shader/pinelight.ts`, `shader/treeshape.ts`, `shader-fixed/pinelight.ts`, the demo's `build.mjs` and `passes.glsl`, the built files.
- **Tuning** a first pass with edges 3 times wider and a melt of 0.4 erased the far trees and left their shadows, so both came down and the shadow got the same air.
- **Seen** the flight demo at sunset, sunrise, noon and night, summer, autumn and winter, at the home position and at flight 0.48 and 0.88.
- **Docs** this spec.

### 2026-12-21 Silhouettes in thick air, lighter near trees, round crowns, cost

- **Why** the owner said "do all" to four follow-ups: the flight view's sharpness, faint trees at sunset, near trees darker than their grass, square crowns.
- **Silhouette** `shader/pinelight.ts`. Where the air hides more than half of a tree, the tree stays at most 0.86 as bright as the slope behind it. The rule fades out from a distance of 16 to 30 and skips snowy trees.
- **Tree light** the sky's light on a tree rose from 0.84 to 1.1, close to the 1.2 the ground gets. Both views.
- **Crowns** `shader/treeshape.ts`. The pads of a pine, a birch and a broadleaf stay inside one round dome that fits the card. Before, the card cut a wide or tall pad off square.
- **Cost** the tree picture went from 0.6 to 0.5 of the window. The flight view's sharpness rose from 0.53 to 0.57, so the trees are now a little softer than the rest and the rest is sharper.
- **Cost, measured** the validator charges the tree cards by their pixels: 1.49 ms at 0.6, 1.21 ms at 0.5. Cutting 21 steps from the outline won 0.02 ms, and a cheaper vertex won none.
- **Left** the flight view is at 0.57, under the floor of 0.60. It read 0.58 before `main` gained the `heights` buffer and 0.53 after it.
- **Fixed view** it takes the lighter tree light only. The silhouette rule costs steps that tip it under 1.00.

### 2026-12-21 Clean edges where trees overlap

- **Why** where a near tree overlapped another, a light and dark hairline and coloured dots ran along its edge. The owner said "Fix the edges".
- **Cause** the tree picture kept the kind and the sunny side in one number. Where two trees blend, at an edge or between two texels, that number lands between them. It then read as a third kind, such as a gold larch or a white sail, and as a random side.
- **Kind** a new engine `shader/treekind.ts`. Kinds sit in slots in the order of their colours: spruce, pine, broadleaf, larch, birch, tuft, snag, boat. A blend of two now reads as a kind whose colour lies between them.
- **Side** the sunny side left that number. `sideLight` makes the needles lighter toward the sun in `shader/treeshape.ts`, inside the shade, which blends cleanly. It takes the sun's side as the camera sees it, so it stays right when the camera turns.
- **Changes** `shader/treekind.ts`, `shader/treeshape.ts`, `shader/pines.ts`, `shader/boats.ts`, `shader/pinelight.ts`, `shader/main.ts`, `scripts/build-shader.mts`, the demo's `build.mjs` and `passes.glsl`.
- **Seen** 4 times zoom in the flight demo at noon in summer and autumn: the hairline and the dots are gone.
- **Unproven** the boats' slot in the mod. The demo draws boats as sprites, so no shot covers `shader/boats.ts`.
- **Cost** flight view 0.57 as before, fixed view 1.00.

