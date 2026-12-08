---
user: Alex Dorey
task: Spec a new staging server at thursday.thealliance.org that tracks a GitHub branch (sometimes `main`, sometimes another), deploys without waiting for tests to pass, has a database filled with fixtures rather than anonymized production data, and lets the team test deployed projects on it ahead of next week's Tuesday launch.
---

# Requirements

## Environment

- A new deployed environment named `thursday`, separate from staging and production, served at `thurs.thealliance.org`, with `thurs.worldalliance.org` as its legacy-domain name. (user-originated)
- It must be usable on 2026-12-03, the day the spec was written. (user-originated)
- Thursday runs on its own small EC2 host, with PostgreSQL on that host. It has its own security group, IAM role and instance profile, SSM parameter path, asset bucket, and CI deploy role, so code deployed to thursday cannot read production credentials or production data, or touch staging. It does not run on staging's host or use staging's or production's RDS instance. (agent-proposed, user-approved)
- Thursday's host is a `t3a.medium` EC2 instance. (agent-proposed, user-approved)
- After the 2026-12-08 launch it stays up as a standing pre-release environment, owned by Alex Dorey. (agent-proposed, user-approved)

## Branch tracking and deploys

- Thursday deploys the GitHub branch it currently tracks, and every push to that branch redeploys it. The tracked branch is sometimes `main` and sometimes another branch. (user-originated)
- The first tracked branch is `main`. (user-originated)
- A deploy does not wait for tests to pass. (user-originated)

## Data

- Thursday's database is filled with the repository's fixtures, not with anonymized production data. (user-originated)
- The fixtures include a synthetic Kora project with its transcripts, so a freshly seeded thursday is ready for testing a project without hand-authored content. That content is committed to this public repository and holds no real personal information. (agent-proposed, user-approved)
- When the tracked branch changes, thursday starts from a freshly seeded database. Pushes to the same branch keep the existing data and run that branch's new migrations. A manual reset reseeds on demand. When migrating or seeding a new database fails, the previous site stays up. (agent-proposed, user-approved)

## Scope of testing

- The team tests the launch's projects on thursday through the web frontend and the admin panel. Native mobile apps are out of scope. (agent-proposed, user-approved)

## Delivery and sign-in

- Nothing leaves thursday: no email, no SMS, and no push notifications, Expo push included. (agent-proposed, user-approved)
- Only people signed in with a Google account on the team's domains reach thursday, through Google sign-in in front of the whole site, replacing the basic-auth login, which kept re-prompting on `thurs` and `admin.thurs`. (user-originated; the domains `worldalliance.org` and `thealliance.org` are agent-assumed, since the user didn't name them) The user creates thursday's own Google OAuth client. (user-originated)
- Testers sign in to seed accounts with one shared password. Kora participants sign in through the existing test-phone path, which skips delivery. (agent-proposed, user-approved)
