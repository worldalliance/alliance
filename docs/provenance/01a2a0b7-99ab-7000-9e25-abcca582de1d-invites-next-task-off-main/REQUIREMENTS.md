---
user: chonboncode
task: Move the Invites page updates and the "Next task" button off main into two draft PRs, so nobody releases them by accident
---

- Neither the Invites page updates (#1204 and its follow-ups) nor the "Next task" button on the task success screen (#1202 and its follow-ups) is on `main`. Each lives in its own draft PR. This supersedes the requirement in `01a29bc2-0940-7000-895f-209fc005f958-hold-invites-next-task` to keep them on staging. (agent-proposed, user-approved)
- The year-end task elements (#1210) stay on `main` and can be released without either feature. (user-originated)
