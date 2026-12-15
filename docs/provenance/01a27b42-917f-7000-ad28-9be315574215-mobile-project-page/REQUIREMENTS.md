---
user: chonboncode
task: Build the member mobile project page on `apps/mobile/app/(app)/actions/[id]/index.tsx`, the mobile part of the project timeline spec.
---

This task implements the mobile workstream of `01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec`, against the API that `01a27b27-320d-7000-932b-9a83fab3df49-project-tasks-api` built. Those directories hold the requirements this restates.

- Every task page becomes a project page: the header is the project, and the task is one of several events in the project's timeline. Timeline events are tasks, updates, and members, experts or staff taking action. (user-originated; restated from 01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec)
- The page keeps the description, contributors and every other element the task page has today. (user-originated; restated from 01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec)
- A task with several cohort variants appears on the project page as one task with one completion count and one progress bar. (user-originated; restated from 01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec)
- `/actions/:id` stays the member entry point on mobile. It renders the project page with that task open in the timeline, so share links, push notifications and installed mobile apps keep working. (agent-proposed, user-approved; restated from 01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec)
- Staff see the new project pages first; members get them once web, mobile and admin are all done, decided by one server-side switch the apps read from the API. When the switch gives a viewer no project layout, the screen is exactly today's screen. (agent-proposed, user-approved; restated from 01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec)
- The timeline runs oldest first with the current point highlighted. An always-on task appears once, at its first launch, badged always-on, with relaunches as events under it. (agent-proposed, user-approved; restated from 01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec)
- Web and mobile build their timeline from the shared helper, so both show the same items in the same order. (agent-proposed, user-approved; restated from 01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec)
