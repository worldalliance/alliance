---
user: Alex Dorey
task: Propose an alternative to pull request 1191 in which the videos autoplay on load rather than with a timer, so the two can be compared.
---

# Requirements

- Videos in task forms and in action updates play by themselves as soon as they load, with no countdown or timer. (user-originated)
- This is an alternative to pull request 1191 (`01a27765-d86b-7000-bdba-9f3a999942d9-video-autoplay-countdown`), built separately from `origin/main` so the two can be compared. (user-originated)
- A video starts once it has loaded and most of it is on screen. One further down starts when the member scrolls to it, so nobody misses its opening or hears a video they can't see. (agent-proposed, user-approved)
- A video tries to play with sound. If the browser refuses, it plays muted with a "Tap for sound" button that restarts it with sound. (agent-proposed, user-approved)
- A video autoplays once per device, then waits for a tap on later visits. (agent-proposed, user-approved)
- It works on web and mobile. (agent-proposed, user-approved)
