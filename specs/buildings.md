# Buildings and their shadows

## One-pager

- **What** the village houses, the painted houses, the climbers' hut and both stave churches read as clean buildings, and each throws a shadow away from the sun.
- **Where** 2D, Parked and Flight, from the same files in `shader/`.
- **Why they looked garbled** the paint was kept as one packed number in a small picture. Reading that picture blended the numbers, so a blue wall beside a white frame gave red and yellow lines.
- **Fix** each figure is painted in real colors, straight onto the finished picture.
- **Limit** a house on the far shore is about 30 dots wide in the 2D view, so it shows walls, roof, door and windows and little more.

## What it does for the person

By day each house has two walls, a tiled or turf roof, white corner boards, a framed door and framed windows. The wall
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

## Limits

- **Order** falling snow, rain and fireflies in the flight are drawn before the figures, so they pass behind them. The 2D view lays its veil of weather over the figures.
- **Cover** the app drops a whole draw once its cards fill more than its `cover`. The cards now count at the picture's sharpness, so `cover` is 0.25 in 2D and 0.15 in Parked and Flight. At a sharpness of 0.51 that allows about 0.58 of the window.
- **Close by** a card that would fill the window fades out and is then left out. Cards off to the side are left out too. A sweep of the 21 minute flight peaks at 0.573 of the window, at 958 seconds, so the limit holds with little to spare.
- **Packed size** the flight sits just under 65,536 bytes. A new part needs an old one to go.
- **Sharpness** 0.70 in 2D, from 0.76. 0.51 in Parked and Flight, from 0.54. The app refuses a shader under 0.50.
- **Sun only** the moon throws no building shadow.

## Changes

### 2026-12-25 Clean buildings that cast shadows

- **Why** the owner said "buildings are poor quality, i don't see shades from them", and earlier asked for a realistic stave church.
- **Changes** `shader/figure.ts`, `shader/houses.ts`, `shader/sketch.ts`, `shader/crowd.ts`, `shader/cast.ts`, `shader/roster.ts`, `shader/pinelight.ts`, the figure files that use the colors, `shader-fixed/crowd.ts`, `shader-fixed/main.ts`. New: `shader/placed.ts`, `shader/figurelight.ts`. Gone: `shader-fixed/figurelight.ts`.
- **Steps** the spec, then the painting, then the shadows.
- **Cut** scalloped shingles are now plain rows, to fit the packed size.
- **Preview** the look by hour, by season and along the flight was checked in headless Chrome, with the shader turned into GLSL.
- **Docs** `README.md`, `CHANGELOG.md`, `specs/tree-shadows.md`, `specs/flight-life.md`.
