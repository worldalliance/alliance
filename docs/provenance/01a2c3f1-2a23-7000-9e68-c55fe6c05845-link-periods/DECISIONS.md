# Decisions

- **ALL-2834's text was not read.** Linear needed a sign-in the session didn't have, so the requirements rest on the issue's title and the user's message.
- **Screen readers still hear "opens in new tab" on web and "Opens in your browser" on mobile.** The user asked to remove the icon, not TN-14's announcement. On web the `aria-label` moves from the icon to a visually hidden element, for action links too. Hidden text would leak into `textContent`, which choice options and their chips read their labels from.
- **Action links keep their flag.** It marks the link as an action rather than as leaving the page, and it shows outside forms too. It stranded periods the same way (EVIDENCE.md), so it is now absolutely positioned in reserved padding, which adds no line break opportunity.
- **Big link cards and the admin panel keep their icons.** No punctuation follows them.
