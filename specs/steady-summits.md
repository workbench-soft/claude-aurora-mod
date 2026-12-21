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

## 2026-12-22 One reach at every depth

- **Ask** the owner saw the mountains change shape a little in flight, and asked for the same steadiness in the other objects.
- **Fault** `strata` took the height from the 2 by 2 reach near the camera and widened it to 4 by 4 far off. As the camera came near a summit or went away, the reach it stood at changed, so its height and shape changed with the distance.
- **Fix** `strata` reads the 3 by 3 reach at every depth. A summit's height no longer depends on how far the camera is.
- **Measured** in `demo/drone/aurora-drone.html` at six places on the route: unevenness per frame 0.002 to 0.034, before 0.003 to 0.026. Moving a block one plane changes the picture by 0.049 at most, before 0.029, both at 0.15 of the lap. The shape's drift with distance is gone by construction, and no pixel measure of it was taken.
- **Not checked** the look inside the Claude app, and the other objects (trees, clouds) were not looked at.
