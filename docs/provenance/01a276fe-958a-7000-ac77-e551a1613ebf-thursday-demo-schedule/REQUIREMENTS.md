---
user: Alex Dorey
task: Make a thursday variant of the demo-action and demo-engagement skills. Run demo-action on thursday every day and demo-engagement several times a day, keeping the variety demo-action gives the site. In the same PR, add a tool that shifts every date on thursday by x days, forward or backward depending on the need.
---

# Requirements

- Thursday (`thurs.thealliance.org`) gets a variant of the `demo-action` and `demo-engagement` skills that works against it instead of the local database. (user-originated)
- `demo-action` runs on thursday automatically once a day. (user-originated)
- `demo-engagement` runs on thursday automatically several times a day. (user-originated)
- Each run keeps the variety `demo-action` gives: a live agent invents each day's action and drives thursday's API, rather than replaying a reviewed pool or applying a plan written without seeing thursday. The agent holds only a Claude credential and a thursday-only login: no host access, no GitHub write access, no other environment. (agent-proposed, user-approved)
- A scheduled run writes to thursday only while `main` is what thursday serves; while it tracks or serves another branch, the run changes nothing, so people testing a branch there aren't disturbed. While `main` is live, runs behave as the skills do locally. (agent-proposed, user-approved)
- The runs use the existing `ci/review/CLAUDE_CODE_OAUTH_TOKEN`, not a new API key. (user-originated)
- The same PR adds a date-shift tool that moves the dates in thursday's database by a given number of days, forward or backward. (user-originated)
- Someone with AWS admin access runs the date shift as a script from their own machine; no CI workflow or widened CI access runs it. (agent-proposed, user-approved)
- A loader replaces the local database with a copy of thursday's. (user-originated)
