---
user: Alex Dorey
task: There are now more Kora transcripts than the 26 conversations at launch. Add back the ability for members to review more transcripts after they complete their Kora task, from where they see the card "Task complete! … I reviewed 2 transcripts about personal boundaries."
---

# Requirements

This supersedes, for the parts below, `01a238da-cfe4-7000-b99a-6e231c5324a9-kora-members-review-only-tasks`, which removed every way for members to review more.

## Where members can review more

- Members who completed their Kora review task get a "Review more transcripts" button again on the completed task card, on web and on mobile. (user-originated)
- On the completed task card the button is green, the primary button style. (user-originated)
- The finish screen inside the review panel, shown right after the member finishes their task's review, offers the same button. (agent-proposed, user-approved)
- The button shows only while there is something for that member to review; otherwise it is hidden, so members never reach a dead end. (agent-proposed, user-approved)
- No note goes beside the button: neither "Thank you. You can keep reviewing chat transcripts if you'd like." nor "Thank you. Your review is done." (user-originated)

## What reviewing more counts toward

- Extra reviews are separate from the task: the card's "I reviewed N transcripts …" sentence keeps counting only the transcripts the task's own review covered. (agent-proposed, user-approved)

## Where the extra review happens

- Members review an extra batch inside the same task panel as the task's review (the web task panel, the mobile app's review sheet), not on the project's review page (`/projects/safer-chatbots-for-children/review`). (agent-proposed, user-approved)
- When an extra batch ends, the member sees the same "Task complete!" screen as after the task, with "View tasks" and "Review more transcripts", the latter only while something is left to review. (agent-proposed, user-approved)
- Members never reach the project review page's end screens ("Thank you for your reviews", "You've reviewed N more.", "Review more", or "There's nothing for you to review right now"). (user-originated)
- A member who opens that page with no review open goes straight to their tasks; one with a review open still resumes it there. (agent-proposed, user-approved)

## Unchanged

- The Kora project page still offers members no start for a newly opened batch, and the admin "notify more" send still skips members. (agent-proposed, user-approved)
