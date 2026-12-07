---
user: chonboncode
task: Ask for the member's phone number after the membership agreement in signup onboarding and confirm it by a texted code, and cut the platform walkthrough down to the tasks page, highlighting the first task and telling the member to get started.
---

# Requirements

## Phone step

These carry forward the phone step tabled in `docs/provenance/01a1d17d-ac6e-7000-bf2f-5173bdd6d227-onboarding-profile-mapping/REQUIREMENTS.md`, and supersede its entry that let a member who turns texts off continue with email alone.

- The signup onboarding flow gains a step after the membership agreement step where the member enters their phone number, before they reach the platform. (user-originated)
- The phone number is required: the step has no "Email only" option, and "Next" can't be pressed until a phone number is entered; a partly typed number does not count. Its buttons are the normal Back button and "Next". (user-originated)
- When a code can't be sent to the number, the step shows a short, basic message that the number can't be accepted at this time, and its button changes so the member can continue without entering a number. Everyone else still has to give a valid number. (user-originated)
- The phone step is a step of its own in the progress bar. (user-originated)
- The step is headed "One last thing.", with the note "Verify your phone number. We’ll send you a message when a new task is assigned." It has no icon, and no visible label above the phone number field. The spacing between the header, note and field is the same as on the other onboarding steps. (user-originated)
- No current member is sent to the phone step. Only new members are required to confirm their number, through onboarding. (user-originated)
- The mobile app has no matching step. (agent-proposed, user-approved)
- When the platform sends a member to the phone step, the step shows a "Log out" link. A member there whose number isn't accepted and who continues without one gets into the platform for this visit and is asked again the next time they open it. (user-originated)
- The phone step's copy stays as it is for now. Whether the texting provider's registration requires further opt-in lines (such as message frequency, rates, STOP and HELP) is checked in a follow-up (ALL-2370), which then adds any required lines to all three phone fields together: the onboarding phone step, Settings, and the task-form phone question. (agent-proposed, user-approved)
- Purpose: make sure members are notified about task assignments, since most churn is members who join and never do a task in their first 3 weeks. (user-originated)

- The story step "Project tasks take about fifteen minutes of your week." is removed from signup onboarding. (user-originated)
- On the membership agreement step, the space above the agreement's points inside its card equals the space on either side of the name field. (user-originated)

- The member must confirm their number by a texted code before they enter the platform. Only where a code can't be sent at all, as for an undeliverable number or too many tries, does the step offer to continue without a number. (agent-proposed, user-approved)
- A number another account holds moves to the new member once they enter its code, and the other account gets the existing record that its number moved, as in Settings. The step refuses a number only where a code can't reach it. (agent-proposed, user-approved)
- After "Next" sends the code, the same step keeps its header and swaps its card for the code entry: which number the code went to, the code, a way to send it again after a wait, and a way back to change the number; its footer button verifies. It stays one segment of the progress bar. (agent-proposed, user-approved)
- The code screen is not a copy of KORA's sign-in: it follows the margins and design of the onboarding log in and create an account page. (user-originated)
- The code is entered in one grey box per digit, like the reference the user gave (six rounded grey boxes in a row, one digit each), not a single letter-spaced box. (user-originated)
- The agreement step's button reads "Next", not "Join". The phone step's button reads "Next" on the number card and "Verify" on the code card. (user-originated)
- Signing the agreement goes straight to the phone step, with no long loading between them. (user-originated)
- Where a number isn't accepted, the button reads "Add my number later": the most minimal copy that still says what it does, on one line. (user-originated)
- The code boxes span the card's full width, the first lining up with the text above it and the last with the card's right margin. (user-originated)
- The phone confirmation ships in this PR with the rest of this onboarding upgrade. Passwordless login, on web and in the app, is a separate PR. (user-originated)

## Walkthrough

These supersede the walkthrough requirements (sections 5 to 8) in `docs/provenance/01a0b09b-c77a-7000-ab39-1f948ba56954-onboarding-tweaks/REQUIREMENTS.md`.

- Most of the platform walkthrough is removed. On entering the platform the member goes straight to the tasks page, which highlights their first task and tells them to get started. (user-originated)
- The tour box is headed "Welcome to the Alliance!", with the text "Press ‘Begin’ to start your first task." (user-originated)
- The tour box has no button, only its heading and text. The member can press the task's own "Begin" while the box is showing. A click anywhere else closes it, leaving the open platform. (user-originated)
- After the phone step, the onboarding's blue container shrinks smoothly into the tour box, so the hand-off reads as one motion. (user-originated)
- The highlight around the first task follows the task card's rounded corners, with no square shade corners showing around it. (user-originated)

## Setup task success screen

- The success screen of the setup task shows the member's profile with what they have provided so far, not a live preview during the task. (user-originated)
- That profile card ships with this onboarding upgrade. The success screen's buttons and its list of content blocks, such as members nearby to befriend, are separate PRs. (user-originated)

## Story steps

- On the commitment step, the phone deck's note reads "Tap to view next project." and sits close under the cards, further from the buttons. (user-originated)
- The California police AI records project replaces the data-breach example, and leads the phone deck. Its title, "Submit a public records request on AI spending by California police", fits on two lines. A newer update above the existing one says what members' records exposed, a 47% increase in police AI spending, and the map produced from them. (user-originated)
- The example cards have no "Details" button. (user-originated)
- On every example card, the time estimate sits evenly spaced between the title above it and the description below. (user-originated)
- The food drive project replaces the Roadless Rule public comment example. (user-originated)
- The example cards show no photos: the food drive update stays text only. (user-originated)
