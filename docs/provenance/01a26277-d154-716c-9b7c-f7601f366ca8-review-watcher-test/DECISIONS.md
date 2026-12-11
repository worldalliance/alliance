# Decisions

- **Delete `pagesOf` instead of repairing it.** Agent decision, made by the review loop. The helper dropped a partial last page, looped forever at size 0 and had no callers, and `chunk` from `es-toolkit`, already a dependency of `common`, does the same job correctly. This removes the only code the PR added, which costs nothing here because the PR is not to be merged.
