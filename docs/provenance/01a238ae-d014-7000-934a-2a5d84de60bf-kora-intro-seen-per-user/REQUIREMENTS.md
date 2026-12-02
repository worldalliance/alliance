---
user: Alex Dorey
task: Fix Kora's "Begin" skipping the intro and going straight to the pre-survey, which happens for an account that hasn't seen the intro when another account in the same browser or app already has, by recording the intro as seen per account
---

# Requirements

- Whether a member has seen a Kora review action's intro pages is recorded per account and per action, so another account having seen them in the same browser, or in the mobile app's WebView, no longer skips them. (agent-proposed, user-approved)
- The record stays in the device's `localStorage`; no server-side storage. (agent-proposed, user-approved)
- Members who saw the intro under the old per-action key see it once more; the old key is not read. (agent-proposed, user-approved)
