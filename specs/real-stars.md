# Real stars

## One-pager

- **Night sky** 2D shows 177 catalogue stars. Parked and Flight show the brightest 84.
- **Constellations** Scorpius and Sagittarius sit beside the Milky Way's core. The dim field of random stars stays in the background.
- **Drawing** both shaders build the star map once in the Milky Way texture.
- **Updates** use the checked-in tables for ordinary builds. After a [catalogue refresh](#refresh-the-catalogue) repack the scene before rebuilding both hooks.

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

- **Catalogue** the repo keeps the packed stars from the Yale Bright Star Catalogue. The source is `data/stars.6.json` from d3-celestial.
- **Turn** the script turns each star from right ascension and declination into the world. The galactic centre goes to
  `MW_CORE` and the galactic plane to `MW_ALONG`, so the band and the stars agree. The world is x right, y up, z ahead,
  a left-handed frame, so the galactic north goes to `-MW_POLE` and the sky is not mirrored.
- **Rows** `shader-fixed/stars.ts` holds 177 stars in 45 rows. `shader/ways.ts` holds 84 in 21 rows after 35 route rows. Each route row holds 2 stops. Each star row holds 4 stars with padding at the end.
- **Pack** a star uses 10 bits for bearing and 8 for height in steps of 0.352 degrees. The last 2 bits hold colour. The generator divides the packed integer by 100,000 to save numeric space. Both `night.ts` files multiply by 100,000 and round to recover the integer. Brightness follows the star's rank.
- **Star map** both views draw 416 by 104 texels from the horizon to the zenith. Each texel holds the nearest star's offset and colour along with its magnitude. The 416 by 364 sky texture has 256 rows of Milky Way and 4 empty rows before the stars.
- **Drawing** `stars(rd)` in `milkyway.ts` finds the texel for a ray (`starCell`) and reads it. `starLight` draws the
  star's spot, wider and brighter for a brighter star, tinted by B-V, with a slow twinkle of 12 %, over `faint`,
  the old random grid held dim.
- **Compose** `shader-fixed/main.ts` adds `stars(view(back))` to the sky where the land and the clouds let it through.

### Refresh the catalogue

An ordinary shader build uses the checked-in tables. Only a catalogue refresh needs the external file.

1. Run `node scripts/pack-stars.mts <path-to-stars.6.json>` with Node 24.
2. Run `node scripts/pack-parts.mts` to restore the scene rows after the stars.
3. Rebuild both hooks with `node scripts/build-shader.mts`.
4. Run both [consistency checks and plugin validation](../README.md#change-it).

## Limits

- The 2D catalogue reaches magnitude 3.80. Parked and Flight reach 3.01. Fainter stars come from a random field.
- A star stands within about 0.25 degrees of its true place.
- The sky stands still through the night, as the Milky Way does. It does not turn with the hour or the season.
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
