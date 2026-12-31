---
user: Alex Dorey
task: Stop a task form's number field from showing more decimal places than its limit while a member types, in a new worktree and branch, with a Linear issue describing the problem and a PR.
---

# Requirements

- A number field with a decimal limit blocks extra digits as they are typed: with a limit of 2 decimal places, typing `33.33333` shows `33.33`. (agent-proposed, user-approved)
- On web, the field uses a text box that opens a numeric keypad in place of the browser's number box, so the page can control the cursor. The up/down arrows and the browser's own minimum and maximum checks are rebuilt or dropped. (agent-proposed, user-approved)
- A Linear issue describes the problem. (user-originated)
