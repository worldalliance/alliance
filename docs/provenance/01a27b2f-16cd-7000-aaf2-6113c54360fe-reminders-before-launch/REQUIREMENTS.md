---
user: Alex Dorey
task: Fix ALL-2473, reminders can send before their task has launched. Build the send-time check, the save-time check and an archived-task check; file the reschedule warning separately.
---

# Requirements

- When sending, the server skips any reminder whose task has not launched, meaning the member-action event the reminder group hangs on is still in the future. (agent-proposed, user-approved)
- When a reminder group is created or updated, the server refuses one whose send time, or the start of its send range, is before its task's launch. (ALL-2473-proposed, user-approved)
- An archived task stops sending reminders. (user-originated)
- Warning staff when rescheduling a launch leaves existing reminders timed before it is filed as its own Linear issue and not built here. (agent-proposed, user-approved)
