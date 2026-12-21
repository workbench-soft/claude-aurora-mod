# Mouse drift

## One-pager

- **What** the camera leans a little toward the mouse, in both views and in the flight demo.
- **Feel** the lean starts slowly and drifts on for about 5 seconds after the mouse stops. It passes its goal by under 2 % and settles.
- **Fixed view** whole layers slide: the land and the veils the most, the sky and the far ranges half as far.
- **Flight view** the camera turns toward the mouse and rises or sinks a little with it.
- **Source** the shader reads the app's pointer itself. The mod's hooks get no mouse moves.

## What it does for the person

The person moves the mouse over the Claude window. The mountains shift a little
against the sky, as near things do against far ones. The picture gains depth and
stays calm. With the mouse outside the window the camera eases back to the middle.

## How it works: modules, files, data

- **Pointer** the shader language gives `pointers`, the app's pointers with `where` from 0 to 1. A `ui.pointer` hook hears clicks only, so the hooks stay as they are.
- **Spring** `shader/drift.ts` and `shader-fixed/drift.ts` hold `lean`, a buffer of one texel. It keeps the lean and its speed. Each frame a spring pulls the lean toward the first live pointer, from -1 to 1 on each axis.
- **Numbers** the spring's rate is 1.1 a second and its damping is 0.8. The step is `dt`, capped at 0.05 s.
- **Fixed view** `shader-fixed/pan.ts` turns the lean into screen heights. `landUV` slides the land layer. `nearPoint` shifts the veils in `veils.ts`, and `farPoint` shifts the sky, the stars and the far ranges half as far.
- **Flight view** `shader/flight.ts` adds the lean to the camera's heading, up to 0.025 radians, and to its height, up to 0.03.
- **Demo** `demo/drone/src/page.html` runs the same spring in JavaScript from `pointermove` on the picture and adds it to `yaw` and `cam`.

## Limits

- **Margin** the land layer is 6 % wider than the window. The slow turn uses part of that, and the lean gets 0.9 of the rest.
- **Vertical** the land layer has no spare rows. The picture sits 0.9 % of its height lower, and the lean moves the land inside that band. So the bottom edge stays covered.
- **No pitch in flight** the flight camera stays level, and its horizon line is written into many engines. The mouse's height moves the camera up and down instead.
- **Reduce Motion** the lean is 0.

## Decisions

- **Whole layers only** a sway worked out per pixel made the forest crawl. The land moves as one smooth read of its layer.
- **Veils with the land** the summit clouds sit on the peaks, so the veils take the land's full shift.
- **No timer** the lean comes from the pointer alone.

## Checks

- Build, `--check`, `tsc`, `claude plugin validate .` and `claude plugin test .` pass.
- The fixed view keeps sharpness at 1.0 or above and memory under 160 MB.
- The demo is checked in a browser: at rest, mid move and settled.
- The fixed view is checked in the Claude app with the worktree loaded as a plugin folder.

## Changes

### 2026-12-21 The camera leans toward the mouse

- **Why** the owner wants the backdrop to answer the mouse, like a camera with weight.
- **Changes** a new `drift` engine in both shader folders, `pan.ts` and `main.ts` in the fixed view, `flight.ts` in the flight view, the demo page, the build order, the README.
- **Steps** the spec, the engines, the demo, the README.
- **Docs** `README.md`.
- **More inertia** the owner asked for a drift that runs on for up to 5 seconds. The spring's rate went from 5 to 1.1 and its damping from 0.75 to 0.8, in both engines and in the demo.
