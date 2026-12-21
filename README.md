# Aurora

A mod for Claude Code and the Code tab of the Claude desktop app. It draws a
living mountain scene behind the chat and adds a session dashboard.

- **Backdrop** an aurora and the Milky Way over snowy mountains, drawn on the GPU. A day lasts
  5 minutes and a season lasts 5 days. Each day has its own weather: clouds,
  fog, storms with lightning, rainbows, snow and blizzards.
- **Two views** a drone flight over a lake with boats, waterfalls and three
  kinds of trees, and a sharper fixed view.
- **Mouse drift** the camera wanders slowly by itself and leans toward the
  mouse, with the weight of a real camera.
- **Film look** haze by distance, a thin mist in the valleys, a soft glow
  around the sun, eased whites and dark corners, so it reads as a film frame.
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

The backdrop then shows the sharp fixed view behind the chat. `/flight` turns
the drone flight on and off. To turn
it off, run `claude plugin disable aurora@aurora-local`, and `enable` to turn
it back on.

## Commands

| Command   | What it does                                          |
| --------- | ----------------------------------------------------- |
| `/flight` | Turn the drone flight on or off. Off shows the fixed view |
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

In the fixed view whole layers slide (`shader-fixed/pan.ts`). The land layer
is baked 50 % wider and 10 % taller than the window, so it can slide about
24 % of the width and 5 % of the height each way. The pan takes about 10
seconds from the middle to the limit. The sky, the stars and the
far ranges move half as far. In the flight view the camera turns up to 0.15
radians and rises or sinks up to 0.07 (`shader/flight.ts`).

## How the backdrop starts

Both views open on the sky alone, then the camera tilts down to the
mountains. The plan is in `specs/sky-first-start.md`.

- **Still scene** the Svg under the shader (`SCENE` in `hooks/scene.ts`)
  shows the sky only. Its land waits 4 seconds, then rises into place over 5.
- **Fade** the shader's first frame is clear and the picture fades in over
  1.2 seconds, so the swap from the Svg shows no jump.
- **Tilt** the horizon starts 0.8 of a screen height under its place and
  rises over 6 seconds (`DIP` in `shader/drift.ts` and
  `shader-fixed/drift.ts`).
- **Weak GPU** the app shows the Svg alone there, so the Svg's own rise
  brings the mountains.
- **Reduce Motion** the land stands from the first moment, with no tilt.

## Snow and rain in the flight view

The flakes and the rain hang in the air, so the view moves past them. The plan
is in `specs/snow-in-flight.md`.

- **Travel** `shader/travel.ts` sums the camera's steps to its right and forward, frame by frame, in a texel of the `heading` buffer.
- **Snow** each layer in `shader/snow.ts` has a depth. Near flakes shift more than far ones, and they spread out as the camera flies forward.
- **Rain** the streaks in `shader/storm.ts` slide with the heading and against the camera's way.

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

- **Claude Code** each new `claude` session loads the mod. The backdrop needs
  a surface that draws it, so a plain terminal gets the theme, the band and
  the commands.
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

The install reads this folder itself, so an edit needs no reinstall.

1. Edit an engine in `shader/` (drone flight) or `shader-fixed/` (fixed
   view). One engine per file, 100 lines at most.
2. Build the two shader files: `node scripts/build-shader.mts` (Node 24).
3. Check: `claude plugin validate .` and `claude plugin test .`.
4. Type `/reload-plugins` in an open session.

`hooks/sky.ts` and `hooks/fixed.ts` are generated. Edit the engines instead.

## Remove

```sh
claude plugin uninstall aurora@aurora-local
claude plugin marketplace remove aurora-local
```
