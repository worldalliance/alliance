---
user: Alex Dorey
task: Increase the review watcher's queue size to 3
---

- The Mac mini's review watcher runs up to 3 review loops at once, oldest request first, instead of 1. This supersedes "It runs one PR at a time, oldest request first" in `01a261d1-6283-7000-bbf1-5341d5347e7a-deferred-review-loop/DECISIONS.md`. (user-originated)
