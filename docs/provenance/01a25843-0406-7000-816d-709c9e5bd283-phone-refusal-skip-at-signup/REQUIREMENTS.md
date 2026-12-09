---
user: Alex Dorey
task: A member whose phone number failed can use the platform without being sent back to the phone number form.
---

# Requirements

- A member who registers, has their number refused at the phone step, and continues with "Add my number later" is not sent back to the phone step when they open any signed-in page during that visit. (user-originated)
- Once a member's number has been refused, the platform does not send them to the phone step on later visits either. This supersedes the requirement in `01a1efc0-0941-7000-aea8-687dc580d478-onboarding-phone-first-task` that such a member is asked again the next time they open the platform. (agent-proposed, user-approved)
