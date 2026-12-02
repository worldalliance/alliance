---
user: Alex Dorey
task: Spec removing "Review more transcripts" for members doing their Kora tasks. Spec only; no code in this task.
---

# Requirements

Members review Kora transcripts only through their Kora review actions (tasks). Outside participants (signed in to the Kora project without an Alliance account) keep every way to review more that they have today.

This supersedes, for members only, the keep-reviewing requirements in `01a1c67a-0156-7000-a694-8fc78b1dd41b-kora-review-section-spec` (members can keep reviewing after an assignment; members get a push when more reviews are ready), `01a209ec-c2eb-7000-a57f-ddacf107ab18-kora-member-action-spec` (the "Task complete" card and finish screen offer to keep reviewing) and `01a1c30d-d268-7000-8677-b1f0c4aa3ce8-active-member-kora-reviewer` (the member is offered the option to keep reviewing).

## Member task surfaces (web and mobile)

- The "Review more transcripts" button is removed from the completed Kora task card on web and on mobile, and from the finish screen inside the web review panel. (user-originated)
- The note beside it, "Thank you. You can keep reviewing chat transcripts if you’d like.", becomes "Thank you. Your review is done." on the completed task card (web and mobile) and on the web finish screen. (agent-proposed, user-approved)

## Standalone review page (`/projects/safer-chatbots-for-children-26/review`)

- A member never sees "Review more" on this page. Participants still do. (agent-proposed, user-approved)
- A member who reaches this page with nothing open to review sees the heading "Thank you for your reviews", the line "There's nothing for you to review right now. New reviews come to you as tasks.", and a "View tasks" button. Participants keep today's end-state copy. (agent-proposed, user-approved)

## Other entry points

- The Kora project page shows members no start offer for a newly opened batch of transcripts. Participants keep it. (agent-proposed, user-approved)
- The admin "notify more" send ("more reviews are ready") skips members; participants still get it by email or text. (agent-proposed, user-approved)

## Server

- The server starts a member's review assignment only from a Kora review action. The review-more endpoint (`POST kora/review/more`) and the review-state endpoint (`GET kora/review`) never start a new assignment for a member: they continue one the member already has open, or return the end state. (agent-proposed, user-approved)
