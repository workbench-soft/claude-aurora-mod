# Sky first start

## One-pager

The fixed and flight views open on the shader's stars. The camera then tilts
down to the mountains. While the shader loads or cannot run, Claude shows its
own background.

## Current behavior and target

At baseline `4a906da`, Claude draws an SVG aurora while the shader loads. The
SVG starts to raise its own mountains after 4 seconds. Then the shader fades
in and repeats the reveal with the rendered scene.

The first Aurora frame should come from the shader. This applies to the default
fixed view and the drone view selected by `/flight`.

## Design

- **Backdrop** register the fixed or flight shader as the sole Aurora backdrop.
  Claude supplies the background while the shader loads and where it cannot run.
- **First frame** draw both pictures at full opacity. Keep the tilt clock in
  each shader and keep its existing 6-second motion.
- **Reduce Motion** keep the shader's settled camera position when the host
  runs the shader with motion reduced.

## Acceptance and verification

- Open Claude Desktop with Aurora enabled. The first Aurora frame shows the
  shader sky and the camera tilts down once to the rendered mountains.
- Toggle `/flight` and check the same opening. Verify that a host that cannot
  run the shader shows its own background.
- Rebuild the plugin shaders, check the generated files and run the available
  Claude plugin checks. The browser demos are separate from the mod.

## Implementation checklist

- [ ] SKY01. Remove the SVG startup frames and shader fade from both views.
  Scope includes the backdrop hook, both shader sources and generated files,
  and the README opening. State planned. Validation pending.

## Continuation

Branch `fix/aurora-shader-startup`. Implement SKY01, then verify the desktop
opening and record the result.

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
