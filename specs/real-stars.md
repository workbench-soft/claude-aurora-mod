# Real stars

## One-pager

- **What** the fixed view's night sky shows the 177 brightest real stars, so the constellations a person knows show up.
- **Look** each star has its true place, brightness and colour: blue-white Vega, orange Arcturus and Antares. No lines join them, as in a real sky.
- **Sky** it is the summer sky from 52.5 degrees north, turned to line up with the Milky Way band: Scorpius and Sagittarius sit low beside its core.
- **Filler** the random stars stay as a dim field of stars too faint to list, so they no longer hide the real patterns.
- **Flight view** and the 2D view, which draws the parked flight, show the 84 brightest, down to magnitude 3.0: the flight's shader
  has room for no more under the engine's caps.
- **Cost** one more bake into the Milky Way's texture at start, and one texel read a pixel. Sharpness 0.96 before, 0.94 after.

## What it does for the person

On a clear night in the fixed view, the person sees the stars they know:
the curl of Scorpius with red Antares low on the right, the teapot of
Sagittarius by the bright core of the Milky Way, Altair and Vega higher up.
Bright stars look bigger and brighter, faint ones are small, and the colours
are the real ones, held soft as the eye sees them.

## User flows

- **Fixed view at night** the real stars fade in with the night, twinkle a little and dim in the haze near the horizon.
- **Pan and zoom** the stars move with the sky layer, half as far as the land, like the Milky Way.
- **Flight view** the same real stars, fewer of them, held still in the sky as the camera turns.

## How it works: modules, files, data

- **Catalogue** the Yale Bright Star Catalogue as d3-celestial ships it, `data/stars.6.json`. The repo keeps only what
  `scripts/pack-stars.mts` makes from it. To repack, download the file and run
  `node scripts/pack-stars.mts <stars.6.json>`.
- **Turn** the script turns each star from right ascension and declination into the world. The galactic centre goes to
  `MW_CORE` and the galactic plane to `MW_ALONG`, so the band and the stars agree. The world is x right, y up, z ahead,
  a left-handed frame, so the galactic north goes to `-MW_POLE` and the sky is not mirrored.
- **Pack** `shader-fixed/stars.ts`, generated: 45 rows of 4 numbers, 4 stars a row. A star takes 20 bits: bearing 10
  and height 8, both in 0.352 degrees, and colour 2, B-V in 0.64 from -0.4. The brightest come first, so a star's
  magnitude comes from its place in the list, right to about 0.2. The flight's 84 stars are rows of `WAY` in
  `shader/ways.ts`, after its routes.
- **Star map** `starTexel` in `shader-fixed/night.ts` bakes a map of 416 by 104 texels, 0.865 degrees each, over the
  whole bearing and up to the zenith. Each texel holds the star nearest its middle, in 8 bits a lane: its offset,
  magnitude and colour. It sits in the rows under the band in `galaxy` (`shader-fixed/milkyway.ts`), so no pass is added.
- **Drawing** `stars(rd)` in `milkyway.ts` finds the texel for a ray (`starCell`) and reads it. `starLight` draws the
  star's spot, wider and brighter for a brighter star, tinted by B-V, with a slow twinkle of 12 %, over `faint`,
  the old random grid held dim.
- **Compose** `shader-fixed/main.ts` adds `stars(view(back))` to the sky where the land and the clouds let it through.

## Limits

- The flight view holds 84 stars, since its shader is near the engine's caps on packed bytes and on bits of numbers.
- A star stands within about 0.25 degrees of its true place.
- The sky stands still through the night, as the Milky Way does. It does not turn with the hour or the season.
- Stars dimmer than magnitude 3.8 are random. The data cap leaves little room for more.
- Two stars within one texel, such as Mizar and Alcor, show as the one nearer its middle.
- The two `night.ts` differ only in where the star table comes from.
- The still Svg sky under the shader (`hooks/night-svg.ts`) keeps its random stars.

## Changes

### 2026-12-22 Show the real stars and constellations in the fixed view

- **Why** the person asked for more realistic stars and constellations. The random grid had no patterns, and its bright
  stars were as many as its dim ones.
- **Changes** `scripts/pack-stars.mts` and its output `shader-fixed/stars.ts`; `shader-fixed/night.ts` with the star
  map, the light and the dim field; `shader-fixed/milkyway.ts` with the map under the band; `shader-fixed/main.ts`;
  the build order in `scripts/build-shader.mts`; `hooks/fixed.ts` rebuilt.
- **Steps** the spec, then the code and the docs in one commit.
- **Docs** `README.md` names the real stars in the backdrop line, `specs/milky-way.md` says the two folders differ now,
  and `CHANGELOG.md` has a line.

### 2026-12-22 Show the real stars in the flight view too

- **Why** the 2D view became the parked flight (`specs/panorama.md`) and lost the real stars, and the flight view never had them.
- **Plan** the flight view gets the fixed view's star code: the star map baked under the band in `galaxy`, `stars(rd)` in the sky.
  - **Data** 84 stars, down to magnitude 3.0, in 28 rows after the routes of the `WAY` table in `shader/flight.ts`. The flight
    view has no pass for a table of its own, and the engine allows no spread, so `scripts/pack-stars.mts` writes the rows into
    `flight.ts` between two marker lines, and the row numbers into `shader/stars.ts`.
  - **Room** the port packs to 66611 bytes, over the 65536 cap. The four-legged beasts each drew their far and near legs with
    their own call of `legs`: 8 calls of about 366 bytes. `crowd` now draws the legs once for all four kinds, and each beast
    splits into a body under the near legs and a head over them, so the drawing order stays the same.
- **Changes** `scripts/pack-stars.mts` writes `shader/stars.ts` and the rows in `shader/flight.ts`; `shader/night.ts` and
  `shader/milkyway.ts` take the fixed view's code; `shader/main.ts` draws `stars(rd)`; `beastLegs` in `shader/beasts.ts`,
  the bodies and heads in `shader/beasts.ts` and `shader/canids.ts`, and `shader/crowd.ts` that calls them; the build order;
  `hooks/sky.ts` rebuilt.
- **Measured** the validator prints no packed size, so a local copy of its checker gave the numbers: 65244 bytes on main,
  66611 with the stars, 65188 with the shared legs. After the rebase on the village in the valley, 65245 on main and 65504
  with the stars: 32 bytes to spare, so the next addition to the flight needs a cut. Sharpness 0.51, memory 154.9 MB.
- **Checked** `node scripts/build-shader.mts --check`, `claude plugin validate .` and `claude plugin test .` pass. The four
  TypeScript warnings in `hooks/backdrop.tsx` and `hooks/sky.ts` were there before.
- **Left** a look in the Claude app at night, in the flight and the 2D view, and at the beasts walking.
- **Docs** `README.md` and `CHANGELOG.md` name the stars in the flight view; `specs/milky-way.md` and `specs/panorama.md`.

### 2026-12-25 Shorter stars, to make room for the village

- **Why** the town hall, the smithy, the stables and the houses need rows of numbers and packed bytes (`specs/village.md`).
- **Changes** a star takes 20 bits in place of 32: a coarser place, 4 steps of colour, and its magnitude from its place in the list. `scripts/pack-stars.mts`, both `night.ts`, `shader-fixed/stars.ts`, `shader/ways.ts`.
- **Not run** the script itself: the tables were converted from the old rows, since the catalogue isn't in the repo.
