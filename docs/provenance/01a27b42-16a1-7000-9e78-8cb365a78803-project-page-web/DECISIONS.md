# Decisions

Follows the design in `01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec/DECISIONS.md` and the API recorded in `01a27b27-320d-7000-932b-9a83fab3df49-project-tasks-api/DECISIONS.md`. Only web refinements are recorded here.

## Data flow

- `/actions/:id` still loads the action through `useActionHandlers`, which owns the task panel's refetching, completion hold and 404 handling, and now also loads `GET /actions/:id/project-page` (`apps/frontend/src/lib/useProjectPage.ts`) in parallel. The page waits for both, so a viewer never sees one layout swap for the other. With `content` set, the handlers load `openAction.id`, the viewer's variant, instead of the URL's id; that variant's load waits on the project page, an extra round trip only when the two ids differ. Agent decision.
- Without `content`, or when the project page request fails, the page renders exactly as before. A failed project page degrades to the complete action page rather than an error, since the action page alone still does everything a member needs. Agent decision.
- Completing or withdrawing from the open task refetches the project page, so the task's count moves with it. Agent decision.
- `useProjectPage` lives in `apps/frontend`, not `shared/lib`, because `shared/lib` belongs to the server session in this effort. Agent decision.

## Layout

- The open task's `ActionContents` renders inside its timeline item, minus what the project layout replaces: the action's image, project line and title (the timeline row carries the task name), the per-action events panel (the project timeline carries those events), and the variant's own completion bar on mobile and in the sidebar (the task row carries the one count across variants). Everything else stays in place: summary, share, form progress bars, follow-ups, task panel, description, contributors, discussion, and the sidebar's activity list and custom stat. Agent decision.
- `/actions/:id/activity/:activityId` keeps today's layout: it is a single activity's detail, not a view of the project. Agent decision.
- A task row shows the task's name, not its variant's, so every viewer reads one name per task; a variant name such as "Optionally make a plan…" stays visible in the task panel. Other tasks link to the variant the viewer sees (`task.action.id`). Agent decision.
- The count reuses `getCompletedPercentage` (`shared/lib/actionCompletedBarWithInfo.ts`) with the task's `membersCompleted` over `membersJoined`, so its wording ("133 / 183 members completed", or "N members completed" for an optional task) matches today's bar. With `membersJoined` at 0, which a task shows until the 10-minute sweep fills it, no count shows rather than a misleading 0. Agent decision.
- A later event names its task with a link under its title, because events of several tasks interleave on one timeline. Agent decision.
- With no project (`header.id` null) the header drops its summary, which is the open task's own and shows under it. Agent decision.
- Copy new to this page ("Always on", "Relaunched", "General update", "Not launched yet", "Timeline") sits in `apps/frontend/src/components/project/projectPageCopy.ts`. Agent decision.
