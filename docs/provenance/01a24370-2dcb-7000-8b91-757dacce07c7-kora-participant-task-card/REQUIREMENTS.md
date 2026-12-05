---
user: chonboncode
task: Fix the Kora flow for non-members who arrive through /safer-chatbots, so after sign-up they see the platform's task card and start the review with the same intro and video members get.
---

# Requirements

1. The public Safer Chatbots for Children project page (`/projects/safer-chatbots-for-children`, reached from `/safer-chatbots`) no longer shows the participant count or its progress bar toward the participant goal. (user-originated)
2. After signing up, a non-member participant lands on a page that shows the review as the platform's normal task card, in the style of the public action page (`/actions/:id`), with a big green begin button, instead of the "Review conversations by <date>" page. Sending them to the action page itself is preferred only where that works without an invite code in the URL. (user-originated)
3. A non-member's review starts with the same introduction pages and video members see before the review, not directly with the review's pre-survey. (user-originated)
4. Participants go straight to the real review: the example conversation is removed entirely, with no card, link or page (`/projects/safer-chatbots-for-children/review/example` no longer exists). (user-originated)
5. For design consistency, the participant's home page shows the Kora review action's own public page content, as on `/actions/:id`: its header (project, title, short description) above the task card, and its Description and Contributors sections below it. It has no discussion box, and none of the Kora page's own background copy, dropdown or questions footer. (user-originated)
6. The participant's home page shows no action image, even when the action has one. (user-originated)
