---
user: sidsquid
task: add a testing section to the readme
---

- The root `README.md` has a Testing section with the commands to run before a push. (user-originated)
- Those commands are `bun run format:check`; in `apps/frontend`, `bunx react-router typegen` and then `bun typecheck`; `bun typecheck` in `apps/mobile` and in `server`; `bun run test apps/frontend apps/mobile`; and, from `apps/mobile`, `APP_VARIANT=production bunx expo export --platform ios --platform android`. (user-originated)
