---
user: markzxu
task: Let a task's authors always see it.
---

# Requirements

- A task's authors can open its page whatever its status, visibility mode or cohort, including while it is a draft. (user-originated)
- Before a task launches (before members can start taking action), an author who can open it only because they are its author sees it read-only: they can read it and step through its form, but cannot submit the form, complete, dismiss or withdraw, comment, or like, the same as staff see a task in staff preview. After launch they act like any member who can see it. (agent-proposed, user-approved)
- An author who could open the task anyway, because its visibility or cohort admits them or it is public-only, keeps exactly the access they had before this change, with no read-only preview, so the change only ever adds access. This covers tasks that never reach a Members taking action event, such as a public-only draft. (agent-proposed, user-approved)
- Author access opens the task's page by link only: feeds and task lists leave out a task the author could not otherwise see. (agent-proposed, user-approved)
- Archiving still hides a task from its authors; only admins see archived tasks, as before. (agent-proposed, user-approved)
