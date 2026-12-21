# Even flight: no jumps in the land as the camera flies

## One-pager

In the flight view the land jumped a few times a second while the camera flew, so the picture looked
shaky. The land's height had a step where two blocks of depth planes meet, and that step moved in jumps.
The step is now a slope, so the land glides.

## 2026-12-21

- **Ask** the owner watched the flight in the Claude app: "very flickery, everything is shaking".
- **Seen in the recording** the app draws 30 frames a second, evenly. During the opening tilt each frame
  changes by the same amount, within 1.4%. In flight a frame in every 4 changes about 30% more on the
  land rows. The sky rows hold still.
- **Ruled out** the app's clock. Its player adds the same smoothed step to `time` and `dt`, from 0.
- **Fault** `strata` stands its depth planes in 4 blocks, each on a grid fixed in the world: 0.0125 apart,
  then 0.025, 0.05 and 0.1. A block starts on the next grid line when the camera has flown one gap.
  `strata` took the land's height as the highest ground within a reach, and the reach came from the
  block's gap. At 7.5 ahead the reach went from 2 by 2 points to 3 by 3 in one plane, so steep land
  stood higher past that line. Each time the far block moved on, 4 frames apart at flight speed, the
  line jumped 0.05 and the land between took the other height.
- **Came in with** the steady summits change, `520140a`, which added the reach.
- **Fix** in `shader/strata.ts` the reach's gap comes from the depth, not the block. It grows over a
  stretch before each seam: 1.9 to 2.65, 6.2 to 7.45 and 17.5 to 20.25 ahead. Each stretch ends before
  the first plane of the wider block, so a crest still has a sample on its full height.
- **Look** a still frame keeps its detail. Land in the stretches stands a little higher, so snow patches
  on slopes 6 to 7.5 ahead sit in other places.
- **Demo** `demo/drone/src/passes.glsl` has the same reach. `?lod=2` brings the stepped reach back to
  compare. `lab.snap(f)` in `tools.js` moves each block one plane with the camera still and gives the
  change in the picture. `lab.even(f)` flies 24 frames and gives how uneven the change per frame is.
- **Measured** in the demo at 11 places on the route. Moving the far block one plane changed the picture
  by up to 0.196, now by up to 0.007. Unevenness per frame at 0.043, 0.06 and 0.15 of the lap went
  from 2.9%, 6.1% and 5.5% to 0.5%, 0.7% and 1.0%.
- **Left** moving the middle block one plane still changes up to 0.024 at 0.15 of the lap: the land
  between two planes is a straight line, and the line changes with the gap.
- **Not checked** the look inside the Claude app.
