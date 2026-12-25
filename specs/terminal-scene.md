# Terminal scene

## One-pager

- **What** Claude Code in a terminal shows a moving aurora over stars and dark mountains behind the chat.
- **Where** the terminal's fullscreen layout only. The terminal's main screen has no layer behind the chat.
- **How** an `Underlay` layer holds one `Raster`, a grid of coloured cells. Each cell is a quadrant block, such as `▚`, so it shows 2 by 2 pixels in two colours. A timer repaints it 8 times a second with `$.ui.blit`.
- **Day** the same 5 minute day as the desktop: night with aurora, a sunrise on the right, a muted day sky with the sun, a sunset on the left, and a moon by night that runs from crescent to full disc over 8 days.
- **Readable** the scene shows only in cells the chat leaves blank, and its colours stay dim. Messages sit on a dark fill as wide as their text, so the spaces between words don't show the sky.
- **Desktop** keeps its GPU backdrop. This scene draws on the terminal alone.

## What it does for the person

The desktop app draws the mountain scene behind the chat. A terminal had only the theme, the band and the commands. Now a terminal in the fullscreen layout gets its own scene: a night sky of stars, green and violet aurora curtains that sway and brighten, and a mountain ridge with snow along the bottom.

## User flows

1. The person starts `claude` in a terminal and switches to the fullscreen layout with `/tui`.
2. The scene fills the blank cells behind the chat at once and keeps moving.
3. A dialog, a picker or a full window pane hides the scene. It comes back when they close.
4. Under reduced motion or a screen reader the engine raises no `Underlay`, so the scene stays off.

## How it works: modules, files, data

- **Scene parts** `hooks/day.ts` runs the clock and the light, `hooks/land.ts` the ridges and pines, `hooks/moon.ts` the moon, `hooks/sky-life.ts` the clouds and shooting stars, and `hooks/night.ts` puts them together over the sky and the aurora.
- **`hooks/terminal-scene.ts`** a pure function, `frame(columns, rows, seconds)`, gives the cells of one frame as the base64 that `Raster` takes. It works out the colour of 4 pixels in each cell, then picks the quadrant block and the two colours that match them best. It draws the sky gradient, stars as twinkling font glyphs in cells of open sky, aurora curtains from summed sine waves and a ridge from summed sine waves with snow near the tops.
- **`hooks/terminal.tsx`** answers `ui.render` for `Underlay` with a `Raster` the size of the window. It keeps one `$.clock.every(125)` timer that blits the next frame. A refused blit, such as the layer being gone, stops the timer, and the next draw starts it again.
- **`hooks/quadrant.ts`** fits the 4 pixels of a cell to a quadrant block and its two colours.
- **`hooks/terminal-colour.ts`** snaps each cell to the fixed colours of `hooks/terminal-palette.ts`, with a dither, so a whole day uses fewer than the 1024 colour pairs the terminal keeps.
- **`hooks/register.tsx`** registers the terminal hook beside the others.
- **`tests/terminal-scene.test.ts`** decodes a frame and checks its size, the dark sky, the ridge and the motion.

## Limits

- The main screen layout of the terminal raises no `Underlay`, so the scene needs fullscreen.
- Text cells and a cell beside a glyph keep the interface's look, so the scene shows as background colour there.
- A light terminal theme still gets the night sky.
- A cell holds two colours, so 4 pixels of 3 or 4 colours lose some detail.

## Changes

### 2026-12-23 Add the terminal scene

- **Why** in a terminal the mod's commands did little, since the backdrop only draws in the desktop app.
- **Changes** the new `hooks/terminal-scene.ts` and `hooks/terminal.tsx`, a line in `hooks/register.tsx`, a test, README and CHANGELOG lines.
- **Steps** this spec, then the scene and its hook with the test, then the docs.
- **Docs** README "Install" and the feature list, CHANGELOG.

### 2026-12-23 Make the terminal scene less pixelated

- **Why** the scene looked blocky: one colour per cell, sharp curtain edges and rays one column wide. The ask was the best resolution the terminal allows. A `Raster` takes only width-1 characters of the BMP, so the finer sextant blocks are out, and an `Underlay` holds no `Image`. Quadrant blocks are the finest grid left.
- **Changes** `hooks/terminal-scene.ts` draws each cell as the quadrant block and two colours that best fit its 2 by 2 pixels, softens the curtains' lower edge and widens the rays. The test checks the quadrant blocks.
- **Steps** this entry, then the scene and its test.
- **Docs** CHANGELOG.

### 2026-12-23 Keep the terminal scene within the terminal's colour pairs

- **Why** a 200 by 60 frame used 3444 foreground and background pairs. The terminal paints 1024 at once and rounds the rest to their nearest, so gradients turned into bands.
- **Changes** the new `hooks/terminal-colour.ts` rounds the colours, with a dither, until 1000 pairs or fewer remain. Stars go back to font glyphs (`·`, `•`, `*`) in cells of open sky, as in the first version: as 1 pixel of 4 they looked dim and square. A space cell's foreground now matches its background, so it adds no pair. A test checks a wide frame's count.
- **Steps** this entry, then the rounding and its test.
- **Docs** CHANGELOG.

### 2026-12-23 Show the scene in true pixels in a pane

- **Why** the ask was the best resolution possible. Behind the chat a cell holds 2 by 2 pixels at most. Ghostty, kitty and iTerm2 can show real pictures, but only in a pane or the band, so `/sky` opens a pane with the scene as a picture.
- **Changes** the scene's colours move to `hooks/night.ts`, shared by both. The new `hooks/sky-picture.ts` paints RGBA pixels, about 6 across and 12 down a cell, and `hooks/sky-pane.tsx` registers `/sky`, draws an `Image` and swaps its source 6 times a second with `$.ui.blit`. A terminal with no picture support shows the `alt` line.
- **Steps** this entry, then the shared colours, then the pane with its test, then the docs.
- **Docs** README commands and features, CHANGELOG.

### 2026-12-23 Remove the /sky pane

- **Why** the pane sat beside the chat, not behind it, so it added little. The scene behind the chat stays.
- **Changes** `hooks/sky-pane.tsx`, `hooks/sky-picture.ts` and their test go, with `/sky` in `hooks/register.tsx`. `hooks/night.ts` stays, now used by the cells behind the chat alone.
- **Docs** README commands and features, CHANGELOG.

### 2026-12-23 Add the day to the terminal scene

- **Why** the desktop backdrop has a 5 minute day. The terminal scene was night all the time.
- **Changes** the new `hooks/day.ts` holds the clock of `shader/daylight.ts`: 300 seconds a day, starting at 0.8 of it, the end of dusk. It gives the sky's colours, the sun's and the moon's places, and how much night there is. `hooks/night.ts` mixes the night and day colours by it, fades the aurora and the stars by day and draws the sun and the moon as soft discs. `hooks/terminal.tsx` counts seconds from the scene's first draw, as the shader does. The day colours stay dim, so the chat's text stays readable.
- **Steps** this entry, then the day and its test, then the docs.
- **Docs** README feature line, CHANGELOG.

### 2026-12-23 Draw the terminal moon as a crescent or a disc

- **Why** the moon was 2 pixels across with a halo, so the cells turned it into a blob. The sun and the moon were tall ovals, since a pixel is half a cell each way and so twice as tall as it is wide. The sky also flashed.
- **Changes** `hooks/day.ts` adds the desktop's moon phase from `shader/weather.ts`: an 8 day cycle from new to full and back, lit from the right as it waxes and from the left as it wanes. `hooks/night.ts` draws the moon 4 pixels across in radius with a crisp edge, lit as a ball, so it shows as a crescent, a half or a full disc. The halo shows near full moon only. The sun's and the moon's distances count a pixel as twice as tall as wide, so both are round, and the sun grows to 4.5 pixel widths.
- **Flashing** `hooks/terminal-scene.ts` keeps a cell flat where its 4 pixels nearly match, since a split there flipped shape every frame. Its glyph takes the fewer pixels, since next to text a terminal shows a cell's background alone. `hooks/terminal-colour.ts` keeps the rounding step from frame to frame: it only grows, since a step that changed flashed the whole sky.
- **Steps** this entry, then the moon, the round discs and the flash fixes.
- **Docs** CHANGELOG.

### 2026-12-23 Add moon seas, a soft sun glow, sky life and richer land

- **Why** the ask was to improve the scene further: moon detail, a sun glow without rings, more life in the sky, richer land and gentler colours.
- **Changes**
  - **Moon** the new `hooks/moon.ts` draws the moon as before, with 3 dark seas on its face.
  - **Sun** its glow in `hooks/night.ts` is wider and fades as a bell, with no ring.
  - **Gentle colours** the colours were too strong. `hooks/day.ts` mutes the day blue and the dusk orange and makes the light change more slowly. The aurora keeps its first green and violet at its first strength: a muted aurora looked worse.
  - **Sky life** the new `hooks/sky-life.ts` adds a shooting star about every 12 seconds by night and slow dim clouds by day, tinted at dawn and dusk.
  - **Land** the new `hooks/land.ts` holds the near ridge with its snow, a farther ridge in a hazy shade and dark pines along the near ridge below the snow.
- **Steps** this entry, then each part in its own commit: moon, sun, sky life, land.
- **Docs** README feature line, CHANGELOG.

### 2026-12-23 Fill behind the chat's text in the terminal

- **Why** the scene showed through the spaces between words, since the terminal counts those cells as empty. A line of text read as words floating on stripes of sky.
- **Changes** the new `hooks/terminal-cards.tsx` puts each message, tool row and command output in a dark fill as wide as its text, in the terminal's fullscreen layout. Words and the spaces between them share that fill, and the scene shows around it. `hooks/scroll.ts` already hooks the messages, so it wraps them through the same helper.
- **Limits** the fill is one dark colour, not the terminal's own background, which a mod can't read.
- **Docs** CHANGELOG.

### 2026-12-23 Fill each paragraph on its own

- **Why** the fill was one rectangle per message, so blank lines and the ends of short lines hid the scene. The engine draws a message as one sealed row, so a mod can't fill single words. Filling each paragraph on its own was the pick.
- **Changes** `hooks/terminal-cards.tsx` splits a message's text at blank lines outside code fences and asks the engine to draw each paragraph, each on its own fill. Blank lines between paragraphs show the scene. Inside a paragraph, line ends stay filled up to its longest line.
- **Docs** CHANGELOG.

### 2026-12-23 Draw the terminal scene with fixed colours, for smooth gradients

- **Why** the scene showed wide bands, with dusk colours at noon. The terminal keeps about 1024 colour pairs and snaps each new pair to an old one. Each frame stayed under 1024, but a day of frames used 14162, so later colours snapped to stale ones. The sun's glow was also steep, and mixing warm light into blue gave a purple ring.
- **Changes**
  - **Palette** the new `scripts/terminal-palette.mts` samples the scene's colours over a day and 8 nights and median-cuts them into `hooks/terminal-palette.ts`: 400 FINE colours and 24 COARSE ones.
  - **Snapping** `hooks/terminal-colour.ts` gives a flat cell one FINE colour, dithered between the two nearest by a 4 by 4 pattern, paired with itself. A two-colour cell and a star take COARSE colours. A day of frames then uses about 500 pairs, under 1024. The per-frame rounding goes.
  - **Edges** `hooks/terminal-scene.ts` splits a cell only at a strong edge, since a split cell's colours are coarse.
  - **Glow** `hooks/night.ts` lightens the sky toward the sun, as light adds, in a wide faint bell. `hooks/sky-life.ts` fades cloud edges over several cells.
- **Limits** a change to the scene's colours needs `node scripts/terminal-palette.mts` again.
- **Docs** README "Change it", CHANGELOG.

### 2026-12-26 Draw a frame in less time (WBS-42)

- **Why** Claude Code 2.1.355 took about 260 ms a frame, over the 125 ms between two frames. Two tests of `tests/terminal-scene.test.ts` timed out there.
- **Changes** the colour lookup and the quadrant fit use plain loops. `hooks/land.ts` keeps each column's ridge height and skips pines above their highest tip. The aurora and the moon are skipped by day.
- **Check** the old and the new code drew the same 48 frames over 8 days. The tests pass on 2.1.334 and 2.1.355.
