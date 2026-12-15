---
user: chonboncode
task: Server PR 1 of the project-timeline effort specified in 01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec: the project-task model and backfill, the member project page endpoint, admin grouping DTOs and endpoints, the "Experts taking action" event kind and "Staff taking action" relabel, the shared timeline helper, and the release switch.
---

Requirements restated from the spec this PR implements part of.

- Every task page becomes a project page: the header is the project, and the task is one of several events in the project's timeline. Timeline events are tasks, updates, and members, experts or staff taking action. (user-originated; restated from 01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec)
- The page keeps the description, contributors and every other element the task page has today. (user-originated; restated from 01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec)
- A task with several cohort variants (several actions that are the same task for different member groups) appears on the project page as one task with one completion count and one progress bar. (user-originated; restated from 01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec)
- Which actions are variants of one task is recorded explicitly: a task record inside the project that variant actions belong to, edited in admin. A one-off backfill proposes groups from matching names, and staff confirm them. (agent-proposed, user-approved; restated from 01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec)
- `/actions/:id` stays the member entry point on web and mobile. It renders the project page with that task open in the timeline, so share links, push notifications and installed mobile apps keep working. (agent-proposed, user-approved; restated from 01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec)
- The timeline gains an "Experts taking action" event kind, and "Office action" is relabelled "Staff taking action". (agent-proposed, user-approved; restated from 01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec)
- Staff see the new project pages first, on web and mobile. Members get them once web, mobile and admin are all done. (agent-proposed, user-approved; restated from 01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec)
