# Decisions

- `passwordlessLogin` is a required field of `DeploymentSpec` in `common/src/deployed-config.ts`, so every deployment states it and one added later has to. The server's guard and both web apps read it from there.
- The server trusts thursday's nginx, which lets only the team's Google accounts through, and doesn't check the Google identity again. Anyone on the team could already become an admin there with the shared password, and the app's own ports aren't reachable from outside (checked 2026-12-10).
- Off thursday the routes answer 404, as if they didn't exist. They also refuse requests from other sites' pages, as the other routes that change a cookie session do.
- The admin is the one with the lowest id, rather than a fixed email, so it works with whatever seed the deployed branch carries. In today's seed that is member 100.
- Logging in as a member starts an impersonation by that admin. That is what gives the page the switcher and Back to admin, and it keeps the limits impersonation has, such as locked connected accounts.
- The member search is shared with the impersonation bar, split out as `MemberSearch`. The two differ only in which endpoint they search and what picking a member does.
- The admin panel's login page gets only Continue as admin, since a member can't use the panel.
- The runtime config field is optional, so an admin build still loads beside a `config.json` written before the field existed.
- The login column scrolls where these buttons show, since they can make it taller than the window. Other deployments keep it as it was.
- The mobile app is unchanged: thursday's spec leaves native apps out.
