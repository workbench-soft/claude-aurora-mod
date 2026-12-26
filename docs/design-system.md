# Design system in Aurora

The repo holds a read-only snapshot of the Workbench Soft design system in
`design/vendor/wbs/`. `mise run design-check` checks its files and stops a new
raw color in `hooks/`.

## What stays local

- **Controls** Claude Code draws each `Button`, `Select`, `Box` and `Text`, so
  the shared web controls can't replace them. The mod uses the theme roles of
  the host, such as `text-accent` and `text-danger`.
- **Palette** `hooks/look.ts` holds the Aurora colors. The host builds its theme
  from them.
- **Scene** the sky, the land and the figures are art. Their colors stay in
  the scene files.

## Message cards

DF06.4-claude-aurora-mod-04 uses the public snapshot at 45b9b1a4.
The batch scan found no automatic replacements in 133 files.

- **Padding** Message cards use panel padding on the sides and
  the compact minimum above and below.
- **Corners** Aurora keeps its 16 px corners with the dialog radius.
  The reply corner uses the small radius.
- **Terminal** Fullscreen rows share the dark surface of the Aurora theme.
  The color baseline is empty.

Run `claude plugin test .` to check fullscreen and inline messages.
Check the night fill over the moving sky in the installed plugin before signoff.
