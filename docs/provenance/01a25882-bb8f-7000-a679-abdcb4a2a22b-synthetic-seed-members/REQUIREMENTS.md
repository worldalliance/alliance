---
user: Alex Dorey
task: Replace the seed's users with synthetic members numbered 100 to 150, and rebuild the content tied to the old users, for a preview on thursday before the tests are updated.
---

# Synthetic seed members

## Members

- The seed (`citesting/fixtures/seed_dataonly.sql`) no longer holds the six real people it held. Its users are 51 synthetic members whose member numbers, their user IDs, run from 100 to 150. (user-originated)
- Each member's display name includes their role. (user-originated)
- The role follows the invented full name in parentheses, as in "Ana Ortiz (Admin)". (agent-proposed, user-approved)
- The invented names sound like characters from an animated family film. They are original, not names of existing characters. (user-originated; originality agent-proposed, user-approved)
- Members sit in a few groups: Staff, Action testing and All members, and a handful of communities named by letter, each with a few members and a leader. (agent-proposed, user-approved)

## Content

- Content tied to the old users is dropped and rebuilt with synthetic content: posts, comments, likes, friendships, notifications and action activity. (agent-proposed, user-approved)
- The actions, with their forms, updates and suites, are rebuilt too, as synthetic actions authored by the new members, and real names are scrubbed from the rest of the seed. (user-originated)
- Member activity is moderate: most members have joined a few actions, some completed, some in progress and a couple withdrawn, with a handful of posts and comments across groups, likes and friendships. (agent-proposed, user-approved)

## Scope

- This change is a preview: it lands on its own branch for viewing on thursday, and tests and screenshot baselines that rely on the old seed are updated only after the user has reviewed the new content. (user-originated)
- The synthetic Kora project for thursday is a separate, later PR, drawing its participants from these members. (agent-proposed, user-approved)
