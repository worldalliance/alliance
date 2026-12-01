# Decisions

- **Cause.** `01a22f39-72cb-7000-8a34-2e56daa99064-kora-post-survey` raised the export's `SCHEMA_VERSION` to 6 and let saved version 5 reviews stop working. The review page's parser throws on one, so a member with a half-done version 5 review got the error in place of the review. Reproduced locally by setting a saved review's version back to 5. (agent decision)
- **The server leaves out a saved review that no longer fits the export schema**, and logs a warning, so the member starts their conversations again. It checks with the validator saves use, so a later version is covered too. (agent decision)
- **Not upgraded.** That task's requirement that saved reviews of the previous version need not keep working stands, since no real reviewer data exists. (agent decision)
