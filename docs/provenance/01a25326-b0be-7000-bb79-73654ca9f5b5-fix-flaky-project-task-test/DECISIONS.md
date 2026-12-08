# Decisions

- **The test serves the project the redirect's page reads.** The redirect lands on the other project's overview tab, whose project panel fetches `GET /projects/:id`. The test's catch-all answered that with `[]`, so the panel threw reading `category.includes` and unmounted the tree. Whether the test saw the new location before the crash depended on timing: it failed 3 to 5 times in 5 runs on `main` and on the commit before this week's onboarding merges. Serving a project shaped like the one in `OverviewTab.test.tsx` makes it pass 6 times in 6.
