# Panorama

## One-pager

- **What** a sideways drag on the bare backdrop turns the camera all the way round, in both views, with a fling that coasts and slows.
- **Why** the drag pan of `specs/wheel-zoom.md` stops at the scene's edge: 0.15 radians in the flight, about a quarter of the width in the fixed view.
- **Phase 1, flight** the heading turns freely. The land outside the mapped world fades to a low plain, and the far ranges close into one ring with no seam behind.
- **Phase 2, 2D view** the 2D view draws the flight's scene with the drone parked at home, so it turns all the way round too. The older sharp fixed scene stays in `shader-fixed/` and `hooks/fixed.ts`, built and checked, not drawn.
- **Limits** the flight shader packs close to the engine's 64 KB and 160 MB caps, so each step stays small and is checked with `claude plugin validate`.

## 2026-12-22, phase 1: the flight turns all the way round

### What it does for the person

The person presses on the bare mountains and drags sideways. The drone turns
with the drag, as far as they like, all the way round. Let go mid-drag and the
turn coasts on and slows over about a second. Behind the home view lies a low
plain, with the far ranges standing round the whole horizon.

### How it works: modules, files, data

- **Spin** `shader/drift.ts` keeps a turn in texel 6 of `lean`: x the radians turned, unbounded, y its speed. While a press is held the speed follows the drag, 2π for a drag over the whole width, eased over 0.06 s. After release it eases to 0 with a time of 1.1 s. The drag no longer moves the pan in the flight: the mouse lean stays as it was.
- **Heading** `pose` in `shader/flight.ts` adds `SPIN` to the heading. `TURN` takes the cosine and sine of the heading itself, since the camera no longer stays within a quarter turn of north.
- **Maps** `atlas` and `heights` cover x -28 to 28 and z -4 to 36. Past them `heightsAt` and `atlasAt` fade, over the last 3 units, to a level plain at 0.2: no forest, the normal straight up. The pines, the lake and the village stand inside the maps, so they need no change.
- **Far ranges** `shader/ranges.ts` puts each range on a circle round home. Its crest comes from the angle round that circle, so it had a seam behind. Near the back the crest now blends with the same crest a full turn on, so both sides meet.
- **Sky** the flat layers slide with `PAN`, 1.5 times the heading, with no wrap: a full turn brings other clouds, not a jump.

### Limits

- **Behind** see the next entry: mountains and a valley now stand there.
- **Fixed view** keeps its old pan until phase 2.
- **Demo pages** keep the old turn.

## 2026-12-22, phase 2: the 2D view parks the flight

- **Choice** the fixed scene's land is one picture about 100° wide, from a height map that looks north only. All 360° at its sharpness takes about 3.6 times the columns, past the 160 MB cap. The person picked the parked flight over a softer polar rebuild.
- **How** `hooks/backdrop.tsx` draws `./sky.ts` in both views and gives it `isParked`, 1 in the 2D view. `flown` in `shader/flight.ts` then holds the route at home, as Reduce Motion does. The lean, the zoom and the spin work as in the flight.
- **Cost** the 2D view loses the real stars of `specs/real-stars.md` and some sharpness: the flight's shader has no room for the star map under its 64 KB. The person chose this knowing it.
  The real stars came back to the flight, and so to the 2D view, on 2026-12-22 (`specs/real-stars.md`).
- **Kept** `shader-fixed/` and `hooks/fixed.ts` still build and pass the check, for a later return.

## 2026-12-22, mountains all round and a valley behind

- **Seen** the person turned round and saw a straight stitch and an empty plain. The stitch was the plain past the map jumping from 0.4 to -4 at z 30.
- **Ring** `dry` in `shader/terrain.ts` measures how far out a point lies as `max(|z|, |x| - 2)`, so the range and its drop stand all round home. Ahead nothing moves, since there z is the larger.
- **Valley** behind home `gorge` lays a flat floor at 0.55 winding south between walls that rise to about 3.5 in under a unit, with a dome of 4.8 at z -23, its face cut sheer toward home. It blends in from z -2 to -8 within 12 to 20 of the axis. Past z -27 it drops away for the far ranges.
- **Maps** `atlas` and `heights` now cover x -32 to 32 and z -32 to 36, at 1792 by 1920 and 1200 by 1280. A texel is 0.036 across in the atlas, 0.027 before. Past the maps the land is -4, where it has already dropped, so the edge shows no seam.
- **Size** the flight shader sits at the engine's 64 KB code cap. The valley takes only sines and one dome. The pines' slope comes from the atlas's normal and the figures stand on the height map, in place of more reads of the land.
- **Cost** sharpness 0.55 before and 0.53 after, memory 144.8 MB before and 154.2 MB after, of 160.
- **Not yet** no trees stand in the valley: the grove covers the land ahead only. No waterfall falls from its walls.

## 2026-12-22, a richer valley with trees, and steady faces

- **Asked** the person found the valley too plain and asked for a more varied shape, trees and more things in it. A screen recording then showed the dome's sheer face and the walls shimmering as the camera turned.
- **Shimmer** each column of the picture finds where its ray meets the land. On a face near vertical, that point moves a lot for a small turn, so the face flickers. The old valley's walls and its cut dome rose about 15 to 1. Every face of the new one stays under about 4.5 to 1, and each part joins the next smoothly: the east and west walls blend across the floor and the dome rounds off with no hard edge.
- **Shape** `gorge` in `shader/terrain.ts` now winds a meadow floor between walls that rise from scree fans in ledges cut by grooves. A prow juts from the west wall at z -9, a row of spires stands out from the east wall near z -11.5, side canyons notch the walls at z -16.5 and -20.5, and hanging valleys dip the rims at z -6.5 and -13.5. Ridged shoulders climb past the rims into the snow, and a dome cut on its home face closes the head at z -23.5. The rims take their roughness from the hills' noise, so the gorge adds no noise of its own.
- **Trees** `grove` in `shader/pines.ts` holds a second grove of 72 by 71 trees, from x -9 to 9 and z -24.6 to -7.2, in its rows 71 to 141. `stand` in `shader/forest.ts` lets trees grow there. The trees ahead are as they were.
- **One draw** a draw holds at most 65536 corners and a shader at most 24 passes. So `cards` draws each tree on one triangle twice the card's size in place of a 4-corner card, and both groves go in the same draw. The tree and its shadow are drawn by shape, so the extra corner of the triangle stays clear.
- **Size** the land is written into the shader at each call. `atlas` called it six times and now calls it twice: its four neighbours in one loop, and the land seen from the bed and the water's level (`flood`). That freed the room for the valley.
- **Kept** the whole first scene stays: the lake village, the fishers, the beasts, the boats, the climbers and every tree ahead.
- **Cost** sharpness stays 0.53, memory 154.6 MB of 160, the trees' draw 1.24 ms on a fast GPU.

## 2026-12-22, a Norwegian village in the valley

- **Asked** the person asked for a Norwegian-looking village with a stave church in the valley, with bright red and yellow houses.
- **Where** figures 29 to 34 of `cast` stand on the valley floor round `HAMLET` in `shader/terrain.ts`, x -0.67 and z -14.3: four houses either side of the way and the stave church in the middle. `stand` in `shader/forest.ts` keeps trees 1.2 to 2 units off it.
- **Houses** `house` in `shader/houses.ts` takes kinds 10 and up as the valley's houses: walls in turn bright red and yellow, turf-dark roofs, white under snow.
- **Church** `stave` draws tarred timber with three tiers of steep shingled roofs, each smaller than the one below, dragon heads curling up from each gable end and a pointed spire. Its windows glow by night.
- **Paints** `shader/figure.ts` adds two materials, `BRIGHT` red and `YELLOW`, as 10 and 11. The shade then runs to about 1.17; the trees' picture is 16-bit float, so it holds it, and nothing reads a figure's shade past 1.4 as snow.
- **Size** `shoreAt` in `shader/places.ts` searched the shore in two loops, each writing the land out once. One loop now does both, which made room for the church.
- **Kept** every figure of the first scene stays.
- **Cost** sharpness 0.52, was 0.53; memory 154.6 MB; the figures' draw 0.47 ms on a fast GPU.

## 2026-12-22, the trees put back as they were

- **Seen** after the valley grove shipped, no tree showed anywhere in the app, though the check passed.
- **Cause** the one change to the trees' draw: each tree on one triangle of 3 corners, in place of a card of 4, to fit both groves under the 65536 corners of a draw. The engine's check takes it, but the app drew no tree.
- **Fix** `shader/pines.ts` and `shader/forest.ts` are back as they were before the valley grove: 4-corner cards, the belt ahead only. Every tree of the first scene shows again.
- **Next** trees in the valley need a way the app is seen to draw before it ships: a shader has no room for a second draw under its 24 passes, and one draw of 4-corner cards holds 16384 trees, 16188 of them the belt's.

## 2026-12-22, the 2D view draws its own scene again

- **Seen** the person found the 2D view had lost the trees and the detail of the old 2D scene. The parked flight sees the land from home with nothing close by, and draws the flight's coarser land.
- **Asked** the 2D view shows everything the old 2D scene showed, from the same code, with a 360° turn added, not a rewrite.
- **Now** `hooks/backdrop.tsx` draws `./fixed.ts` again in the 2D view, with `isReturning` and `zoom`, as before phase 2. The flight keeps `./sky.ts`, its valley and its village.
- **Next** the 360° turn goes into `shader-fixed/` itself, keeping its engines.

## 2026-12-22, why the 2D scene can't re-bake as it turns

- **Asked** the person picked a re-bake: the 2D scene's own layers baked again for the new direction as the view turns.
- **Once** a `once` buffer runs only at the start and at a new size, and may not read values or a moving buffer, so it can't bake again for a new heading.
- **Every frame** a buffer that keeps its last result unless the heading moved is charged its full bake by the engine's check, since the check can't know the branch. With the nine bakes made so, the check refused the scene: sunlit alone costs 57 ms a frame on a fast GPU, over the 10 ms cap.
- **Slices** a body-less buffer can take a shapes pass that bakes a slice each frame, charged by its `cover`. Five layers done so take the scene to exactly 24 passes, and each re-bake would sweep across the land over about half a second.
- **Measured** in a worktree thrown away after: 108.9 MB and the refusal above.

## 2026-12-22, plan: the 2D scene baked once all round

- **Asked** the person picked one softer ring: the 2D scene's own code and engines, baked once all the way round, smooth to turn, less sharp than today.
- **Projection** `view` in `shader-fixed/terrain.ts` becomes cylindrical about the heading: x on screen is an angle, y the rise over the horizontal distance, as now at the middle. The layers are baked by angle, so a turn only slides the reading point.
- **Strips** a buffer is at most 2048 texels a side, and a full turn is about 5.9 window widths. So each baked layer holds the ring as three strips of 120° stacked down the buffer, each with a little overlap so the filter does not bleed across a join. `bakedView` maps a texel to its ray; `landUV` maps a screen point to the strip that holds its angle.
- **Height maps** `heights`, `reachNear`, `reachMid` and `skyline` take columns by angle, all round, in place of x over z. `heightAt`, the relief march and the pines read them by angle.
- **Land all round** `ground` measures how far out a point lies as `max(|z|, |x| - 2)`, as the flight does, so the range stands all round home; ahead nothing moves.
- **Turn** `shader-fixed/drift.ts` keeps the drag's pan with its coast as an angle, unbounded. The land, the summit clouds and the summits wrap with the turn. The sky, the aurora and the clouds slide with it, as in the flight.
- **Cost** the same memory as today at about half the sharpness on each axis, since a turn is 3.9 times the area the layers hold now.
- **Order** land first, checked on screen, then the sky.

## 2026-12-22, the 2D scene turns all the way round

- **Built** as planned above: `bakedView`, `bakedAt`, `BAKE` and `TEXEL` in `shader-fixed/terrain.ts`, the height maps at 2048 columns by angle, the relief march and the pines by angle and ground distance, the tree shadows' sun side by the texel's own ray, texel 6 of `lean` for the turn, and `HEADING`, `SHIFT` and `around` in `shader-fixed/pan.ts`.
- **Sky** the heavens, the stars, the aurora and the veils' haze take `turnedBy(view(..), HEADING)`. The far ranges, the summit clouds and the lens clouds take their place across through `around`, so they come back after a full turn; the lightning, the meteors and the mist slide with `SHIFT`.
- **Cost** sharpness 0.61, was 0.94; memory 123.3 MB, was 141.5; frame time the same.
- **Fixed** a pale wedge showed in the sky: a ray above the highest rise a strip holds read on into the next strip, and drew land from 120° away there. `bakedAt` now answers such a ray as sky.
- **Not yet** the far ranges' crest may show a step behind, where `around` wraps.

### 2026-12-22 16:08: red trees in the 2D ring

The tree light still found a tree's distance as `z / rd.z`, the screen's forward axis. In the ring the baked ray points all round, so trees to the sides and behind got a huge or negative distance, and the haze mix overshot into red. The distance is now `z / length(rd.xz)`, and the tree's ground point is `rd.xz * t`.

### 2026-12-22 16:20: the pale wedge in the sky

The Milky Way texture holds one patch of the band, and the star map's rows sit below it in the same texture. A ray off the patch read past its edge into those rows, which drew as a pale wedge with straight sides. The fixed view only showed it once it turned all round. `milkyWay` now clamps the read to the patch, in `shader-fixed/` and `shader/`.

## 2026-12-22, trees all round home in the flight

- **Asked** the person asked where the trees went and wants every object of the 2D view in the flight too.
- **Compared** both views, object by object:
  - **Trees** the 2D view stands spruce in rings 7.5 to 22.4 units round home, all the way round. The flight's `grove` covers only the belt ahead, x -28 to 28 and z 6.4 to 23.4, so the sides and the valley behind stand bare.
  - **Tree shadows, fireflies, wisps** both views have them. The flight's fireflies and wisps sit on a world grid, so they show wherever the camera looks.
  - **Cumulus layer** the 2D view's `clouds` lays a cloud deck with body over the sky. The flight has cirrus, lens clouds, summit clouds and the storm deck, but no cumulus layer.
  - **Peak shadows** the 2D view's `shadows` lets the peaks shade each other and the valleys as the sun moves. The flight lights each point by its own slope only.
  - **The rest** sky, sun, moon, stars, Milky Way, meteors, aurora, rainbow, rain, snow, lightning, fog, far ranges and the film grade are in both.
- **Plan** the grove is baked once, 228 by 196 trees on the same lattice, from the valley at z -24.3 to the range at 23.8. One draw of 4-corner cards holds 16188 of them, 71 rows, so each frame the draw takes the 71 rows in front of the camera. A tree's place and draws come from its cell in the world, so it stays put as the rows slide. The belt ahead keeps its rows' draws, so its trees stand where they did.
  - **Window** it starts 3 behind the camera when it faces north and ends 3 behind when it faces south, centred when it faces east or west. A window that would cover the bare middle round home, z -6.4 to 6.4, slides past it toward the trees, three times as fast as the camera, so far rows come in one at a time and the belt ahead is exactly today's while the camera is home.
  - **Ring** `stand` grows trees where `max(|z|, |x| - 2)` lies from 6.4 to 23.4, the same measure as the range's ring. Ahead that is z, as before, so the belt ahead keeps every tree.
  - **Village** the painted village in the valley, round x -0.67 and z -14.3, stays clear of trees.
  - **Room** the code cap had no room for the rows' choice in the draw. The grove now keeps each tree's height, so the draw works it out no more, and `groveRow` in `shader/flight.ts` picks the rows once a frame, into the `heading` texel that keeps where the camera was.
  - **Cost** sharpness 0.51, was 0.52; memory 155.4 MB, was 154.5; the trees' draw 1.36 ms on a fast GPU, was 1.27.
- **Later** the cumulus layer and the peak shadows don't fit the flight's code cap today, and wait for room.

## 2026-12-23, a gentle valley in place of the Yosemite gorge

- **Asked** the person found the granite gorge behind home too big and strange, and wants it gone, in Parked and Flight.
- **Now** `gorge` in `shader/terrain.ts` lays a meadow floor at 0.5 along `midline`, about 3.6 wide, with forested slopes that rise smoothly over 6 units to the ring's mountains. A slope closes the head past z -18. The prow, spires, side canyons, hanging valleys and the dome go. Every slope stays under about 1 to 1, so the trees can stand on it.
- **Kept** the river behind home, its four boats and the painted village with its stave church stay where they were, on the floor.
- **2D view** it faces north, so it shows no change.

## 2026-12-23, a sideways drag turns the view anywhere

- **Seen** a sideways drag turned the view only sometimes: it counted only where no part of the app lay under the pointer, so a press on a message card did nothing.
- **Asked** the person picked a drag that turns the view anywhere.
- **Now** both `drift` engines sum every held press into `sweep`, over the app's parts too, and the spin in Parked and Flight and the pan in the 2D view follow it. The up or down tilt and the zoom still take only presses on the bare backdrop, so selecting lines of text doesn't tilt the view. Selecting text sideways turns it.

## 2026-12-24, why the flight shows no trees

- **Seen** Parked and Flight show no trees, though the validator accepts the tree draw.
- **Found** in the desktop app (19.56994.1, macOS 27.2.1) a `shapes` draw shows only while it holds about 170 corners or fewer. Tests with tiny shaders: 30 and 42 cards draw, 64 and 100 cards draw nothing, as strips or as triangles. 100 points draw and 16,188 points don't. The trees are 16,188 cards, and the figures 42.
- **Tools** the tests and the switch that shows them without a reload sit on the `debug-probes` branch: a Bash call that names `AURORA_PROBE=<n>` picks a probe shader, and a window capture shows the result.
- **Open** how to draw the forest within that limit.

## 2026-12-24, the flight's trees are back

- **Cause** the corner count above was the wrong reading. A `shapes` draw states its `cover`, how many windows of 1512 by 945 points its cards fill, up to 8, and the app drops the whole draw once the cards fill more. The validator charges for the stated `cover` and doesn't check it. The test draws stated a small `cover`, so more cards went over it.
- **Why the trees went over** a tree close to the camera made a card many times the size of the view, and each card was stretched again to hold its shadow. The draw stated a `cover` of 1.
- **Tried** a search per pixel through `grove` cost 49 ms a frame, against about 1.4 ms to spare. 40 full-screen layers, one per row of trees, fill 40 windows and didn't draw.
- **Now** `cards` in `shader/pines.ts` states a `cover` of 2, hides a tree nearer than 0.6 or off to the side of the view, and no longer stretches a card for a shadow. Measured in Parked with red test pictures: a `cover` of 1 draws no trees, even with trees hidden up to 2.5 away, and a `cover` of 2 draws them.
- **Cost** each window of `cover` costs 0.5 ms on a fast GPU. To pay for it the aurora is drawn at 0.2 of the picture, from 0.22, and the cloud heaps at 0.3, from 0.33. The flight has no tree shadows on the ground, and `shader/treeshadow.ts` is gone. The 2D view keeps its own.
- **Open** a larger window fills more of the `cover`, so a very large window can still lose the trees. Tree shadows in the flight.

## 2026-12-24, fill the empty land, first step

- **Seen** after each reload the scene is winter for 25 minutes: the snowline sits at 0.7, so the whole valley is snow and the trees are white on white. The person calls it a wasteland.
- **Now** a session starts in summer: `shader/seasons.ts` counts the seasons from summer, so the meadows are green, the snow sits high and the forest reads. Autumn follows after 5 days of 5 minutes, then winter.
- **Cards** a conifer's card in `shader/pines.ts` narrows to 0.3 of its width at the top, since `treeshape` paints no wider there. The cards fill about a third less of the draw's `cover`, which leaves room before the app drops the draw.
- **Next** move the parked camera nearer the lake and the village, then more houses, a gorge and a second river, each checked by a window capture.

## 2026-12-24, the trees hold at any window size

- **Seen** in a window of 1920 by 1050 the trees were gone again, with the boats and the town in place.
- **Found** the app counts a draw's fill in the texels of the picture it draws into. `pines` was half the window's size, so a larger window filled more of the `cover`. Measured with red test pictures at that size: the half-size picture drew no trees, a picture fixed at 720 by 450 drew them.
- **Now** `pines` in `shader/pines.ts` is fixed at 640 by 400, so the fill doesn't change with the window. In a very large window the trees and the figures are a little softer.

## 2026-12-24, Parked stands at the lake

- **Seen** in daylight the trees draw, in summer green. From home the village is 11 away, so its houses are a few pixels and the valley in front reads as empty.
- **First try** Parked at (-0.2, 0.8, 9.45), 2.4 from the village: the summits behind the village filled the whole view with rock and left no sky.
- **Now** Parked stands at (2.4, 0.8, 9.6), the east end of the flight's low run over the lake, and looks back west along the water: `pose` in `shader/flight.ts`. The village is 4.5 away, down from 11, and the left summit behind it sits 6.8 away. `DIP` in `shader/drift.ts` raises the Parked view by 0.08, so the view holds the village just over the prompt and the summit under the top. Flight still starts from home.
- **Checked** by a window capture in daylight: the houses and a sailboat are close and clear above the prompt. Facing -1.2 the flank of the right summit filled the right two thirds of the view, so Parked faces -1.35: the village sits right of the middle, and the lake and the sky take the middle and the left.

## 2026-12-24, more houses round the lake

- **Asked** the person picked more houses as the next step for the empty land.
- **Now** the cast holds 54 figures, up from 42. Figures 42 to 47 are houses along the lake's far shore east of the chapel, from x -0.5 to 2.25, and 48 to 53 are houses on the near shore, from x -2.6 to 1.15: `shoreOf` in `shader/roster.ts` and `cast` in `shader/cast.ts`. They stand at the water's edge as the village does, plain and painted in turn. The 2D view draws the same cast, so it gets them too.
- **Not checked yet** how they sit on the banks, seen from Parked.

## 2026-12-24, a detailed stave church and finer houses

- **Asked** more beautiful houses and above all a realistic, very detailed stave church.
- **Church** `stave` in `shader/houses.ts` is redrawn from its long side, after the churches of the Sogn valleys: a stone footing, the gallery with an arcade of ten openings, the nave with five round lit windows, the raised roof with three openings, a ridge turret with a spire and a cross, the apse with its own roof, a porch with a light portal and bargeboards, and dragon heads at both ends of the two upper ridges. Every roof is shingled in scalloped rows, and every wall shows its upright staves.
- **At the lake** the white chapel of the lake village is gone: figure 28 is the stave church, 0.32 tall, so it stands in the Parked view. The river village keeps its own.
- **Houses** each window has a white frame with a bar across and one down, each door a white frame, the walls show their courses of logs, and a box of red flowers hangs under each window of the long side.
- **Limits met** a shader holds 16,384 bits of different numbers and 65,536 bytes of code. The church is drawn on a grid of 50 to the unit in whole numbers, and its three tiers, its roofs and its dragon heads are loops. The flight fits at 16,077 steps and failed at 16,155. To make room the chapel went, and so did the tree shadow's part of `shader/pinelight.ts`, which no draw fed any more.
- **Not checked yet** how the church and the houses look in the app.

## 2026-12-25, a forest that holds in every view

- **Asked** the trees disappeared in some views and showed in others. They have to be stable and visible far away.
- **Cause** the app drops the whole tree draw once its cards fill more than its `cover`. A card's fill falls with the square of its depth, so a few trees close to the camera cost as much as the rest of the forest. Trees were drawn from a depth of 0.6, and trees up to 1 unit outside the view at each side still counted. A view over thick forest, such as Parked turned to a wooded shore, went past `cover` and lost every tree.
- **First try, wrong** trees from a depth of 1, a narrower margin at the sides and far trees drawn 2 percent taller per unit of depth. The fill was an estimate. In the app every tree vanished.
- **Measured** with test pictures that paint trees red, switched from a Bash call, and red pixels counted in captures of the window. In Parked: the first try 1 pixel, the plain forest about 49,000, the plain forest at 1.5 times the card area 1. A far tree counts as much as a near one, so the larger far trees took the draw past `cover`. A 512 by 320 tree picture lost the forest at its own size and drew it at half size, so a smaller picture is no way out. A larger one costs frame time: 800 by 500 adds 0.42 ms and 1024 by 640 adds 1.16 ms, over the 10 ms cap. In Flight the draw stayed alive: after the climb the forest sits along the bottom edge.
- **Now** in `shader/pines.ts` trees keep their real size and are drawn from a depth of 1.5. A tree is left out when it is more than its own card's width outside the view, or above or below the picture. The tree picture stays 640 by 400. At that point Parked still failed at 1.21 times the card area, so a conifer's card is narrower at the foot (0.9 of its width) and one tree in six is left out. Both only lower the fill.
- **Checked** in the app: normal trees show in Parked after a reload. The margin after the last two cuts is an estimate, about 1.6 times, and is not measured.
