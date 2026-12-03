# Decisions

## Server

- A member can review more only after finishing an assignment. `POST kora/review/more` starts an extra assignment (`extra: true`, no `actionId`, so it completes no action) for a member with a finished assignment, and returns `none_left` for one without. So a member's first review still comes from a Kora review action, as `01a238da-cfe4-7000-b99a-6e231c5324a9-kora-members-review-only-tasks` set. A member whose task completed with nothing to review, so with no finished assignment, gets no offer. (agent decision)
- `GET kora/review` for a member with nothing open returns `finished` when `more` would give them something, and `none_left` otherwise, so the review page offers "Review more" exactly while some is left. (agent decision)
- Whether to offer the button comes from the existing read-only `GET actions/:id/kora-review/progress`, which gains `moreAvailable`. That endpoint already answers the task card without starting anything, so no new endpoint is needed. It looks up the reviewer without creating one. (agent decision)
- `koraMemberCanReviewMore` in `server/src/kora/kora-home-queries.ts` is the one rule both endpoints use: the member has finished an assignment, and has an open assignment to resume or a batch `koraOffer` would give them. `more` resumes any open assignment first, so an open one counts as available. (agent decision)
- The project page offer (`GET kora/review/home`) and the "notify more" send keep excluding members, per REQUIREMENTS.md. (agent decision)
- `kora-review.service.ts` went past the 500-line limit, so export saving moved to `server/src/kora/kora-review-save.ts` (`saveExport`, `droppedFrom`, and the `KoraSaveError`/`KoraSaved`/`KoraSaveRefusal` types). A read-only codex subagent named this as the most cohesive split; the service keeps the transaction, lock and ownership check. (agent decision)

## Clients

- The button starts the extra review itself (`POST kora/review/more`) and then opens the project's review page (`KORA_REVIEW_PATH`), which resumes it. One tap goes straight into reviewing, instead of landing on a thank-you page with a second "Review more". If the server answers `none_left` after all, the progress query refetches and the button disappears. (agent decision)
- `useKoraReviewMore` in `shared/lib` is shared by web and mobile. It reuses the progress query of `useKoraActionLabel`, which now caches the whole progress response under one key. (agent decision)
- On the web finish screen, "View tasks" becomes secondary and "Review more transcripts" primary while more is available, as before #1137. On the task card the button is secondary, below the output card. (reconstructed from the pre-#1137 code)
- On mobile, the card starts the review natively, then opens the review modal on `KORA_REVIEW_PATH`. The modal now takes a web path. The web view keeps `KORA_REVIEW_PATH` again, so the "Review more transcripts" button on the web finish screen stays inside the app. (agent decision)
- A member on the review page in the `finished` phase gets the participants' end state (thanks, "You've reviewed N more.", "Review more"); in `none_left` they keep the member end state that leads to their tasks. (agent decision)
