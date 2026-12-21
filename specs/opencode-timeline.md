# Aurora behind OpenCode chats

## One-pager

- **Problem** Aurora’s flight panel opens beside the conversation.
- **Fix** Draw a moving aurora across the dark chat timeline.
- **How** Use OpenCode Desktop’s timeline shader and apply it to the canvas color.
- **Limits** The effect needs the native desktop shader capability. Dark mode shows the scene.
- **Next** Verify the shader against a chat with normal text and code in Windows.

## Baseline and scope

Aurora’s Claude shader renders a mountain scene with folded curtains of light. The OpenCode flight viewer is a separate side panel. This plugin gives OpenCode Desktop a separate background effect and lets the user switch it off from the palette.

## Design

Attach a WGSL shader to OpenCode’s active timeline. Draw a faint distant ridge under the moving aurora. Keep the lower edge free of foreground mountains and make the star points visible. Match the shade of the active theme’s canvas before adding scenery. Preserve other colors and follow the host’s reduced-motion setting.

Use the GPU shader capability alone. The plugin has no network or browser access. Installing the package makes the effect available after the user approves the capability. The initial setting is on in dark mode. The command `/aurora-background` toggles it for all OpenCode windows.

## Acceptance

- The shader compiles and repaints the timeline behind a chat in dark mode.
- The foreground ridge is removed and the stars are brighter than in the first installed build.
- The effect preserves bright foreground pixels and does not affect the title bar, sidebar or composer.
- Turning the effect off restores the regular timeline. Reduced motion stops the animation.
- Light mode uses the regular timeline. Disabling the plugin removes the shader.

## Implementation checklist

- [x] AB01: Register the timeline-only shader and a persistent toggle. Paths `integrations/opencode-timeline/`. WebGPU compilation and the mock-host checks passed.
- [x] AB02: Verify the effect in OpenCode Desktop on Windows. The revised shader rendered behind live messages with brighter stars and no foreground ridge. The WebGPU comparison kept text pixels intact.

## Continuation

- Updated 2026-12-21. Baseline `4a906da`.
- Branch `feat/aurora-timeline`.
- Local Windows installation verified. Publication is pending on [Aurora PR #2](https://github.com/workbench-soft/claude-aurora-mod/pull/2).

## Changes

### 2026-12-21

- Planned the timeline effect and documented the dark-mode and motion behavior.
- After viewing the first install, the user asked to remove the lowest ridge and brighten the stars.
