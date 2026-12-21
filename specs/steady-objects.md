# Steady objects in the flight view

## One-pager

- **What** in the flight view each object keeps its place in the world while the camera flies: the summit clouds, the stars, the ground mist, the fireflies and the lake's mirror of the far shore.
- **Before** these were drawn in screen units. They slid with the screen, kept one size as the camera came near, or stayed at one height on the screen while the land moved under them.
- **How** each one now works out where it is from the camera's ray, the same way the land does.
- **Not changed** the meteors, the snow and the rain still live on the screen: they fall or flash for under a second.
- **Not checked** the look inside the Claude app. The demo has no copy of these objects.

## 2026-12-22 Everything in the flight holds still in the world

- **Ask** the owner saw the mountains change shape in flight, and asked that every object be as stable. The land itself is in `steady-summits.md`.
- **Audit** each engine that the picture reads, for a place or a size that comes from the screen and not from the world:
  - **Already steady** the aurora and the cirrus turn with the heading. The Milky Way, the moon and the sun use the ray. The fog banks, the trees, the boats and the water lie on the land. The far ranges sit on world circles, from `far-ranges.md`.
  - **Summit clouds and lens clouds** drew in screen units round the summits' screen places. Their size held while the summits grew in the camera's approach, and the cloud deck sat at one height on the screen.
  - **Stars** slid at one rate with the heading, so at the screen's edge they drifted against the ranges in a turn.
  - **Ground mist** used the screen's x, with no turn, so it rode with the camera.
  - **Fireflies** sat on a grid on the screen, so they flew along with the camera.
  - **Lake** the far shore in the mirror took the screen's x plus the pan.
- **Fix**
  - **Clouds** `veil.ts` hangs both kinds of summit cloud on an upright sheet through both summits. `sheetAt` finds where a pixel's ray meets it, and gives its place in a frame where 1 unit is 8.6 world units, about one screen height at the summits from home. `CAP_LEFT` and `CAP_RIGHT` in `highclouds.ts` are the summits in that frame. `capShows` hides the clouds behind land nearer than the sheet at that pixel. Where the route flies through the sheet, the clouds thin out from 4 ahead to 1.5.
  - **Stars** `main.ts` gives `stars` the ray's bearing and its height over the horizon, both times 1.5, so a star keeps its place in the sky.
  - **Mist** `groundMist` takes its thick and thin parts from `banks`, which lie on the land.
  - **Fireflies** `fireflies.ts` puts each on a grid on the ground, 0.5 and 0.3 world units a cell, and draws it where it shows from the camera. Past 5 ahead they fade, past 9 they are gone.
  - **Lake** `water.ts` gives the mirror's shore the ray's bearing.
- **Cost** each fix is a few sums a pixel. The fireflies read `land` once more, only on the bottom of the screen on evenings they are out.
- **Checked** `tsc --noEmit` and `node scripts/build-shader.mts --check` pass.
