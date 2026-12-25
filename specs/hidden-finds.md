# Shrines on the hills and hidden finds

## One-pager

- **What** old Norse shrines stand on far hills, and small surprises hide over land, water and sky.
- **Where** 2D, Parked and Flight. Some show from home, others only along a flight route.
- **How** each find is a row of numbers: where it stands, which picture or solid it shows and how large. The crowd draws it with the light, haze and shadow of the other figures.
- **Rare** some finds appear only on certain days while the lake is open.
- **Secret** this file is the one place that lists the spots. The changelog and the README only say that finds exist.

## What it does for the person

A person who looks closely, or flies long enough, finds things no one told them about.

## How it works: modules, files, data

- **Pictures** `carvedBody` in `shader/bodies.ts` draws the stones, serpent and longship once, in the free places of the row with the carved gods.
- **Limbs as rows** the gods' limbs move from code to the table, since the flight's code is at its size cap and its table is not.
- **Land** a burial mound and a sleeping dragon are shapes in the land itself (`shader/terrain.ts`), so light, snow and shadow fall on them.
- **Places** the last rows of the plots in `scripts/pack-parts.mts`. `shader/cast.ts` puts each find on its ground.

## The finds

Coordinates are (x, z). A negative size marks a rare find. Both views use the same day number.
The serpent and the longship stay hidden on frozen days. Otherwise a find appears when the fractional
part of `day * 0.37 + figure * 0.3` is at most 0.4.

| Figure | Place | Find |
| --- | --- | --- |
| 71, 72 | (0, 12), (1, 11) | Standing stones in a ring and a ship |
| 73 | (-3, 8.5) | Serpent on a slow loop |
| 74 | (-5, 9) | Wreck with a broken bow |
| 75, 76 | (-3, 13) | Ravens circling above the slope |
| 77 | (2, 12) | Timber temple |
| 78 | (0, 11) | Post on a burial mound |
| 79 | (3, 11) | Rune stone |
| 80 | (-2, 9) | Longship |
| Terrain | (5, 13) | Sleeping dragon |

- **Shrines** a ring of standing stones, a stone ship, a rune stone, a small timber temple with carved gables, a burial mound with a carved post.
- **Finds** a longship, a sea serpent, Odin's two ravens, a wrecked boat, a dragon asleep under a ridge.

## Limits

- **Size** the flight's shader sits at the caps on packed bytes and on bits of numbers, so the return flights reuse stops and the atlas shares the terrain sampler.

## Changes

### 2026-12-25 Shrines and finds

- **Why** the owner asked for "some distant viking shrine on the different hills and a lot of 'easter eggs'", all "top tier quality with shadows and realistic 3d materials".
- **Changes** `shader/bodies.ts`, `shader/cast.ts`, `shader/roster.ts`, `shader/terrain.ts`, `shader/houses.ts`, `shader/dyes.ts`, `scripts/pack-parts.mts`, both views' tables.
- **Steps** this spec, then the room, then the shrines, then the finds.
- **Quality** a find that reads as a blob is left out.
- **Docs** `README.md`, `CHANGELOG.md`, with no spots named.

### 2026-12-25 Finish the hidden finds

- **Why** the Flight shader exceeded the number limit. The day filter had no rare finds to select.
- **Changes** share return stops and terrain samples. Give the last pictures to the rune stone and longship.
- **Checks** compare all stops, check both tables and verify the day filter. Validate both generated hooks before release.
- **Docs** keep locations here and describe the feature in the README and changelog.
