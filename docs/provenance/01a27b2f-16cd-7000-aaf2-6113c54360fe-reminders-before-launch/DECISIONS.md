# Decisions

- A reminder group with a suite covers the suite's tasks. Archiving one of them takes it out of the reminder's recipients, task list and group leads count, and the reminder stops once every task it covers is archived. Stopping it whenever the task it hangs on is archived would silence the suite's live tasks: in the staging copy of December 2026, each of the 61 suites with reminders hung all of them on one task, and 24 of those suites had several tasks.
- Missed-suite notices still count archived tasks. `ActionSuspensionService` counts a miss on an archived task toward suspension, so dropping it from the notice would suspend a member without the warning.
- The launch check is in `findPlansForGroup`, which dispatch, the schedule and the admin's previews share, so a preview shows what will send.
- A reminder that comes due before launch sends at launch if launch comes within dispatch's existing 3 hour lookback, and otherwise never sends. A longer hold would deliver reminders whose wording no longer fits.
- The save-time check is in `assertReminderGroupSendable`, which create, update and the admin's tentative preview share. A range is judged by its start even though a member's own send time falls later in it, the rule the suite launch panel already applies (`remindersBeforeLaunch`).
