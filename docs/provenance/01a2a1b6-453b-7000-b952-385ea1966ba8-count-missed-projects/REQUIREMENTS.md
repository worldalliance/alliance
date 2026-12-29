---
user: chonboncode
task: Fix the number of projects completed, which shows a perfect score to members who missed a project.
---

# Requirements

- A project the member was assigned and missed counts in the assigned number of "You completed [x]/[y] of the projects assigned to you", so a member who missed one never sees a perfect score. (user-originated)
- Assigned counts every required task assigned to the member, leaving out optional tasks and tasks for which the member had scheduled an away period. Completed counts the assigned tasks the member completed. (user-originated; restated from `01a2856b-1c31-7000-9b07-aed78f47f14c-year-end-task-elements`)
