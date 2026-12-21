# Aurora Timeline

Aurora Timeline paints an animated night sky behind an OpenCode Desktop chat
in dark mode. To turn the backdrop on or off, run `/aurora-background` or choose
**Toggle Aurora background** in the command palette. OpenCode’s reduced-motion
setting pauses the animation.

Copy this folder into your OpenCode config directory as
`plugins/aurora-timeline`. The default Windows destination is
`%USERPROFILE%\.config\opencode\plugins\aurora-timeline`. Enable
**Aurora Timeline** when OpenCode offers the shader capability. If the app
doesn’t show the prompt, find **Aurora Timeline** under
**Settings → Extensions → Plugins**.

The plugin targets the session timeline. It uses OpenCode Desktop’s shader
API (contract 1.22) and needs no browser engine.
