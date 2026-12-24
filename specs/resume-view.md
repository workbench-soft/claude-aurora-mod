# Resume view

## One-pager

- **What** the mod draws one picture, the live scene. Its still picture is a starry sky with no aurora and no land, so no old scene shows first.
- **Install** every session loads the mod as `main` stands. A git hook copies `main` into the plugin cache after each commit and merge there.
- **Resume** a chat that opened the backdrop before skips the opening tilt. It opens on the mountains, in the view it had.

## What it does for the person

A new chat opens on the stars. The live scene fades in and tilts down to the
mountains. The person leaves the chat and comes back later, or the app restarts.
The chat then opens on the mountains at once, in the fixed view or the flight,
whichever it showed last.

## How it works: modules, files, data

- **Still picture** `SCENE` in `hooks/scene.ts` draws the sky, the stars, the sparkles and the falling stars. The aurora bands, the rays, the glow, the mountains and the forest are gone from it. `mountains.ts` and `forest-svg.ts` go too, since no other file reads them.
- **Kept values** `opened` and `isFlying` are written with `lasts: "transcript"`, so a resume brings them back. `opened` turns true on the first `session.start` of a chat.
- **Returning** `session.start` reads `opened` before it writes it, and keeps the result in `isReturning`, which does not last. The `Backdrop` hook reads `isReturning`, so a value turning true mid-chat does not move the camera.
- **Shader** `shader/drift.ts` and `shader-fixed/drift.ts` take `values({ isReturning: [0, 1] })`. `DIP` is 0 when it is 1. The fade stays, so the swap from the stars is soft.
- **Sync** `scripts/sync-install.sh` writes `git archive main` into the install path in `~/.claude/plugins/installed_plugins.json`. `scripts/install-hooks.sh` adds `post-commit` and `post-merge` hooks that run it on `main`. Uncommitted work of other sessions stays out of the install.
- **Old copies** the stale cache of 18 Dec goes to the Trash on the first sync. So does the old dev-mod copy under `~/.claude/dev-mods/`.

## Limits

- **Weak GPU** the still picture shows only stars there, with no mountains. The owner asked for no other picture before the live scene.
- **Flight place** the flight starts its path again on a resume. Only the view and the skipped opening come back.
- **Old chats** a chat from before this change has no `opened` value. It plays the opening once more, then keeps it.

## Checks

- `node scripts/build-shader.mts --check`, `claude plugin validate .` and `claude plugin test .` pass.
- The still picture renders as stars only in Chrome.
- After a commit on `main`, the cache matches `git archive main`.

## Changes

### 2026-12-22 Stars only, an install that follows main, and a resumed view

- **Why** the owner still saw the aurora bands and the rising mountains before the live scene, since sessions loaded a copy of the mod from 18 Dec. The owner also asked that a returning chat keep its place.
- **Docs** `README.md`.
