# Decisions

- **Cause.** `01a22f39-72cb-7000-8a34-2e56daa99064-kora-post-survey` raised the export's `SCHEMA_VERSION` to 6 and let saved version 5 reviews stop working. The review page's parser throws on one, so a member with a half-done version 5 review got the error in place of the review. Reproduced locally by setting a saved review's version back to 5. (agent decision)
- **The server upgrades a version 5 review when it reads one**, keeping the ratings, reactions and profile. Only the old exit survey's answers, which the new questions have no place for, and the removed * reaction are left out. Leaving the review out instead would have let the next autosave overwrite it, losing work already done. (agent decision)
- **KORA's export reads through the same upgrade**, since it fails as a whole on one stored version 5 review. (agent decision)
- **Reading, not a migration.** A migration would run while servers that write version 5 are still live. `BACKCOMPAT(kora-export-v5)` marks the upgrade for removal. (agent decision)
- **Other versions still fail loudly.** (agent decision)
