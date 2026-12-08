#!/usr/bin/env bash
#
# Runs on thursday's host from the deploy, before deploy_backend.sh, when the
# tracked branch changes or a reset is asked for. Builds a fresh database from
# ~/nest-build.zip's migrations and the fixture seed, then swaps it in for
# `alliance`. Anything failing before the swap leaves the running site and its
# database as they were. The replaced database stays as alliance_old until the
# next reseed.

set -euo pipefail

SECRETS=(--path /alliance/thursday/server/ DB_PASSWORD
  --path /alliance/thursday/seed/ SEED_PASSWORD_HASH)
if [ -z "${RESEED_SECRETS_LOADED:-}" ]; then
  release=$HOME/thursday-seed
  rm -rf "$release"
  mkdir -p "$release"
  unzip -q ~/nest-build.zip -d "$release"
  exec bash "$release/scripts/secrets_run.sh" "${SECRETS[@]}" \
    -- env RESEED_SECRETS_LOADED=1 RELEASE="$release" bash "$release/scripts/thursday_reseed.sh"
fi

export PGHOST=localhost PGUSER=alliance PGPASSWORD=$DB_PASSWORD
sql () { psql -X -v ON_ERROR_STOP=1 -d "$1"; }

cd "${RELEASE:?set by the re-exec above}"
bun install --frozen-lockfile

# seed-database.ts drops and recreates its database, then migrates it as
# NODE_ENV=test, which DEPLOYMENT=thursday contradicts, and loads it.
env -u DEPLOYMENT CITESTING_DB_NAME=alliance_next DB_HOST=localhost DB_USERNAME=alliance \
  DB_PASSWORD="$DB_PASSWORD" bun citesting/src/seed-database.ts

printf '%s\n' 'UPDATE "user" SET "password" = :'"'"'hash'"'"';' \
  | psql -X -v ON_ERROR_STOP=1 -v hash="$SEED_PASSWORD_HASH" -d alliance_next

# A database can't be renamed while anything is connected to it.
pm2 stop nest-app || true
current=$(psql -X -tAc "SELECT 1 FROM pg_database WHERE datname = 'alliance'" -d postgres)
sql postgres <<'SQL'
SELECT pg_terminate_backend(pid) FROM pg_stat_activity
WHERE datname IN ('alliance', 'alliance_old') AND pid <> pg_backend_pid();
DROP DATABASE IF EXISTS alliance_old;
SQL
if [ "$current" = 1 ]; then
  sql postgres <<<'ALTER DATABASE alliance RENAME TO alliance_old;'
fi
sql postgres <<<'ALTER DATABASE alliance_next RENAME TO alliance;'
echo "thursday's database is freshly seeded; the previous one is alliance_old"
