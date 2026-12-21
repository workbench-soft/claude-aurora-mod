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
- **Floor map** `floorMap` in `shader/forest.ts` is `stand` over the grove's ground, drawn once at 1024 by 340, 8 bit.
- **Ground cover** `forestFloor` in `shader/forest.ts` reads the map and returns the land's colour with earth and grass laid in. `shader/landlight.ts` holds one call to it.
- **Foot** `shader/treeshape.ts` cuts the crown's lower edge ragged, flares the trunk and draws a tuft over the foot. The tuft is kind 7 in the tree picture. `shader/pinelight.ts` colours it as grass by the season, or as snow in the cold.
- **Young trees** `shader/pines.ts` makes about one tree in five a sapling.
- **Colour** `shader/pinelight.ts` holds the warmer spruce and pine greens. `shader/treeshape.ts` darkens the heart of each crown.
- **Fixed view** `shader-fixed/pines.ts` stores the floor's cover in a free channel of the `pines` buffer off the trees, and `shader-fixed/forest.ts` lays the same earth and grass in with one call from `shader-fixed/landlight.ts`.
- **Demo** `demo/drone/src/passes.glsl` and `demo/drone/build.mjs` hold the flight maths in GLSL.

## Limits

- **Undergrowth** the tuft belongs to its tree. No shrub stands alone between trees.
- **Fixed view** the cover is stored off the trees only, so a thin rim of ground at a tree's edge keeps the old colour.

## Checks

- Build, `--check`, `tsc`, `claude plugin validate .` and `claude plugin test .` pass.
- The fixed view keeps sharpness at 1.0 or above, the flight view 0.6 or above, memory under 160 MB.
- The flight demo is compared before and after in a close pass, in summer and in winter.
- The fixed view renders only inside the Claude app, so its look is checked there by the owner.

## Changes

### 2026-12-21 Trees that stand on the earth

- **Why** the owner said the trees "should kinda be placed on earth in a more natural way. there should be some grass around. now they are too unrealistic".
- **Changes** `shader/forest.ts`, `shader/pines.ts`, `shader/treeshape.ts`, `shader/pinelight.ts`, `shader/landlight.ts`, `shader/main.ts`, `shader-fixed/pines.ts`, `shader-fixed/forest.ts`, `shader-fixed/landlight.ts`, the demo's `passes.glsl` and `build.mjs`.
- **Steps** the spec, the flight view with its demo, the fixed view.
- **Docs** this spec.
