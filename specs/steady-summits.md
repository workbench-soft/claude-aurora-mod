# Steady summits in the flight view

## One-pager

In the flight view a sharp summit bobbed by 5 to 8 pixels each time the camera turned a hair. The land's
height now comes from a map fixed in the world, so a summit holds within about 1 pixel.

## 2026-12-21

- **Fault** `strata` sampled `ground` on planes and columns that turn with the camera. A knife edge fell
  between the samples differently each frame, so its height on screen changed.
- **Fix** `shader/heights.ts` bakes the land once, 1280 by 960 points over the atlas span. Each point holds
  the highest ground within 2 by 2, 3 by 3 and 4 by 4 points. `strata` reads the reach that is as wide as
  the gap between its samples, so one sample always stands on a crest's full height.
- **Rejected** a blurred map with mip levels: it steadied the summit but cut 15 pixels off its tip.
- **Cost** summits are a little blunter, by the gap between samples. The flight view's sharpness is 0.54,
  from 0.58, and its buffers take 149.6 MB of 160. The 2 by 2 reach is split into eighths and the rest, so
  16 bit lanes hold it finely near the camera.
- **Pass cap** `heading` and `summits` share one buffer of two texels, which frees the pass `heights` takes.
- **Measured** in `demo/drone/aurora-drone.html`: the skyline at each of the two summits over 61 small
  turns, at six places on the route. Largest jump between two turns: 3.5 to 8.3 pixels before, 0.6 to 1.5 after.
- **Not checked** the look inside the Claude app.
