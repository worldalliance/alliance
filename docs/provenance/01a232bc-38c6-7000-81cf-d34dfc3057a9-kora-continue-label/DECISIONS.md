# Decisions

- **Started means the member has an unfinished review for the action that opening it would resume**, read from the server, so the label is right on every device. Task forms keep their place on the device, but a Kora review's progress is only on the server. (agent decision)
- **A read-only endpoint of its own**, `GET /actions/:id/kora-review/progress`: the review's own endpoint starts a review, and every action payload would otherwise pay for a Kora query. (agent decision)
- **The button waits for the answer**, as a task form's does for its saved place, so the label doesn't change under the pointer. A failed check, such as an app ahead of its server, reads as "Begin". (agent decision)
- **One rule for an open assignment.** `openAssignment` (`server/src/kora/kora-open-assignment.ts`) holds the unfinished-and-not-closed conditions for both the label and resuming, so the two cannot drift apart. It also keeps `kora-review.service.ts` under 500 lines once #1114 is in. (agent decision)
