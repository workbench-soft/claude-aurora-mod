# Forest floor

## One-pager

- **What** trees grow out of earth, grass or snow in place of bare rock, in both views.
- **Ground** where trees stand the land turns to earth and grass: green in spring and summer, dry gold in autumn, snow in winter. It fades into rock at the treeline and on steep faces.
- **Foot** a tree no longer ends in a flat cut. Its lowest boughs hang ragged, the trunk flares, and a tuft of grass or a mound of snow overlaps the foot.
- **Where** no tree stands on a steep bare face. A group holds big trees and young ones.
- **Colour** the spruce is a warmer green with a darker heart, lighter on the sun's side.

## What it does for the person

In a close pass the trees look planted in the land. The ground around them differs from the bare rock above,
their feet sink into grass or snow, and their shadows lie on it.

## Why the trees stood on bare rock

The land painted its forest from one mask, `forestCover`, and the trees were planted from another, in `grove`.
Where the masks differ a tree stood on plain rock. The planting also had no limit on steepness.

## How it works: modules, files, data

- **One mask** `shader/forest.ts`. `stand` says how well a tree grows at a spot: under the treeline, in clumps, inside the belt, above the water, on ground that is not steep. `grove` in `shader/pines.ts` plants from it.
- **Ground cover** `forestFloor` in `shader/forest.ts` returns the land's colour with earth and grass laid in. It is a rule on the height, the slope and the land's own grain, with no buffer and no extra lookup. `shader/landlight.ts` holds one call to it.
- **Foot** `shader/treeshape.ts` cuts the crown's lower edge ragged, flares the trunk and draws a tuft over the foot. The tuft is kind 7 in the tree picture. `shader/pinelight.ts` colours it as grass by the season, or as snow in the cold.
- **Young trees** `shader/pines.ts` makes about one tree in five a sapling.
- **Colour** `shader/pinelight.ts` holds the warmer spruce and pine greens. `shader/treeshape.ts` darkens the heart of each crown.
- **Fixed view** `shader-fixed/forest.ts` holds the same rule, and `shader-fixed/landlight.ts` holds one call to it. `shader-fixed/pinelight.ts` holds the warmer needle greens.
- **Demo** `demo/drone/src/passes.glsl` and `demo/drone/build.mjs` hold the flight maths in GLSL.

## Limits

- **Undergrowth** the tuft belongs to its tree. No shrub stands alone between trees.
- **Rule, not a map** the grass follows height and slope, so a low gentle spot with no tree is grass too. A map of the planted trees cost a lookup per pixel and took the flight view's sharpness to 0.58, under its floor of 0.6.
- **Sharpness after the merge** with the close rock work in `main` the flight view scores 0.58, under the 0.6 floor. `main` alone sat at exactly 0.60, and the owner chose to merge at 0.58 and keep each tree detail.
- **Winter** a mound of snow covers the foot. The darker hollow around a trunk is the tree's blue shadow only.
- **Fixed view** the foot of a tree there keeps its old shape. The view gets the ground and the colour only.
- **Close pine** a pine seen from very near still reads as stacked blobs. This change leaves its shape as it was.

## Checks

- Build, `--check`, `tsc`, `claude plugin validate .` and `claude plugin test .` pass.
- The fixed view keeps sharpness at 1.0 or above, the flight view 0.6 or above, memory under 160 MB.
- The flight demo is compared before and after in a close pass, in summer and in winter.
- The fixed view renders only inside the Claude app, so its look is checked there by the owner.

## Changes

### 2026-12-21 Trees that stand on the earth

- **Why** the owner said the trees "should kinda be placed on earth in a more natural way. there should be some grass around. now they are too unrealistic".
- **Changes** `shader/forest.ts`, `shader/pines.ts`, `shader/treeshape.ts`, `shader/pinelight.ts`, `shader/landlight.ts`, `shader-fixed/forest.ts`, `shader-fixed/landlight.ts`, `shader-fixed/pinelight.ts`, the demo's `passes.glsl` and `build.mjs`.
- **Steps** the spec, the flight view with its demo, the fixed view.
- **Docs** this spec.
