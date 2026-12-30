# Decisions

- **ALL-2834's text was not read.** Linear needed a sign-in the session didn't have, so the requirements rest on the issue's title and the user's message.
- **Screen readers still hear "opens in new tab" on web and "Opens in your browser" on mobile.** The user asked to remove the icon, not TN-14's announcement. On web the `aria-label` moves from the icon to a visually hidden element, for action links too. Hidden text would leak into `textContent`, which choice options and their chips read their labels from.
- **The action link icon is absolutely positioned in reserved padding.** An inline icon stranded periods, as the external-link icon did (EVIDENCE.md); this adds no line break opportunity. The icon applies wherever action links show one, outside forms too, so they look the same everywhere. Mobile action links have never had an icon and still have none.
- **Big link cards and the admin panel keep their icons.** No punctuation follows them.
