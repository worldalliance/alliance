---
user: Alex Dorey
task: Fix Kora's inaccurate count of completed reviews (ALL-2762) by taking skipped conversations out of the assignment, which also fixes skipped conversations using up the time budget (ALL-2750)
---

# Requirements

- A conversation a member skips by opting out of its category is taken out of their assignment: it no longer counts toward the assignment's 15-minute budget, toward any count labelled "reviewed", or toward what the assignment holds, and it goes back to the pool for other reviewers. (agent-proposed, user-approved)
- Every count a member sees that says "reviewed" counts only conversations they finished reviewing: the review tool's progress ("N reviewed"), each assignment's row on the Kora home page, the "You reviewed N conversations. Thank you" heading, the home page's "N conversations reviewed so far" total, and "You've reviewed N more". (agent-proposed, user-approved)
- After a member skips a category, they get conversations from other categories in its place, up to the budget, as a member who skipped nothing would. (ALL-2750-proposed, user-approved)
- The fix ships now, without waiting for a member's report of which screen showed the wrong count. (agent-proposed, user-approved)
