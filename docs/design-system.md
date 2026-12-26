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

## Open

- `hooks/terminal-cards.tsx` holds one raw color, the fill behind terminal
  text. The baseline keeps that number from growing.
- The card spacing and radius in `hooks/look.ts` still use plain numbers.
