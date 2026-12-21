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
  Lanes x and y hold the slope of a cracked height field, z its height, w a soft noise.
- **Reads** `shader/rock.ts` reads the tile 4 times a pixel: once wide for the tints, once along the beds, once for ribs and once for fine cracks.
  Each read picks a smaller copy by distance, so the detail fades with no shimmer.
- **Beds** the bed read uses the height plus a tilt and a wide warp as one axis. Beds dip, bend and break in place of level lines.
- **Normal** the slopes from the bed, rib and crack reads tilt the normal from the `atlas`. Snow smooths it again.
- **Colour** `rock.ts` mixes pale and dark beds, a warm and a cool tint, dark cracks, wet streaks on steep faces, scree on the middle slopes and grass on gentle ground in the warm seasons.
- **Snow** the snow amount comes from the creased normal, the height against the season's snowline and the tile's noise, through a narrow step. Hollows hold snow lower down.
- **Light** `shader/landlight.ts` darkens the sky light in cracks and on steep faces, adds a little warm bounce and a rim from the sky.
- **Demo** `demo/drone/src/rock.glsl` holds the same functions in GLSL. `demo/drone/build.mjs` swaps them into the demo's land block, and the page draws the tile once with mipmaps.

## Decisions

- **Texture over noise** 4 reads of a baked tile replace 2 fractal sums and 2 crease octaves per pixel. The flight view sits near its cost cap.
- **Normal only** the land's height stays as it is, so the trees, the lake and the camera path keep their ground.
- **No cast shadows** a shadow march per pixel costs more than the view has left.

## Limits

- The skyline of a near ridge stays as smooth as the height field.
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
- **Changes** new `shader/rocktile.ts` and `shader/rock.ts`, `shader/landlight.ts`, the order list in `scripts/build-shader.mts`, `demo/drone/src/rock.glsl`, `demo/drone/src/passes.glsl`, `demo/drone/src/page.html`, `demo/drone/build.mjs`, the built files.
- **Steps** the spec, the demo, the mod's engines, the built files.
- **Docs** the README's list of engines.
