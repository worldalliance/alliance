# Decisions

- **Where the categories live.** `State.warnedCats` (`kora-review/src/engine/types.ts`), in memory only and not in the export, so a new mount starts with none. It replaces `State.warned`, the one transcript id the reviewer last continued past, which the category list covers. (agent decision)
- **Rest of the warning rule unchanged.** A conversation already opened, done or in a skipped category still gets no warning. (agent decision, reconstructed from existing code)
- **No expand-migrate-contract.** `warned` was never saved or exported. (agent decision)
