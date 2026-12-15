# Decisions

Implements server PR 2 of `01a27b21-a93b-7000-95fd-9a93d98d9f6d-project-timeline-spec` (its **Evergreen** and **New-member sequence** sections), stacked on `01a27b27-320d-7000-932b-9a83fab3df49-project-tasks-api`, which added the `availability` and `relaunchedAt` columns. Only refinements and departures are recorded here.

## Contract other sessions build against

- `PUT /actions/:id/availability` `{ availability }` and `POST /actions/:id/relaunch` (admin, both return `AdminActionDto`); `GET` and `PUT /new-member-sequence` `{ firstActionId, secondActionId }` (admin, `NewMemberSequenceDto`). Agent decision.
- The member's view of an action reports the evergreen state through `viewer`, which the queues already read: `optional` with `optionalReason` `always_on` for an always-on task, or `new_member_sequence` for a live weekly task made optional by the sequence; `sequenceStep` (1 or 2) on the sequence task that is currently required; and `relation` counted from the latest relaunch. Agent decision.
- Repeat completions go through the member's task-form submission only. Kora, forum and admin completion paths keep refusing a second completion. Agent decision.

## Always-on

- Making an action always-on soft-deletes every event dated after its "Members taking action" event, takes it out of its suite, and requires it to have that event. Onboarding actions are refused, since they already admit new members. Making it weekly again doesn't restore the deleted events; staff add a deadline in its events. Agent decision.
- A database check keeps an always-on action out of suites and off onboarding. A later event can't be added to it through the event or suite-event editors (`assertAlwaysOnStaysOpen`), which a check constraint can't express across tables. Agent decision.
- An always-on action is assigned to a member who is in its cohort and has an agreement running from the later of its launch and the member's latest signing, with no end. Away status is ignored, since the action has no window to be away during. Agent decision.
- Deadline-relative reminders stop because the deadline event is deleted, and the scheduler already skips a deadline-relative reminder group with no deadline. Absolute-time reminders stay. Reconstructed from existing code.
- General updates attached to the suite the action left no longer show on its project page. Agent decision.

## Relaunch

- A relaunch appends to `relaunchedAt` and notifies no one. Only a launched always-on action can be relaunched. Agent decision.
- The viewer's relation, the legacy `userRelation` and the dismissal count consider only activities since the latest relaunch, so a relaunch puts the action back in the queue of members who completed, withdrew or hid it. The public share page's relation ignores relaunches. Agent decision.

## New-member sequence

- The picks live in a single-row table (`new_member_sequence`, a check pins `id = 1`) holding both picks and `firstConfiguredAt`, set the first time both picks are saved and never moved afterwards. Deleting a picked action detaches it. Agent decision.
- A pick must be always-on, and a picked action can't be made weekly. Agent decision.
- Progress counts any terminal activity, completion or withdrawal, and ignores relaunches. The spec says "until they have completed both"; reading withdrawal as progress keeps a member who withdrew from leaving a required task they refused in their queue every week. Agent interpretation.
- A member is on the sequence only if their first signing is at or after `firstConfiguredAt`, and only while they are assigned the current pick. The `contract_gap` optional reason outranks `new_member_sequence`, so a member who signs mid-week still sees that week's live task as a contract gap. Agent decision.
- For missed weeks, a member is held to the pick current at the suite's earliest launch, and only if they would otherwise count for that suite and are in the pick's cohort. That week is met if the pick was done by the suite's close. The pick appears among the suite outcome's actions, so the missed-week record names it. Agent decision.

## Admin controls

- Availability and relaunch sit in an Availability section on the task's Details tab, outside the project header S5 owns. Making a task always-on and relaunching both reach real members' queues, so they take the typed launch phrase; making one weekly takes a plain confirmation. Agent decision.
- The picks have their own place, Tasks → First tasks (`/tasks/first-tasks`), a two-select Settings form. A native select over always-on tasks is used instead of `Combobox`, since the always-on list is short. Agent decision.
- The readiness checklist no longer asks an always-on task to be part of a suite. Agent decision.

## Structure

- `MemberActionsService`'s viewer-cohort computation moved to `ViewerCohortService` so the sequence service can reuse it without a circular dependency. Agent decision.
- `user-action-status.spec.ts`'s fixtures moved to `user-action-status.fixtures.ts`, shared with the new `always-on-status.spec.ts`, bringing the spec under the 500-line limit. Agent decision.
