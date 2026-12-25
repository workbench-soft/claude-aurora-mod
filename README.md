# Aurora

A mod for Claude Code and the Code tab of the Claude desktop app. It draws a
living mountain scene behind the chat and adds a session dashboard.

- **Backdrop** an aurora and the Milky Way over snowy mountains, drawn on the GPU.
  Parked and Flight show the 84 brightest real stars, so Scorpius and Sagittarius stand by the
  Milky Way's core. The 2D view's sharp scene holds 177 (`specs/real-stars.md`). A day lasts
  5 minutes and a season lasts 5 days. Each day has its own weather: clouds
  with volume (`specs/clouds.md`), god rays (`specs/god-rays.md`),
  fog, storms with lightning, rainbows, snow and blizzards. Now and then a ball
  of lightning floats low through a storm, and on some nights a pale wandering
  light drifts over the forest (`specs/night-lights.md`).
- **Three views** picked from the View dropdown above the prompt: a sharp 2D
  view (`shader-fixed/`) that pans, leans and zooms, on the flight's own land
  with the flight's own figures (`shader/terrain.ts`, `shader/cast.ts`), the flight's
  scene with the drone parked over the lake, and the drone flight (`specs/view-toggle.md`).
  The three show the same lake, river, waterfalls, six kinds of trees, figures, seasons and weather,
  each placed and painted by one file in `shader/`. The list by thing is in `specs/content-parity.md`.
- **Life in every view** boats sail round the lake. An eagle sometimes sweeps
  past close to the camera. On the lake's far shore a fishing village stands on a low
  headland: red, ochre and white houses along a gravel road, red cabins on posts at the
  water, a town hall on a square, a smithy, stables with a paddock, carved wooden gods, a
  wooden pier with rowing boats, hay fields and a stave church like Borgund's
  (`specs/village.md`). A farm stands east on the same road. Three rams graze over the
  road, a bear walks the water's edge, a snow leopard prowls the slope at the lake's east
  end, a wolf pack trots by the farm and two foxes hunt mice. Fishers cast from the pier.
  The buildings are solids that turn with the camera, and the beasts, people and boats are
  pictures of 3D bodies. By day they throw soft shadows away from the sun
  (`specs/buildings.md`). Three climbers leave their hut, climb the left summit over six
  days and plant a flag, and the drone then rounds it. The plan is in `specs/flight-life.md`.
- **Hidden finds** old Norse shrines and small surprises appear across the landscape.
  Some only appear on certain days. Try a different flight route to see more.
- **Mouse drift** the camera wanders slowly by itself and leans toward the
  mouse, with the weight of a real camera.
- **Film look** haze by distance, a thin mist in the valleys, a soft glow
  around the sun, eased whites and dark corners, so it reads as a film frame.
- **Terminal scene** in the terminal's fullscreen layout, soft aurora curtains, stars, shooting stars and a moon with seas over pines and two ridges, with clouds by day, through the same 5 minute day as the desktop, drawn in the blank cells behind the chat (`specs/terminal-scene.md`).
- **Theme** dusk colours and soft message cards.
- **Band and pane** the last turn's numbers above the prompt, and a live
  session dashboard.

## Enable it in 2 steps

1. Run these two lines once, in any terminal:

   ```sh
   claude plugin marketplace add ~/Development/claude-aurora-mod
   claude plugin install aurora@aurora-local --scope user
   ```

2. Open a new session in Claude Code or in the Code tab of the Claude desktop
   app. In a session that is already open, type `/reload-plugins`.

The backdrop then shows the 2D view behind the chat. The View dropdown in the
band above the prompt picks 2D, Parked or Flight, and the desktop right-click
menu has a row for each other view. `/flight` goes to Flight, or back to 2D
(`specs/view-toggle.md`). To turn
it off, run `claude plugin disable aurora@aurora-local`, and `enable` to turn
it back on.

## Commands

| Command   | What it does                                          |
| --------- | ----------------------------------------------------- |
| `/flight` | Turn the drone flight on or off. Off shows the 2D view. The band's View dropdown also picks Parked |
| `/aurora` | Open the session dashboard pane                       |
| `/band`   | Show or hide the last turn band                       |

## Mouse drift

The camera answers the mouse, with the weight of a real camera.

- **Look** the camera looks a little toward the pointer. Most of the move
  comes within half a second, and the rest eases in over about 5 seconds.
- **Edges** with the pointer in the outer part of the window the camera keeps
  panning that way, also while the mouse rests there. It slows to a stop at
  the scene's limit and stays there.
- **By itself** left alone, the camera floats back over a minute or so and
  wanders slowly.
- **Where the mouse comes from** the app gives the shader its pointers. The
  `drift` engine in `shader/` and `shader-fixed/` reads the first one and
  keeps its state in three texels between frames. The app drops a pointer
  that rests, so the engine keeps the mouse's last place.
- **Reduce Motion** the drift is off.

## Wheel zoom

Press on the bare mountains, where no part of the app covers them, and drag
up or down to tilt the view in Parked and Flight: down looks up at the sky, up brings the land
back. To zoom there, tap and press again at once, then drag: up flies forward,
down flies back. The 2D view keeps its older drag, with no tilt. Drag sideways to pan,
and let go mid-drag to fling it: the pan coasts on and slows over about a
second. The sideways drag turns the camera all the way round in Parked and Flight,
past mountains all round home and a gentle wooded valley behind it, with the far ranges round the whole horizon
(`specs/panorama.md`). A drag over the whole
window's height goes from home to the end. Scrolling the chat back also takes the camera back with it, to the farthest at the
first message, and scrolling to the foot brings it home. The wheel over the
band above the prompt also brings the camera closer or takes it farther. The
plan is in `specs/wheel-zoom.md`.

- **Chat scroll** the app gives a mod no scroll offset, so `hooks/scroll.ts`
  counts the messages after the last one on screen (`onScreen`), as a share of
  all of them. The desktop app sends no `onScreen` and no band wheel yet, so
  there only the drag works.
- **Drag** the shader reads presses from `pointers` in both `drift.ts`
  engines. Texel 5 of `lean` keeps the zoom in x, whether the press zooms in
  y and the tilt in z.

- **Where** the app gives the backdrop no wheel, and the wheel over the chat
  scrolls the chat. A `ui.scroll` hook on the band hears it, so the band must
  show (`/band`).
- **Flight** the drone moves up to 1 forward along its heading, or 3 back and
  0.9 up, eased over about half a second (`DOLLY` in `shader/flight.ts`).
- **2D view** (`shader-fixed/`) the land comes up to 1.35 times closer or shrinks to 0.8,
  and the sky moves half as much (`shader-fixed/pan.ts`). Far, the land shrinks
  toward the window's bottom, where its baked edge is.
- **Lasts** with the conversation, like `/flight`.

In the 2D view a sideways drag pans about a quarter of the width and the
mouse leans the view a little (`shader-fixed/drift.ts`). Its land and trees
are baked once, 50 % wider than the window, at full sharpness
(`bakedView` in `shader-fixed/terrain.ts`). In the flight view the camera turns up to 0.15
radians and rises or sinks up to 0.07 (`shader/flight.ts`).

## How the backdrop starts

A new chat opens on the stars, then the camera tilts down to the mountains.
The plans are in `specs/sky-first-start.md` and `specs/resume-view.md`.

- **Still picture** the Svg under the shader (`SCENE` in `hooks/scene.ts`) is
  a starry sky alone, with no aurora and no land. So no other scene shows
  before the live one, and a weak GPU shows only the stars.
- **Fade** the shader's first frame is clear and the picture fades in over
  1.2 seconds, so the swap from the Svg shows no jump.
- **Tilt** the horizon starts 0.8 of a screen height under its place and
  rises over 6 seconds (`DIP` in `shader/drift.ts` and
  `shader-fixed/drift.ts`).
- **Resume** a chat that opened the backdrop before opens on the mountains,
  in the view it showed last. `isOpened` and `isFlying` last with the
  conversation, and the shaders read `isReturning` from their `values`.
- **Reduce Motion** the land stands from the first moment, with no tilt.

## Snow and rain in the flight view

The flakes and the rain hang in the air, so the view moves past them. The plan
is in `specs/snow-in-flight.md`.

- **Travel** `shader/travel.ts` sums the camera's steps to its right and forward, frame by frame, in a texel of the `heading` buffer.
- **Snow** each layer in `shader/snow.ts` has a depth. Near flakes shift more than far ones, and they spread out as the camera flies forward.
- **Rain** the streaks in `shader/storm.ts` slide with the heading and against the camera's way.
- **Lightning** the bolt strikes in the sky behind the land and keeps its place there, so a turn left slides it right. Ridges in front hide it, in both views.

## Demo pages

Both pages are browser copies of the renderer, with sliders for the time of
day, the season and the weather. Open them in Chrome:

- `demo/drone/aurora-drone.html` the drone flight. Press Fly, or drag the
  Flight slider. Move the mouse over the picture to lean the camera.
  The page opens with the same fade and tilt. `?tilt=3` holds the opening at
  3 seconds, and a slider's key sets its value, such as `?ph=0.02` for night.
- `demo/fixed-view.html` the fixed view.

The flight page is built from `demo/drone/src/` and `demo/base/fs.glsl` by
`node demo/drone/build.mjs`.

## Install

The repo is its own marketplace, named `aurora-local`. Run both lines once,
from any folder:

```sh
claude plugin marketplace add ~/Development/claude-aurora-mod
claude plugin install aurora@aurora-local --scope user
```

- **Claude Code** each new `claude` session loads the mod. The GPU backdrop
  draws on the desktop app alone. In a terminal, switch to the fullscreen
  layout with `/tui`, and the terminal scene shows behind the chat instead.
- **Claude desktop** each new session in the Code tab loads the mod, since
  the app reads the same user plugins. A session that is already open picks
  it up after `/reload-plugins` or a restart of the app.
- **Another machine** copy or clone this folder there, then run the same two
  lines with its path.

## OpenCode Desktop

Aurora opens the existing flight scene in a session panel on builds with GUI
plugins and the embedded browser. In a session, run `/aurora` or select
**Aurora** from the panel launcher. Close the panel to release the renderer.

To install Aurora, copy `integrations/opencode/` into the OpenCode config
directory as `plugins/aurora`. The default Windows destination is
`%USERPROFILE%\.config\opencode\plugins\aurora`. Restart OpenCode if the
plugin does not appear. In **Settings → Extensions → Plugins**, enable
**Aurora** and review the request to use an embedded browser.

To refresh the packaged renderer after changing the drone demo, run
`node scripts/build-opencode.mjs`. Run `node scripts/build-opencode.mjs
--check` to verify the package matches the demo.

See [the OpenCode spec](specs/opencode-desktop.md).

## Change it

The terminal scene draws with fixed colours. After changing its colours in `hooks/day.ts`, `hooks/night.ts` or the other scene files, run `node scripts/terminal-palette.mts` (Node 24) to rebuild `hooks/terminal-palette.ts`.

The install is a copy in `~/.claude/plugins/cache/aurora-local/`, so sessions
load `main` as it was last copied. Run `sh scripts/install-hooks.sh` once per
clone: each commit and merge on `main` then copies `main` there through
`scripts/sync-install.sh`. Uncommitted work stays out. A new session, or
`/reload-plugins`, loads the copy.

1. Edit an engine in `shader/` (drone flight) or `shader-fixed/` (fixed
   view). The 2D build reads the land, the noise and the figures from `shader/`
   too (`scripts/build-shader.mts`), so a change there shows in both views. One engine per file, 100 lines at most.
2. Use Node 24. Only run `node scripts/pack-stars.mts <path-to-stars.6.json>` to
   [refresh the external catalogue](./specs/real-stars.md#refresh-the-catalogue).
   Ordinary builds use the stars in the repo.
3. Run `node scripts/pack-parts.mts` after a catalogue refresh or an edit to the scene data in that script.
   Then run `node scripts/build-shader.mts` after any shader change.
4. Check both tables and hooks with `node scripts/pack-parts.mts --check` and `node scripts/build-shader.mts --check`.
   Run `claude plugin validate .` and `claude plugin test .`.
5. After updating the installed copy, type `/reload-plugins` in an open session.

`hooks/sky.ts` and `hooks/fixed.ts` are generated, without the comments, to stay under the engine's 128 KB a shader. Edit the engines instead.

## Remove

```sh
claude plugin uninstall aurora@aurora-local
claude plugin marketplace remove aurora-local
```
