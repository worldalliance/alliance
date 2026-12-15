#!/usr/bin/env bash
#
# Runs on thursday's host from thursday_shift_dates.sh, with the shift's SQL on
# stdin, while the server is stopped.

set -euo pipefail

# SSH runs a non-login shell, which has neither pm2, installed with bun, nor
# the nvm node it runs on; the deploy sets up both the same way.
export NVM_DIR="$HOME/.nvm"
# shellcheck disable=SC1091 # nvm.sh exists only on the host
. "$NVM_DIR/nvm.sh"
PATH="$HOME/.bun/bin:$PATH"

# The deploy's backend job holds this lock through run-on-host, so a shift
# never overlaps a deploy, migration or reseed.
lock=/run/lock/run-on-host-deploy-nest-backend
sudo touch "$lock"
exec 9<"$lock"
flock -w 900 9 || { echo "a thursday deploy is still running; try again later" >&2; exit 1; }

pm2 stop nest-app 9<&- > /dev/null
trap 'pm2 restart nest-app 9<&- > /dev/null && echo "nest-app restarted"' EXIT
# shellcheck disable=SC2016 # the inner shell expands it
~/secrets_run.sh --path /alliance/thursday/server/ DB_PASSWORD -- bash -c \
  'PGPASSWORD=$DB_PASSWORD exec psql -X -v ON_ERROR_STOP=1 -1 -h localhost -U alliance -d alliance' 9<&-
echo "$(date -u +%FT%TZ) shifted by $1 days" >> ~/thursday-date-shifts.log
echo "shifted thursday's dates by $1 days"
