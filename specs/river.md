# River

## One-pager

- **What** small sailing boats with red and blue hulls sail the river east of the lake, and the painted village stands on both its banks.
- **Why** the person asked for a big river with boats, and a village of bright red, yellow and blue Scandinavian houses and a stave church on its banks.
- **Where** every view. The river east of the lake lies north of home, where the 2D camera looks too.
- **Behind home** the valley keeps its own river and its woods. Every third lap of the flight still flies down it.

## 2026-12-22, the river, its boats and the village on its banks

### What it does for the person

The person turns round in the flight view and looks down the valley behind
home. A wide river runs along its floor from about z -7 to z -19.5, narrowing
at each end. On both banks round z -14.3 stand red, yellow and blue painted
houses, and the stave church stands on the west bank at the downstream end.
Four small sailing boats with red and blue hulls each sail their own loop on
the river. In winter the river freezes like the lake, and the boats are laid
up.

### How it works: modules, files, data

- **Line** `midline(s)` in `shader/terrain.ts` gives the valley's middle at `s`
  units behind home. `gorge` reads it for its walls, the river runs along it,
  and the village and the boats stand by it. `HAMLET` is gone: nothing read it
  once the village followed the river.
- **Bed** `valley(p)` adds a second channel along `midline`, 1 on the line and
  0 by 0.75 off it, faded in from s 5.5 to 7.5 and out from s 18.5 to 21.
  `bed` and `flood` then carve and fill it as they do the river ahead, so the
  atlas, the water pass and the rock read it with no change. The water is
  about 0.9 wide. The banks drop about 0.23 over 0.3 units, near 1 to 1, and
  under 2.5 to 1 where the river passes the prow: well under the 4.5 to 1
  that shimmers.
- **Village** figures 29 to 37 of `cast`: eight houses in turn on the west and
  the east bank, 0.9 to 1.04 off the river's line, from s 13.2 to 15.1, and
  the stave church on the west bank at s 15.4.
- **Blue** `shader/figure.ts` adds `SKYBLUE = 12`, a bright Scandinavian blue.
  The valley's houses take yellow, red and blue walls by their kind's
  remainder over 3. The shade then runs to about 1.25, still under the 1.4
  that reads as snow.
- **Boats** figures 38 to 41 are drawn as the lake's sailing boats, kind 0,
  each on its own loop by the river's line. Their pose carries a hull paint,
  red or blue: `paintBoat` then writes the hull and mast in that paint as
  figure slot 8, and the sails as before. `CAST` goes from 35 to 42.
- **Shore** `shoreAt` moved from `shader/places.ts` to `shader/roster.ts` and
  reads the height map in place of the land. The map holds the highest ground
  within a small reach, so the edge it finds is moved 0.03 back from the
  water. The valley's figures no longer run the shore search at all.

### Limits

- **2D view** its height map has no valley behind home, so it shows no river.
  Carving one there means a new valley in `shader-fixed/terrain.ts` first.
- **Size** the engine counts the shader's code after squeezing out repeats,
  with 65536 bytes allowed, and this change sits just under it. A rowing
  boat drawn on its own, with oars and a rower, went over by a few dozen
  bytes, so the river's boats reuse the lake's drawing.
- **Cost** sharpness 0.52 and memory 154.5 MB, as before; the figures' draw
  0.41 ms on a fast GPU, was 0.44.

## 2026-12-22, a flight down the valley

- **Seen** the person turned round in the flight and could not see the river. The routes all fly ahead of home, so from them the valley lies 20 to 35 units back, and its river and houses shrink to specks.
- **Route** the fourth route in `WAY` (`shader/flight.ts`), once a run out to the right and west along the river ahead, now flies north, turns south, and runs down the valley at height 1, over the river and the village, turns at its head and flies back home. Every third lap flies it, besides the laps that draw it. The run along the river ahead stays in the second and third routes.
- **Why not a sixth route** 19 more rows took the shader past the engine's cap of 16384 bits for its numbers, and past its 65536 byte code cap, so the new route takes the place of one that went over ground the others cover.

## 2026-12-25, the village and the boats move to the river east of the lake

- **Seen** the 2D camera stands at home and faces north, so the valley behind home, with the village and the boats, stayed out of its sight. Parked stands at the lake, 24 units from that village.
- **Moved** figures 29 to 37, the painted houses and their stave church, stand in turn on the north and the south bank of the river east of the lake, x 2.9 to 5.3. `shoreOf` in `shader/roster.ts` gives each its place, and `shoreAt` finds the bank.
- **Boats** figures 38 to 41 sail loops on that river, x 3.5 to 6.2, along `riverZ`.
- **Clearing** the gap in the forest for the village (`stand` in `shader/forest.ts`) moves with it.
- **Code** the lake village, the painted village and the twelve houses now share one branch of `cast`. The flight's code got smaller: 16,099 steps, was 16,115.
- **More** the list of what each view shows is in `specs/content-parity.md`.
