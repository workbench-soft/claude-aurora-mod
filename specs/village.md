# A real fishing village

## One-pager

- **What** the houses by the lake form one village: a main road, lanes, a quay with boats, a church on its own plot, and hay fields.
- **Where** a low headland on the lake's far shore, seen from 2D, Parked and Flight.
- **How** the headland is part of the land (`shader/terrain.ts`), the roads are painted into the ground, and `shader/roster.ts` lines the houses up along them.
- **Model** Reine and Hamnøy in Lofoten: red cabins on posts at the water, larger houses along the road behind, steep rock above.
- **Limit** in 2D the village is 11 units off and seen almost level, so its roads are thin lines there.

## What it does for the person

The person sees a place where people live. The coast road comes along the shore, crosses the headland and goes on west.
Houses stand along it with their long side to the road. Lanes lead down to the quay, where fishing boats lie, and up to the
stave church. Mown hay fields lie between them. A small farm stands east along the same road.

## User flows

- **2D** the headland lies left of the middle, across the lake.
- **Parked** the camera looks along the shore at the village.
- **Flight** the lake routes pass low over it.

## How it works: modules, files, data

- **Land** `HEADLAND` in `shader/terrain.ts` lays a gentle shelf into the steep shore, so houses stand on level ground.
- **Quay** the quay and the jetty are solids like the houses (`scripts/pack-parts.mts`).
- **Roads** `shader/roads.ts` gives, for a spot on the ground, how much of it is road and how much is field. Both views' `landlight` paint it, and light a road as level ground, or a steep slope's creases show through the gravel.
- **Houses** `shader/roster.ts` places each house along a road, turned to it.
- **Trees** `clearing` in `shader/places.ts` keeps them off the village, the roads and the fields.

## Limits

- **No fences** a fence is thinner than a pixel from each camera.
- **One headland** the shelf is one ellipse, to keep the packed size.

## Changes

### 2026-12-25 The scattered houses become a village

- **Why** the owner said "the town should look like a real village with roads etc not just the houses" and that objects look "like toys placed here and there".
- **Seen before** houses at random angles in a loose row on a steep slope, half in the air, with loud paint, thick trim and half the haze of the land round them.
- **Changes** `shader/terrain.ts`, `shader/places.ts`, `shader/roster.ts`, `shader/cast.ts`, both `landlight.ts`, new `shader/roads.ts`.
- **Steps** this spec, then the land with the roads, then the houses.
- **Docs** `README.md`, `CHANGELOG.md`, `specs/buildings.md`.
- **Moved while building** two houses stood on the steep slope between the village and the farm, on tall footings with a large dark shadow. They now stand at the farm.
