# Buildings and their shadows

## One-pager

- **What** the village houses, the town hall, the smithy, the stables, the pier, the climbers' hut and the stave church are real solids: they turn with the camera, each face takes its own light, and each throws a shadow away from the sun.
- **Where** 2D, Parked and Flight, from the same files in `shader/`.
- **How** a building is a few boxes with pitched roofs. Each pixel follows its line of sight to the first box it meets.
- **Style** the wooden houses look like those of Lofoten: red, ochre and white boards, narrow white trim, slate or turf roofs, a stone footing.
- **Limit** a house on the far shore is about 30 dots wide in the 2D view, so it shows walls, roof, door and windows and little more.

## What it does for the person

By day each house has board walls in red, ochre or white, small windows, a door, a chimney, an annex under its own gable and a
slate or turf roof. Houses stand along the village's road (`specs/village.md`). The faces toward the sun are light and the others are dark. The stave
church is dark tarred timber, modelled on Borgund's: an open gallery, aisles, a raised nave, a turret in two stages with a
spire, a chancel, an apse with its own turret, two porches and dragon heads. It stands about four times as tall as a house. A shadow of the same shape lies on the ground,
long in the morning and evening and short at noon. At night the windows glow, and in the cold the roofs are white.

## How it works: modules, files, data

- **Colors** `shader/figure.ts`. A material is a color.
- **Solids** `building` in `shader/houses.ts` tests the line of sight against up to 20 boxes, some under a pitched roof. `scripts/pack-parts.mts` holds their sizes and `shader/solids.ts` unpacks them. It keeps the nearest and paints the face hit: boards, trim, windows, door, footing or roof. Boards fade out where a pixel is larger than they are.
- **Ground** the land's own depth hides the foot, so a building sinks into its slope.
- **Cards** `shader/placed.ts` gives the corners of each card in the world: first one shadow per building and per beast, then every figure upright. A building's card is as wide as its boxes look from there, and no wider.
- **Shadow** the shadow is a card that lies on the ground, each corner on the land's height there. A spot on it is dark where the line toward the sun meets the building. Its edge is sharp by the wall and soft far from it, and the ground close round the foot is dark even with no sun. `shader/sunlight.ts` holds the way the shadows fall.
- **Shadow by the hour** its length is 0.9 to 1.9 building heights. It fades out as the sun sets. In the 2D view it also fades where a peak shades the ground.
- **Light** `shader/figurelight.ts` lights a figure by the hour, with the haze and the fog, for both views. The film grade isn't applied to figures in Parked and Flight, to keep the shader under the packed size.
- **Onto the picture** `crowd` in each view runs after `sky` and paints onto the finished picture. Nearer land and nearer trees hide a figure.

- **Through the haze** buildings stand in 0.8 of the haze of their distance: near the land's own, so they don't stand out like stickers.

## Done means

In app captures of 2D, Parked and Flight by day:

- **Houses** read as real Lofoten houses with walls, roof, door and windows.
- **The stave church** reads as dark tarred timber that stands out from the hill behind.
- **Shadows** fall from each building, away from the sun.

## Limits

- **Order** falling snow, rain and fireflies in the flight are drawn before the figures, so they pass behind them. The 2D view lays its veil of weather over the figures.
- **Cover** the app drops a whole draw once its cards fill more than its `cover`. It likely counts only the part of each card inside the window, as a share of the window: 0.15 allows about 0.15 of it. This isn't proven. In Parked over 130 seconds each capture with figures is at 0.152 or less and each without at 0.153 or more, but whole cards fit almost as well, and `specs/panorama.md` says off-screen parts count. `cover` is 0.1 in 2D and 0.22 in Parked and Flight. A figure's card ends at the window's edge, so both ways of counting stay under it.
- **Close by** a card that would fill the window fades out and is then left out. The fade is short: with a long one, two houses near the parked camera stayed half see-through. Cards off to the side are left out too. `CLOSEST` in `shader/sketch.ts` sets how near a card may come: nearer in Parked and 2D, where the camera stands still. Beasts have wide cards, so they go sooner.
- **Packed size** the flight sits just under 65,536 bytes. A new part needs an old one to go.
- **Sharpness** 0.70 in 2D and 0.50 in Parked and Flight. The app refuses a shader under 0.50.
- **Left out** smoke from the houses, the smithy has it, and the cross on the spire, to fit the packed size and the frame time.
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
- **Size** a stave church was about 6 times as tall as a house and is now about 4 times. Both are a little smaller.
- **Cost** `cover` is 0.18 in Parked and Flight, from 0.2, and 0.2 in 2D, from 0.25. A card is as wide as its building looks from the camera, and `CLOSEST` is 0.125 in Flight and 0.175 in Parked and 2D. 2D sharpness is 0.72, from 0.70.
- **Measured** in the render, the largest share of the window over a day: Parked 0.147, zoomed in 0.178. In Flight the parts inside the window peak at 0.169, at 965 seconds, under the `cover` of 0.18. Counted as whole cards, Flight goes over it in 2 % of a sweep, near 990 seconds, from 3 % of a sweep over 0.2 before.

### 2026-12-25 Borgund's church, and figures that don't vanish

- **Why** the owner said "objects occasionally disappear like I saw boats vanishing" and "stave church should be a replica of famous Borgund stavechurch".
- **Vanishing** the app drops the whole draw once its cards fill too much of the window. Cards now end at the window's edge, and a card outside the view is left out. In a narrow window a close figure goes sooner.
- **Church** the solids follow Borgund: an open gallery round the foot, aisles, a raised nave, a turret in two stages with a spire, a chancel with its own gallery, a round apse with a turret, a west and a south porch, and dragon heads on the ridge. The sources give no measurements, so the proportions are judged by eye. The apse is a box.
- **Solids as data** `scripts/pack-parts.mts` holds the solids in plain numbers and packs them into the stars' table. `shader/solids.ts` unpacks them once into a buffer. `houses` reads 20 boxes for a church and 4 for a house.
- **Paid for by** the 2D view's 15 faintest stars, since a shader's numbers have a cap.
- **Measured** in the render, the largest share of the window as whole cards: Flight 0.126 over 6,600 seconds, from 0.227. Parked 0.146, and 0.16 zoomed in at 1100 by 945 points. `cover` is 0.17 there and 0.18 in 2D.
- **Steps** this entry, then the code.
- **Docs** `README.md`, `CHANGELOG.md`, `specs/real-stars.md`, the top of this spec.

### 2026-12-25 Light, shade and paint of a real place

- **Why** the owner said "the shades are also so poor" and that the objects look like toys.
- **Seen** each wall had nearly the same light, sun and sky were one factor, shadows had one hard edge, and the houses stood in half the haze.
- **Changes** the sun and the sky light a face apart, so sunlit walls are warm and shaded ones cool. A shadow is sharp at the wall and soft at its far end. The ground is dark close to each wall. Paint is weathered, trim and windows are smaller, the chimney is slim. Houses take the haze of their place.
- **Files** `shader/houses.ts`, `shader/figurelight.ts`, `shader/sketch.ts`, both `crowd.ts`, `scripts/pack-parts.mts`.
- **Place** the houses move to the roads of `specs/village.md`. The painted village and its second stave church go.
- **Cards measured** in the render, as whole cards: Flight 0.163 over 6,600 seconds in 6 second steps, which missed a peak of 0.19 (`specs/village.md`), Parked 0.101, zoomed in 0.109, and 0.128 zoomed in at 1100 by 945 points. A card is left out by the picture's real lower edge, since many hung below it and still counted.
