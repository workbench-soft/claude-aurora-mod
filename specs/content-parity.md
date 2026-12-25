# The same content in every view

## One-pager

- **What** the 2D view, Parked and Flight show the same things: the same figures, water, forest, seasons and sky.
- **How** each thing is placed and painted by one file in `shader/`, and the 2D build reads that file.
- **Proof** the table below lists each thing, where it stands and whether each camera sees it.
- **Limit** the 2D camera stands at home and turns about a quarter, so each thing stands north of home.

## What each view shows

The world's x runs east and z north. Home is at 0, 0. The 2D camera stands at home and faces north. Parked hangs low
over the lake's east end and faces west, and a sideways drag turns it all the way round. Flight flies its routes.

The table is the state before this work. "Gap" marks what the work closes.

### Figures (`shader/roster.ts`, `shader/cast.ts`)

| Thing (figure numbers) | Where it stands | 2D | Parked | Flight |
| --- | --- | --- | --- | --- |
| Lake boats (0 to 2) | on the lake, x -4 to -1, z 9 to 10 | yes | yes | yes |
| Eagle that sweeps past (3) | in front of the camera, every 75 seconds | yes | yes | yes |
| Eagle over the left summit (4) | circles x -3.3, z 13.7, height 4.7 | yes | on a tilt up | yes |
| Rams (5 to 7) | far shore west of the lake, x -6.3 to -4 | yes | yes | yes |
| Snow leopard (8) | far shore west of the rams, x -7.6 to -6.2 | on a pan left | yes | yes |
| Hut (9) | shelf under the saddle, x -1, z 12.3 | yes | yes | yes |
| Climbers (10 to 12) and flag (13) | from the hut up to the left summit | yes | yes | yes |
| Fishers (14, 15) | far shore under the lake village | yes | yes | yes |
| Wolves (16 to 19) | meadow on the far shore, x 0 to 3 | yes | on a turn | yes |
| Fox (20) | far shore, x 3.3 to 4.7 | yes | on a turn | yes |
| Bear (21) | south bank of the river east of the lake, x 4.5 to 5.7 | yes | on a turn | yes |
| Lake village (22 to 27) and stave church (28) | far shore of the lake, x -2.7 to -1.1 | yes | yes | yes |
| Painted village and its stave church (29 to 37) | valley behind home, z -13 to -15.5 | **gap** behind the camera | **gap** 24 away behind the hills | on the valley lap |
| River boats (38 to 41) | river in the valley behind home | **gap** behind the camera | **gap** | on the valley lap |
| Houses on the far shore (42 to 47) | east of the church, x -0.5 to 2.3 | yes | yes, the east ones on a turn | yes |
| Houses on the near shore (48 to 53) | south shore of the lake, x -2.6 to 1.2 | yes | yes | yes |

### Land and water

| Thing | Where | 2D | Parked | Flight |
| --- | --- | --- | --- | --- |
| Lake | the river widens at x -2.5, z 10 | **gap** still dark water: no ripples, glitter, mirrored shore or winter ice | yes | yes |
| River | runs west to east through the lake, z about 10 | **gap** as the lake | yes | yes |
| Waterfalls | down the near face of each main summit, on a storm day and the day after | **gap** not drawn | yes | yes |
| Forest | lower slopes round the water, up to the treeline | **gap** spruce only, its own planting rule, no clearing at the village or the hut | yes | yes |
| Six tree kinds | spruce, pine, larch, birch, broadleaf, snag | **gap** spruce only | yes | yes |
| Forest floor | grass and earth under the trees, snow in the cold | yes | yes | yes |

### Seasons, weather and sky

| Thing | 2D | Parked | Flight |
| --- | --- | --- | --- |
| Seasons: snowline, green, autumn gold, winter | yes | yes | yes |
| Daily weather: clouds, fog, storm, rain, lightning, rainbow, snowfall | yes | yes | yes |
| Aurora | yes | yes | yes |
| Real stars, Milky Way, moon, meteors | yes | yes | yes |
| Fireflies | yes, placed on the screen | yes, placed on the ground | yes |
| Ball lightning and wandering lights | yes | yes | yes |

## How it works

- **One place per thing** `shader/cast.ts` places each figure and `shader/sketch.ts` paints it. The 2D crowd
  (`shader-fixed/crowd.ts`) and the flight's crowd (`shader/crowd.ts`) both call them.
- **Shared files** an entry with a folder in `scripts/build-shader.mts`, such as `shader/cast`, goes into the 2D build as it is.
- **Cameras** `shader-fixed/terrain.ts` gives the 2D camera, `shader/flight.ts` the drone's.

## Limits

- **Quarter turn** the 2D land is drawn once from home facing north. A thing behind home can't show there.
- **Flight's size** `hooks/sky.ts` sits at the engine's code cap and holds all 24 passes. A shared change must not add steps.
- **Sharpness** each pass added to the 2D view costs sharpness, since a frame has 10 ms.

## Changes

### 2026-12-25 Close the gaps between the 2D view and the flight

- **Why** the three views should show one scene from one code. A list by thing showed what the 2D view lacked.
- **Painted village and river boats** move from the valley behind home to the river east of the lake, on both banks,
  x 3 to 6. The 2D view shows them on its right. Parked shows them on a small turn. Flight's lake routes pass over them.
  The valley behind home keeps its river and its woods. Its forest clearing moves with the village.
- **Water** the 2D view gets a `waters` picture drawn each frame from the flight's `lakeAt` and `fallsOver`:
  ripples, the mirrored shore, glitter, winter ice and the waterfalls. `FALLS` comes into the 2D weather.
- **Planting** the 2D trees grow by the flight's `stand` and `clearing`, so the village and the hut stand in the open.
- **Tree kinds** the rule that picks a tree's kind moves out of `grove` into `shader/forest.ts`. The 2D trees take their
  kind from it and their outline from the flight's `drawTree`. The 2D tree light colours each kind by the season.
- **Steps** the spec, the cast, the water, the trees, then the checks in the app.
- **Check** captures of the Claude window in each view, by day, list each row of the table as seen or not.
- **Docs** `README.md`, `CHANGELOG.md`, `specs/river.md` and `specs/view-toggle.md` where they name the valley village.
