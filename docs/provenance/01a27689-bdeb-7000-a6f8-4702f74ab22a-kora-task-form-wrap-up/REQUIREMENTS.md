---
user: Alex Dorey
task: Spec code changes that let a Kora review action's task form hold an optional wrap-up of questions shown to members after the review, in place of the built-in exit survey, with the review's place marked in the form builder and the answers in the Responses tab; then proceed on a new worktree.
---

# Requirements

Builds on `01a257c6-bc2c-7000-8f16-f6b75bb69f73-kora-task-form-intro`, where a Kora review action's task form became a view-only intro that can't hold questions. That rule now covers only the intro (the pages before the review), superseding it for the wrap-up.

## Goal

- The Alliance administrator deploying each Kora review action can change the questions members answer at the end of the review, by editing the action's task form, without a code change. (user-originated)
- Members only. Outside KORA participants (signed in to the Kora project without an Alliance account) keep the review tool's built-in exit survey, worded as KORA fixed it. (user-originated)

## Shape

- A Kora review action keeps the `kora_review` task kind and its own review screen; the review is not a new element type that any task form can hold. (agent-proposed, user-approved)
- In the form builder, the administrator marks where the review sits in a Kora review task's form with a marker. Pages before the marker are the intro, as today. Pages after it are the wrap-up. (marker: user-originated, choosing between agent-proposed options; intro/wrap-up split: agent-proposed, user-approved)
- The wrap-up is an ordinary set of task-form pages that can ask questions. (agent-proposed, user-approved)
- The member sees the wrap-up after finishing the review. Answering it is optional. (shown after the review: agent-proposed, user-approved; optional: user-originated)
- Wrap-up answers are saved as a response to the action's task form, so they appear in the task's Responses tab like any form task's responses. (user-originated)
- Completing the review still completes the action; the wrap-up doesn't. (agent-proposed, user-approved)
- A new Kora review task's wrap-up starts empty: it is not seeded with the built-in exit survey's questions. (user-originated)

## Exit survey and KORA's export

- A Kora review action with a wrap-up doesn't ask its members the built-in exit survey. (agent-proposed, user-approved)
- A Kora review action with no review marker behaves as today, built-in exit survey included, so members' exit answers keep going into the export to KORA. Week 1's action works this way. (user-originated)
- Wrap-up answers are for Alliance staff and don't go into the export to KORA. Adding them to KORA's final export, if needed, is later work at the end of the program. (user-originated)
