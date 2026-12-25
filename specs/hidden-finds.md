# Shrines on the hills and hidden finds

## One-pager

- **What** old Norse shrines stand on far hills, and small surprises hide over land, water and sky.
- **Where** 2D, Parked and Flight. Some show from home, others only along a flight route.
- **How** each find is a row of numbers: where it stands, which picture or solid it shows and how large. The crowd draws it with the light, haze and shadow of the other figures.
- **Rare** some finds come only on some days, so a person meets them by luck.
- **Secret** this file is the one place that lists the spots. The changelog and the README only say that finds exist.

## What it does for the person

A person who looks closely, or flies long enough, finds things no one told them about.

## How it works: modules, files, data

- **Pictures** `carvedBody` in `shader/bodies.ts` draws each find once as a 3D body, in the free places of the row with the carved gods.
- **Limbs as rows** the gods' limbs move from code to the table, since the flight's code is at its size cap and its table is not.
- **Land** a burial mound and a sleeping dragon are shapes in the land itself (`shader/terrain.ts`), so light, snow and shadow fall on them.
- **Places** the last rows of the plots in `scripts/pack-parts.mts`. `shader/cast.ts` puts each find on its ground.

## The finds

The spots and hours are filled in as each find is placed.

- **Shrines** a ring of standing stones, a stone ship, a rune stone, a small timber temple with carved gables, a burial mound with a carved post.
- **Finds** a longship, a sea serpent, Odin's two ravens, a wrecked boat, a dragon asleep under a ridge.

## Limits

- **Size** the flight's shader sits at the caps on packed bytes and on bits of numbers, so each new shape needs an old one to go.

## Changes

### 2026-12-25 Shrines and finds

- **Why** the owner asked for "some distant viking shrine on the different hills and a lot of 'easter eggs'", all "top tier quality with shadows and realistic 3d materials".
- **Changes** `shader/bodies.ts`, `shader/cast.ts`, `shader/roster.ts`, `shader/terrain.ts`, `shader/houses.ts`, `shader/dyes.ts`, `scripts/pack-parts.mts`, both views' tables.
- **Steps** this spec, then the room, then the shrines, then the finds.
- **Quality** a find that reads as a blob is left out.
- **Docs** `README.md`, `CHANGELOG.md`, with no spots named.
