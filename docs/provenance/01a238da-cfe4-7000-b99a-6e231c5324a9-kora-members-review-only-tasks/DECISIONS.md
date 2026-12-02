# Decisions

## Where the rule lives

- The server rule is keyed on the review identity: `KoraIdentity` with a `userId` is a member, with a `participantId` a participant (`server/src/kora/kora-review.service.ts`). A signed-in member wins over a participant session, as the review controller already does. `state()` and `more()` return `KoraReviewPhase.NoneLeft` for a member with no open assignment, instead of calling `assign`; `forAction` stays the only path that assigns to a member. (agent decision)
- The UI hides member entry points as well as the server refusing them, so members never meet a button that leads to a dead end. The server refusal is what holds for old links, stale pages and installed mobile builds. (agent decision)
- The project page's start offer is dropped for members by not computing one for a member identity on `GET kora/review/home`, so web needs no member check of its own there. (agent decision)
- "Notify more" excludes members in its eligibility query (`MORE_ELIGIBLE` in `server/src/kora/kora-notify.service.ts`, by requiring `r."userId" IS NULL`), so the admin's eligible count and the send agree. The member push branch (`pushMember`) and `KORA_MORE_PUSH` become unused and are deleted. (agent decision)

## Member end state on the review page

- "View tasks" goes to `/tasks` on web. Inside the mobile app's web view, where `useKoraWebViewClose` gives a close handler, it closes the web view instead, which returns the member to the app. (agent decision)
- A member's end state shows the member copy whatever their `reviewed` count, since "Review more" and the participant "no more" line both no longer apply to them. (agent decision)

## Rollout

- Old installed mobile builds still show "Review more transcripts" on a completed task card until they update; the button opens the review page in a web view, which the server change turns into the member end state. That is acceptable without a forced minimum version, so server, web and mobile ship in one PR. (agent decision)
- The shared `KORA_ACTION_COPY.reviewMore` string and the `KORA_REVIEW_PATH` navigation in `KoraActionTask` and `KoraActionReview` are deleted with the buttons; the participant `REVIEW_COPY.reviewMore` and the `useKoraReview().more` mutation stay for participants. (agent decision)

## Tests to update

- `apps/frontend/src/components/KoraActionTask.test.tsx` cases that click "Review more transcripts" become assertions that it is absent and the new note shows; `KoraReviewPage.test.tsx` gains a member end-state case; server e2e for `kora/review` gains member cases for `GET` and `POST more` returning `none_left`, and the notify tests a member who is no longer counted or pushed. (agent decision)
