# Decisions

- Only the web completion screen in `KoraActionReview` gets the checkbox. Mobile runs the review as that web page in a WebView (`KoraReviewScreen`), so it gets the checkbox there with no native change. Reconstructed from existing code.
- The completion screen shows the checkbox in every case it shows the output, including "No conversations to review right now", because `done()` renders the same output for each. Agent decision.
- The web `KoraActionOutput` keeps its `shareToggle` prop from `01a2396d-…-kora-share-on-task-card`, now set only by the completion screen. Mobile's `KoraActionOutput` goes back to showing no checkbox, as in `01a23937-…-kora-reaction-copy-and-completion`. Agent decision.
- `POST /actions/:id/kora-review/share` stays unmarked, since the completion screen calls it. Agent decision.
