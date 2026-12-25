# A daylight start

## 2026-12-25, `/day`

- **Asked** a way to start the scene in daylight, with no wait through the night after each reload.
- **Why** a session starts at the end of dusk, so the aurora shows first. Daylight then comes about 144 seconds later, which is slow when checking trees or houses.
- **Now** `/day` toggles a `isDay` state that lasts with the conversation. The backdrop passes it to both shaders as the value `isDay`, and `daylight` moves the day's start from 0.8 (end of dusk) to 0.35 (mid-morning). The switch shows at once, with no reload, and stays on after a reload.
- **Where** the shaders' `values` call moves from `drift` to `daylight`, which comes first in the build order. `hooks/backdrop.tsx` holds the state and the command.
- **Not changed** the length of the day and the night that follows: with `/day` on, dusk comes about 2 minutes after a start.
