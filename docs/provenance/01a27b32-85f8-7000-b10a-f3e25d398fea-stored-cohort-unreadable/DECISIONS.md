# Decisions

- **Evaluating an unreadable cohort throws; only the outermost reader turns that into "not in the cohort".** An empty set inside the evaluator becomes everyone under `NOT`, and saved decisions are never revisited. The decision pass already skips a task whose evaluation fails, so it needed no new path. Replaces ALL-2711's proposal to match nobody.
- **Admins get the raw value rather than ALL-2711's `null` plus a flag.** The admin parses `cohortExpression` itself, so the raw value shows its unreadable state with no API shape change, and `null` would read as an empty cohort.
- **Saved decisions still count.** A member already admitted keeps the task while its cohort is unreadable, as they do when a cohort is edited after launch.
- **Reporting runs in the existing hourly cohort check, one exception naming every bad row, sent to Slack.** It finds rows nobody has read, needs no state to avoid repeats, and is at most an hour late. The message carries schema issues, never the stored value, which can hold member ids.
- **Deleting a task is refused while any cohort is unreadable.** That cohort may name the task, and a deleted task named in a cohort silently matches nobody. The read failed before, so this only explains the refusal.
- **Previewing a cohort that reads an unreadable one answers 400**, since a count of zero would be wrong.
- **The cohort preview moved from `ActionsService` to `CohortResolverService`**, which owns evaluation; it also keeps `actions.service.ts` under the file-size limit.
- **Repairing the row stays outside the admin UI.** The admin deliberately turns saving off for an unreadable cohort and asks for the stored data to be fixed (existing behavior). The update endpoint does accept a replacement.
