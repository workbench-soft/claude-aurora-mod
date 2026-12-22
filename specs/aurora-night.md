# Aurora night

## One-pager

- **What** the backdrop opens in the dark, just after dusk, and the aurora shows for the first 2 minutes.
- **Start** the clock starts at 0.80 of the day. Before, it started at 0.02, so the sun rose after about 1 minute.
- **Strength** the aurora's nightly power runs from 0.35 to 1. Before, it ran from 0 to 1, so some nights showed none.

## What it does for the person

The person opens Claude and sees the night sky with the aurora. The dawn comes
after about 2 minutes, not 1. No night is empty.

## User flows

- **Open** the sky starts at the end of dusk. The aurora fades in after the opening wait.
- **Later nights** each night shows the aurora at its own strength, never below 0.35.
- **Reduce Motion** the clock stops at 40 seconds, which is still deep night.

## How it works: modules, files, data

- **Start** `DAY_START` in `shader/daylight.ts` and `shader-fixed/daylight.ts` is the day fraction at time 0. `DAY_NO` and `PHASE` add it. `flagUpAt` in `shader/places.ts` reads the same constant.
- **Strength** `AURORA_POWER` in `shader/weather.ts` and `shader-fixed/weather.ts` is `0.35 + 0.65 * smoothstep(0.1, 0.7, daily(5.7))`.
- **Built files** `hooks/sky.ts` and `hooks/fixed.ts` come from `node scripts/build-shader.mts`.

## Limits

- **Night length** full night runs from 0.79 to 1.21 of the day, about 2 minutes. A day lasts 5 minutes.
- **Passes and sharpness** no pass and no texture read is added.

## Changes

### 2026-12-22 Start in the night and lift the aurora's floor

- **Why** the owner saw the sun rise soon after each start, with little aurora before it.
- **Changes** `DAY_START` replaces the 0.02 offset in both daylight files and in `flagUpAt`. `AURORA_POWER` gets a floor of 0.35 in both weather files.
- **Steps** the spec, the engines, the rebuild, the changelog.
- **Docs** `CHANGELOG.md`, `README.md` if it names the start.
