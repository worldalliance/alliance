---
user: chonboncode
task: Ask for the member's phone number after the membership agreement in signup onboarding, and cut the platform walkthrough down to the tasks page, highlighting the first task and telling the member to get started.
---

# Requirements

## Phone step

These carry forward the phone step tabled in `docs/provenance/01a1d17d-ac6e-7000-bf2f-5173bdd6d227-onboarding-profile-mapping/REQUIREMENTS.md`, and supersede its entry that let a member who turns texts off continue with email alone.

- The signup onboarding flow gains a step after the membership agreement step where the member enters their phone number, before they reach the platform. (user-originated)
- The phone number is required: the step has no "Email only" option, and "Get started" can't be pressed until a phone number is entered; a partly typed number does not count. Its buttons are the normal Back button and "Get started". (user-originated)
- When a number doesn't work or isn't accepted, meaning the save fails, the server refusing a number another account holds included, the step shows a short, basic message that the number can't be accepted at this time, and its button changes so the member can continue without entering a number. Everyone else still has to give a valid number. (user-originated)
- The phone step is a step of its own in the progress bar. (user-originated)
- The step is headed "Add your phone number", with the note "We’ll send you a message when a new task is assigned." It has no icon, and no visible label above the phone number field. The spacing between the header, note and field is the same as on the other onboarding steps. (user-originated)
- A member who has signed the membership agreement and has no phone number is sent to the phone step (`/onboarding?step=phone`) whenever they open the web platform, until they add one. This covers existing members with no number as well as a new member who left at the phone step. The mobile app has no matching step. (agent-proposed, user-approved)
- When the platform sends a member to the phone step, the step shows a "Log out" link. A member there whose number isn't accepted and who continues without one gets into the platform for this visit and is asked again the next time they open it. (user-originated)
- The phone step's copy stays as it is for now. Whether the texting provider's registration requires further opt-in lines (such as message frequency, rates, STOP and HELP) is checked in a follow-up (ALL-2370), which then adds any required lines to all three phone fields together: the onboarding phone step, Settings, and the task-form phone question. (agent-proposed, user-approved)
- Purpose: make sure members are notified about task assignments, since most churn is members who join and never do a task in their first 3 weeks. (user-originated)

- The story step "Project tasks take about fifteen minutes of your week." is removed from signup onboarding. (user-originated)
- On the membership agreement step, the space above the agreement's points inside its card equals the space on either side of the name field. (user-originated)

- The onboarding phone step saves the number without a verification code for now, superseding for this step the code-before-save entry in `docs/provenance/01a1dd13-a21d-72ee-9b98-3eb3d46bb30f-verify-member-phone/REQUIREMENTS.md`; verification is wanted later. (user-originated)

## Walkthrough

These supersede the walkthrough requirements (sections 5 to 8) in `docs/provenance/01a0b09b-c77a-7000-ab39-1f948ba56954-onboarding-tweaks/REQUIREMENTS.md`.

- Most of the platform walkthrough is removed. On entering the platform the member goes straight to the tasks page, which highlights their first task and tells them to get started. (user-originated)
- The tour box has no button, only its heading and text. The member can press the task's own "Begin" while the box is showing. A click anywhere else closes it, leaving the open platform. (user-originated)
