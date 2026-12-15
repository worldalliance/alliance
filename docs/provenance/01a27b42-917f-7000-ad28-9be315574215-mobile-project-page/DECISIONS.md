# Decisions

Implements the mobile workstream of `01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec` against the contract in `01a27b27-320d-7000-932b-9a83fab3df49-project-tasks-api`. Only mobile choices are recorded here.

## Loading

- The screen fetches `GET /actions/:id/project-page` (`apps/mobile/lib/useProjectPage.ts`) and, in parallel, the open action through the existing `useActionHandlers`, keyed on `openAction.id` once the page has loaded and on the URL's id until then. The task panel keeps reading the live action from the action store, so completion, opt-out, event-boundary refetches and the completion hold work as before; the page response supplies the layout switch, header and timeline. Members without the layout wait on the slower of two parallel requests instead of one. When the open variant differs from the URL's action, a second action fetch follows the page. Agent decision.
- The page query sits under `queryKeys.actions()`, so every existing invalidation of the member's actions (completing, opting out, dismissing) also refreshes the task counts. The hook lives in `apps/mobile` because `shared/lib` belongs to the server session; web has its own (`apps/frontend/src/lib/useProjectPage.ts`). Agent decision.
- The screen waits for both requests and shows today's "Could not load action" state if either fails on first load, rather than falling back to the old layout, so a staff member never sees the wrong layout silently. `projectLayout` without `content` throws, since the contract rules it out. Agent decision.
- The screen's state is keyed on the URL id, because a deep link to another action can reuse the mounted screen with new params; without the key the previous action's tab and scroll state carried over. Agent decision.

## Layout

- With `projectLayout` false the screen renders exactly as before: today's body moved into `components/actionPage/` (`ActionContributors`, `ActionTabs`) and both layouts use it. A full-relaunch screenshot of a member's `/actions/162` on the base screen and on this branch compared byte-identical. Agent decision.
- With the layout, the header shows `content.header` (image, name, summary), then the project timeline from `buildProjectTimeline`. A task row shows its launch title and relative time ("Not launched yet" when unlaunched), the task name, an "Always on" badge when `action.availability` is `always_on`, and one count and bar from `getCompletedPercentage({ onboarding: false, optional, usersJoined: membersJoined }, { count: membersCompleted })`, the same rule and copy as today's action cards and the web page. No count shows while `membersJoined` is 0, before the server's first member-count sweep. Agent decision, matched to the web session's choices.
- The open task expands in place with its short description (left out when it equals the header summary, which falls back to a task's short description), contributors, and today's Task, Activity, Description and Comments tabs. Its launch updates follow that content, so the task form isn't pushed below a long update. The per-action events panel is left out, since those events are timeline items now. Agent decision.
- Events, relaunches and updates name their task above the item, as a link to that task's page, except for the open task's own items, because several tasks' items interleave. Web does the same. Agent decision.
- A page opened on a task after the first scrolls to it, 16 points above its top, once per screen, because push notifications, `?tab=activity` feed links and the task queue land on the latest task, usually at the bottom of an oldest-first timeline. A page opened on the first task stays at the top so the project header shows. Agent decision.
- Tapping another task pushes `/actions/<its action.id>`, a new screen, so Back returns to the previous task. Agent decision.
- Copy: "Always on", "Relaunched", "Not launched yet", in `components/projectPage/copy.ts`, the same words web uses. General updates show their own name rather than a "General update" title, since the card header already reads as an update. Agent decision.

## Tests

- `ProjectTaskItem.test.tsx` covers the cross-variant count, the badge, and link versus open. Rendering the progress bar under bun needed a `react-native-reanimated` stand-in in `apps/mobile/test-setup.ts`, alongside the existing preload mocks. Agent decision.
