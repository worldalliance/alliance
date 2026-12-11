---
user: Alex Dorey
task: Streamline logging in as a user on thurs.thealliance.org, which already requires a Google login within the organization, so people who are already authenticated don't get stuck not remembering the password.
---

# Requirements

- Someone who has passed thursday's team Google sign-in can log in to the app there without a password. This replaces the requirement in `01a23d9b-8de9-7000-b7b3-3095322efdfa-thursday-environment` that testers sign in to seed accounts with one shared password. (user-originated)
- Thursday's login page has a **Continue as admin** button, which logs in as the seeded admin, for both the site and the admin panel. (agent-proposed, user-approved)
- Thursday's login page has a **Log in as a member** button, which finds a member by name or number. Picking one logs in as them, with the bar at the top for switching members and going back to admin. (agent-proposed, user-approved)
- The email and password form stays below those buttons, for testing the real login. (agent-proposed, user-approved)
- Only thursday allows this. On staging and production the buttons don't appear and the server refuses the request. (agent-proposed, user-approved)
