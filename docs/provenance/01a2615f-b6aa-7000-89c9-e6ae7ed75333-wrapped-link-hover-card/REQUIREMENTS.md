---
user: Alex Dorey
task: Fix ALL-2793, "hovering over links split over multiple lines is buggy", on a worktree.
---

- Hovering a link that wraps over several lines opens its preview card against the link, not against unrelated text between its pieces. (ALL-2793-proposed, user-approved)
- The card is positioned against the piece of the link under the mouse. (agent-proposed, user-approved)
- The fix is in the shared `HoverCard` (`sharedweb/ui/HoverCard.tsx`), so external links and action links both get it. (agent-proposed, user-approved)
- When keyboard focus opens the card, it is positioned against the link's first line. (agent-proposed, user-approved)
- The position is recalculated on scroll and resize. (agent-proposed, user-approved)
- The fix is tested in a browser, including moving the mouse from one piece of the link to the other and from each piece to the card. (agent-proposed, user-approved)
