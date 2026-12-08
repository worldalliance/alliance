---
user: markzxu
task: Add a form visibility condition on whether the member is in a group, both in any group and in a specific group
---

- Form content, text blocks included, can be shown or hidden based on whether the viewing member is in any group. (user-originated)
- Form content can be shown or hidden based on whether the viewing member is in one specific group. (user-originated)
- "Group" means a community (`server/src/community/`), not a cluster (`server/src/cluster/`). (user-originated)

The following come from chonboncode, who shipped this task:

- On the onboarding task's "Get to know the basics" page, a member who belongs to a group, such as one who joined through a group's invite link, sees the "You are in an Alliance group" text, and a member in no group sees the "In the next few days, we will add you to an Alliance group" text. (user-originated; restated from 01a2570c-c176-7000-b16a-8385826d0f4e-form-condition-in-group)
- This task ships combining the strongest parts of this group condition and of the "Group" property from `01a2570c-c176-7000-b16a-8385826d0f4e-form-condition-in-group`, rather than waiting on this draft's author. (user-originated)
