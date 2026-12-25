# Buildings and their shadows

## One-pager

- **What** the village houses, the painted houses, the climbers' hut and both stave churches read as clean buildings, and each throws a shadow away from the sun.
- **Where** 2D, Parked and Flight, from the same files in `shader/`.
- **Why they looked garbled** the paint was kept as one packed number in a small picture. Reading that picture blended the numbers, so a blue wall beside a white frame gave red and yellow lines.
- **Fix** each figure is painted in real colors, straight onto the finished picture.
- **Style** the wooden houses look like the fishing cabins of Lofoten: bright red, some ochre and white, white trim, dark roofs, posts under the floor.
- **Limit** a house on the far shore is about 30 dots wide in the 2D view, so it shows walls, roof, door and windows and little more.

## What it does for the person

By day each house has two bright plank walls, red more often than ochre or white, a dark slate or turf roof, white corner boards, a framed door and framed windows. The wall
that faces the sun is light and the other one is dark. The stave church shows its three tiers, its dark shingle roofs over
honey-brown walls, its turret and its spire. A shadow with the building's own outline lies on the ground. It is long in the
morning and evening and short at noon. At night the windows glow.

## How it works: modules, files, data

- **Colors** `shader/figure.ts`. A material is a color. `over` lays one part on another by blending colors, so edges inside a figure are smooth too.
- **Drawing** `shader/houses.ts`. Small parts fade out where a pixel is larger than they are.
- **Cards** `shader/placed.ts` gives the corners of each card in the world: first one shadow per building, then every figure upright.
- **Shadow** the shadow is a card that lies on the ground. It starts at the building's foot, points away from the sun and is painted with the building's own outline. Each corner sits on the land's height there.
- **Shadow by the hour** its length is 0.9 to 2.2 building heights. It fades out as the sun sets. In the 2D view it also fades where a peak shades the ground.
- **Light** `shader/figurelight.ts` lights a figure by the hour, with the haze and the fog, for both views. The film grade isn't applied to figures in Parked and Flight, to keep the shader under the packed size.
- **Onto the picture** `crowd` in each view runs after `sky` and paints onto the finished picture. Nearer land and nearer trees hide a figure.

- **Through the haze** buildings stand in half the haze of their distance, so their color shows across the lake.

## Done means

In app captures of 2D, Parked and Flight by day:

- **Houses** read as bright Lofoten cabins with walls, roof, door and windows.
- **Stave churches** read as dark tarred timber that stands out from the hill behind.
- **Shadows** fall from each building, away from the sun.

## Limits

- **Order** falling snow, rain and fireflies in the flight are drawn before the figures, so they pass behind them. The 2D view lays its veil of weather over the figures.
- **Cover** the app drops a whole draw once its cards fill more than its `cover`. It counts the part of each card inside the window, as a share of the window: 0.15 allows about 0.15 of it. Measured in Parked over 130 seconds, each capture with figures is at 0.152 or less and each without at 0.153 or more. `cover` is 0.25 in 2D and 0.2 in Parked and Flight.
- **Close by** a card that would fill the window fades out and is then left out. The fade is short: with a long one, two houses near the parked camera stayed half see-through. Cards off to the side are left out too. A sweep of the 21 minute flight peaks at 0.159 of the window, at 965 seconds. `CLOSEST` in `shader/sketch.ts` sets how near a card may come: nearer in Parked and 2D, where the camera stands still. Beasts have wide cards, so they go sooner.
- **Packed size** the flight sits just under 65,536 bytes. A new part needs an old one to go.
- **Sharpness** 0.70 in 2D, from 0.76. 0.50 in Parked and Flight, from 0.54. The app refuses a shader under 0.50.
- **Sun only** the moon throws no building shadow.

## Changes

### 2026-12-25 Clean buildings that cast shadows

- **Why** the owner said "buildings are poor quality, i don't see shades from them", and earlier asked for a realistic stave church.
- **Changes** `shader/figure.ts`, `shader/houses.ts`, `shader/sketch.ts`, `shader/crowd.ts`, `shader/cast.ts`, `shader/roster.ts`, `shader/pinelight.ts`, the figure files that use the colors, `shader-fixed/crowd.ts`, `shader-fixed/main.ts`. New: `shader/placed.ts`, `shader/figurelight.ts`. Gone: `shader-fixed/figurelight.ts`.
- **Steps** the spec, then the painting, then the shadows.
- **Cut** scalloped shingles are now plain rows, to fit the packed size.
- **Preview** the look by hour, by season and along the flight was checked in headless Chrome, with the shader turned into GLSL.
- **Docs** `README.md`, `CHANGELOG.md`, `specs/tree-shadows.md`, `specs/flight-life.md`.

### 2026-12-25 Lofoten colors

- **Why** the owner said "and they should be lofoten bright style".
- **Changes** `shader/houses.ts` picks the walls, roofs and posts, `shader/figure.ts` holds the brighter paints, both `crowd.ts` files thin the haze before a building. The stave churches keep their tarred timber, with more contrast.
- **Roofs** slate on two houses in three, turf on the third. The painted village has no blue house any more.
- **With it** `shader-fixed/treeshadow.ts`: a thin birch trunk threw a row of dots in 2D, since the walk stepped over it.
- **Docs** `README.md`, `CHANGELOG.md`, `specs/tree-shadows.md`.

### 2026-12-25 Figures stay in Parked by day

- **Why** in the app every house, boat and beast vanished from Parked by day and came back, with the camera standing still. The figures' draw went over its `cover`: the cards need up to 0.196 of the window and the draw allowed 0.15. The line above that said 0.58 was wrong.
- **Changes** `shader/crowd.ts` states a `cover` of 0.2. `shader/placed.ts` narrows a stave church's card toward its spire. An eagle close to the camera fades out sooner, through `nearness` in `shader/sketch.ts`. Chimney smoke rises less, so a house's card is lower. A building's shadow is 1.9 times its height at most, from 2.2. `shader/aurora.ts` is drawn at 0.17 of the picture, from 0.2, to pay for the `cover`.
- **Steps** this entry, then the code, then a check in the app through a whole day.
- **Docs** `CHANGELOG.md`, `specs/content-parity.md`.
- **Measured** the largest share of the window over a day: Parked 0.147, from 0.196. Parked in a square window 0.196, from 0.218. 2D 0.061. Flight 0.159 at 965 seconds, from 0.252, as the drone passes low over the lake village.
- **Checked** in the app: Parked keeps its figures through a day, in 13 of 13 captures from mid-morning to night. Turned east and in Flight they stay too. The 4 checks pass.
- **Sooner in Flight** `CLOSEST` is 0.14 in Flight, from 0.18, and stays 0.21 in Parked and 2D. The first sweep of Flight held the camera still and missed that pass. A sweep must refresh `lean`, `pose` and `heading` too. This last change is measured in the render, not seen in the app.

### 2026-12-25 Real solids in place of paintings

- **Why** the owner said "they are quite unnatural. i want realistic buildings". Each building was a flat painting that kept one angle from everywhere, with thick outlines and large windows.
- **Changes** `shader/houses.ts` builds a house or a stave church from boxes with pitched roofs. Each pixel's line of sight is tested against them, so a building turns with the camera, has true perspective and is lit by the sun face by face. Its foot sinks into the slope, by the land's own depth.
- **Shadow** the same solids throw it: a spot on the ground is dark where the line toward the sun meets a solid.
- **Look** narrow trim, small windows, weathered boards, an annex on each house. Red, ochre and white stay, less loud.
- **Steps** this entry, then the solids and their shadows, then a check in the app.
- **Docs** `README.md`, `CHANGELOG.md`, the top of this spec.
