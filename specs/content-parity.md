# The same content in every view

## One-pager

- **What** the 2D view, Parked and Flight show the same things: the same figures, water, forest, seasons and sky.
- **How** each thing is placed and painted by one file in `shader/`, and the 2D build reads that file.
- **Proof** the table below lists each thing, where it stands and whether each camera sees it.
- **Limit** the 2D camera stands at home and turns about a quarter, so each thing stands north of home.

## What each view shows

The world's x runs east and z north. Home is at 0, 0. The 2D camera stands at home and faces north. Parked hangs low
over the lake's east end and faces west, and a sideways drag turns it all the way round. Flight flies its routes.

The table is the state after the work of 2026-12-25. "On a turn" means a sideways drag brings it into view.

### Figures (`shader/roster.ts`, `shader/cast.ts`)

| Thing (figure numbers) | Where it stands | 2D | Parked | Flight |
| --- | --- | --- | --- | --- |
| Lake boats (0 to 2) | on the lake, x -4 to -1, z 9 to 10 | yes | yes | yes |
| Eagle that sweeps past (3) | in front of the camera, every 75 seconds | yes | yes | yes |
| Eagle over the left summit (4) | circles x -3.3, z 13.7, height 4.7 | yes | on a tilt up | yes |
| Rams (5 to 7) | slope west of the lake village, x -4.7 to -3.3 | yes | yes | yes |
| Snow leopard (8) | rocks above the rams, x -3.7 to -2.7 | yes | yes | yes |
| Hut (9) | shelf under the left summit, x -2, z 12.4 | yes | yes | yes |
| Climbers (10 to 12) and flag (13) | from the hut up to the left summit | yes | small, on the upper half of the climb | yes |
| Fishers (14, 15) | far shore under the lake village | yes | yes | yes |
| Wolves (16 to 19) | meadow behind the painted village, x 4 to 5.8 | yes | on a turn | yes |
| Foxes (20, 54) | far shore, x 3.3 to 4.7 | yes | on a turn | yes |
| Bear (21) | the lake's far shore west of the village, x -3.9 to -2.9 | yes | yes | yes |
| Lake village (22 to 27) and stave church (28) | far shore of the lake, x -2.7 to -1.1 | yes | yes | yes |
| Painted village and its stave church (29 to 37) | both banks of the river east of the lake, x 2.9 to 5.3 | yes, on the right | on a turn | yes, on the lake routes |
| River boats (38 to 41) | the river east of the lake, x 3.5 to 6.2 | yes, the east ones on a pan right | on a turn | yes |
| Houses on the far shore (42 to 47) | east of the church, x -0.5 to 2.3 | yes | yes, the east ones on a turn | yes |
| Houses on the near shore (48 to 53) | south shore of the lake, x -2.6 to 1.2 | yes | yes | yes |

### Land and water

| Thing | Where | 2D | Parked | Flight |
| --- | --- | --- | --- | --- |
| Lake | the river widens at x -2.5, z 10 | yes | yes | yes |
| River | runs west to east through the lake, z about 10 | yes | yes | yes |
| Waterfalls | down the near face of each main summit, on a storm day and the day after | yes | yes | yes |
| Forest | lower slopes round the water, up to the treeline | yes, fewer and taller trees | yes | yes |
| Six tree kinds | spruce, pine, larch, birch, broadleaf, snag | yes | yes | yes |
| Forest floor | grass and earth under the trees, snow in the cold | yes | yes | yes |

### Seasons, weather and sky

| Thing | 2D | Parked | Flight |
| --- | --- | --- | --- |
| Seasons: snowline, green, autumn gold, winter | yes | yes | yes |
| Clouds, high cirrus, summit caps and lens clouds | yes | yes | yes |
| Fog in the valleys and ground mist | yes | yes | yes |
| Storm: the dark deck of mammatus, rain and lightning | yes | yes | yes |
| Rainbow | yes | on a turn | yes |
| Snowfall | yes | yes | yes |
| Aurora | yes | yes | yes |
| Real stars, Milky Way, moon, meteors | yes | yes, the moon on a turn north | yes |
| Fireflies | yes, placed on the screen | yes, placed on the ground | yes |
| Ball lightning and wandering lights | yes | yes, a nearer slope hides them | yes |

## How it works

- **One place per thing** `shader/cast.ts` places each figure and `shader/sketch.ts` paints it. The 2D crowd
  (`shader-fixed/crowd.ts`) and the flight's crowd (`shader/crowd.ts`) both call them.
- **Shared files** an entry with a folder in `scripts/build-shader.mts`, such as `shader/cast`, goes into the 2D build as it is.
- **Cameras** `shader-fixed/terrain.ts` gives the 2D camera, `shader/flight.ts` the drone's.

## Limits

- **Quarter turn** the 2D land is drawn once from home facing north. A thing behind home can't show there.
- **Flight's size** `hooks/sky.ts` sits at the engine's code cap and holds all 24 passes. A shared change must not add steps.
- **Fireflies on a cliff** in Parked and Flight a firefly over a steep slope smears into a tall streak. Reading its own ground's height
  fixes it, but drops Flight's sharpness to 0.44 and the validator refuses anything under 0.50.
- **Sharpness** each pass added to the 2D view costs sharpness, since a frame has 10 ms.

## Changes

### 2026-12-25 Close the gaps between the 2D view and the flight

- **Why** the three views should show one scene from one code. A list by thing showed what the 2D view lacked: the painted
  village and its boats stood behind its camera, its water was still, it had no waterfalls and it grew spruce only.
- **Required rows** boats, the village, the stave church, a bear, a snow leopard, a pack of wolves, foxes, an eagle,
  climbers, a ram, the wandering lights, each weather feature and the mammatus clouds.
- **Painted village and river boats** moved from the valley behind home to the river east of the lake (`shoreOf` in
  `shader/roster.ts`, `cast`). The valley behind home keeps its river and its woods, and the flight's valley lap flies over them.
  The forest clearing moved with the village (`stand`).
- **Second fox** figure 54 trots the first fox's loop, apart from it. `CAST` is 55.
- **Water** `shader-fixed/waters.ts` draws the lake, the river and the waterfalls each frame with the flight's `lakeAt` and
  `fallsOver`. `surface` keeps the water's depth where it kept the ground's grain. `FALLS` is in the 2D weather.
- **Trees** `kindAt` in `shader/forest.ts` picks a tree's kind for both views. The 2D trees take the flight's outline
  (`drawTree`, drawn for summer, since the 2D trees are drawn once) and grow by the flight's `stand` and `clearing`.
  `shader/needles.ts` colours each kind by the season in both views. The 2D tree light lays the cold's snow and frost on.
- **One forest file** `shader-fixed/forest.ts` is gone: the 2D build reads `shader/forest.ts`.
- **Kept apart** the 2D trees keep their own height and their 16 rows. The 2D fireflies stay placed on the screen.
- **Cost** 2D: sharpness 0.76, was 0.81, 14,907 steps, 15,858 bits, 139.8 MB. Flight: sharpness 0.54 as before, 16,102 steps, was 16,115.
- **Checked** build, `--check`, `claude plugin validate` and the 8 tests pass. In the app the new 2D build runs through
  night, dawn and day with its summits, clouds and trees.
- **Seen in the 2D view by day** window captures show the lake, the river, a lake boat, a river boat, an eagle, both villages, both stave
  churches, houses on the near shore, birch, spruce and broadleaf trees, the clouds round the left
  summit, and on a wet day both waterfalls and the rainbow.
- **Faults seen in 2D** near houses are garbled, far houses and both churches are faint, and buildings throw no clear shadow.
  Thin birch trunks throw a dotted shadow. The buildings and shadows get their own work.
- **Hidden figures moved** a render of each view showed figures no camera saw. The bear stood off the 2D picture. A slope hid the rams, the
  snow leopard, the hut and the climbers from Parked. The wolves stood inside the right summit's cliff. Each now stands where the
  cameras see the ground (`shader/cast.ts`, `shader/roster.ts`, `shader/places.ts`).
- **Coats** the wolves' and the foxes' backs and the leopard's body came out black in that render. Their paint now comes from `mix`
  in place of a choice between two colours, and shows grey, rust and spotted white.
- **Seen in the render** a script runs both builds in a browser on this machine's GPU. Over 8 days or more it shows each row of the
  tables in 2D, in Parked with its turns, and in Flight. Fireflies and the wandering light were switched on by hand for it. The ball
  lightning showed in 2D only: it is rare, and all views share its code.
- **Limits of the render** it dims no chat and drops no draw for its `cover`, so the app has the last word.
- **Cost after the moves** 2D: 14,845 steps, 15,387 bits, 128.8 MB, sharpness 0.70. Flight: 16,025 steps, 15,066 bits, 153.3 MB, sharpness 0.51.
- **Seen in the app** window captures by day, after the figures' cards were made to fit (`specs/buildings.md`):
  - **2D** the lake boats, the eagle, the rams, the snow leopard, the hut, the climbers, the bear, both villages, both stave churches, a river boat.
  - **Parked** 13 captures from mid-morning to night, 10 seconds apart, each with the church, the houses and the boats. Also the snow leopard and the hut. Turned east: both foxes, a wolf, the painted village, its church and a river boat.
  - **Flight** the first 70 seconds: both villages, both churches, the boats, the eagle, the snow leopard, the hut, a fisher.
  - **Sky** clouds and contrails by day, stars and aurora by night.
- **Seen in the render only** the storm with its mammatus, rain, snow, rainbow, fireflies, wandering lights and ball lightning. In Flight also the wolves, the foxes, the bear, the rams and the climbers. In 2D also the foxes and the fishers. In Parked also the fishers and the climbers.
- **Docs** `README.md`, `CHANGELOG.md`, `specs/river.md`.
