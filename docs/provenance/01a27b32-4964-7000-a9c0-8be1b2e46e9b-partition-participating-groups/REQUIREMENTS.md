---
user: Alex Dorey
task: Investigate Linear issue ALL-2700, a Participating groups task in a partitioned suite being hidden from every member the partition assigns, and implement the recommended fix.
---

# Requirements

- Once a partitioned suite has launched, a member whose saved partition decision includes them in a Participating groups task can open it and gets it on their home page. A member whose decision doesn't include them can't see it. Participating groups stays allowed in partitioned suites. (agent-proposed, user-approved)
- A Participating groups task with no cohort of its own is visible to members its saved decisions admit, whether or not its suite is partitioned. So when staff clear an ordinary task's cohort after launch, members already admitted keep seeing it. (agent-proposed, user-approved)
- Checking many members at once loads these tasks' saved decisions in one query, not one per member. (agent-proposed, user-approved)
- The admin's Details tab stops saying nobody sees a Participating groups task with no conditions in a partitioned suite. (agent-proposed, user-approved)
- Tests cover a Participating groups task in a partitioned suite. (agent-proposed, user-approved)
