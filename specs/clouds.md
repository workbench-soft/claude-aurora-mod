# Clouds with volume

## One-pager

- **What** the clouds in Parked and Flight are heaps with a flat dark base, a round lit top and sides that show as the camera flies past.
- **Before** they were pictures painted on a flat layer in the sky and on one upright sheet through the two summits.
- **How** each pixel's line of sight walks through the layer the clouds fill and adds up the cloud and the light that gets to it.
- **2D** keeps its painted clouds. The camera stands still there.

## What it does for the person

The amount follows the day's weather: clear, broken or heavy. Clouds drift with the day's wind. A mountain hides the cloud
behind it, and a cloud hides the summit inside it. On some days a heap sits on each of the two summits. On others a stack of
smooth lens clouds hangs there, like the roofs of a pagoda. They burn at dawn and dusk and are dark shapes at night.

## How it works: modules, files, data

- **Shape** `heap` in `shader/summitclouds.ts` says how deep inside a cloud a point is. Broad noise over the ground places the heaps, and height thins them out. `bulges` adds the round folds of the surface.
- **Walk** `heaps` takes 9 stops through heights 3.5 to 6.3. At each it asks `heap` once more, a little toward the sun, for the shade.
- **Lens clouds** `lenses` finds where the line passes closest to the middle of 6 flat balls. No walk is needed.
- **Veil** `capVeil` in `shader/veil.ts` holds light, distance, god rays and cover at 0.27 of the picture. Every other pixel starts its walk half a hop later, and `clouded` reads two neighbours, so the picture shows twice the stops.
- **Colors** `clouded` paints them at full sharpness from the day's light and haze, and hides them behind nearer land.

## Limits

- **Edges** are soft, since the veil is small. A cloud is a cloud from about 1 unit away: closer, it thins out.
- **Shadow** clouds throw no shadow on the land.
- **Storm deck and cirrus** stay flat layers. They are high and thin.

## Changes

### 2026-12-25 Volume in place of a flat sheet

- **Why** the owner said "the clouds are flat in 3d!!! they should be with volume".
- **Changes** `shader/summitclouds.ts` is new inside. `clouds` leaves `shader/atmosphere.ts`, `lensClouds` leaves `shader/highclouds.ts`, the sheet leaves `shader/veil.ts` and the summits' place on the screen leaves `shader/flight.ts`.
- **Cost** the veil takes 0.66 ms on a fast GPU, from 0.77.
- **Steps** this spec, then the clouds with the god rays and the figures in one change, since they share one frame's time.
- **Docs** `README.md`, `CHANGELOG.md`.
