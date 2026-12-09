---
user: Alex Dorey
task: Fix the decimal bugs in task form number fields, on web (ALL-2780) and mobile (ALL-2781).
---

# Requirements

- Zeros count towards a number field's decimal limit: with a limit of 2 decimal places, `4.00000000` is over the limit. (user-originated)
- The web and mobile decimal bugs each have their own Linear issue, and the work on them happens in one worktree for decimal bugs. (user-originated)
