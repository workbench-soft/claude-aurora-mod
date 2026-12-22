# Wheel zoom

## One-pager

- **What** the mouse wheel over the band above the prompt brings the camera closer or takes it farther.
- **Why the band** the app gives the backdrop no wheel. The wheel over the chat scrolls the chat, and a mod hears the wheel only over a `Pane` or the `AbovePrompt` band (`ui.scroll`).
- **Flight view** the drone moves forward along its heading, or back and up, eased over about half a second.
- **Fixed view** the land comes closer, the sky half as much. The default is the farthest, since the land layer has no room past the window.
- **Lasts** with the conversation, like `/flight`.

## 2026-12-22

### What it does for the person

The person rolls the wheel over the band above the prompt. Rolling up brings the
camera closer to the mountains, rolling down takes it back. The move eases in,
as a camera with weight would. The band shows after the first turn, and `/band`
shows it again when hidden.

### How it works: modules, files, data

- **Hook** `hooks/backdrop.tsx` answers `ui.scroll` on `AbovePrompt`. Each tick moves the atom `zoom` by 0.1 against `e.by`, so a wheel up comes closer. It holds `zoom` to -1 to 1 in the flight and 0 to 1 in the fixed view, then redraws the backdrop. The band's own scroll goes on through `next(e)`.
- **Values** both `Shader`s get `zoom` beside `isReturning` in `values`.
- **State** `shader/drift.ts` and `shader-fixed/drift.ts` grow `lean` to 5 texels. Texel 4 eases toward `zoom` with a time of 0.4 s and gives `ZOOM`.
- **Flight** `pose` in `shader/flight.ts` adds `ZOOM` along the heading: up to 1 forward and 0.15 up when closer, up to 3 back and 0.9 up when farther. The rise keeps the camera clear of the slopes it backs into.
- **Fixed** `shader-fixed/pan.ts` scales the land about the window's middle by up to 1.35, in `landUV` and `nearPoint`, and the sky by half that in `farPoint`. The veils ride with the land, as the drift does.

### Limits

- **Band only** the wheel elsewhere stays the app's: over the chat it scrolls the chat.
- **Reduce Motion** the zoom still follows the wheel, since the person asks for it.
- **Demo pages** they keep no zoom yet.
