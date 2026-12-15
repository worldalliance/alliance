---
user: chonboncode
task: Build the member web project page on `/actions/:id`, the web part of the project page spec.
---

Web PR of the spec in `01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec`, built against the API of `01a27b27-320d-7000-932b-9a83fab3df49-project-tasks-api`.

- Every task page becomes a project page: the header is the project, and the task is one of several events in the project's timeline. Timeline events are tasks, updates, and members, experts or staff taking action. (user-originated; restated from 01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec)
- The page keeps the description, contributors and every other element the task page has today. (user-originated; restated from 01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec)
- A task with several cohort variants appears on the project page as one task with one completion count and one progress bar. (user-originated; restated from 01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec)
- `/actions/:id` stays the member entry point. It renders the project page with that task open in the timeline, so share links and notifications keep working. (agent-proposed, user-approved; restated from 01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec)
- Staff see the new project pages first. Members get them once web, mobile and admin are all done; until then a member's `/actions/:id` is today's page. (agent-proposed, user-approved; restated from 01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec)
