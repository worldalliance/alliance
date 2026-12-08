---
user: Alex Dorey
task: fix the main deploy, which fails on the KoraHomeBase test expecting "Due " after the deadline tag dropped that prefix
---

- The KoraHomeBase newcomer test checks the deadline as the tag now renders it, without the "Due " prefix, so the frontend unit tests and the Deploy workflow on `main` pass again. (agent-proposed, user-approved)
