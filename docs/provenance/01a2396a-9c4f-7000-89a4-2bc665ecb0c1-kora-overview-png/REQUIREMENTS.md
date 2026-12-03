---
user: Alex Dorey
task: Swap a PNG in for the KORA project overview SVG on page 2 of the KORA intro, behaving the same.
---

# Requirements

- Page 2 of the KORA intro shows the project overview diagram as `apps/frontend/src/assets/kora-project-overview.png`, the user's PNG, in place of `kora-project-overview.svg`. This supersedes the SVG named in `01a234a2-ac2c-7000-aea0-938865be276f-kora-action-intro-info`. (user-originated)
- The diagram behaves as the SVG did: it fills the column and tapping it opens it enlarged. (user-originated)
- The PNG ships downscaled from its 4596px source to about 2400px wide. (agent-proposed, user-approved)
- The SVG is deleted. (agent-proposed, user-approved)
