# Decisions

- This supersedes two agent decisions in `01a2113f-1284-77d9-a6e3-9a2aec087109-modern-admin-redesign`: that a plain click on a member's name opens a side peek, and that the member record puts Texts first.
- `Sheet`'s `modal={false}` option is removed with the side bar, its only user in the admin.
- An old `?member=<id>` link to the side bar opens the People list and ignores the parameter. The side bar was a passing view in an internal tool, so a redirect isn't worth keeping.
- The profile header's "Log in as member" button and the table's "Log in as" share one component, `LogInAsButton`, so the way staff sign in as a member has one implementation.
