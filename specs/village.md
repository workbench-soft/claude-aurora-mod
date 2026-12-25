# A real fishing village

## One-pager

- **What** the houses by the lake form one village: a main road, lanes, a square with a town hall, a smithy, stables with a paddock, a wooden pier with rowing boats, a church on its own plot, and hay fields.
- **Where** a low headland on the lake's far shore, seen from 2D, Parked and Flight.
- **How** the headland is part of the land (`shader/terrain.ts`), the roads are painted into the ground, and `shader/roster.ts` lines the houses up along them.
- **Model** Reine and Hamnøy in Lofoten: red cabins on posts at the water, larger houses along the road behind, steep rock above.
- **Limit** in 2D the village is 11 units off and seen almost level, so its roads are thin lines there.

## What it does for the person

The person sees a place where people live. The coast road comes along the shore, crosses the headland and goes on west.
Houses stand along it with their long side to the road. Lanes lead down to the pier, where two rowing boats and a fishing boat lie, and up to the
stave church. The town hall stands on a gravel square with a flagpole and a carved Odin. A smithy smokes by the lane, and two horses graze in a paddock beside the stables. Mown hay fields lie between them. A small farm stands east along the same road.

## User flows

- **2D** the headland lies left of the middle, across the lake.
- **Parked** the camera looks along the shore at the village.
- **Flight** the lake routes pass low over it.

## How it works: modules, files, data

- **Land** `HEADLAND` in `shader/terrain.ts` lays a gentle shelf into the steep shore, so houses stand on level ground.
- **Pier** its stem and its head are solids like the houses (`scripts/pack-parts.mts`). The stem runs slantwise, so 2D and Parked both see its length. `building` in `shader/houses.ts` lets the shaded water show between the posts.
- **Rowing boats** kind 9 in `shader/bodies.ts`, seen a little from above so the seats and oars show. `shader/cast.ts` moors one beside each length of the pier.
- **Roads** `shader/roads.ts` gives, for a spot on the ground, how much of it is road and how much is field. Both views' `landlight` paint it, and light a road as level ground, or a steep slope's creases show through the gravel.
- **Houses** `shader/roster.ts` places each house along a road, turned to it.
- **Hall, smithy, stables, paddock** each is a row of solids in `scripts/pack-parts.mts`, drawn by the same `building` as the houses.
- **Horses and gods** `build` and `carvedBody` in `shader/bodies.ts`, two more rows in the sheet of pictures. Three gods have a picture each.
- **Order** a row of texels sorts the buildings, the far ones first. Flight and Parked sort them each frame (`shader/flight.ts`). 2D sorts them once (`shader-fixed/order.ts`).
- **Trees** `clearing` in `shader/places.ts` keeps them off the village, the roads and the fields.

## Limits

- **One fence** the paddock has one. Round the plots a fence is thinner than a pixel from each camera.
- **Close passes** when Flight comes very near, the hall, the stables and the church fade out before the houses, since their cards are larger.
- **Small gods** they are a few pixels tall from home. Their carving shows on a close pass or zoomed in.
- **One headland** the shelf is one ellipse, to keep the packed size.

## Changes

### 2026-12-25 The scattered houses become a village

- **Why** the owner said "the town should look like a real village with roads etc not just the houses" and that objects look "like toys placed here and there".
- **Seen before** houses at random angles in a loose row on a steep slope, half in the air, with loud paint, thick trim and half the haze of the land round them.
- **Changes** `shader/terrain.ts`, `shader/places.ts`, `shader/roster.ts`, `shader/cast.ts`, both `landlight.ts`, new `shader/roads.ts`.
- **Steps** this spec, then the land with the roads, then the houses.
- **Docs** `README.md`, `CHANGELOG.md`, `specs/buildings.md`.
- **Moved while building** two houses stood on the steep slope between the village and the farm, on tall footings with a large dark shadow. They now stand at the farm.

### 2026-12-25 A wooden pier with rowing boats

- **Why** the owner asked: "the village needs a pier with a boat (not sail but regular rowing)".
- **Seen before** the quay lay along the shore as a grey block, with its deck lit like a wall and dark blocks between its posts. Fishing boats hid the jetty in Parked and a tree hid it in 2D. No rowing boat was there.
- **Changes** the quay and the jetty become one pier: a stem from the end of the lane out over the lake, and a head across its end. Its deck is planks in full light, and shaded water shows between its posts.
- **Boats** two open rowing boats lie moored at the pier, with thwarts and oars laid inside. They take the places of two fishing boats. They are a new row in the sheet of pictures (`shader/bodies.ts`, `shader/plates.ts`).
- **Other files** `shader/houses.ts`, `shader/roster.ts`, `shader/cast.ts`, `shader/boats.ts`, `shader/sketch.ts`, `shader/placed.ts`, `shader/dyes.ts`, `scripts/pack-parts.mts`.
- **Steps** this entry, then the pier, then the boats.
- **Room made** the ground map (`atlas`) is 1640 by 1820. The people have no pack, ice axe or hat brim, which were under a pixel wide. The fishing boat has a white roof and no stay.
- **Found while building** a scan of each half second of Flight showed the cards at 0.19 of the window for a moment, over the 0.17 allowed, so the app dropped each figure. The 6 second scan before had missed it. `CLOSEST` in `shader/sketch.ts` is now 0.09 in Flight, the peak is 0.146 and `cover` is 0.16.
- **Order** the sailing boats and the eagles are drawn last. Before, the pier hid a sail that passed in front of it.
- **Docs** `README.md`, `CHANGELOG.md`, `specs/buildings.md`, `specs/flight-life.md`.

### 2026-12-25 A town hall, a smithy, stables, more houses and a carved god

- **Why** the owner asked for "a bit more houses", "different workshops" with a blacksmith, stables, "a town hall, make it an interesting village", and wooden statues of "nordic, viking gods", all "top tier quality".
- **Square** a gravel square where the lane to the pier crosses the shore lane. The hall stands on its north side, with a flagpole and a carved Odin before it.
- **Hall** the largest house: two storeys of pale yellow boards, white trim, two rows of windows, a front gable over the door with steps, and a clock turret on the ridge. The church stays taller.
- **Smithy** low, of stone, with a turf roof, a wide stone chimney that smokes, and an open door with the forge's glow.
- **Stables** long and low, of dark timber, with half doors in a row, and a paddock with a rail fence and two fjord horses by the hay fields.
- **Houses** five more along the lanes, each its own size, turn and paint. The boathouse gets a boat pulled up beside it.
- **Order** the app draws the cards in a fixed order, so a far house could cover a near one in Flight. A row of texels now sorts them by distance each frame.
- **Room** the engine copies a function's code at each call. Rows of calls in `shader/noise.ts` and `shader/rocktile.ts` become loops or work on four numbers at once. That frees several KB of the 64 KB limit.
- **Files** `shader/roster.ts`, `shader/cast.ts`, `shader/houses.ts`, `shader/solids.ts`, `scripts/pack-parts.mts`, `shader/bodies.ts`, `shader/plates.ts`, `shader/dyes.ts`, `shader/placed.ts`, `shader/roads.ts`, `shader/pines.ts`, and both views' tables.
- **Steps** this entry, then the room, then the buildings, then the beasts and the statue.
- **Docs** `README.md`, `CHANGELOG.md`, `specs/buildings.md`, `specs/flight-life.md`.
- **Room found** each star takes 20 bits in place of 32, 4 a row. The aurora is drawn at 0.14 of the window, from 0.17, in 22 steps. The clouds round the summits take 8 steps, from 9. The grove reads its ground from the height map.
- **Cards** a building's card is tighter and its shadow at most 1.5 heights long. `cover` is 0.22 in Parked and Flight. `CLOSEST` is 0.085 in Flight and 0.16 in Parked.
- **Measured** in the render, the largest share of the window: Flight 0.167 over the whole route, Parked 0.124, zoomed in 0.151, zoomed in at 1100 by 945 points 0.195, 2D 0.067 of its 0.1. Sharpness is 0.50 in Flight and 0.70 in 2D.
- **What stopped more houses** the flight shader's packed size, then the card area when zoomed in.
- **Left out** other workshops, for the same reason.
- **Checked** in renders by day, dusk, night and winter, by eye against known features of such buildings. No photo was laid beside them, and the app was not opened.
