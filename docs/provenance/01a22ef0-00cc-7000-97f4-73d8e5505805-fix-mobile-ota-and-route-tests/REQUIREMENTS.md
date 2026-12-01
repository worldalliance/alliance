---
user: Alex Dorey
task: Fix the two apps/mobile checks that fail on main regardless of branch — the OTA failure-report test and the notificationRoute typecheck error — in their own PR.
---

# Requirements

- `bun test lib/otaFailureReports.test.ts` in `apps/mobile` passes; establish whether the test or `lib/otaFailureReports.ts` is wrong, including whether it depends on the time of day or the date. (user-originated)
- `bun run typecheck` in `apps/mobile` passes both with and without a Metro-generated `.expo/types/router.d.ts`, with no type casts in the fix. (user-originated)
