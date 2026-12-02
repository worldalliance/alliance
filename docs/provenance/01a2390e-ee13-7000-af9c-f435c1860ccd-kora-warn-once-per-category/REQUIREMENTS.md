---
user: Alex Dorey
task: Make the KORA review tool's content warning show once per category per session.
---

# Requirements

- The KORA review tool (`kora-review`) shows a category's content warning before the first pending conversation of that category the reviewer opens in a session. Once they press "Continue" on it, later conversations in that category open without a warning for the rest of the session. This replaces the warning before every pending conversation in `01a238e4-765a-7000-bcb2-540ea0d57ceb-kora-warn-every-category` and in the code since the first review flow. (agent-proposed, user-approved)
- A session is one time the tool is open: a reviewer who leaves and comes back sees each category's warning again. (agent-proposed, user-approved)
