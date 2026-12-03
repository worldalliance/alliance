# Decisions

- **The withdrawn part of a completion bar starts where the joined part ends**, so the bar's label denominator can be read off the bar. The grey between completed and withdrawn is keyed "Joined, not completed", since it no longer shows an expected total. (requirement 2)
- **The colour key sits behind an `InfoTip` on the "Task history" column header**, built from `PILL_STATUS_DATA`, so a new status joins it. `apps/admin/DESIGN.md` puts a fact that explains a column there instead of in an added line above the table. (requirement 3)
- **Each bar is an image named by its task, status and deadline, in its tooltip's words.** The bars are `sharedweb/ui/UserProgressPills.tsx`, so members' community page gets the names too. Only ungrouped bars name a withdrawal reason, as before: week-grouped bars are what members see of each other, and a reason is private to the member and staff. (requirement 3)
- **The bars still tell statuses apart by colour alone at a glance.** A second visual cue would change what members see, and stays with ALL-2365.
- **The rest of the closed PRs isn't carried over.** The redesign on main has its own shell, task record, timeline, away dialog, filters and member record, and its charts reach every value by keyboard, which replaces #1107's "Show data" tables.
