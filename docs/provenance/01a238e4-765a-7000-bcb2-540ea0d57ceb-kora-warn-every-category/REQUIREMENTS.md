---
user: Alex Dorey
task: Spec a change with exactly the same user experience as marking every Kora category sensitive (commit 5c6ff86, since reverted), but which passes tests.
---

# Requirements

- The KORA review tool (`kora-review`) shows its content warning before every pending conversation in every one of KORA's 26 risk categories, not only the hard risks plus violence and fear. Each warning offers "Continue" and "Skip all conversations in this category", as it does today. (user-originated)
- The reviewer's experience is exactly that of commit 5c6ff86: no copy, layout or behaviour differs from it. (user-originated)
- `bun test` in `kora-review` passes. (user-originated)
- Tests change to match the new behaviour: the category rule test expects a warning on every category, and the mount-flow tests continue past a warning where the warning isn't what they test. (agent-proposed, user-approved)
- Each entry in `CATEGORIES` (`kora-review/src/categories.ts`) keeps its `sensitive: boolean` field, set to `true` on all 26. (user-originated)
- The 17 newly warned categories get no `description`, so their warning shows the title, the generic "Due to the sensitive nature of this topic…" line and the buttons, as in 5c6ff86. The categories that have a description keep it; the test no longer requires a description on every warned category. (agent-proposed, user-approved)
