#!/usr/bin/env bash
#
# Replaces this checkout's local database (DB_NAME in server/.env, or
# LOCAL_DB_NAME) with a dump of thursday's, taken over SSH to the host alias
# `thursday` (docs/deploying.md). Thursday's schema is that of the branch it
# serves, so check out a branch with the same migrations.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DUMP_DIR="${DUMP_DIR:-$SCRIPT_DIR/../db_dumps}"
mkdir -p "$DUMP_DIR"
dump_file="$DUMP_DIR/thursday_dump_$(date +%Y%m%d_%H%M%S).pgcustom"

echo "==> Dumping thursday's database to ${dump_file}"
# shellcheck disable=SC2016,SC2088 # the host's shell expands them
ssh "${SSH_HOST_ALIAS:-thursday}" \
  '~/secrets_run.sh --path /alliance/thursday/server/ DB_PASSWORD -- bash -c '\''PGPASSWORD=$DB_PASSWORD exec pg_dump -h localhost -U alliance -d alliance --format=custom --no-owner --no-privileges'\''' \
  > "$dump_file"

"$SCRIPT_DIR/restore_staging_data.sh" "$dump_file"
