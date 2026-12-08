# Decisions

- The waitlist page drops `Page fill` when the viewport is under 48rem wide or 40rem tall, so the whole page scrolls in `<main>` instead of the table scrolling inside a fixed-height frame. With `fill`, the entries tab's dozen filters wrap into a filter bar about as tall as a phone screen, leaving the table roughly 70px. Agent decision.
- The change stays on the waitlist page rather than in the `Page` template, because Workspace pages such as the inbox thread rely on a definite height for their inner scroll panes and weren't checked on a phone. Agent decision.
- The admin sidebar opens expanded on a phone and takes over half the width. That is a shell-wide issue outside this task. Agent decision.
