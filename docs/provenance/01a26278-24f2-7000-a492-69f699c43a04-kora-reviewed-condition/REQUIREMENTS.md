---
user: Alex Dorey
task: For the second week of KORA, make a page of the task form conditional on whether the member did the KORA task the week before (Linear ALL-2810).
---

# Requirements

- Staff can show or hide a task form's pages and blocks by whether the member did Kora before, so the second week's task can show different content to members who did the first and members who didn't. (user-originated)
- It is done with a new show/hide rule in the form builder, not with two copies of the task sent to different members. (agent-proposed, user-approved)
- The rule is "has / has not reviewed any Kora transcript". It names no task. A member has reviewed one once they finished at least one transcript review anywhere, extra reviews included, even if they never completed the task it came from. It can become true during the second week's own task, so the intro may differ when reopened. (agent-proposed, user-approved)
- This replaces ALL-2810's wording, which shows the fields only to members who completed task 185 (Kora Part 1). (user-originated)
- The rule works both in a Kora review task's form, which members see as the review's intro, and in ordinary task forms. (agent-proposed, user-approved)
- A Kora review task's intro obeys the show/hide conditions on its pages and blocks. This supersedes "The intro ignores show/hide conditions on its pages and blocks", and the Form tab warning about it, in `01a257c6-bc2c-7000-8f16-f6b75bb69f73-kora-task-form-intro`. (agent-proposed, user-approved)
- A member whose Kora review intro has no page for them, because every page or block is hidden by its conditions, gets no Info ("About this project") button in the review. They never see intro content that staff didn't pick for them. This narrows "the review's Info button reopens the pages" in `01a257c6-bc2c-7000-8f16-f6b75bb69f73-kora-task-form-intro` to members with a page to reopen. (user-originated)
