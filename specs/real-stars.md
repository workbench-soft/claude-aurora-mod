# Real stars

## One-pager

- **What** the fixed view's night sky shows the 192 brightest real stars, so the constellations a person knows show up.
- **Look** each star has its true place, brightness and colour: blue-white Vega, orange Arcturus and Antares. No lines join them, as in a real sky.
- **Sky** it is the summer sky from 52.5 degrees north, turned to line up with the Milky Way band: Scorpius and Sagittarius sit low beside its core.
- **Filler** the random stars stay as a dim field of stars too faint to list, so they no longer hide the real patterns.
- **Flight view** keeps its random stars: its shader is at the code size the engine packs, 65536 bytes.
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
- **Flight view** unchanged: the random star field.

## How it works: modules, files, data

- **Catalogue** the Yale Bright Star Catalogue as d3-celestial ships it, `data/stars.6.json`. The repo keeps only what
  `scripts/pack-stars.mts` makes from it. To repack, download the file and run
  `node scripts/pack-stars.mts <stars.6.json>`.
- **Turn** the script turns each star from right ascension and declination into the world. The galactic centre goes to
  `MW_CORE` and the galactic plane to `MW_ALONG`, so the band and the stars agree. The world is x right, y up, z ahead,
  a left-handed frame, so the galactic north goes to `-MW_POLE` and the sky is not mirrored.
- **Pack** `shader-fixed/stars.ts`, generated: 64 rows of 4 numbers, 3 stars a row. A star takes 32 bits: bearing 12
  and height 10, both in 0.088 degrees, magnitude 6 in tenths from -1.5, and colour 4, B-V in 0.16 from -0.4.
  A number holds 24 bits exactly as a 32-bit float, and the engine charges about 32 bits a number: 6144 bits in all.
- **Star map** `starTexel` in `shader-fixed/night.ts` bakes a map of 416 by 104 texels, 0.865 degrees each, over the
  whole bearing and up to the zenith. Each texel holds the star nearest its middle, in 8 bits a lane: its offset,
  magnitude and colour. It sits in the rows under the band in `galaxy` (`shader-fixed/milkyway.ts`), so no pass is added.
- **Drawing** `stars(rd)` in `milkyway.ts` finds the texel for a ray (`starCell`) and reads it. `starLight` draws the
  star's spot, wider and brighter for a brighter star, tinted by B-V, with a slow twinkle of 12 %, over `faint`,
  the old random grid held dim.
- **Compose** `shader-fixed/main.ts` adds `stars(view(back))` to the sky where the land and the clouds let it through.

## Limits

- The flight view keeps the random stars. Its shader packs to the engine's 65536 bytes: even the shortest star code
  tipped it over, as did dropping its faint field or one of the Milky Way's star grids.
- The sky stands still through the night, as the Milky Way does. It does not turn with the hour or the season.
- Stars dimmer than magnitude 3.8 are random. 64 rows is the most turns a loop may take, and the data cap leaves room
  for about 30 more rows.
- Two stars within one texel, such as Mizar and Alcor, show as the one nearer its middle.
- `shader/milkyway.ts` and `shader-fixed/milkyway.ts` are no longer the same file, and so are the two `night.ts`.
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
