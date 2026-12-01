# Evidence

Checked 2026-12-01 against this repository's CI workflows.

- `.github/workflows/format-check.yaml` runs `bun run format:check`.
- `.github/workflows/typecheck.yaml` runs `bunx react-router typegen` when the package has a `react-router.config.*`, then `bun typecheck` in that package. `.github/workflows/ci.yaml` typechecks `server`, `apps/frontend`, `apps/admin`, and `apps/mobile`, among others. `apps/frontend` and `apps/admin` are the packages with `react-router.config.ts`.
- `.github/workflows/test-unit.yaml` runs `scripts/test-all.sh` for one package. The root `test` script is that file, and it accepts package paths.
- `.github/workflows/mobile-bundle-check.yaml` runs `bunx expo export --platform ios --platform android` in `apps/mobile` with `APP_VARIANT=production`.

These are the repository's own workflow files.
