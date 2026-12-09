# Decisions

- **The impersonation endpoints moved into `ImpersonationController` and `ImpersonationService`.** `auth.service.ts` was past the 500-line threshold, and the endpoints are one cohesive unit. The move renames the generated client's `authImpersonateAdmin` to `impersonationStart`; no app called it (the admin links to the URL). (agent decision)
