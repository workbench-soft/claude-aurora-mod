# Wheel zoom

## One-pager

- **What** the mouse wheel over the band above the prompt, or a tap then a press and drag on the bare backdrop, brings the camera closer or takes it farther. A plain drag up or down tilts the view.
- **Why the band** the app gives the backdrop no wheel. The wheel over the chat scrolls the chat, and a mod hears the wheel only over a `Pane` or the `AbovePrompt` band (`ui.scroll`).
- **Flight view** the drone moves forward along its heading, or back and up, eased over about half a second.
- **Fixed view** the land comes up to 1.35 times closer or goes to 0.8 times its size, the sky half as much.
- **Lasts** with the conversation, like `/flight`.

## 2026-12-22

### What it does for the person

The person rolls the wheel over the band above the prompt. Rolling up brings the
camera closer to the mountains, rolling down takes it back. The move eases in,
as a camera with weight would. The band shows after the first turn, and `/band`
shows it again when hidden.

### How it works: modules, files, data

- **Hook** `hooks/backdrop.tsx` answers `ui.scroll` on `AbovePrompt`. Each tick moves the atom `zoom` by 0.1 against `e.by`, so a wheel up comes closer. It holds `zoom` to -1 to 1, then redraws the backdrop. The band's own scroll goes on through `next(e)`.
- **Values** both `Shader`s get `zoom` beside `isReturning` in `values`.
- **State** `shader/drift.ts` and `shader-fixed/drift.ts` grow `lean` to 5 texels. Texel 4 eases toward `zoom` with a time of 0.4 s and gives `ZOOM`.
- **Flight** `pose` in `shader/flight.ts` adds `ZOOM` along the heading: up to 1 forward and 0.15 up when closer, up to 3 back and 0.9 up when farther. The rise keeps the camera clear of the slopes it backs into.
- **Fixed** `shader-fixed/pan.ts` scales the land about the window's middle by up to 1.35, in `landUV` and `nearPoint`, and the sky by half that in `farPoint`. The veils ride with the land, as the drift does.

### Limits

- **Band only** the wheel elsewhere stays the app's: over the chat it scrolls the chat.
- **Reduce Motion** the zoom still follows the wheel, since the person asks for it.
- **Demo pages** they keep no zoom yet.

## 2026-12-22, second pass

- **Far in the fixed view** the person asked for a move back in the fixed view too. Far, `shader-fixed/pan.ts` shrinks the land to 0.8 toward the window's bottom, where the baked layer has its edge. Sky shows over the top, since the layer reads clear past it. The lean's room across shrinks to what the smaller land leaves.
- **No pointer check** the first hook took a tick only with `e.pointer`. The desktop sends no pointer, so the wheel did nothing there. Any tick from the person counts now.

## 2026-12-22, chat scroll

- **Ask** the person wants the view to change as the chat scrolls, with the wheel anywhere over the chat.
- **Signal** the app gives a mod no scroll offset for the chat. It does give each `UserMessage` and `AssistantMessage` render its `onScreen` rows, again on a scroll for the messages at the edges.
- **How** `hooks/scroll.ts` keeps the messages in the order they were first drawn and the set on screen. `chat.back` is the share of messages after the last one in view, 0 at the foot and 1 at the first message, in steps of 1/40. A change redraws the backdrop.
- **Camera** the backdrop's `zoom` is the band wheel's zoom less `chat.back`, so scrolling back takes the camera back, to the farthest at the first message.
- **Limit** a chat resumed with old messages counts them in the order the app draws them.

## 2026-12-22, drag on the backdrop

- **Found** a readout in the band showed the desktop app gives a mod no scroll signal: 18 message draws with no `onScreen`, no `isScrolledBack` on the band's view, and no `ui.scroll` from the wheel over the band. The readout is gone again.
- **Kept** `hooks/scroll.ts` and the band's `ui.scroll` hook stay, for a surface that sends them, the terminal now and the desktop later.
- **Drag** a press on the bare backdrop, where no part of the app covers it, and a drag up flies forward, a drag down flies back. A drag over the whole window's height moves the zoom from home to its end. The shader reads it from `pointers` itself (`dragged` in both `drift.ts` engines), keeps it in texel 5 of `lean`, and adds the band's `zoom` to it. It lasts until the shader starts again.

## 2026-12-22, drag to pan

- **What** a sideways drag on the bare backdrop pans the view, in both views, and a fling coasts on after release, slowing over about a second.
- **How** one loop over `pointers` in each `drift.ts` finds the mouse and the held presses. While a press is held, the edge push and the wander are off, and the pan's speed follows the drag: 2.4 of the pan's range for a drag over the whole width (`GRAB`), eased over 0.06 s, so a release keeps the hand's last speed. After release the speed eases to 0 with a time of 1.1 s, and the pan stops dead at the scene's limit.
- **Range** the pan keeps its old room: about 24 % of the width in the fixed view, 0.15 radians of turn in the flight.
- **Size** the flight shader packs close to the engine's 64 KB limit, so the two pointer loops became one.

## 2026-12-22, drag tilts, tap and drag zooms

- **Ask** the person wants a drag up or down to move the view up and down, not zoom, and a zoom some other way, since the wheel does nothing on the desktop.
- **Choice** the shader's pointers carry no button or key, so the zoom takes the one-finger gesture of map apps: tap, press again within 0.4 s, and drag. A plain press tilts.
- **Tilt** a plain drag moves the picture with the finger, a screen height for the window's height. It adds to `DIP`, the opening's drop, so every layer moves as in the opening. `TILTING` stays the opening's alone. The range is 0 to 0.6 toward the sky in the 2D view, whose baked land ends at the window's bottom, and -0.15 to 0.6 in the flight.
- **Zoom** a press that starts while a tap lifted under 0.4 s ago zooms as the old drag did, a drag over the whole window's height from home to the end.
- **State** texel 5 of `lean` in both `drift.ts` engines keeps the drags' zoom in x, the press's mode in y and the tilt in z.
- **Kept** the sideways drag still turns the camera, in either mode. The band's wheel still zooms where an app sends it.

## 2026-12-23, the tilt stops at the land's resting place

- **Seen** in Parked, a straight dark edge ran across the view, with the sky cut flat above it.
- **Cause** the flight's picture draws the far ranges, the ground mist and the fireflies only under fixed screen lines, and the sky's lights only over one. They hold while the land sits at or under its place. An upward drag could lift the land 0.15 of a screen past it, so the ranges met their line and were cut flat.
- **Now** the tilt in `shader/drift.ts` runs from 0 to 0.6: a drag down still looks up at the sky, and a drag up brings the land back to its place and no further. Lines that move with the tilt would cost more than the 10 ms frame cap allows.

## 2026-12-23, the land stands above the prompt

- **Seen** in Parked the lake, the shore, the village and the near trees sat in the bottom 30% of the window, under the band and the prompt. A straight line also cut the sky's glow across the view.
- **Cause** the flight's horizon sat at 0.29 of the window's height. The sky's aurora, moon and Milky Way stopped at a hard line at 0.35, which only the far ranges hid.
- **Now** `LIFT` in `shader/drift.ts` raises the land 0.1 of a screen, and every fixed line in `shader/main.ts` moves up by as much. The sky's glow fades out over 0.29 to 0.37 above the lift instead of stopping at a line. A lift of 0.15 went over the 10 ms frame cap.
