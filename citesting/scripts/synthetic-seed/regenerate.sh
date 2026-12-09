#!/usr/bin/env bash
# Rebuilds citesting/fixtures/seed_dataonly.sql from the content in this
# directory: loads the committed seed into a fresh database, replaces its
# people and content, and dumps it back. Drops and recreates the database.
#
#   citesting/scripts/synthetic-seed/regenerate.sh <database>
set -euo pipefail

DB_NAME="${1:?usage: regenerate.sh <database>}"
REPO_ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
SEED_FILE="$REPO_ROOT/citesting/fixtures/seed_dataonly.sql"
export PGHOST="${DB_HOST:-localhost}" PGPORT="${DB_PORT:-5432}" PGUSER="${DB_USERNAME:-postgres}" PGPASSWORD="${DB_PASSWORD:-postgres}"

psql -d postgres -qc "DROP DATABASE IF EXISTS \"$DB_NAME\"" -c "CREATE DATABASE \"$DB_NAME\""
(cd "$REPO_ROOT/server" && DB_NAME="$DB_NAME" NODE_ENV=test bun run migration:run >/dev/null)
{
  echo "SET session_replication_role = 'replica';"
  sed -E '/^SET[[:space:]]+transaction_timeout[[:space:]]*=/d; /^\\restrict([[:space:]]|$)/d; /^\\unrestrict([[:space:]]|$)/d' "$SEED_FILE"
} | psql -d "$DB_NAME" -v ON_ERROR_STOP=1 -q >/dev/null

bun "$REPO_ROOT/citesting/scripts/synthetic-seed/generate.ts" "$DB_NAME"

# Same exclusions as citesting/scripts/reseed.sh.
pg_dump -d "$DB_NAME" --data-only --no-owner --no-privileges \
  --exclude-table-data=migrations --exclude-table-data=contract \
  --exclude-table-data=kora_project --exclude-table-data=typeorm_metadata \
  2>/dev/null >"$SEED_FILE.tmp"
mv "$SEED_FILE.tmp" "$SEED_FILE"
ls "$REPO_ROOT/server/migrations" | grep -E '^[0-9]+-' | sort -n | tail -1 | sed -E 's/^([0-9]+)-.*/\1/' \
  >"$REPO_ROOT/citesting/fixtures/seed_migration_timestamp.txt"
echo "Wrote $SEED_FILE"
