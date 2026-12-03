---
user: markzxu
task: Seven admin panel PRs were open when the admin redesign (#1104) merged. Check which are still relevant, carry over in one small PR what main lacks, close the six that main replaced, and rebase #1093 separately.
---

# Requirements

1. The admin Home page's Members over time chart and churn rates read each day key from the server as that calendar day, so a point for Dec 1 shows as Dec 1 in Pacific time and the 30-day churn rate looks back exactly 30 days across a clock change. (agent-proposed, user-approved)
2. Home rates each task by completed ÷ joined, the same rate as the server's `completionRate`, in the task completion bars' label, which reads "completed/joined (rate%)", in their hover card, and in the task stats table. (agent-proposed, user-approved; restated from 01a1ed4a-beb8-7000-a427-43be3a7c0c5c-admin-redesign-core-pages, on the closed PR #1107)
3. The members list's task history bars have a key naming each colour, and each bar has a screen-reader name. (agent-proposed, user-approved)
