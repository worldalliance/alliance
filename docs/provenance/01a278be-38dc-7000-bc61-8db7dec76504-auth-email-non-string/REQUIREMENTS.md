---
user: Alex Dorey
task: Fix the PostHog-reported TypeError "value?.trim is not a function" thrown from server/src/auth/dto/signin.dto.ts.
---

# Requirements

- A sign-in request no longer throws `TypeError: value?.trim is not a function` from the `email` transform in `server/src/auth/dto/signin.dto.ts`. (user-originated)
