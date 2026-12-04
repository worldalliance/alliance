---
user: Akash
task: If a Kora transcript is more than 3750 words long, a reviewer only gets it if they are a non-Alliance member (external reviewer), or an Alliance member who has completed their normal task and opted in to review more transcripts after their 15 minutes are up.
---

# Requirements

- A transcript is long when it has more than 3750 words; one of exactly 3750 words is not long. (user-originated)
- A long transcript is given only to a reviewer who meets at least one of: (user-originated)
  - they are an external reviewer: a Kora participant, not an Alliance member;
  - they are an Alliance member reviewing more transcripts after completing their normal task.
- "Completed their normal task and opted in to review more" means an extra assignment: one a member starts with the existing "Review more" button after finishing an earlier assignment. There is no new opt-in setting. (agent-proposed, user-approved)
- A member who opens the review page with no Kora action and no finished assignment gets no long transcripts, since they haven't completed their normal task. (agent-proposed, user-approved)
- Words are counted across every message of the conversation, the child's and the AI's, the same way the upload already counts words for its reading-time estimate. The count is stored when a transcript is uploaded, and transcripts uploaded before this change get theirs too. KORA's `estimated_completion_time` doesn't affect it. (agent-proposed, user-approved)
- 3750 words is the 15-minute review time of a member's Kora action at 250 words a minute. (user-originated)
- The server works the cutoff out from the action's review time and the 250 words a minute, so changing the review time changes the cutoff with it. (agent-proposed, user-approved)
- Apart from leaving long transcripts out for reviewers who don't qualify, picking is unchanged: long transcripts aren't preferred for reviewers who qualify. (agent-proposed, user-approved)
- The admin research page's Conversations table shows each transcript's word count in a "Words" column. (agent-proposed, user-approved)
- A separate, left-aligned "Length" column right after Words shows a "Long" badge for a long transcript and nothing otherwise, so the Words cell holds only the number. (agent-proposed, user-approved)
