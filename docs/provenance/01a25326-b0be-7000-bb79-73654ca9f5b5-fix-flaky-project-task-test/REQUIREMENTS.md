---
user: chonboncode
task: Fix the failing check that stopped a merge to main from deploying to staging.
---

# Requirements

- The admin panel's `ProjectTaskPage` test "redirects a task in another project to that project's page for it" passes reliably, so it no longer fails the deploy's unit tests. (user-originated)
