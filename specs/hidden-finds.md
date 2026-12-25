# Shrines on the hills and hidden finds

## One-pager

- **Explore** look for Norse shrines in 2D, Parked or Flight. Change the camera angle to see more.
- **Rare finds** the serpent and longship appear only on some days with open water.
- **Drawing** the views share the same figure data. The land itself forms the burial mound and sleeping dragon.
- **Limits** Flight has 157 numeric bits left. Rebuild and validate both shaders after an edit.
- **Locations** keep the spots here so the README and changelog leave the surprises intact.

## What it does for the person

Old Norse shrines stand on the hills in 2D, Parked and Flight.
Change the viewing angle or follow another flight route to see more.
The serpent and the longship appear only on some days with open water.

## How it works: modules, files, data

- **Places** `scripts/pack-parts.mts` puts the finds after the 21 village plots. `shader/cast.ts` places each figure. `shader/places.ts` keeps trees clear of the 5 shrines.
- **Pictures** `shader/bodies.ts` fits the new carvings beside the wooden gods. The ravens use the eagle's wingbeat. `shader/sketch.ts` tilts a rowing boat and cuts away its bow.
- **Buildings** `shader/houses.ts` draws the timber temple from the same solid parts as the village.
- **Land** `shader/terrain.ts` raises a mound 0.16 units under the post. The dragon's horned head and curled spine rise up to 0.25 units. Snow and light follow the relief.
- **Light** `shader/placed.ts` draws 81 figures over 62 ground shadows. The ravens cast no shadows.

### How the data fits

The 5 routes still visit 19 stops each. `shader/flight.ts` reuses the common ends and retraces return legs.
The 70 distinct stops take 35 rows before the stars. Each row holds 2 stops.
Each stop pairs x with height and z with heading.

`scripts/pack-parts.mts` packs 2 signed integers as `(100 * a + b) / 1000`.
`shader/roster.ts` rounds to tenths to recover `a`. The remainder in thousandths gives `b`, so `abs(b)` must stay below 50.

| Table rows | 2D | Parked and Flight |
| --- | ---: | ---: |
| Route stops | 0 | 35 |
| [Catalogue stars](./real-stars.md) | 45 | 21 |
| Building parts and shapes | 63 | 63 |
| Carved limbs | 24 | 24 |
| Village plots | 21 | 21 |
| Finds | 10 | 10 |
| Total | 163 | 174 |

## The finds

The README and changelog leave out these locations. The coordinates give the centre for a moving find.
A negative size marks a rare find. Both shaders hide rare finds when `COLD > 0.98`.
On other days a rare find appears if `fract(DAY_NO * 0.37 + figure * 0.3) <= 0.4`.

| Figure | Place (x, z) | Size | Find |
| --- | --- | ---: | --- |
| 71 | (-7.1, 13.95) | 0.3 | Ring of standing stones |
| 72 | (6.65, 13.75) | 0.3 | Stone ship with raised ends |
| 73 | (-3, 9) | -0.26 | Sea serpent circling in open water |
| 74 | (-4.2, 9) | 0.16 | Stranded wreck with a broken bow |
| 75, 76 | (-3, 13) | 0.07 | Odin's ravens circling above the slope |
| 77 | (-5.25, 13.45) | 0.26 | Timber temple |
| 78 | (-1.05, 12.2) | 0.1 | Carved post on a burial mound |
| 79 | (1.3, 12.3) | 0.16 | Rune stone |
| 80 | (-2, 8.6) | -0.24 | Longship with a striped linen sail |
| Terrain | (5, 13) | | Sleeping dragon under the ridge |

## Limits

Both shaders use 24 passes. Claude accepts up to 65,536 bytes of compiled code and 16,384 bits of numeric data.
Flight has 157 bits left. Run `claude plugin validate .` after rebuilding the hooks.

| Claude compiler | 2D | Parked and Flight |
| --- | ---: | ---: |
| Source bytes | 124,617 | 129,665 |
| Numeric bits | 15,613 | 16,227 |
| Steps | 12,224 | 11,858 |
| Guards | 594 | 828 |
| Memory (MB) | 137.8 | 157.7 |
| Sharpness on a fast GPU | 0.6248 | 0.5032 |

- **Rock detail** Parked and Flight draw the [rock map](./close-rock.md) at 0.36 of each window dimension instead of 0.4. Larger scales failed the frame budget at the minimum sharpness of 0.50.
- **Shadows** both shaders shorten long shadows as the window narrows. Below a width to height ratio of 1.1 they skip figure shadows to keep the figures visible.
- **Coverage** a crowded offline camera sweep peaked at 0.23308 of the window in Parked and 0.12125 in 2D. The limits are 0.25 for Parked and Flight and 0.2 for 2D.
- **Checks** offline rendering confirmed the placements and day filter. Check the dragon's silhouette and crowded views on the desktop GPU too.

## Changes

### 2026-12-25 Shrines and finds

- **Why** the owner asked for "some distant viking shrine on the different hills and a lot of 'easter eggs'", all "top tier quality with shadows and realistic 3d materials".
- **Changes** `shader/bodies.ts`, `shader/cast.ts`, `shader/roster.ts`, `shader/terrain.ts`, `shader/houses.ts`, `shader/dyes.ts`, `scripts/pack-parts.mts`, both views' tables.
- **Steps** this spec, then the room, then the shrines, then the finds.
- **Quality** a find that reads as a blob is left out.
- **Docs** `README.md`, `CHANGELOG.md`, with no spots named.

### 2026-12-25 Finish the hidden finds

- **Why** Flight exceeded the numeric limit. Both shaders ran out of compiled space. The day filter had no rare finds to select.
- **Changes** pack the routes and model data. Share terrain and noise calculations. Keep every catalogue star and finish the models.
- **Placement** move the shrines onto clear ground and keep the serpent's full loop in water. Fix the rowing boat's clipped end and limit shadow coverage.
- **Checks** both shaders compile. Offline replay matched 95 stops and 4,205 camera samples. In 100 days the serpent appeared on 30 and the longship on 31. Both stayed hidden on the 25 frozen days.
- **Docs** keep locations here. The README explains how to regenerate and check the tables before building the hooks.
