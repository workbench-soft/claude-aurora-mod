# Rules for this repo

## Design system

Apply these rules to the dashboard, the band, the rows and the message cards.

- The agent MUST read the [vendored design guide](design/vendor/wbs/DESIGN.md)
  and the [canonical source][design] before changing them.
- The agent MUST run `mise run design-check` after a UI change, and
  `mise run design-sync -- <source> <approved-sha>` to move the snapshot.
  Files under `design/vendor/wbs/` MUST stay as the sync wrote them.
- [docs/design-system.md](docs/design-system.md) MUST list what stays local
  and why.
- **Public repo** the snapshot is public here, so a new pin MUST carry only
  text that the owner cleared for publication.
- The agent MUST use design-migration and design-tools for token changes.

[design]: https://github.com/workbench-soft/agent-skills-private/blob/main/DESIGN.md
