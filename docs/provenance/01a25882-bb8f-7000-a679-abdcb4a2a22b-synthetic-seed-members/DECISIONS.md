# Decisions

## Members

- Roles, a choice the user deferred: members 100–102 are admins and staff, named "… (Admin)"; 103–107 lead the five communities, named "… (Leader)"; 108–150 are members, named "… (Member)". This gives every role a few accounts to sign in as without crowding out ordinary members.
- Emails are `member<number>@example.com`. Each member keeps the seed's existing password hash, the default in `citesting/src/test-user.ts`, so local sign-in works unchanged; thursday's reseed sets its own shared password afterwards.
- Members owe no phone number (`phoneConfirmationRequired` is false), since the site otherwise sends each of them to the onboarding phone step before any page. Email and push are off by default, as for the old users.
- Communities A–E each hold one leader and every fifth ordinary member. Staff holds the admins, Action testing holds admins and leaders, and All Members holds everyone. The seed's "Mark" group and the 14 communities named after real people are dropped.

## Content

- The 37 real actions are replaced by 9 original ones in 6 weekly suites: five finished, with an update on four; three open; one upcoming. Rewriting the real actions' 57 form snapshots would have kept real Alliance content in a public fixture, while a small set the generator controls stays valid against the current form schema.
- The onboarding actions (9, 10, 11, 72) and the CI test action (75) are kept with their forms, since the onboarding ones hold the contract-signing and account-setup tasks and the other is there for CI's tasks screenshot. Every member has completed onboarding.
- Activity: every action's cohort is all members, and each member's outcome on it is an `action_activity` row, completed or withdrawn, drawn from fixed odds by a seeded random generator. A member with no row is still in progress on an open action and missed a finished one. The `user_action` table stays empty, as it was in the old seed, because the server doesn't read it.
- Forum threads, friendships and their notifications are written out by hand or generated from member indexes.
- Old notifications are dropped rather than rewritten, because their messages and copied comment text name more real people than the six users.

## Generator

- The seed is built by `citesting/scripts/synthetic-seed/regenerate.sh`, which loads the committed seed into a fresh database, runs `generate.ts` to replace its people and content, and dumps it with `reseed.sh`'s exclusions. The generator deletes and recreates everything it owns, so it runs on the new seed as well as the old one, and editing the content files then rerunning is how the content changes.
- Sequences are reset after clearing, and timestamps the columns' defaults stamp are backdated to 45 days before the reference date, so two runs produce the same rows and the loader's time shift never moves those rows into the future.
- `kora_project` joins `reseed.sh`'s excluded tables: a migration inserts its row, so a dumped copy collides with it when the seed loads. `main`'s seed predated that migration, which is why it hadn't come up.
