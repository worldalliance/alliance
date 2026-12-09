---
user: Alex Dorey
task: Let an admin who is impersonating a member on the web apps switch between members and get back to the admin panel.
---

# Requirements

- An admin who uses "log in as" from the admin panel can get back to the admin panel without signing in again, and can switch to another member without going back first. (user-originated)
- The impersonation session records which admin started it, and that record survives token refresh. (agent-proposed, user-approved)
- The whole feature ships in one production release, as an exception to the two releases the root `AGENTS.md` **Breaking changes** rule calls for. If production is put back to the release before it, an impersonation session that refreshes meanwhile loses the record of its admin, and "Back to admin" then signs that admin out, so they sign in again. (agent-proposed, user-approved)
- Ending impersonation gives the impersonating admin a normal session only if that account still exists and is still an admin; otherwise it signs out. (agent-proposed, user-approved)
- The amber impersonation stripe in the member app shows who the admin is viewing as, a "Back to admin" button, and a "Switch" menu that searches members by name or member number and goes straight to the chosen member, still impersonating as the same admin. (agent-proposed, user-approved)
- "Back to admin" works in every environment, production included. The member switcher appears only outside production: on staging and on thursday (`thurs.thealliance.org`). (agent-proposed, user-approved)
- "Back to admin" lands on the admin panel's page for the member the admin was viewing as. (agent-proposed, user-approved)
- Existing refusals while impersonating stay: `NotImpersonatingGuard` and the refusal to impersonate review accounts in production. (user-originated)
