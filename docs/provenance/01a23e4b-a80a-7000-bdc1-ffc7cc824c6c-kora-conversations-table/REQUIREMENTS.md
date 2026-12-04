---
user: Alex Dorey
task: For the KORA assignments table, make the header sticky so it stays on the page when scrolling down, make some of the columns sortable, add a "Preview" button that opens a popup that displays how the whole conversation renders in the review tool, and add a column for "word count".
---

# Requirements

The table is the Conversations panel on the admin's Research → Assignments tab: one row per uploaded conversation. (agent-proposed, user-approved)

- The table's header row stays in view while scrolling down its rows. The table scrolls inside the panel at a maximum height, and the header sticks to the top of that scroll area. (agent-proposed, user-approved)
- The Reviews, Word count, Median time, Fastest and Slowest columns are sortable. (user-originated)
- A Word count column shows each conversation's words across all its turns, child and AI, counted as the server's reading-time estimate counts them (whitespace-separated). (agent-proposed, user-approved)
- Each row has a Preview button that opens a popup mounting the live review tool on that conversation, as reviewers see it, with nothing saved. (agent-proposed, user-approved)
