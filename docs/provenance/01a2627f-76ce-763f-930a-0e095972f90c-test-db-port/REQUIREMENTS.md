---
user: Alex Dorey
task: Make the server's test database connection use DB_PORT
---

- The connection that server e2e suites use takes its port from `DB_PORT`, so the suites run where Postgres listens on another port. (agent-proposed, user-approved)
