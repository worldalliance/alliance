# Decisions

- **Sorting is client-side and kept in `?sort=`.** The endpoint returns every conversation at once, so the table sorts what it has. The participants table's URL sort hook became `useUrlSort`, shared by both tables; a table with no sortable default (Conversations, whose default is upload order) cycles ascending → descending → its own order. (agent decision)
- **Conversations with no finished reviews sort last** on the time columns in either direction, since "—" isn't a value to rank. (agent decision)
- **Word count is computed per request, not stored.** The server reads each conversation's turn texts in the list query and counts them with `wordCount` from `kora-upload.ts`, the counter the reading-time estimate uses, so the two can't drift. Storing it would need a migration and a backfill for a list that's admin-only and small. (agent decision)
- **The preview loads one conversation from a new `GET /kora/admin/conversations/:id/preview`**, answering with the existing `KoraTranscriptPreviewDto`. The review-tool mount moved from the random-transcript preview page into `KoraReviewPreview`, which the page and the new dialog share. (agent decision)
- **The open preview is in `?conversation=<id>`**, following the admin's URL-state rule for an open item, so a link opens the same preview. (agent decision)
- **The table's scroll area is `max-h-dialog`** (the viewport less 2rem), so the header sticks at the top of the panel's own scroll area. (agent decision)
- **The actions column is pinned (`<Table stickyActions>`)**, since the table is wider than the panel at common window widths and Preview would otherwise sit off-screen. (agent decision)
