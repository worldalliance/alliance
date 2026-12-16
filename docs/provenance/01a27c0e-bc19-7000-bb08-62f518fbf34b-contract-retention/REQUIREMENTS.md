---
user: sidsquid
task: Add a retention panel to the admin stats page for unbounded N-day retention of a cohort based on contract sign date.
---

- The admin stats page has a retention panel. (user-originated)
- The panel shows N-day retention for a cohort of members grouped by contract sign date. Unbounded retention counts a member on day N when the return condition holds on day N or on any later day. (user-originated)
- The return condition is the contract being active, the same fact the admin uses to call a member churned. A member is retained on day N when their contract was active at some instant on day N or any later day. (user-originated)
- The panel shows one cohort at a time. Staff pick a start date and an end date and see the curve for the members who first signed in that range. (user-originated)
- The retention panel has an info icon in the top right. Hovering it shows how the retention numbers are calculated. (user-originated)
