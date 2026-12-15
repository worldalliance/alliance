# Decisions

Implements server PR 1 of `01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec`, whose `DECISIONS.md` holds the design this follows. Only refinements and departures are recorded here.

## Contract other sessions build against

- One endpoint, `GET /actions/:id/project-page` (`projectPageFindOne`, `AuthOptionalGuard`), returns `ProjectPageDto`: `projectLayout`, `openAction: ActionDto`, and `content?: ProjectPageContentDto` (`header`, `tasks`, `generalUpdates`), set exactly when `projectLayout` is. It 404s wherever `GET /actions/slug/:id` would. Agent decision.
- The release switch rides on that response rather than a separate flag endpoint: a client on `/actions/:id` makes one call and renders either layout from it, since without the project layout `openAction` is the URL's action exactly as `GET /actions/slug/:id` returns it. Agent decision.
- Each task carries the full `ActionDto` of the variant the viewer sees, rather than a narrower summary, so web and mobile keep using their existing action helpers (`viewer`, status, events, updates). The open task's `action` is `openAction` itself. The page DTO takes these DTOs as input, the one place this repo's "DTO inputs are raw data" convention gives way, because `MemberActionsService` already returns built `ActionDto`s carrying the viewer's computed state. Agent decision.
- The spec says the endpoint returns "ordered timeline items". The server returns the ordered tasks and the raw events, updates and general updates; `buildProjectTimeline` in `shared/lib/projectTimeline.ts` interleaves and orders them, so web and mobile share one ordering and both re-derive the current point from the device clock. Agent decision.
- The spec names `shared/src/lib/`; the package's directory is `shared/lib/`. Agent correction.
- `Action.availability` (`weekly` | `always_on`) and `Action.relaunchedAt` land in this PR as columns, exposed on `ActionDto`, with nothing able to set them yet, so the shared helper and the app sessions can render always-on badges and relaunch events now instead of waiting for PR 2. Relaunches are a timestamp array rather than events, because a relaunch event would read as the action's deadline to `memberActionPhase`, closing the action. Agent decision.

## Task model

- `ProjectTask` holds `projectId`, `name` and a fenced `membersJoined` count; `Action.projectTaskId` points at it with `ON DELETE SET NULL`, and a project's deletion cascades to its tasks. Agent decision.
- Joining a project (quick-create or `PUT /projects/actions/:actionId`) gives the action a new task named after it with a leading "Optionally " stripped; leaving a project drops its task once empty. Moving an action between tasks is `PUT /projects/actions/:actionId/task` with `taskId: null` meaning a task of its own; renaming is `PATCH /projects/tasks/:taskId`. A task emptied by a move is soft-deleted under a row lock taken before counting, so a concurrent move into it fails with 404 instead of landing in a deleted task. Agent decision.
- Until the backfill runs, a project action with no task shows as its own task with `id: null`. Agent decision.
- The backfill (`server/scripts/backfill-project-tasks.ts`) follows `backfill-projects.ts`: dry run by default, `--apply` to write, idempotent because it only touches actions without a task, joining an existing task whose name matches. Agent decision.

## Counts and the shown variant

- `membersJoined` is the union of each variant's participants, written by the same two paths that write `Action.usersJoined` (the 10-minute sweep and a single action's reload, which now reloads the action's whole task) and fenced the same way. Computing it per page view would resolve every variant's cohort over all active members on each request. Agent decision.
- `membersCompleted` is computed per request from terminal activities: members whose latest terminal activity on any variant is a completion, each counted once. Agent decision.
- The shown variant is the one the viewer is assigned or has a completion or withdrawal on, preferring the URL's; else the URL's; else the earliest launched. "Admitted" in the spec is read as `viewer.assigned` or a recorded relation, the viewer fields the member feed already computes. Agent interpretation.
- A task shows when the viewer's feed lists one of its variants; the URL's task always shows. Events and updates are the shown variant's, so a member sees their own variant's schedule and updates, as on today's action page. Agent decision.
- The header falls back to the latest launched shown task's short description and image, or the open action's before any launch. Agent decision.

## Release switch

- `PROJECT_LAYOUT_FOR_MEMBERS` in `server/src/actions/project-layout.ts`, a constant, off. Flipping it is a one-line reviewed PR, which matches the spec's "a separate step the user approves"; an env var would add deploy configuration for one flip. Staff (`user.admin`) always get the layout. Agent decision.

## Event kinds

- `expert_action` is added to `ActionStatus` directly, without expand-migrate-contract. Installed mobile builds don't validate enum values at runtime (the generated client is types only), render timeline events from their stored `title`, and their status-keyed lookups (`common/src/taskBadge.ts`) read an unknown value as falsy, the same as `office_action`. An installed build's "Pending office resolution" filter (`shared/lib/actionsListPage.ts`) won't list an action whose current status is `expert_action`; it degrades rather than breaks. Measured by reading the code, December 2026. Agent decision.
- The migration adds the enum value with `ALTER TYPE … ADD VALUE` instead of the generator's type swap, which rewrites `action_event` and its indexes. Agent decision.
- "Office action" becomes "Staff taking action" in server labels, admin badges, defaults and copy, the member terminology page, the mobile onboarding example, and stored event titles ("Office taking action" → "Staff taking action", "Pending office action" → "Pending staff action") by data migration. "Pending office resolution", the resolution default, is a different kind and keeps its wording. Agent decision.
- `action.entity.ts` gains a `max-lines` waiver rather than a split: it is one TypeORM entity whose columns can't be divided across files. Agent decision.
