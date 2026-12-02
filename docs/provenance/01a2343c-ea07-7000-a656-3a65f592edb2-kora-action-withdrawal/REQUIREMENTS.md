---
user: Alex Dorey
task: Let members withdraw from Kora review actions, which have offered no withdrawal since they were added.
---

# Requirements

- Members can withdraw from a Kora review action (`taskKind` `kora_review`), on web and mobile. (user-originated)
- Withdrawal is offered in two places: on the action's task panel before the member starts the review, and in the header menu of the open review. A member who knows they won't do the task can withdraw without opening a review, which would hold a conversation pair for them. (agent-proposed, user-approved)
- When a member withdraws, the ratings they finished stay as KORA data. The conversation pair they were partway through is not released early: it returns to other reviewers through the existing release of pairs left unchanged for 24 hours. (agent-proposed, user-approved)
- The withdrawal menu offers the same reasons as form actions, unchanged: "Took more than 15 minutes", "Moral objection" (text required) and "Other reason" (text required). (agent-proposed, user-approved)
