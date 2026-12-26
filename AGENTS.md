# Rules for this repo

## Design system

These rules MUST hold for the dashboard, the band, the menu rows and the message cards.

- The agent MUST read the [vendored design guide](design/vendor/wbs/DESIGN.md)
  and the [canonical source](https://github.com/workbench-soft/agent-skills-private/blob/main/DESIGN.md) before changing them.
- The agent MUST run `mise run design-check` after a UI change, and
  `mise run design-sync -- <source> <approved-sha>` to move the snapshot.
  Files under `design/vendor/wbs/` MUST stay as the sync wrote them.
- [docs/design-system.md](docs/design-system.md) MUST list what stays local, with its reason.
- **Public repo** the snapshot is public here, so a new pin MUST carry only
  text that the owner cleared for publication.
