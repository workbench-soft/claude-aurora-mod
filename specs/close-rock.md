# Close rock

## One-pager

- **What** in the drone flight the near mountains read as alpine rock when the camera passes close to a face.
- **Detail** cracks, ribs and ledges crease the surface near the camera. They fade with distance, so a far face stays calm.
- **Rock** tilted, broken beds replace the level stripes. The rock has warm and cool tints, dark wet streaks, scree and summer grass.
- **Snow** lies on ledges and gentle ground with a ragged edge, runs down the gullies and turns blue in shade.
- **Light** cracks and gullies sit in shade, sunlit and shaded faces differ more, and edges catch a soft rim from the sky.
- **Where** the mod's flight view in `shader/` and the browser demo in `demo/drone/` hold the same maths.

## What it does for the person

A close pass shows rock with structure in place of smooth grey clay with
scan lines. The far view keeps its look.

## How it works: modules, files, data

- **Rock tile** `shader/rocktile.ts` draws a 512 by 512 texture once. It repeats at its edges and keeps smaller copies of itself for far reads.
  Lanes x and y hold the slope of a jointed height field, z its height, w a soft noise.
- **Rock buffer** `shader/rock.ts` draws `rockmap` every frame at 0.44 of the window. It finds the ground in the `atlas` and reads the tile twice: once for ribs and joints, once along the beds.
  Each read picks a smaller copy by distance, so the detail fades with no shimmer.
- **Beds** the bed read uses the height plus a tilt and a slow noise as one axis. Beds dip, bend and break in place of level lines.
- **Normal** the slopes from the 2 reads tilt the normal from the `atlas`. Snow smooths it again.
- **Tone** one number says how light the rock is: pale and dark beds, dark joints, wet streaks on steep faces, even scree on the middle slopes.
- **Snow** the snow amount comes from the creased normal, the height against the season's snowline and the tile's noise, through a narrow step. Joints hold snow lower down.
- **Lanes** `rockmap` holds the creased normal in x and y, the tone in z with 2 standing for snow, and the forest cover from the `atlas` in w.
- **Light** `shader/landlight.ts` reads `rockmap` once. It tints the rock warm or cool, puts grass on gentle ground, darkens the sky light in joints and on steep faces, and adds a warm bounce and a rim from the sky.
- **Lake** `shader/water.ts` takes the water's depth and the normal from `rockmap`.
- **Demo** `demo/drone/src/passes.glsl` holds the same tile and rock pass in GLSL. `demo/drone/src/rock.glsl` holds the picture's side, and `demo/drone/build.mjs` swaps it into the land block.

## Decisions

- **A buffer for the reads** the validator charged about 0.05 of sharpness for each tile read in the picture. In a buffer at 0.44 a read costs 0.3 ms, so the reads sit there.
- **Two reads** a third read for fine cracks took the view under 0.6. At the buffer's size the rib read already shows the tile's finest octave.
- **`lay` is gone** a shader holds 24 passes and the view had 23. `rockmap` took over the atlas lookup from `lay`, so the view now has 24.
- **`zenith` is gone** the mouse drift added the `lean` buffer, so the merged view stood at 25 passes. The sky's colour overhead moved into the `heading` texel in `shader/flight.ts`. That texel holds the heading's sine, and the cosine is its positive root.
- **Normal only** the land's height stays as it is, so the trees, the lake and the camera path keep their ground.
- **No cast shadows** a shadow march per pixel costs more than the view has left.

## Limits

- The skyline of a near ridge stays as smooth as the height field.
- The view is at its cap of 24 passes. A new buffer needs another one merged away.
- The rock detail is as fine as `rockmap`, 0.44 of the window against a picture at 0.62.
- The trees keep their size. Their scale belongs to the forest work.

## Checks

- Build, `--check`, `tsc`, `claude plugin validate .` and `claude plugin test .` pass.
- The flight view keeps sharpness at 0.6 or above and memory under 160 MB.
- The demo is compared before and after at the same flight positions, at noon and sunset, in summer and winter.
- The look inside the Claude app is checked there by the owner.

## Changes

### 2026-12-21 Real rock on close passes

- **Why** near faces showed level stripes, smooth clay shading and snow cut out as hard white patches.
- **Causes** the rock colour was a noise of world height, so stripes ran level across every face. The `atlas` holds one normal per 0.027 world units and the 2 crease octaves were weak, so near faces had no fine form. The snow edge came from a slow noise and a smooth normal.
- **Changes** new `shader/rocktile.ts` and `shader/rock.ts`. `shader/landlight.ts`, `shader/land.ts`, `shader/water.ts`, `shader/main.ts`, the order list in `scripts/build-shader.mts`. In the demo `src/rock.glsl`, `src/passes.glsl`, `src/page.html`, `build.mjs`. The built files.
- **Measured** sharpness 0.66 before and 0.62 after, memory 125.2 MB before and 130.5 MB after.
- **After the merge with the film look, the far ranges and the mouse drift** sharpness 0.60, memory 130.4 MB, 24 passes.
- **Steps** the spec, the demo, the mod's engines, the built files.
- **Docs** this spec. The README names no engine.
