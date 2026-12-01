# Decisions

The Testing section sits after Running Locally and before Miscellaneous commands.

The commands are the standing checks, not a list that only names the packages in the working tree that day. `bun run test` with no arguments runs every package, and the frontend and mobile paths are the example of naming some. Typecheck is from inside a package. `apps/admin` is included with `apps/frontend` because it also has `react-router.config.ts`, so its typecheck generates route types first, the same way CI does. The mobile export writes to `.scratch/mobile-export`, which is gitignored. CI writes to the runner's temp directory.

The section does not mention the stale `react-router` 7.6.2 copies that were under `shared/node_modules` and `sharedweb/node_modules` on this machine, or the local Bun 1.3.9 failure to resolve a TypeORM path in the database health suite. Neither is how CI installs or runs.
