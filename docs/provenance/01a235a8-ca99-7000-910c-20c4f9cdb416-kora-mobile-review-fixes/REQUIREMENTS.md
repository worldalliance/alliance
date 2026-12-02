---
user: Alex Dorey
task: Fix the Kora review issues on mobile that emulator testing on iOS and Android found, items 1 to 5 of the test findings
---

# Requirements

- No link inside the Kora review on mobile can leave the member on a screen without a way out: tapping a link must not replace the review with another page that has no close button. (agent-proposed, user-approved)
- When the review page goes away inside the app's WebView, such as by a reload or a redirect, the app shows its own close button again. (agent-proposed, user-approved)
- The review's bottom buttons sit above the system's bottom area on both platforms: the iPhone home indicator, and Android's gesture handle or 3-button navigation bar. (agent-proposed, user-approved)
- On Android, with the keyboard open, the focused text field in the review and the buttons below it stay visible above the keyboard, including the explanation field in the in-review withdraw dialog. (agent-proposed, user-approved)
- Leaving the review with Android's back button or the review's close button keeps every answer the member gave, including ones from the last couple of seconds. (agent-proposed, user-approved)
- When the review's close in the mobile app, by the page's close button or Android back, can't confirm the save, because the save fails or doesn't finish within `KORA_CLOSE_SAVE_TIMEOUT_MS` (5 seconds), the review doesn't close. It stays open and editable and says "Your latest answers aren’t saved", with "Try again", which retries the save and closes if it succeeds, and "Close anyway", which closes without them. The app's own fallback for a page that never answers its close request doesn't close the review over that message. (agent-proposed, user-approved)
- The fullscreen button on videos inside the review works on mobile. (agent-proposed, user-approved)
- The intro being remembered per device rather than per member is out of scope for this task. (user-originated)
- Focusing the explanation field of the web withdrawal dialog (`sharedweb/forms/WithdrawalMenu.tsx`) doesn't zoom the page on iOS: its text is at least 16px. On iOS the review stayed zoomed in after the member cancelled the dialog. (agent-proposed, user-approved)
- This PR also fixes whatever blocks its CI, including `main`'s change to the Kora output sentence (`2dc59d7a1`), which left the server typecheck, its unit tests and its end-to-end test failing. (user-originated)
- The Kora output sentence is `I reviewed <n> transcripts about <topics>.`, with "transcript" singular when `<n>` is 1, as `main`'s `2dc59d7a1` set it. This supersedes the sentence requirement in `01a23507-c0db-7000-9756-67804ab2170e-kora-action-output`. (2dc59d7a1-proposed, user-approved)
