# Life in the flight view

## One-pager

- **What** the drone flight gets people, beasts and a village: boats that sail round the lake, an eagle that sweeps close past the drone and one that circles the left summit, three rams over the coast road, a snow leopard on the slope at the lake's east end, a wolf pack, two foxes and a bear on the meadows and the shore, two fishers on the pier, a fishing village with a stave church (`specs/village.md`), and a hut with three climbers who climb the left summit over six days and plant a flag on it.
- **How** each figure is one upright card in one shapes pass, `crowd`, painted onto the finished picture. `cast` places each figure every frame. Beasts, people and boats are read from a sheet of small pictures of 3D bodies, drawn once (`shader/bodies.ts`, `shader/plates.ts`).
- **Flag lap** while the flag stands, every other lap of the drone flies a fifth route that swings round it.
- **Cost** the crowd pass costs about 0.27 ms a frame on a fast GPU. The validator's sharpness on a fast GPU is 0.50.
- **Size** the whole flight shader sits just under the engine's packed limit of 65536 bytes. A new figure needs an old part to go.
- **Not checked** the look inside the Claude app: the engine's shader language runs only there. The figures were checked in an off-screen preview that runs the same sums. The 2D view shows the same figures.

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
  - **Village** the smithy's smoke drifts. Two horses walk and graze in the paddock. Windows glow from dusk to dawn. The roofs turn white in winter.
- **Light** `pinelight` lights the figures like the trees, as slot 8. The shade packs one of ten materials and a tone (`figure.ts`). Lamp windows add a warm glow at night.
- **Checked** `node scripts/build-shader.mts --check`, `claude plugin validate .` (no shader errors, the LICENSE warning was there before) and `claude plugin test .` pass.
- **Left** a look in the Claude app with `/flight` on, at noon and at night: the sizes, the places and the colors are first guesses from the land's heights.

## 2026-12-22 Second pass: walking beasts, a village clear of the waterfall

- **Ask** the owner found the first version poor: the leopard stood still, the buildings stood in the waterfall, and the figures did not please the eye.
- **Preview** the engine's shader language draws only inside the Claude app, so the first version went out unseen. This pass used an off-screen preview: a script turns the figure engines into GLSL, headless Chrome draws them over the same terrain sums and saves pictures. It lives outside the repo, in the session's scratch folder.
- **What the pictures showed** the chapel and the houses straddled the left waterfall's foot. The fishers stood by the right fall. The ram and the leopard moved under 0.01 a second on sheer rock. The wolves stood on stilts, the eagle read as a fish, the flag was three climbers tall, and the colors were far brighter than the trees.
- **Places** picked again from the height map, on ground a figure can stand on:
  - **Village** six houses in two rows and the chapel on the far shore of the lake, x -2.7 to -1.1, a gentle slope 0.4 east of the left fall. The back row draws first. `clearing` keeps the trees off it.
  - **Fishers** on the waterline under the village.
  - **Hut and climb** the hut on a shelf at (-1, 12.3). The climb runs up to the saddle, west along its ridge and up the last rise to the summit.
  - **Rams and leopard** three rams on the saddle, x -2.5 to -1.3, and the leopard on its east end.
  - **Wolves, fox, bear** the wolves on the meadow west of the lake, the fox on the meadow of the lake's near shore, the bear on the south bank of the east river.
- **Motion**
  - **Rams** each walks eight seconds of every fourteen, then stops and grazes.
  - **Leopard** walks the saddle back and forth at about 0.035 a second.
  - **Wolves** trot one behind the other round a loop 3 long, a lap in about 170 seconds. The fox trots a smaller loop and leaps every 9 seconds.
  - **Slope** a beast stands on the mean of the ground under its chest and its rump and tips with the slope between them, up to 19 degrees. That costs one more ground read a figure.
  - **Feet** `tread` keeps a foot on the ground for 62% of a stride and swings it back through the air. The stride runs backward when a beast turns round, so it does not walk backward.
- **Drawing** the beasts have a knee and a hock, the wolf carries its head level, the fox is lower with a brush, the ram has a ridged horn, the leopard is grey with rosettes. The houses have dark timber gables and muted roofs. The palette is darker, close to the trees. Every figure on the ground gets one soft shadow, drawn in `crowd`.
- **Size** the engine also refuses a shader that packs to more than 65536 bytes, and the first redraw went over. To fit:
  - **Shared code** `legs` draws a fore and a hind leg for every beast, and `ink` lays one shape.
  - **Cut** the eagle keeps one view, wings spread as in a bank. The jetty, the sitting fisher, the beasts' eyes and two windows a house are gone.
- **Sizes** people 0.042 to 0.046, wolf 0.05, fox 0.034, bear 0.07, ram 0.045, leopard 0.055, house 0.11, chapel 0.15, hut 0.1, flag 0.075, boat 0.2.
- **Checked** in the preview: the home view, the village, the saddle, the wolves' meadow, and three frames three seconds apart for the leopard and the wolves. `node scripts/build-shader.mts --check`, `claude plugin validate .` (the LICENSE finding was there before) and `claude plugin test .` pass.
- **Left** a look in the Claude app with `/flight` on. The preview lights the figures with its own simple light, so the real brightness by day and at night is not checked.

## 2026-12-23, the beasts on the far shore, large enough to see from home

- **Seen** in all three views only the eagle showed. The rest were there, but 3 to 10 pixels tall from home: the rams and the snow leopard 13 units out on the saddle, the wolves 11, the village 11. At home the screen's foot meets the ground about 8 units ahead, and the lake fills it to about 11, so the far shore is the nearest dry land in view.
- **Asked** the person picked the far shore, at 2.5 times the size.
- **Now** `farBank` in `shader/roster.ts` gives the meadow behind the lake's far shore at any x, from the same widening of the valley that `terrain` floods. In `shader/cast.ts` the rams graze west of the lake, the snow leopard prowls the rocks past them, the wolves trot east of the village and the fox hunts past them, each on `farBank`. The beasts and the fishers are 2.5 and 1.5 times their old size, and the bear 2.5. The lake village's houses and chapel are 1.5 times.
- **Seasons** the lake's boats hide when the lake freezes, and the bear sleeps through the winter, as before.
- **Flight** the drone sees the same beasts, larger than before when it flies close.

## 2026-12-25, figures painted onto the finished picture

- **Before** `crowd` drew into the trees' picture and packed a material and a tone into one number. Blending those numbers broke the colours up, worst on the houses.
- **Now** `crowd` runs after `sky` and paints real colours onto the picture. `shader/figurelight.ts` lights each figure. Buildings also cast shadows. The plan and the costs are in `specs/buildings.md`.

## 2026-12-25, the beasts where every camera sees them

- **Moved** the rams, the snow leopard, the bear, the wolves and the hut. The places and the reasons are in `specs/content-parity.md`.

## 2026-12-25, beasts, people and boats with real bodies

- **Why** the owner said the objects are "like toys placed here and there", "especially the snow leopard - that's ridiculous".
- **Seen** a crop of each figure: flat shapes in one tone, pale against the slope, as large as a house, with one hard edge and no shadow of their own.
- **Plan** each beast, boat, person and eagle is modelled once in 3D from rounded limbs, with its coat, and drawn into a sheet of small pictures: 8 steps of its stride, or 8 ways a boat can lie. The sheet is drawn on the first frame only. `crowd` reads it and lights it by the sun, since the sheet also holds which way each spot faces.
- **Size** the beasts shrink to about twice their true size beside a house, from about 5 times. The leopard's head is small, its legs short and thick, its tail as long as its body, its coat smoky grey with broken rings.
- **Ground** each beast throws a shadow away from the sun, and has a dark contact under its feet.
- **Room** the sheet sits in spare rows of a buffer the view draws once already, as the flight has no pass left.
- **Files** new `shader/bodies.ts` and `shader/plates.ts` in place of `shader/beasts.ts`, `shader/canids.ts`, `shader/folk.ts`, `shader/eagle.ts` and the painting in `shader/boats.ts`.
- **Docs** `README.md`, `CHANGELOG.md`.
- **Also** `shader/dyes.ts` holds each kind's colors, `shader/picture.ts` reads the sheet, and `sheet.ts` says where each view keeps it: spare rows of `heights` in the flight, a buffer of its own in 2D.
- **Leopard** it walks slantwise over the slope at the lake's east end, about 2 from the parked camera, so the person sees its side.
- **Room made** the ground map (`atlas`) is 1680 by 1840, from 1792 by 1920. The rock and the clouds round the summits are drawn 5% and 7% smaller. The tails don't sway.
- **Steep slopes** a beast on a steep slope throws no shadow: seen edge on, it was a thin dark line.
