---
user: chonboncode
task: Restructure task pages into project pages with a timeline of tasks, updates and taking-action events, across member web, mobile and admin; add evergreen tasks, used first for every new member's first two tasks and then for always-on past tasks; brainstorm project quality and growth separately.
---

This is the spec for a multi-session effort. Each implementing session's PR gets its own provenance directory naming this one.

## Project pages

- Every task page becomes a project page: the header is the project, and the task is one of several events in the project's timeline. Timeline events are tasks, updates, and members, experts or staff taking action. (user-originated)
- The page keeps the description, contributors and every other element the task page has today. (user-originated)
- The change covers the member platform (web and mobile) and admin. (user-originated)
- A task with several cohort variants (several actions that are the same task for different member groups) appears on the project page as one task with one completion count and one progress bar. (user-originated)
- Which actions are variants of one task is recorded explicitly: a task record inside the project that variant actions belong to, edited in admin. A one-off backfill proposes groups from matching names, and staff confirm them. (agent-proposed, user-approved)
- `/actions/:id` stays the member entry point on web and mobile. It renders the project page with that task open in the timeline, so share links, push notifications and installed mobile apps keep working. (agent-proposed, user-approved)
- The timeline gains an "Experts taking action" event kind, and "Office action" is relabelled "Staff taking action". (agent-proposed, user-approved)

## Evergreen tasks

- An evergreen task runs within a project with no deadline. (user-originated)
- Staff can make a past task that isn't time bound always-on, so it can run again without being rewritten. (user-originated)

### New members' first tasks

- Every new member gets the same first two tasks, for a consistent start and better retention. (user-originated)
- Staff pick the two tasks in admin. (agent-proposed, user-approved)
- While a new member is on these tasks, the evergreen task is their required task and the live weekly task is optional for them. (user-originated)

### Always-on tasks

- An always-on task sits in a member's queue until they have done it. (user-originated)
- Always-on tasks are optional: they never count as a missed week and never satisfy the weekly requirement. (agent-proposed, user-approved)
- A member can complete an always-on task more than once. After their first completion it leaves their queue and they are never prompted to do it again unless staff relaunch it; to redo it, the member seeks the task out themselves. (user-originated)

## Release

- Staff see the new project pages first, on web and mobile. Members get them once web, mobile and admin are all done. (agent-proposed, user-approved)

## Project quality and growth brainstorm

- The broader examination of project quality (impact and excitability), communicated goals, the model's shortcomings, and how the Alliance becomes a platform of mass appeal, participation and power, including the official/unofficial projects and communities idea, is discussed in chat only and recorded nowhere in the repository. (user-originated)
