# Snow and rain that hang in the air during the flight

## One-pager

- **What** in the flight view the snowflakes and the rain hang in the world. They shift against the camera's motion.
- **Turn** a turn left slides the flakes right, as far as the stars slide.
- **Sideways and up** a move sideways or up slides the flakes the other way. Near flakes slide more than far ones.
- **Forward** near flakes spread out from the point the camera flies toward. Far flakes barely move.
- **At rest** with a still camera the fall, the gusts and the blizzard look as before.

## What it does for the person

The person watches the drone fly through falling snow. The flakes stay where
they are in the air, so the view moves past them. Before this change the flakes
were stuck to the screen and the same animation played at each camera position.

## How it works: modules, files, data

- **Travel** `shader/flight.ts` keeps 2 more texels in its `heading` buffer. Each frame `travelled` in `shader/travel.ts` adds the camera's step to the first: the part to the camera's right and the part forward. The second keeps the camera's last place.
- **Read** `FLOWN` in `shader/storm.ts` is the first texel. The snow reads it from there.
- **Why a sum** a turn changes which way is "right", so the travel can't be read off the camera's place alone. The sum follows the path.
- **Depth** `snowfall` in `shader/snow.ts` draws 4 layers. A layer's cell count per screen height is its depth: 24 cells is 4 world units away, 75 cells is 12.5 units.
- **Sideways and up** a step sideways or up shifts each layer by the same count of cells, 9 for a world unit. A near layer has bigger cells, so its flakes move further on the screen.
- **Turn** the layers take the camera's heading as the stars do, through `PAN`.
- **Forward** flying forward brings each layer nearer: its cells grow about the point (middle of the screen, the horizon's height). A layer that reaches the camera fades out and starts again at the far end.
- **Middle** a layer turns with the heading before it grows, so the growth alone would centre on a point off the screen. Each step forward adds its heading's share to the snow's sideways sum. That keeps the growth about the middle. The rain has its own sum without that share.
- **Rain** `rainAndLightning` in `shader/storm.ts` slides its streaks with the heading and with the travel, as one layer 6 units away.
- **Lightning** the bolt is drawn into the sky, before the far ranges and the land, so every ridge in front hides it. It keeps its place in the sky as the stars do. In the flight view the `heading` buffer's fifth texel keeps how far the sky had slid when the bolt struck (`struck` in `shader/travel.ts`). The flash that lights the whole view stays over the land.
- **Demo** `demo/drone/build.mjs` swaps the old snow for the same layers. `demo/drone/src/path.js` sums the travel along the route up to the Flight slider.

## Limits

- **Passes** the flight view is at its 24 passes, the route table included. The travel sits in a texel of a buffer the view already has.
- **Sharpness** the picture reads one more texel. The check gives 0.63, down from 0.64.
- **Demo** the Flight slider has no memory, so the demo sums along the route alone. The mouse lean shifts the point the layers grow about by up to 0.2 of a screen height there.
- **Rain forward** the rain doesn't spread out when the camera flies forward. Its streaks are noise without cells to grow.
- **Long flights** the sideways sum wraps at 4096 cells. On that frame the flakes swap places once.
- **Reduce Motion** the camera stays home, so the snow falls as in the fixed view.
- **Fixed view** `shader-fixed/veils.ts` already draws the snow and the rain at `nearPoint`, so they shift with the land there.

## Changes

### 2026-12-21 The snow moves with the flight

- **Why** the owner saw the same snow animation at each camera position. A move left has to slide the flakes right.
- **Changes** `shader/travel.ts` is new. `shader/flight.ts` gets the third texel. `shader/snow.ts` and `shader/storm.ts` read it. `scripts/build-shader.mts` lists the new engine. `demo/drone/build.mjs`, `demo/drone/src/path.js` and `demo/drone/src/page.html` mirror it.
- **Steps** the spec, the engines with the built files, the demo.
- **Checked** in the demo, between Flight 0.420 and 0.421 the camera moves left. The 4 layers shift right by 26, 14, 10 and 7 pixels of a 725 pixel high picture, nearest first. Between 0.1200 and 0.1206 the camera flies forward. The flakes at the left edge move 2 pixels left and those at the right edge 3 pixels right.
- **Docs** `README.md` where it describes the snow.

### 2026-12-22 The lightning hangs in the sky, behind the land

- **Why** the owner saw the bolt stuck to the screen while the camera turned, and drawn over the mountains in front of it.
- **Changes** `rainAndLightning` splits into `lightning` and `rainfall` in `shader/storm.ts` and `shader-fixed/storm.ts`. The flight view draws the bolt at `X + PAN`, from the place `struck` keeps in a fifth texel of `heading`. The fixed view draws it in the `heavens` buffer at `farPoint`, so it slides with the sky, half as far as the land. Both draw it before the far ranges.
- **Checked** `claude plugin validate .` compiles both shaders. The flight view keeps 24 passes and sharpness 0.63.
- **Limits** the demo pages keep the old bolt. In the fixed view the bolt is drawn at half size, so it is a little softer.
