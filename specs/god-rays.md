# God rays

## One-pager

- **What** on about one day in three, shafts of sunlight fan out from the sun through the air, in 2D, Parked and Flight.
- **When** while the sun is up. They are warm at a low sun and white by midday.
- **How** a noise that runs round the sun says how bright each direction is. It is drawn small and added to the picture.

## What it does for the person

The shafts reach down over the mountains and the lake, and turn slowly. They are strongest toward the sun and faint over near
land. A clear sky halves them. A storm leaves less than half.

## How it works: modules, files, data

- **Shafts** `godRays` in `shader/godrays.ts`, shared by both views. The way from the sun to a pixel is a spot on a circle, so the noise has no seam.
- **Weather** `RAYS` in both `weather.ts` files, drawn each day like the fog.
- **Onto the picture** the flight keeps the shafts in the free channel of `capVeil` and adds them in `clouded`. The 2D view adds them in `veils`.

## Limits

- **No blockers** a mountain or a cloud doesn't cut a shaft. The app has no time left for a walk toward the sun.

## Changes

### 2026-12-25 First version

- **Why** the owner said "add the god's rays effect to weather occasionally".
- **Changes** new `shader/godrays.ts`, both `weather.ts` files, `shader/veil.ts`, `shader-fixed/veils.ts`, `scripts/build-shader.mts`.
- **Docs** `README.md`, `CHANGELOG.md`.
