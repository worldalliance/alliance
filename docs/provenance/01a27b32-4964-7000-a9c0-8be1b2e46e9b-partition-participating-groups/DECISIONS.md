# Decisions

- **No partition lookup in the visibility check.** `userCanSeeAction` reads the saved decisions for every Participating groups task instead of first asking whether the suite is partitioned. The decisions are already the record of who was admitted, and the live cohort check that follows matches nobody when the cohort is empty.
- **A member not decided yet still doesn't see the task.** This keeps the rule in `01a2062f-28e5-7000-982a-06ffd0477d10-suite-splits` that live eligibility never shows an undecided action of a partitioned suite. Reading the home feed decides a settled member first.
- **The partitioned hint is the same for every visibility**: "The suite's partition decides who takes part." The visibility setting's own help already says only members in the cohort see the task. This supersedes the Participating groups exception in the "An empty cohort's hint follows the server" decision of `01a2113f-1284-77d9-a6e3-9a2aec087109-modern-admin-redesign`.
- **The hint outside partitions names admitted members.** "Nobody sees it once launched" is false for a live task whose cohort was cleared, so it now says that only members already admitted see it.
