# Evidence

Checked 2026-12-14 by a research subagent.

## Scheduled workflows

- Scheduled runs "can be delayed during periods of high loads", the start of every hour is high load, and "some queued jobs may be dropped"; schedules run only from the default branch. Vendor: [Events that trigger workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows).
- In a public repository, scheduled workflows are disabled after 60 days without repository activity. Vendor: [Disabling and enabling a workflow](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows).
- `claude -p` is Claude Code's documented headless mode. Vendor: [Headless](https://code.claude.com/docs/en/headless).
- Claude Code's docs recommend an API key over an OAuth token for shared CI, since an OAuth token is tied to the subscription of whoever created it. Vendor: [Claude Code GitHub Actions](https://code.claude.com/docs/en/github-actions). The user chose to reuse the existing OAuth token.

## Agents reading untrusted input

- Indirect prompt injection comes from external content an LLM reads; mitigations include least-privilege access, and fully reliable prevention may not exist. Industry list: [OWASP LLM01:2025](https://genai.owasp.org/llmrisk/llm01-prompt-injection/).
- An agent session should combine at most two of: untrusted input, sensitive systems or data, and changing state or communicating externally. Vendor: [Meta, Agents Rule of Two](https://ai.meta.com/blog/practical-ai-agent-security/).
- Don't give an agent static personal tokens, which prompt injection may recover. Vendor: [claude-code-action security](https://github.com/anthropics/claude-code-action/blob/main/docs/security.md).

## Date shifting

- Demo-data date shifters move every date field by one offset so order and gaps hold, anchored at now or a chosen date, with per-field opt-out: vendor, [Power Platform demo data date settings](https://learn.microsoft.com/en-us/power-platform/admin/configure-date-settings-for-demo-data), [Oracle EPM setDemoDates](https://docs.oracle.com/en/cloud/saas/enterprise-performance-management-common/cepma/epm_auto_set_demo_dates.html); common practice, [Salesforce Demo Date Shifter](https://github.com/SFDC-Assets/Demo-Date-Shifter). None documents shifting dates inside JSON or text.
- PostgreSQL applies an interval's months, then days (keeping local time of day), then microseconds; on `timestamptz`, `'1 day'` and `'24 hours'` differ across DST in the session time zone, and `date + interval` yields a timestamp. Vendor: [Date/time functions](https://www.postgresql.org/docs/current/functions-datetime.html), [Date/time types](https://www.postgresql.org/docs/current/datatype-datetime.html).

## Shift test on the local db, 2026-12-14

Ran `citesting/src/shift-timestamps.sql` on the local dev db inside a rolled-back transaction with the script's settings. Column-at-a-time updates failed on `reminder_group`'s check constraint; per-table updates passed at −3 and +5 days, every `action_event.date` moved by exactly the interval and `lease` rows were unchanged. The reseed path (`citesting/src/seed-database.ts` into a throwaway database) shifted 1109 seed rows and left the newest action event 12 days after today.

## Loader run, 2026-12-15

`scripts/load_thursday_data.sh` dumped thursday's database (577 KB, pg_dump 17.12 on the host) and `restore_staging_data.sh` restored it with local pg_restore 17.10 into a throwaway database, holding thursday's 51 seed members and demo actions 109 and 110. The first restore attempt failed on the default passwordless `postgres` login; setting `LOCAL_PG*` from `server/.env` fixed it.
