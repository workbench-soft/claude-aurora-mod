# Panorama

## One-pager

- **What** a sideways drag on the bare backdrop turns the camera all the way round, in both views, with a fling that coasts and slows.
- **Why** the drag pan of `specs/wheel-zoom.md` stops at the scene's edge: 0.15 radians in the flight, about a quarter of the width in the fixed view.
- **Phase 1, flight** the heading turns freely. The land outside the mapped world fades to a low plain, and the far ranges close into one ring with no seam behind.
- **Phase 2, fixed view** the baked land becomes a wrap-around picture. Planned here, built after phase 1 is checked in the app.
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

- **Behind** the plain behind is plain: no forest, lake or village there.
- **Fixed view** keeps its old pan until phase 2.
- **Demo pages** keep the old turn.
