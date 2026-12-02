---
user: Alex Dorey
task: Spec a new Kora export format that packages everything into one YAML file for export.
---

# Requirements

- Add a Kora export that packages everything into one YAML file, downloaded by an admin. (user-originated)
- The file serves both KORA and The Alliance: KORA's five-table document (ratings, highlights, sessions, skips, reviewers plus its `export` header, as `buildKoraSpecExport` builds it) sits unchanged under its own top-level key, so that part still validates against the root of `docs/kora/kora_export.schema.yaml`; the Alliance's extra sections sit beside it. (agent-proposed, user-approved)
- The file holds three things: (agent-proposed, user-approved)
  - KORA's five tables, as above.
  - Every stored review: each assignment's stored tool export, with the batches its transcripts belong to, as the current "Download reviews (.jsonl)" download has.
  - Batches and their history: each batch's settings (reviews per transcript, transcripts per assignment, closing date, retired or not) and the batch event history, without admins' names.
- Conversation transcripts are not in the file. (user-originated)
- Participant names, emails and phone numbers are never in the file; reviewers appear only by their pseudonymous reviewer id. (agent-proposed, user-approved)
- The admin Results panel ("Results for KORA") gains a third button, "Download everything (.yaml)"; "Download reviews (.jsonl)" and "Download KORA export (.json)" and their endpoints stay as they are. (agent-proposed, user-approved)
- KORA's part is always built with kind `rolling`, as the .json button does; there is no final option yet. (agent-proposed, user-approved)
- No JSON Schema for the whole file in this task; it is deferred to later work. (user-originated)
- Soft-deleted reviewers are left out of every section, as both existing downloads do: their reviews, their ratings and other KORA rows, and batch events naming them. (agent-proposed, user-approved)
