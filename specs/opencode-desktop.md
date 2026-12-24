# Aurora in OpenCode Desktop

## One-pager

- **Problem** Aurora’s Claude Code mod only loads in Claude.
- **Fix** Open Aurora’s flight renderer in an OpenCode Desktop session panel.
- **How** Bundle the existing demo and display it in an isolated local web view.
- **Limits** The scene needs OpenCode’s embedded browser. Claude’s dashboard and chat backdrop use Claude-specific APIs.
- **Next** Verify the package in the Windows desktop app.

## Scope

Add a local GUI plugin for the Rune edition of OpenCode Desktop. Open the scene from the session panel launcher or from `/aurora`. The original mod stays the entry point in Claude Code.

## Current behavior

The baseline is `4a906da`. Aurora’s backdrop and session dashboard use Claude’s theme and widget APIs. The existing drone demo packages the scene in a standalone HTML document.

## Design

The plugin uses OpenCode’s `Embeds` service to display the existing renderer from bundled HTML. The renderer requires no local server or network calls. OpenCode’s shader API applies a filter to a rendered region. The panel keeps the original renderer and controls using the desktop app’s supported extension API.

Build the bundled scene from the checked-in drone demo. Keep a separate embed per open session panel. Close the embed when the tab closes. The plugin uses the host’s panel launcher and exposes the brand name in the command palette.

## Acceptance

- Build the bundle twice and compare the bytes.
- Open an OpenCode session and run `/aurora`. Check that the view loads and responds to its existing controls.
- Close and reopen the panel. Check that the scene reloads and the app remains usable.

## Implementation checklist

- [x] O01: Package and register the desktop scene. Paths are `integrations/opencode/` and `scripts/build-opencode.mjs`. Bundle, renderer syntax, locale keys and panel lifecycle checks passed.
- [ ] O02: Verify the registered scene on Windows. Depends on O01. Windows loaded the command and opened the panel. The first installed build painted a blank web view. The layout update awaits local approval and another render check.

## Continuation

- Updated 2026-12-24. Baseline `4a906da`, synced with main and rebuilt from its flight scene.
- Active branch `feat/aurora-open-code`.
- Next task O02, the Windows render check, after OpenCode approval. [Aurora PR #1](https://github.com/workbench-soft/claude-aurora-mod/pull/1).

## Changes

### 2026-12-21

- Planned the local desktop plugin and Windows verification from the current Aurora renderer.
