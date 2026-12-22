# View toggle

## One-pager

- **What** a button switches the backdrop between the fixed 2D view and the drone flight, so the person needs no `/flight`.
- **Where** the band above the prompt shows it from the first moment of a chat, and the desktop right-click menu has the same switch.
- **Same value** both write `isFlying`, the value `/flight` writes, so the view still lasts with the conversation.

## 2026-12-22 First version

- **Band** `hooks/views.tsx` draws the band even before the first turn. Then it holds only the view button. After a turn it holds the numbers, Dashboard, the view button and Hide.
- **Label** the button names the view it goes to: "Fly" in the 2D view, "2D view" in the flight.
- **Menu** a right-click with no link, selection or code under the pointer adds "Switch to flight" or "Switch to 2D view".
- **Code** `toggleFlight` in `hooks/backdrop.tsx` flips `isFlying` for `/flight`, the button and the menu row.
- **Hidden band** Hide still hides the whole band, the button too. `/band` brings it back, and the menu row stays.
