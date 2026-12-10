# Decisions

Agent decisions.

- **`review-loop` can't be started by a model on its own,** through `disable-model-invocation` for Claude and `allow_implicit_invocation: false` for Codex. A person types `/review-loop`, or the watcher's prompt names the skill's files.
- **`open-pr` owns pushing, CI and updating from `main`,** moved out of `review-loop`, which now refers to it and adds only what a review changes.
- **`open-pr` never changes a PR's draft state.** It used to return a PR to draft before each push, when the loop alone decided readiness. Someone who marked a PR ready by hand has overridden the loop, and a later push shouldn't undo that.
- **The agent says which level `review` would pick but doesn't add the label,** so a person decides whether a review runs.
- **Before a later push the agent takes in commits on origin,** since the mini adds fixes to the author's branch.
- **A branch is still rebased onto `main`, not merged,** because a level 3 review can't review a merge commit.
