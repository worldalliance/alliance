---
user: Alex Dorey
task: There are now more Kora transcripts than the 26 conversations at launch. Add back the ability for members to review more transcripts after they complete their Kora task, from where they see the card "Task complete! … I reviewed 2 transcripts about personal boundaries."
---

# Requirements

This supersedes, for the parts below, `01a238da-cfe4-7000-b99a-6e231c5324a9-kora-members-review-only-tasks`, which removed every way for members to review more.

## Where members can review more

- Members who completed their Kora review task get a "Review more transcripts" button again on the completed task card, on web and on mobile. (user-originated)
- The finish screen inside the review panel, shown right after the member finishes their task's review, offers the same button. (agent-proposed, user-approved)
- The button shows only while there is something for that member to review; otherwise it is hidden, so members never reach a dead end. (agent-proposed, user-approved)
- No note goes beside the button: neither "Thank you. You can keep reviewing chat transcripts if you'd like." nor "Thank you. Your review is done." (user-originated)

## What reviewing more counts toward

- Extra reviews are separate from the task: the card's "I reviewed N transcripts …" sentence keeps counting only the transcripts the task's own review covered. (agent-proposed, user-approved)

## Keeping going

- After a member finishes an extra batch, the review page offers "Review more" again while something is left for them to review, as it does for outside participants. (agent-proposed, user-approved)

## Unchanged

- The Kora project page still offers members no start for a newly opened batch, and the admin "notify more" send still skips members. (agent-proposed, user-approved)
