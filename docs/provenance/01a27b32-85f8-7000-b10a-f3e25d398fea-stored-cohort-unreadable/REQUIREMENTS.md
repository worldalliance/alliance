---
user: Alex Dorey
task: Investigate Linear issue ALL-2711 in a new worktree, then go ahead with the fix proposed from the investigation.
---

# Requirements

- One stored cohort that doesn't match `cohortExpressionSchema`, on a task or a follow-up form, no longer fails the reads and jobs covering other tasks, including the admin task list, members' task list and the cohort decision pass. (ALL-2711-proposed, user-approved)
- An unreadable cohort is its own state on the server, separate from `null`, which means no cohort, so the compiler flags each place that must handle it. (agent-proposed, user-approved)
- Admin reads return the raw stored value, which the admin's existing "Couldn't read the cohort" screens handle. (agent-proposed, user-approved)
- A task or follow-up form is hidden from members only where access depends on the unreadable cohort. Public tasks stay visible. (agent-proposed, user-approved)
- No cohort decision is saved for a task whose cohort is unreadable, or for a task whose cohort depends on that one. (agent-proposed, user-approved)
- Splitting a suite into parts, and copying a cohort to a project's next task, are refused while the cohort is unreadable. (agent-proposed, user-approved)
- Unreadable rows are reported to PostHog, limited so a report doesn't fire on every read. (agent-proposed, user-approved)
