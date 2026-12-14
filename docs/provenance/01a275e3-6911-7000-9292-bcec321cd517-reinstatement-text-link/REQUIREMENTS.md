---
user: Alex Dorey
task: Fix the failing contract-reinstated e2e tests on main
---

- The contract-reinstated e2e tests on `main` pass again. (user-originated)
- The reinstatement text message is "You've re-signed your membership agreement. We will notify you when you have been assigned a new task." with no link, as the commit "fix agreement re-signing message" made it; the e2e test is updated to expect that. (user-originated)
- The server unit tests on `main` pass again; `mail.service.spec.ts` expects the reinstatement email subject the same commit set, "You've re-signed your membership agreement. We will notify you when you have been assigned a new task." (user-originated)
