# Decisions

Agent decisions behind `REQUIREMENTS.md`. Implementing sessions may refine a decision inside their own scope, recording it in their own task's `DECISIONS.md`. A change that another session's work depends on (any API shape, field, enum value, shared helper or term below) goes back to the coordinating session first, which relays it to every affected session. That rule is what keeps the sessions consistent.

## What exists (reconstructed from code, December 2026)

- `Project` (`server/src/actions/entities/project.entity.ts`) groups actions; step order comes from each action's `member_action` event date. It has a name, slug and categories, and no description or image.
- Cohort variants are separate `Action` rows, usually in one `ActionSuite`, often sharing a name (local data: 162, 163, 164 "Invite a company to join a food waste pact"; 169 "Make a plan…" beside 171 "Optionally make a plan…"). A suite can also hold different tasks (suite 71 holds four), so suite membership doesn't identify a task.
- Members see `/actions/:id` (web `apps/frontend/src/components/ActionContents.tsx`, mobile `apps/mobile/app/(app)/actions/[id]/index.tsx`) with a project-name line above the title and a per-action timeline (`shared` `processActionTimeline`, web `ActionEventsPanel.tsx`). Web `/projects/:slug` is static public progress content (`apps/frontend/src/content/projects.tsx`) and stays as it is.
- Admin has `/projects`, `/projects/:id` (Tasks, Timeline, Updates tabs) and `/projects/:projectId/action/:actionId` (`apps/admin/src/pages/projects/`).
- Onboarding actions (`onboarding: true`) already stay open to members who join later. Three consecutive missed required suites suspend an agreement (`server/src/actions/missed-suite-streak.ts`).

## Vocabulary

Code keeps "action" for one `Action` row. "Task" in this effort means a project task: one entry on the project timeline, made of one or more variant actions. Member-facing copy says "task".

## Data model

- A new entity holds a project task: belongs to one project, has a display name, and has many variant actions (`Action` gains a nullable reference to it). Every action in a project belongs to exactly one task after the backfill; a new project action created by the admin quick-create gets its own new task. An action without a project renders as a one-task page whose header is the action.
- The backfill is an idempotent script in `server/scripts/` that proposes groups (same project, same name after stripping a leading "Optionally ") and prints them for staff to confirm before writing; anything it can't group becomes its own task. Staff fix groups in admin afterwards.
- `Project` gains optional `summary` and `image` for the header. When unset, the header falls back to the latest launched task's short description and image.

## Counts

- A task's completion count is unique members who completed any of its variants. Its progress bar is that count over unique members admitted to any variant. Repeat completions of an always-on task never inflate either number.
- Form-defined aggregate progress bars stay inside the open task, for the viewer's own variant.
- The open task shows the variant the viewer is admitted to; with none, the variant the URL names.

## Timeline

- Oldest first, with the current point highlighted, as the existing web `Timeline` does.
- Items: each task (its "Members taking action" launch, deadline, and later staff, expert and resolution events), action updates, and general updates attached to the project's suites. An always-on task appears once, at its first launch, badged always-on, with relaunches as events under it.
- "Experts taking action" is a staff-authored event kind like the others. Adding a status value must not break installed mobile apps: check how the generated client and mobile parse unknown enum values, and use expand-migrate-contract if they would fail. Who counts as an expert is not decided yet; it only affects copy.
- "Office action" is relabelled "Staff taking action" wherever members or staff read it.

## API

- One member endpoint returns everything the project page needs: header, ordered timeline items, per-task counts and the viewer's state per task. The web and mobile pages build their view from a pure helper in `shared/src/lib/` that the server session writes, so both apps show the same items in the same order. The existing action endpoint keeps its shape for installed apps.
- Admin reads the same task grouping through admin DTOs.
- The server session writes the exact generated type names and endpoint paths into its own PR's provenance and its report, and the app sessions build against those.

## Evergreen

- `Action` gains an availability: weekly (today's behaviour, the default) or always-on. An always-on action has no deadline event and no deadline reminders, and its cohort admits members who become eligible later, generalising what onboarding actions do today.
- Staff can relaunch an always-on action. It then returns to the queue of every admitted member whose last completion predates the relaunch.
- An always-on action accepts repeat completions from a member who seeks it out; it leaves the member's queue after their first completion since the last launch or relaunch.
- Always-on actions are never in the required set of any weekly suite, so they never cause or clear a missed week.

## New-member sequence

- Staff pick exactly two always-on actions, in order, in admin. With fewer than two picked, nobody is on the sequence and the weekly task works as today.
- A member is on the sequence from signing their agreement until they have completed both. Members who signed before the sequence is first configured are not on it.
- While on it, the member's required task is the earliest sequence task they haven't done, and every live weekly task is optional for them: completing that sequence task before a weekly suite's deadline satisfies that week, and skipping the live task doesn't count as a miss. Missing the sequence task counts as a miss under the existing three-week rule.
- The existing onboarding actions ("Finish setting up your account", "Make your weekly action plan") stay as they are and come first.

## Release

- One server-side switch decides whether a viewer gets the project layout: staff always, members once it's turned on. Web and mobile read it from the API, so they flip together. Turning it on for members is a separate step the user approves after all three apps are done.
- The evergreen engine is inert until staff mark an action always-on or pick the sequence.

## Workstreams

Every session creates its own worktree with `scripts/new-worktree.sh` and works only there, never in the main checkout, which holds the user's unrelated uncommitted mobile work. Each PR goes through the `review-loop` skill and gets its own provenance directory naming this one. Nothing goes to `production`.

| Session | Owns | Base |
|---|---|---|
| S1 Server | `server/**`, `common/**`, generated `shared/src/client/**`, new project-timeline helpers in `shared/src/lib/`, and admin controls for availability, relaunch and the new-member sequence outside `apps/admin/src/pages/projects/**`. PR 1: task model, backfill, project page endpoint, admin grouping DTOs, shared helper, release switch. PR 2: evergreen engine, sequence, missed-week changes, their admin controls. | `charlie/project-timeline` |
| S3 Web | `apps/frontend/**` except the task queue, and `sharedweb/**` | S1's PR 1 branch |
| S4 Mobile | `apps/mobile/**` except the task queue | S1's PR 1 branch |
| S5 Admin | `apps/admin/src/pages/projects/**` and the project header on admin action pages, including editing task groups | S1's PR 1 branch |
| S6 Queue | web `/tasks` queue and mobile home queue: required sequence task, optional live task, an "Anytime" section for always-on tasks | S1's PR 2 branch |

A session that needs a file another session owns asks the coordinating session instead of editing it.
