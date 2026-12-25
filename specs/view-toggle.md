# View toggle

## One-pager

- **What** a button switches the backdrop between the fixed 2D view and the drone flight, so the person needs no `/flight`.
- **Where** the band above the prompt shows it from the first moment of a chat, and the desktop right-click menu has the same switch.
- **Same value** both write `isFlying`, the value `/flight` writes, so the view still lasts with the conversation.

## 2026-12-22 First version

- **Band** `hooks/views.tsx` draws the band even before the first turn. Then it holds only the view button. After a turn it holds the numbers, Dashboard, the view button and Hide.
- **Label** the button names the view it goes to: "Fly" in the 2D view, "2D view" in the flight.
- **Menu** a right-click with no link, selection or code under the pointer adds "Switch to flight" or "Switch to 2D view".
- **Code** `toggleFlight` in `hooks/backdrop.tsx` flips `isFlying` for `/flight`, the button and the menu row.
- **Hidden band** Hide still hides the whole band, the button too. `/band` brings it back, and the menu row stays.

## 2026-12-23 Three views in a dropdown, the sharp 2D engine back

- **Asked** the person liked the sharp 2D engine from before the 360° bake, and wants three views: 2D, Parked and Flight, picked from a dropdown. All three show the same set of things: the animals, both villages, the boats, the river.
- **Views** `view` in `hooks/backdrop.tsx` holds `2d`, `parked` or `flight` and lasts with the conversation. `2d` draws `./fixed.ts`. `parked` and `flight` draw `./sky.ts`, with `isParked` 1 and 0. The old `isFlying` value is read once, so a chat that flew opens on Flight.
- **Dropdown** the band above the prompt draws a `Select` labelled "View" with the three, from the first moment of a chat. The desktop right-click menu holds one row for each of the other two views. `/flight` goes to Flight, or back to 2D from Flight.
- **2D engine** `shader-fixed/` goes back to its state at `270a032`, the last before the bake all round: sharpness 0.94, a turn of about 100°, crisp trees. Its later fixes for the ring stay out, since the ring is gone.
- **Night glow** that engine read the Milky Way texture past the band's patch, into the star map's rows, which showed as a huge pale-blue glow over half the night sky. The clamp of `f6d074d` comes back with it.
- **One land** the flight's `dry` was the 2D `ground` word for word, with the lake, the river and the valley behind home carved in. The 2D build now reads `shader/terrain.ts` and `shader/noise.ts` themselves: an entry with a folder in the order of `scripts/build-shader.mts` is shared. `shader-fixed/terrain.ts` keeps only the standing camera.
- **Water** the 2D land light draws ground at the water's level as dark water that mirrors the sky, more at a glancing look. No tree and no forest floor stand in it. The water is baked with the land, so it holds still.
- **Cost** sharpness 0.93, was 0.94; memory 140.2 MB.
- **Figures** the flight's painting of one figure moves out of `crowd` into `shader/sketch.ts`, with no change to the flight. The 2D build reads `figure`, `canids`, `beasts`, `folk`, `houses`, `eagle`, `boats`, `places`, `roster`, `cast` and `sketch` from `shader/` themselves, so both views place and paint the same boats, eagles, rams, snow leopard, wolves, fox, bear, fishers, climbers, flag and villages.
- **2D pass** `shader-fixed/crowd.ts` draws the cast every frame into `figures`, a half-size layer on the baked land's frame, so `landUV` slides it with the land. Land or a tree nearer than a figure hides it. `shader-fixed/figurelight.ts` lights the figures as the flight's `pinelight` does. `shader-fixed/heights.ts` hands the cast the 2D height map, and `shader-fixed/terrain.ts` the camera's `AHEAD` and `RIGHT`.
- **What the 2D view shows** it faces north over about 100°, so it shows the lake, its boats and village, the fishers, the saddle's rams and snow leopard, the climbers and the beasts by the river. The valley village and its river boats stand behind home: Parked and Flight show them, turned round.
- **Cost** 2D sharpness 0.81, was 0.93; memory 135.5 MB. The figures take 0.43 ms a frame on a fast GPU. The flight stays at 0.51 and 155.4 MB.
- **Not checked** the engine draws only inside the Claude app, so the figures' look in the 2D view is checked there.
- **Not yet** the 2D view keeps its older drag: sideways pans and the wheel zooms, with no up or down tilt.
