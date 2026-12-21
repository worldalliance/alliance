---
user: Alex Dorey
task: Stop the member site's "ResizeObserver loop completed with undelivered notifications" production error, reported mostly on /tasks and also on /actions/:id.
---

# Requirements

- The member site no longer raises the `ResizeObserver` loop error when the side nav animates its width as the task flow opens or closes. (user-originated)
- Fix it by having the top bar observe a zero-width element that spans the header's height, instead of the header itself, so its `--navbar-top-bar-height` measurement no longer reacts to the nav's width animation. (agent-proposed, user-approved)
