# Decisions

Refines how `01a2856b-1c31-7000-9b07-aed78f47f14c-year-end-task-elements` decides that a task is over.

- **A task is missed once its member deadline passes.** The count read the action's current stage and took office action as still open. Most actions stay in office action after their deadline, so their misses never counted. `viewer.deadlinePassed` is the rule reminders and suspension already use.
- **Abandoned actions still count only when completed.** Staff stopped them, so a member who hadn't finished didn't miss them.
- **Work the member's agreement didn't cover for the whole window is left out.** It is optional for them everywhere else in the app.
- **A withdrawn task counts as assigned and not completed.** Unchanged.
