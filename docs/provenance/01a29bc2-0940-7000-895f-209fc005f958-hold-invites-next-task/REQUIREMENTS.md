---
user: chonboncode
task: Take the "Next task" button and the Invites page updates out of production and keep them on staging
---

- The "Next task" button on the task success screen (#1202) and the Invites page update (#1204) reached production before the user intended. Revert both on production and leave them on staging. (user-originated)
- List both in `dirty.txt`, so neither goes to production without the user's knowledge. (user-originated)
