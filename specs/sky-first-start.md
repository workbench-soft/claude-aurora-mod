# Sky first start

## One-pager

- **What** both views open on the sky alone. Then the camera tilts down to the mountains.
- **Still scene** the Svg under the flight shader shows sky only at first. Its land waits 4 seconds, then rises into place over 5.
- **Swap** the shader's first frame is clear, so the Svg sky shows through. The shader fades in over 1.2 seconds, in light and in dark mode alike.
- **Tilt** the horizon starts 0.8 of a screen height below its place. It rises to 0.29 over 6 seconds, with an eased start and end.
- **Weak GPU and Reduce Motion** the Svg plays alone there. Its land still arrives: after the wait on a weak GPU, at once under Reduce Motion.

## What it does for the person

The person opens Claude with the flight view on. They see the night sky of the
still scene. The live sky fades in over it. The camera then tips down slowly,
and the mountains come up from the bottom edge to where they stand today.

## User flows

- **Fast GPU** Svg sky, the shader fades in on the sky, the camera tilts down, the flight goes on as before.
- **Weak GPU** the app refuses the shader, so the Svg stays. Its sky shows for 4 seconds, then its land rises over 5 seconds.
- **Reduce Motion** the app shows the Svg alone, with its land in place from the start. A shader that does play under `still` starts on the mountains.
- **Fixed view** the same opening as the flight view, from the same still scene.

## How it works: modules, files, data

- **Svg** `hooks/scene.ts` builds the scene twice. `SCENE` is the fixed view's. `SKY_FIRST` wraps the land and the forest in a group with a CSS animation: a 4 second wait, then a 5 second rise from below the frame. `hooks/backdrop.tsx` gives `SKY_FIRST` to the flight shader.
- **Clock** `shader/drift.ts` widens `lean`, the buffer that keeps the mouse lean, from 1 texel to 2. The second texel counts the seconds since the first frame, in steps capped at 0.05 s. So a slow first frame does not skip the tilt, and the view stays at 24 passes.
- **Tilt** `DIP` in `shader/drift.ts` is how far the horizon sits below its place, in screen heights. `HORIZON` is `0.29 - DIP`.
- **Rays** `lens` in `shader/flight.ts`, `shader/land.ts` and `shader/treeshadow.ts` use `HORIZON` where they held 0.29. The tree and boat cards in `shader/pines.ts` and `shader/boats.ts` use `0.5 - HORIZON` where they held 0.21.
- **Flat layers** the stars, the aurora, the summit clouds, the far ranges, the ground mist and the fireflies are placed by screen height. They take the height plus `DIP`, so they slide with the land.
- **Sky band** at rest no engine draws the aurora, the Milky Way, the moon or the clouds under 0.35 of the screen, since the ranges hide the sky there. The tilt keeps that rule. The sky under the line holds its stars, and the rest fades out toward the line from 0.8 of the screen. The summit clouds fade in the same way between 0.3 and 0.45. Both fades end once `DIP` is 0.
- **Fade** `FADE_IN` in `shader/drift.ts` runs from 0 to 1 over the first 1.2 seconds. The picture in `shader/main.ts` multiplies its colour and its cover by it.
- **Demo** `demo/drone/src/` gets the same `DIP`, sky band and fade, over a page background in the Svg's dark sky colours. `?tilt=` sets the seconds since the start, for still shots. A slider's key in the address sets its value.

## Limits

- **Passes** 24, the cap. The change adds no pass and no texture read in the picture.
- **Sharpness** 0.6 or above on a fast GPU.
- **Colours** a shader can't tell light mode from dark. So the shader fades in over the Svg and paints no copy of its sky.
- **Under Reduce Motion** `DIP` is 0 and the fade is 1.

## Decisions

- **Weak GPU** a hook can't tell whether the person got the shader. So the Svg brings its own land in after a wait. A machine that stays on the Svg gets the mountains about 9 seconds after the start.
- **Wait of 4 seconds** the shader's first frame comes well inside it on a fast GPU, so the land of the Svg does not show under the fade.
- **One buffer** the clock shares `lean`'s buffer, since the view has no pass to spare.
- **Skips stay on the screen** the validator charges a pass for each pixel it can't prove skipped. A skip tested against the tilted height cost 0.12 of sharpness. So each skip tests the screen height, and the sky band above is the price.

## Checks

- Build, `--check`, `tsc`, `claude plugin validate .` and `claude plugin test .` pass.
- The flight view keeps sharpness at 0.6 or above and 24 passes.
- The demo is checked in a browser at the start, the middle and the end of the tilt.

## Changes

### 2026-12-21 Start on the sky, then tilt down to the mountains

- **Why** the owner asked for a fallback that shows the sky alone, and a slow camera move to the mountains once the shader is ready.
- **Changes** `hooks/scene.ts` and `hooks/backdrop.tsx` for the Svg. `shader/drift.ts`, `flight.ts`, `land.ts`, `treeshadow.ts`, `pines.ts`, `boats.ts`, `aurora.ts`, `veil.ts` and `main.ts` for the tilt. The demo sources and the built files.
- **Steps** the spec, the Svg, the engines, the demo, the README.
- **Docs** `README.md`.
- **Not proven in the app** the fade over the Svg, the Svg's rise on a weak GPU and the app's handling of the Svg under Reduce Motion were seen only in Chrome.

### 2026-12-21 The fixed view opens on the sky too

- **Why** the owner saw the flight view open on the sky and asked for the same in the 2D view, which still opened on the mountain picture.
- **Svg** one still scene serves both views again. `SCENE` in `hooks/scene.ts` holds its land back for 4 seconds, then raises it over 5. `SKY_FIRST` is gone.
- **Clock** `shader-fixed/drift.ts` adds a fourth texel to `lean` for the seconds since the first frame. `DIP`, `TILTING` and `FADE_IN` come from it, with the flight view's numbers.
- **Tilt** `shader-fixed/pan.ts` adds `DIP` to `landUV`, `nearPoint` and `farPoint`, so the land, the veils and the sky sit lower at the start and rise together. The aurora in `shader-fixed/aurora.ts` adds `DIP` to its height.
- **Skips on the screen** `overcast` in `shader-fixed/storm.ts` draws the sky's clouds above 0.265 of the screen alone. `shader-fixed/veils.ts` keeps the summit clouds between 0.35 and 0.83. Each fades out toward its line while `TILTING` is above 0.
- **Fade** the picture in `shader-fixed/main.ts` multiplies its colour and its cover by `FADE_IN`.
- **Cost** the fixed view stays at sharpness 1.00. The aurora buffer went from 0.32 to 0.31 of the window to pay for the tilt.
- **Not done** `demo/fixed-view.html` is a hand-made page and does not show the opening.
- **Docs** `README.md`.

### 2026-12-22 The still scene opens on a starry night too

- **Why** the owner saw two wrong screens before the live starry night: the Svg's sky with bright aurora bands, then the Svg's mountains rising. The live scene then started over on the sky. So the shader takes longer than 4 seconds to show its first frame.
- **Svg** `SCENE` in `hooks/scene.ts` opens on the stars alone. The aurora bands, the rays and the horizon glow wait, hidden, and fade in with the land.
- **Wait** the land and the aurora wait 15 seconds, not 4, then come in over 5. The live scene covers the Svg long before that.
- **Cost** on a weak GPU the mountains arrive about 20 seconds after the start, not 9.
- **Reduce Motion** the land and the aurora show at once, as before.
- **Docs** `README.md`.
