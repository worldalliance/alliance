---
user: Alex Dorey
task: Change the Kora review action so a task form can still introduce it, with the Kora review happening on the last page of the task form.
---

# Requirements

Builds on the member Kora review action (`ActionTaskKind.KoraReview`) in
`01a209ec-c2eb-7000-a57f-ddacf107ab18-kora-member-action-spec` and the task flow styling in
`01a22e7f-ebc8-7000-a142-819db497378f-kora-review-task-flow`. Everything those specify about the review itself, what
completes the task and the finished state still holds except where an entry below changes it.

## Setup

- A Kora review action keeps the task type "Kora review", and an admin can also attach a task form to it. The form's pages show first, and the Kora review is added automatically as the form's last page. The task form stays optional: a Kora action without one behaves as today. (agent-proposed, user-approved)
- The Kora review is not an element of the form schema and is not placed in the form editor. (agent-proposed, user-approved)
- A Kora action's intro pages hold information only (text, images, video and other display content); nothing on them is submitted and no form response is stored. (user-originated, choosing between agent-proposed options)
- An admin cannot save or launch a Kora review action whose attached task form contains input fields; the error names the input fields to remove. (agent-proposed, user-approved)

## Member flow

- Opening the action's task starts on the first intro page; moving on from the last intro page shows the Kora review as the final page. (user-originated)
- Once a member has reached the review page, reopening the action's task starts on the review page; they can still go back to the intro pages. (agent-proposed, user-approved)
- The intro pages show the task form's usual page progress; the review page keeps its own conversation count (such as "1 of 10"), as today. (agent-proposed, user-approved)
- What completes the action is unchanged: finishing the assigned conversations or 15 minutes of active review time, whichever comes first. Going through the intro pages does not complete it. (agent-proposed, user-approved)
- When there are no conversations left for the member, they still go through the intro pages; the review page shows "No conversations to review right now. This task is done." and the action completes there, as today. (agent-proposed, user-approved)
- After the action is complete, its task panel shows what it shows today: the "Task complete" note with a button to review more, which goes to the review without the intro pages. (agent-proposed, user-approved)

## Mobile

- In the mobile app, the intro pages render natively like any other task form; moving on from the last intro page opens the review in the existing WebView screen. (agent-proposed, user-approved)

## Staff preview

- Staff previewing a Kora action with intro pages see the intro pages as members do, ending on a placeholder last page saying the Kora review goes there. Previewing never creates a Kora assignment. (agent-proposed, user-approved)
