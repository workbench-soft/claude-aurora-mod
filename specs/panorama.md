# Panorama

## One-pager

- **What** a sideways drag on the bare backdrop turns the camera all the way round, in both views, with a fling that coasts and slows.
- **Why** the drag pan of `specs/wheel-zoom.md` stops at the scene's edge: 0.15 radians in the flight, about a quarter of the width in the fixed view.
- **Phase 1, flight** the heading turns freely. The land outside the mapped world fades to a low plain, and the far ranges close into one ring with no seam behind.
- **Phase 2, 2D view** the 2D view draws the flight's scene with the drone parked at home, so it turns all the way round too. The older sharp fixed scene stays in `shader-fixed/` and `hooks/fixed.ts`, built and checked, not drawn.
- **Limits** the flight shader packs close to the engine's 64 KB and 160 MB caps, so each step stays small and is checked with `claude plugin validate`.

## 2026-12-22, phase 1: the flight turns all the way round

### What it does for the person

The person presses on the bare mountains and drags sideways. The drone turns
with the drag, as far as they like, all the way round. Let go mid-drag and the
turn coasts on and slows over about a second. Behind the home view lies a low
plain, with the far ranges standing round the whole horizon.

### How it works: modules, files, data

- **Spin** `shader/drift.ts` keeps a turn in texel 6 of `lean`: x the radians turned, unbounded, y its speed. While a press is held the speed follows the drag, 2π for a drag over the whole width, eased over 0.06 s. After release it eases to 0 with a time of 1.1 s. The drag no longer moves the pan in the flight: the mouse lean stays as it was.
- **Heading** `pose` in `shader/flight.ts` adds `SPIN` to the heading. `TURN` takes the cosine and sine of the heading itself, since the camera no longer stays within a quarter turn of north.
- **Maps** `atlas` and `heights` cover x -28 to 28 and z -4 to 36. Past them `heightsAt` and `atlasAt` fade, over the last 3 units, to a level plain at 0.2: no forest, the normal straight up. The pines, the lake and the village stand inside the maps, so they need no change.
- **Far ranges** `shader/ranges.ts` puts each range on a circle round home. Its crest comes from the angle round that circle, so it had a seam behind. Near the back the crest now blends with the same crest a full turn on, so both sides meet.
- **Sky** the flat layers slide with `PAN`, 1.5 times the heading, with no wrap: a full turn brings other clouds, not a jump.

### Limits

- **Behind** see the next entry: mountains and a valley now stand there.
- **Fixed view** keeps its old pan until phase 2.
- **Demo pages** keep the old turn.

## 2026-12-22, phase 2: the 2D view parks the flight

- **Choice** the fixed scene's land is one picture about 100° wide, from a height map that looks north only. All 360° at its sharpness takes about 3.6 times the columns, past the 160 MB cap. The person picked the parked flight over a softer polar rebuild.
- **How** `hooks/backdrop.tsx` draws `./sky.ts` in both views and gives it `isParked`, 1 in the 2D view. `flown` in `shader/flight.ts` then holds the route at home, as Reduce Motion does. The lean, the zoom and the spin work as in the flight.
- **Cost** the 2D view loses the real stars of `specs/real-stars.md` and some sharpness: the flight's shader has no room for the star map under its 64 KB. The person chose this knowing it.
- **Kept** `shader-fixed/` and `hooks/fixed.ts` still build and pass the check, for a later return.

## 2026-12-22, mountains all round and a valley behind

- **Seen** the person turned round and saw a straight stitch and an empty plain. The stitch was the plain past the map jumping from 0.4 to -4 at z 30.
- **Ring** `dry` in `shader/terrain.ts` measures how far out a point lies as `max(|z|, |x| - 2)`, so the range and its drop stand all round home. Ahead nothing moves, since there z is the larger.
- **Valley** behind home `gorge` lays a flat floor at 0.55 winding south between walls that rise to about 3.5 in under a unit, with a dome of 4.8 at z -23, its face cut sheer toward home. It blends in from z -2 to -8 within 12 to 20 of the axis. Past z -27 it drops away for the far ranges.
- **Maps** `atlas` and `heights` now cover x -32 to 32 and z -32 to 36, at 1792 by 1920 and 1200 by 1280. A texel is 0.036 across in the atlas, 0.027 before. Past the maps the land is -4, where it has already dropped, so the edge shows no seam.
- **Size** the flight shader sits at the engine's 64 KB code cap. The valley takes only sines and one dome. The pines' slope comes from the atlas's normal and the figures stand on the height map, in place of more reads of the land.
- **Cost** sharpness 0.55 before and 0.53 after, memory 144.8 MB before and 154.2 MB after, of 160.
- **Not yet** no trees stand in the valley: the grove covers the land ahead only. No waterfall falls from its walls.
