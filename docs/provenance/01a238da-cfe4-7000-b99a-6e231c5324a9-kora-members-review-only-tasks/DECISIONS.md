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

## Implementation

- `state()` checks for a member before checking for a completed assignment, so `GET kora/review` gives a member `NoneLeft` and never `Finished`, and the page's member end state does not depend on the phase. (agent decision)
- The member end state on the standalone review page leaves out the participant's "You've reviewed N more." line; the requirement lists only the heading, line and button. The line's copy uses a typographic apostrophe ("There’s"), like the rest of `REVIEW_COPY`. (agent decision)
- With members unable to open the standalone review from mobile, `KoraReviewModal` takes only an action id, and the mobile web view no longer keeps the project's review page (`KORA_REVIEW_PATH`) inside itself; both existed only for "Review more transcripts". A new mobile build that reaches members before production's web deploy would open an old finish screen's "Review more" in the phone's browser, which is acceptable for that window. (agent decision)
- `KoraModule` no longer imports `PushModule`, since `pushMember` was its only use. (agent decision)
- The admin "notify more" panel's copy said members get a push notification; it now says participants are told by email or text and members aren't, and counts "participants" rather than "reviewers". (agent decision)
- The `kora-action` e2e case "completes no action for an assignment started outside one" is deleted, since a member can no longer start one; the `kora-review` e2e member case covers that they can't. The `kora-results` notify case seeds a member's finished assignment directly for the same reason. (agent decision)
