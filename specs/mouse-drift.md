# Mouse drift

## One-pager

- **What** the camera answers the mouse, in both views and in the flight demo.
- **Look** it looks a little toward the pointer: most of the move at once, the rest over about 5 seconds.
- **Edges** with the pointer near an edge of the window the camera keeps panning that way, to the scene's limit.
- **By itself** left alone it floats back and wanders slowly.
- **Source** the shader reads the app's pointer itself. The mod's hooks get no mouse moves.

## What it does for the person

The person moves the mouse over the Claude window and the mountains shift against
the sky, as near things do against far ones. Holding the mouse at an edge pans
the view that way. With the mouse away the view floats back and wanders.

## How it works: modules, files, data

- **Pointer** the shader language gives `pointers`, the app's pointers with `where` from 0 to 1. A `ui.pointer` hook hears clicks only, so the hooks stay as they are.
- **State** `shader/drift.ts` and `shader-fixed/drift.ts` hold `lean`, a buffer of 3 texels. Texel 0 keeps the pan's place and speed. Texel 1 keeps the look, once with a time of 0.35 s and once with 1.6 s. Texel 2 keeps the mouse's last place, since the app drops a pointer that rests.
- **Pan** past 0.7 of the way to the window's edge the pan's speed rises to 0.25 of the range a second. The speed falls to 0 over the last 0.3 before the limit.
- **Wander** with no push the pan eases toward two slow sines, periods 57 and 82 seconds, with a time of 25 s.
- **Lean** the lean is 0.7 of the pan plus 0.3 of the look, from -1 to 1 on each axis. The fixed view uses 0.85 and 0.15, and a top speed of 0.12, since its range is wider.
- **Fixed view** `shader-fixed/pan.ts` turns the lean into screen heights. `landUV` slides the land layer. `nearPoint` shifts the veils in `veils.ts`, and `farPoint` shifts the sky, the stars and the far ranges half as far.
- **Flight view** `shader/flight.ts` adds the lean to the camera's heading, up to 0.15 radians, and to its height, up to 0.07.
- **Demo** `demo/drone/src/page.html` runs the same steps in JavaScript from `pointermove` on the picture.

## Limits

- **Room** `bakedView` in `shader-fixed/terrain.ts` bakes the land 50 % wider and 10 % taller than the window (`MARGIN`, `MARGIN_Y`). The lean gets 0.97 of that room after the slow turn: about 24 % of the width at 16:10 and 5 % of the height. The height map in `heightmap.ts` reaches 1.2 to each side (`ACROSS`) and has 1792 columns to match.
- **Sharpness** the wider bake spreads the same texels over more land, so the land is softer across. The check gives 1.00 and 146.9 MB.
- **No pitch in flight** the flight camera stays level, and its horizon line is written into many engines. The mouse's height moves the camera up and down instead.
- **Reduce Motion** the lean is 0.

## Decisions

- **Whole layers only** a sway worked out per pixel made the forest crawl. The land moves as one smooth read of its layer.
- **Veils with the land** the summit clouds sit on the peaks, so the veils take the land's full shift.
- **No enlargement** a picture enlarged by 10 % gave room to slide, but showed too little of the scene. The room comes from a wider bake.

## Checks

- Build, `--check`, `tsc`, `claude plugin validate .` and `claude plugin test .` pass.
- The fixed view keeps sharpness at 1.0 or above and memory under 160 MB.
- The demo is checked in a browser.
- The fixed view is checked in the Claude app by the owner after `/reload-plugins`.

## Changes

### 2026-12-21 The camera leans toward the mouse

- **Why** the owner wants the backdrop to answer the mouse, like a camera with weight.
- **Changes** a new `drift` engine in both shader folders, `pan.ts` and `main.ts` in the fixed view, `flight.ts` in the flight view, the demo page, the build order, the README.
- **Steps** the spec, the engines, the demo, the README.
- **Docs** `README.md`.
- **More inertia** the owner asked for a drift that runs on for up to 5 seconds. The spring's rate went from 5 to 1.1 and its damping from 0.75 to 0.8, in both engines and in the demo.
- **Wider, and by itself** the owner found the drift almost static and asked for a slow drift with no mouse. The fixed view got `ZOOM`, the flight lean grew to 0.07, and the goal got the wander.
- **Edges, more scene, quicker answer** the owner found the drift unnatural and the picture too tight, and asked for a pan that keeps going at the edges. The engine got the pan and look model, the enlargement went, and the land is baked with spare room.
- **Resting mouse** the view swung back to the middle while the mouse sat at an edge. The engine now keeps the mouse's last place, so the pan goes on to the scene's limit and stays.
- **Wider land** the owner chose a wider bake over a pan that ends early. `MARGIN` went from 1.2 to 1.5, with a wider height map.
