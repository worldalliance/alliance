---
user: chonboncode
task: Server PR 2 of the project-timeline effort specified in 01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec, stacked on PR 1 (01a27b27-320d-7000-932b-9a83fab3df49-project-tasks-api): the evergreen engine (always-on availability, relaunch, repeat completions), the new-member sequence, the missed-week changes, and their admin controls.
---

Requirements restated from the spec this PR implements part of.

- An evergreen task runs within a project with no deadline. (user-originated; restated from 01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec)
- Staff can make a past task that isn't time bound always-on, so it can run again without being rewritten. (user-originated; restated from 01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec)
- Every new member gets the same first two tasks, for a consistent start and better retention. (user-originated; restated from 01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec)
- Staff pick the two tasks in admin. (agent-proposed, user-approved; restated from 01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec)
- While a new member is on these tasks, the evergreen task is their required task and the live weekly task is optional for them. (user-originated; restated from 01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec)
- An always-on task sits in a member's queue until they have done it. (user-originated; restated from 01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec)
- Always-on tasks are optional: they never count as a missed week and never satisfy the weekly requirement. (agent-proposed, user-approved; restated from 01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec)
- A member can complete an always-on task more than once. After their first completion it leaves their queue and they are never prompted to do it again unless staff relaunch it; to redo it, the member seeks the task out themselves. (user-originated; restated from 01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec)
