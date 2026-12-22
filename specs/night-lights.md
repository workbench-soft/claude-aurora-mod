# Ball lightning and wandering lights

## One-pager

- **What** two rare lights near the ground, in both views.
- **Ball lightning** in a rainy storm, about one 24 second slot in four brings a warm ball. It floats low over the land for about 10 seconds, crackles, then pops.
- **Wandering light** on about one night in four, with no storm, a pale blue light drifts over the forest. It dims, comes back, and fades after about 40 seconds. About 3 in 5 of the night's 45 second slots bring one.
- **Cost** a few sums per pixel, in a pass the view already has. No new pass.

## What it does for the person

The person sees, now and then, something they can't predict: a glowing ball in
a thunderstorm, or a lonely light wandering the woods at night. Most storms
and nights show one or two, some show none.

## How it works: modules, files, data

- **Engine** `shader/wisps.ts` and `shader-fixed/wisps.ts`, one file per view. `wisps(X, Y, W)`, and `wisps(uv, X, Y, W)` in the flight, returns the light to add at a screen point.
- **Slots** each light keeps a slot of its own length: 24 seconds for the ball, 45 for the wandering light. A hash of the slot's number decides if a light comes, where it starts and which way it drifts.
- **Ball** it fades in fast, flickers through `noise1`, drifts about 0.12 of a screen height, and ends in a flash 4 times as bright. Winter storms snow, so the ball needs `1 - COLD`.
- **Wandering light** it fades in and out over its slot, breathes on a slow sine, and wanders sideways up to 0.25 of a screen height.
- **Weather** `WANDERERS` in both `weather.ts` is the night's draw, `daily(29.9)`. A storm turns it off.
- **Fixed view** `shader-fixed/veils.ts` adds the lights with the fireflies, so they shift with the land.
- **Flight view** `shader/main.ts` adds them where it adds the fireflies. A slope or a tree nearer than 4 units hides them, from the land's depth.

## Limits

- **Screen place** the lights drift on the screen, not in the world. A turn of the drone carries them along.
- **Sharpness** the fixed view reads 0.98, down from 1.00. The flight reads 0.54, down from 0.55.
- **How often** a 40 day run of the clock, 200 minutes, shows 16 balls and 18 wandering lights.
- **Demo pages** the GLSL demo pages don't draw them yet.
