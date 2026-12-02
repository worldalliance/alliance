# Decisions

- `KoraActionReview` reads the user from `useAuth` and throws when there is none, rather than taking a user id from its callers. Both callers, the web task panel and `KoraActionReviewPage` (which the mobile WebView loads), render it only for a signed-in member, so a missing user is a bug that should fail loudly rather than fall back to a shared key. (agent decision)
- Still not covered, and accepted as rare: a member whose assignment ended without completing the action (batch closed, or withdrew and rejoined) sees "Begin" again but skips the intro on a device where they already saw it. (agent decision)
