# Decisions

- "Vertical breakpoints" is read as a phone held upright. Below 48rem wide the sidebar becomes a menu opened from a bar at the top. Above that, desktop keeps its layout. Agent interpretation.
- The fixes sit in the shell, the page templates and the tokens rather than page by page, so a new page gets them too. Agent decision.
- Lists scroll as a whole under 48rem wide or 40rem tall. This moves the rule `01a25741-fb9b-7000-b8c3-b5126e422209-admin-waitlist-mobile-scroll` kept on the waitlist page into the `Page` template. Its concern, that Workspace pages need a definite height, is met by excluding pages that hold a `Workspace`. Its requirement still holds. Agent decision.
- A `Workspace` under 56rem wide shows one pane at a time with a labelled switch, since its panes need 608px besides the canvas. The width is the frame's, so it also applies to a small laptop window. Hidden panes stay laid out with `visibility: hidden`, so graphs keep their size and a pane can be scrolled before it shows. Agent decision.
- A record's side panel is closed behind "Show details" in a narrow frame. Open, it pushed every tab's own content below the first screen. Agent decision.
- Data tables stay tables and scroll sideways, with text columns kept at a readable width, rather than becoming cards: staff keep the same columns and actions. The pinned actions column is unpinned in a narrow frame, where it covered most of the table. Agent decision.
- Text controls are 16px on touch screens, because iOS Safari zooms the page into smaller ones. Common practice, from the agent's own knowledge; not tested on an iPhone. Agent decision.
- Home's search bar shows on desktop too, since the request named the landing page without limiting it to phones. It adds to the Home content fixed by `01a2113f-1284-77d9-a6e3-9a2aec087109-modern-admin-redesign`. Agent interpretation.
- On other phone screens search is a labelled button in the bar that never scrolls away. Desktop keeps its sidebar row and ⌘K. Both open the existing palette, so there is one search. Agent decision.
