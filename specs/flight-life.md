# Life in the flight view

## One-pager

- **What** the drone flight gets people, beasts and a village: boats that sail round the lake, an eagle that sweeps close past the drone and one that circles the left summit, a ram and a snow leopard on the summits, a wolf pack, a fox and a bear by the water, two fishers on the river bank, a village with a chapel and a jetty on the lake's north shore, and a hut with three climbers who climb the left summit over six days and plant a flag on it.
- **How** each figure is one upright card in one new shapes pass, `crowd`, drawn into the trees' picture after the trees. `cast` places each figure every frame, and the figure engines paint it from simple parts.
- **Flag lap** while the flag stands, every other lap of the drone flies a fifth route that swings round it.
- **Cost** the crowd pass costs about 0.27 ms a frame on a fast GPU. The validator's sharpness on a fast GPU goes from 0.58 to 0.55.
- **Not checked** the look inside the Claude app: the engine's shader language runs only there. The fixed view and the demo pages have none of the figures.

## 2026-12-22 Boats that sail, beasts, people, a village and a climb

- **Ask** the owner asked for moving boats, an eagle that sometimes flies close to the drone, a ram and a snow leopard on the mountains the drone passes, a hut and climbers who reach the top over the run and plant a flag the drone can fly round, fishers on the river bank, a wolf pack, a fox, a bear, and a little village by the lake. All well detailed and well animated.
- **Room** the flight shader had 23 passes and one table, and the engine allows 24 with tables. So:
  - **One pass** every figure, the boats too, is one instance of `crowd`. The old `fleet` pass is gone.
  - **No tables** the figures' colors and card sizes are picked with `?:` chains, not tables.
  - **128 KB** the joined `hooks/sky.ts` went over the engine's limit on a shader's source. `build-shader.mts` now leaves the comments out of the joined files. The engines keep them.
  - **Unrolled steps** the engine unrolls every branch, so `cast` finds the shore and reads the ground once a figure, outside its branches.
- **Order** `cards` now clears the trees' picture and `crowd` draws after it. A figure covers a tree in front of it, so no tree grows where the figures stand: `clearing` in `places.ts` keeps the village, the hut and the fishers' bank free, through `grove`.
- **Places** picked from the land's heights, read on the GPU in headless Chrome from the same terrain sums:
  - **Village** six houses, a chapel and a jetty on the flat north shore of the lake, x -4.3 to -2.2. They face the camera at home.
  - **Hut and climb** the hut sits at (-2.6, 12.9) on the left summit's east face. The climb runs up a gully and a ridge to the summit at (-3.31, 13.69).
  - **Summits** the ram on the left summit's east face, the snow leopard on a ledge of the right summit's west face, both beside the routes' saddle passes.
  - **Water** the fishers and the bear on the east river's north bank, the wolves along the south shore, the fox in the meadow east of the village. `shoreAt` finds where the land leaves the water.
- **Animation**
  - **Boats** three, each on its own loop round the lake at its own pace, rocking, with their mirror images. Laid up in winter as before.
  - **Eagles** every 75 seconds one crosses about 0.8 ahead of the drone, beating its wings, then gliding. The other circles the left summit with a few beats every 11 seconds.
  - **Beasts** the legs swing in diagonal pairs, and each stride follows the ground covered, so the feet don't slide. The ram grazes, the fox leaps on mice every 9 seconds, the bear sleeps through the winter.
  - **Climbers** roped together, they climb by daylight over four days and camp at night. On the fourth evening the leader reaches the top and the flag goes up over 20 seconds. They wave from the top for a day, walk down on the sixth, and the next climb starts at the hut.
  - **Fishers** each casts every 16 seconds: the rod swings back and flicks the float out, then the float bobs.
  - **Village** chimney smoke drifts, thicker in the cold. Windows glow from dusk to dawn. The roofs turn white in winter.
- **Light** `pinelight` lights the figures like the trees, as slot 8. The shade packs one of ten materials and a tone (`figure.ts`). Lamp windows add a warm glow at night.
- **Checked** `node scripts/build-shader.mts --check`, `claude plugin validate .` (no shader errors, the LICENSE warning was there before) and `claude plugin test .` pass.
- **Left** a look in the Claude app with `/flight` on, at noon and at night: the sizes, the places and the colors are first guesses from the land's heights.
