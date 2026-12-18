# Milky Way

## One-pager

- **What** a Milky Way band crosses the night sky of both views and both demo pages.
- **Look** a dense star field, a soft glow, dark dust lanes, a warm bright core and cool arms.
- **When** at night only. It fades at dusk and dawn, under a bright moon and under cloud.
- **Where** it is fixed to the world direction of each pixel, so it holds while the drone turns.
- **Cost** the glow and the dust are drawn once into a texture. Each frame reads it once per sky pixel.

## What it does for the person

The night sky shows the Milky Way rising from behind the range on the right and
leaning to the upper left. The aurora, the clouds, the moon and the mountains
stay in front of it.

## How it works: modules, files, data

- **Engine** `shader/milkyway.ts` and `shader-fixed/milkyway.ts`, the same file in both folders.
- **Band frame** 3 fixed unit vectors: toward the core, along the band, and the band's pole.
  A ray `rd` gets a place along the band, `atan` of its parts on the first 2 vectors, and a
  place across it, its part on the pole.
- **Baked texture** `galaxy`, a `once` buffer of 2048 by 512 texels. Its rgb holds the glow with
  the dust taken out, its alpha holds how thick the stars are.
- **Glow** a disk that thins away from the core, plus a bulge at the core, times a cloud noise.
- **Dust** a rift along the middle of the band and torn side lanes. Dust takes out blue more
  than red, so the edges of a lane turn warm.
- **Stars** 2 grids of point stars in band coordinates, drawn each frame. A cell holds a star
  more often where the baked alpha is high. The stars hold a steady light.
- **Fade** night squared, the moon's phase, the day's cloud cover, the storm, and the haze low
  over the horizon.
- **Compose** `main.ts` of each view adds `milkyWay(rd)` to the sky before the moon and the clouds.
- **Build** `scripts/build-shader.mts` lists `milkyway` after `night` in both orders.
- **Demo** `demo/base/fs.glsl` and `demo/fixed-view.html` hold the same maths in GLSL, worked out
  per pixel with no baked texture. `demo/drone/aurora-drone.html` is rebuilt from `fs.glsl`.

## Limits

- The band stands still through the night. It does not turn with the hour.
- The sharpness the validator prints for `hooks/sky.ts` and `hooks/fixed.ts` may drop by 0.02 at most.
- The stars do not twinkle, since the app stops a shader that flashes.

## Changes

### 2026-12-18 Add the Milky Way to both views and the demo

- **Why** the night sky had sparse stars and no band, and the scene should look like a photo.
- **Changes** the new engine in both folders, one line in each `main.ts`, the build order, the
  demo shader in `fs.glsl` and `fixed-view.html`, the README.
- **Steps** the spec, then the engine, the demo and the docs in one commit.
- **Docs** `README.md` names the Milky Way in the backdrop line.
