# River

## One-pager

- **What** a big river winds down the valley behind home, with small wooden boats on it and the painted village on both its banks.
- **Why** the person asked for a big river with boats, and a village of bright red, yellow and blue Scandinavian houses and a stave church on its banks.
- **Where** the flight view only. The 2D view's land (`shader-fixed/terrain.ts`) has no valley behind home, so it gets no river.
- **Kept** every tree, fisher, beast, boat and building of the scene stays.

## 2026-12-22, the river, its boats and the village on its banks

### What it does for the person

The person turns round in the flight view and looks down the valley behind
home. A wide river runs along its floor from about z -6 to z -21, narrowing at
each end. On both banks round z -14.3 stand red, yellow and blue painted
houses, and the stave church stands on the west bank. Small wooden boats with
red or blue hulls lie moored by the banks, one rows across, and one rows up and
down the river. In winter the river freezes like the lake, and the boats out on
the water are laid up.

### How it works: modules, files, data

- **Line** `midline(s)` in `shader/terrain.ts` gives the valley's middle at `s`
  units behind home. `gorge` reads it for its walls, the river runs along it,
  and the village and the boats stand by it.
- **Bed** `valley(p)` adds a second channel along `midline`, 1 on the line and
  0 by 0.75 off it, faded in from s 5.5 to 7.5 and out from s 18.5 to 21.
  `bed` and `flood` then carve and fill it as they do the river ahead, so the
  atlas, the water pass and the rock read it with no change. The banks drop
  about 0.23 over 0.3 units, near 1 to 1, well under the 4.5 to 1 that
  shimmers.
- **Village** figures 29 to 37 of `cast`: four houses on each bank, off the
  water by 0.85 to 1.05, and the stave church on the west bank.
- **Blue** `shader/figure.ts` adds `SKY = 12`, a bright Scandinavian blue.
  The valley's houses take red, yellow and blue walls in turn.
- **Boats** figures 38 to 41: kind 4 cards that `building` draws as a small
  wooden boat for codes 20 and up, with a red or blue hull, a pale gunwale and,
  on the two that move, oars that dip in time. Two lie moored by the banks.
  `CAST` goes from 35 to 42.

### Limits

- **2D view** its height map has no valley behind home, so it shows no river.
  Carving one there means a new valley in `shader-fixed/terrain.ts` first.
- **Size** the flight shader sits near the engine's 64 KB code cap, so the
  channel and the boats reuse the line, the parts and the card of what exists.
