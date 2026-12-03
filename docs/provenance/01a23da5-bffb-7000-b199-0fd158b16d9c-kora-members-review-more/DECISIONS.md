# Decisions

## Server

- A member can review more only after finishing an assignment. `POST kora/review/more` starts an extra assignment (`extra: true`, no `actionId`, so it completes no action) for a member with a finished assignment, and returns `none_left` for one without. So a member's first review still comes from a Kora review action, as `01a238da-cfe4-7000-b99a-6e231c5324a9-kora-members-review-only-tasks` set. A member whose task completed with nothing to review, so with no finished assignment, gets no offer. (agent decision)
- `GET kora/review` for a member with nothing open keeps returning `none_left`, as #1137 left it. The task panel's extra mode treats it as the end of the batch, and the project review page sends members to their tasks on it. (agent decision)
- Whether to offer the button comes from the existing read-only `GET actions/:id/kora-review/progress`, which gains `moreAvailable`. That endpoint already answers the task card without starting anything, so no new endpoint is needed. It looks up the reviewer without creating one. (agent decision)
- `koraMemberCanReviewMore` in `server/src/kora/kora-home-queries.ts` is the one rule both endpoints use: the member has finished an assignment, and has an open assignment to resume or a batch `koraOffer` would give them. `more` resumes any open assignment first, so an open one counts as available. (agent decision)
- The project page offer (`GET kora/review/home`) and the "notify more" send keep excluding members, per REQUIREMENTS.md. (agent decision)
- `kora-review.service.ts` went past the 500-line limit, so export saving moved to `server/src/kora/kora-review-save.ts` (`saveExport`, `droppedFrom`, and the `KoraSaveError`/`KoraSaved`/`KoraSaveRefusal` types). A read-only codex subagent named this as the most cohesive split; the service keeps the transaction, lock and ownership check. (agent decision)

## Clients

- The button starts the extra review itself (`POST kora/review/more`), then opens the action's review in extra mode: `KoraActionReview` with `extra`, which reads `GET kora/review` instead of the action's own state. One tap goes straight into reviewing. If the server answers `none_left` after all, the progress query refetches and the button disappears. (agent decision)
- `KoraActionReview` switches to extra mode in place when "Review more transcripts" is pressed on its finish screen, so the finish screen, the extra batch and the next finish screen all stay in one panel. An extra batch's finish screen shows no note, since "No conversations to review right now. This task is done." would wrongly say the task found nothing. Withdrawing isn't offered during an extra batch; the task is already complete. (agent decision)
- `useKoraReviewMore` in `shared/lib` is shared by web and mobile. It reuses the progress query of `useKoraActionLabel`, which now caches the whole progress response under one key. (agent decision)
- On the finish screen, "View tasks" becomes secondary and "Review more transcripts" primary while more is available, as before #1137. (reconstructed from the pre-#1137 code)
- Mobile opens the action's review page with `?more` (`koraActionMorePath` in `common/src/kora.ts`), which the page passes to `KoraActionReview` as `extra`. `koraWebViewKeeps` compares the path without its query, so the web view keeps that page. (agent decision)
- The member end state on the project review page (`MemberFinished` and its `memberNoneLeft` copy) is deleted; members on that page with no open review are redirected to `/tasks`. (agent decision)
