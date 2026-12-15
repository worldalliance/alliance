#!/usr/bin/env bash
#
# Usage: thursday_shift_dates.sh <days>
# Moves every date in thursday's database by <days> whole days, negative for
# backward, over SSH to the host alias `thursday` (docs/deploying.md).

set -euo pipefail

DAYS=${1:-}
[[ $DAYS =~ ^-?[1-9][0-9]{0,3}$ ]] || {
  echo "usage: thursday_shift_dates.sh <days>, a nonzero whole number of days" >&2
  exit 2
}

here=$(dirname "$0")
# Logins, used-token records and job locks keep real time: shifting them would
# sign people out or reopen replay windows. Daily stats pair their date with a
# text day key the shift can't move.
skip=lease,spent_token,otp_challenge,otp_rate_event,kora_participant_session,daily_stats_record

# shellcheck disable=SC2029 # DAYS is validated above
{
  echo "SET LOCAL TimeZone = 'UTC';"
  echo "SET LOCAL alliance.shift_by = '$DAYS days';"
  echo "SET LOCAL alliance.shift_skip = '$skip';"
  cat "$here/../citesting/src/shift-timestamps.sql"
} | ssh "${SSH_HOST_ALIAS:-thursday}" \
  "bash -c $(printf '%q' "$(cat "$here/thursday_shift_dates_remote.sh")") _ $DAYS"
