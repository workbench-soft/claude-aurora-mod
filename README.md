# Aurora

A mod for Claude Code and the Code tab of the Claude desktop app. It draws a
living mountain scene behind the chat and adds a session dashboard.

- **Backdrop** an aurora and the Milky Way over snowy mountains, drawn on the GPU. A day lasts
  5 minutes and a season lasts 5 days. Each day has its own weather: clouds,
  fog, storms with lightning, rainbows, snow and blizzards.
- **Two views** a drone flight over a lake with boats, waterfalls and three
  kinds of trees, and a sharper fixed view.
- **Mouse drift** the camera leans a little toward the mouse, with the weight
  of a real camera.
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

Move the mouse over the Claude window and the camera leans toward it. The camera
has weight: the lean starts slowly and drifts on for about 5 seconds after the
mouse stops. It passes its goal by under 2 % and settles.

- **Where the mouse comes from** the app gives the shader its pointers. The
  `drift` engine in `shader/` and `shader-fixed/` reads the first one.
- **Spring** one texel keeps the lean and its speed between frames. Each frame
  a spring pulls the lean toward the pointer. With the mouse outside the
  window the lean eases back to the middle.
- **Fixed view** whole layers slide (`shader-fixed/pan.ts`). The land and the
  veils move the most. The sky, the stars and the far ranges move half as far.
  The slide stays inside the land layer's 6 % margin.
- **Flight view** the camera turns up to 0.025 radians toward the mouse and
  rises or sinks up to 0.03 (`shader/flight.ts`). The flight demo page does
  the same from JavaScript.
- **Reduce Motion** the lean is off.

## How the flight view starts

The flight view opens on the sky alone, then the camera tilts down to the
mountains. The plan is in `specs/sky-first-start.md`.

- **Still scene** the Svg under the flight shader (`SKY_FIRST` in
  `hooks/scene.ts`) shows the sky only. Its land waits 4 seconds, then rises
  into place over 5.
- **Fade** the shader's first frame is clear and the picture fades in over
  1.2 seconds, so the swap from the Svg shows no jump.
- **Tilt** the horizon starts 0.8 of a screen height under its place and
  rises over 6 seconds (`DIP` in `shader/drift.ts`).
- **Weak GPU** the app shows the Svg alone there, so the Svg's own rise
  brings the mountains.
- **Reduce Motion** the land stands from the first moment, with no tilt.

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
