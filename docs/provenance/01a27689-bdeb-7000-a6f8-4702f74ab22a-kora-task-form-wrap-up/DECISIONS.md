# Decisions

One PR. Shipping the schema and admin half alone would let staff launch wrap-up questions that members never see, while members still get the built-in survey.

## Member experience (the user deferred these)

- **When it shows.** When a member's own action assignment reaches the `Finished` phase, `KoraActionReview` shows the wrap-up before the "Task complete" screen, with Submit and Skip. Both lead on to "Task complete", which shows the output and share toggle. This keeps today's order, where the built-in exit survey comes before the finish screen, and follows "ask right after the task" (EVIDENCE.md). The GOV.UK alternative, putting the offer on the confirmation page, was weighed and passed over. (agent decision, user deferred how)
- **Offered once.** Showing the wrap-up records it in localStorage under `kora-wrap-up-seen:<userId>:<actionId>`, the way the intro's seen key works. After that, Skip, closing, or reloading all lead to "Task complete". The wrap-up has no entry point from the completed task card on web or mobile, so it needs no native mobile work and no app release. Mobile gets the wrap-up through its WebView of the review route. A member who already has a response never sees the wrap-up again. (agent decision, user deferred whether members can return)
- **Only after a review.** The wrap-up doesn't show in the `NoneLeft` or `NotActive` phases, which cover "No conversations to review right now" and an assignment finished with nothing in it. It also doesn't show after an extra assignment. The questions are assumed to be about the review just done. (agent decision)
- **Answering is optional.** Skip always works. A question marked required only holds up Submit, as it does in a form task. (agent decision, following the "optional" requirement)
- **The wrap-up is a real form.** Its pages render through `FormRenderer`, with the action's task form narrowed to the pages after the marker. So show/hide conditions, validation and variables work as they do in a form task, unlike the intro. The intro has no questions, so nothing in the wrap-up can depend on it. (agent decision)

## Schema: the marker

- **A review page.** `pageSchema` gets an optional `koraReview: true`. A page marked this way is the marker. It has no fields and no `visibleIfFormula`, and a form holds at most one. `validateFormSchema` (`common/src/forms/form-schema-validate.ts`) enforces this, so a save that breaks the rules is refused. A page-level flag was chosen over a new display block kind: the review sits between pages, not inside one. A block kind would also need an entry in every `Record<DisplayKind, …>`, the mobile renderer's included. (agent decision)
- **Splitting the pages.** Helpers in `common/src/forms/kora-intro.ts` split a schema into intro pages (before the review page, or every page when there is none) and wrap-up pages (after it). They also answer whether the wrap-up has questions. `koraIntroHasContent` and `koraIntroQuestions` look only at the intro pages, and so do the Form tab's warnings about conditions and blocks the intro leaves unfilled. (agent decision)
- **No expand–migrate–contract steps.** No stored form has the key until an admin adds a review page after this deploys, and the server, admin and frontend deploy together. Mobile never parses a Kora action's task form: its `ActionTaskPanel` switches to `KoraActionTask` by `taskKind` before any form loads (`apps/mobile/components/ActionTaskPanel.tsx`). A web tab opened before the deploy fails to parse such a form until it reloads, and it does so loudly through the error boundary. The implementer checks that no other mobile path loads a Kora action's form, such as an offline cache or a staff preview. (agent decision, reconstructed from existing code)

## Built-in exit survey

- **The server decides.** `KoraReviewStateDto` gets `collectExitSurvey`, next to `collectProfile`, and `KoraAssignmentReview` passes it to the tool in place of `!assignment.extra`. The value is false for an extra assignment, as today. It is also false for an action-bound assignment whose action's task form has wrap-up questions, and true otherwise. Outside participants' assignments have no action, so they keep the survey. Deciding on the server covers a member who continues an action assignment from the project review page as well as from the action. (agent decision)
- **Only questions turn it off.** A wrap-up of display blocks alone, such as a thank-you page, leaves the built-in survey on, so a text-only page can't quietly drop KORA's questions. This holds even when conditions hide every wrap-up question from a given member. (agent decision)
- **The export is unchanged.** Wrap-up answers never enter `KoraExport`. Members of an action with a wrap-up have null `f1`–`f7` in KORA's export, as for a member who skips the built-in survey. (agent decision, following the requirement)

## Server: saving the wrap-up

- **A new endpoint.** `POST /actions/:id/kora-review/wrap-up` goes beside the other Kora action endpoints (`kora-action-review.controller.ts`). It takes the form-submit body and calls a new `FormSubmissionService` method, which reuses the submit pipeline: `actionOpenToSubmission`, snapshot resolution, validation, profile answers, `createAndSaveFormResponse`, and deleting the draft. It skips `ensureCompletionAllowed` and `completeAction`. The endpoint refuses (4xx) when:
  - the action isn't `kora_review`
  - its form has no wrap-up questions
  - the member's latest terminal activity isn't a completion
  - the member already has a response (`assertActionNotSubmitted`)

  The general `tasks/submitForm` refuses Kora review actions, so it can't complete one with a form response. (agent decision)
- **Deadlines don't apply.** The deadline gates completion, and completion has already happened, so a wrap-up is accepted after the action's deadline. (agent decision)
- **Not linked to the completion.** The response isn't set as the completion activity's `taskFormResponse`. The activity card keeps the Kora output sentence and its share toggle, and the feed's `taskFormResponse.id IS NOT NULL` filter stays meaningful. The form's output views therefore show nowhere, and the Form tab says so. The Responses tab reads responses by form id (`FormResponseQueryService.getFormResponses`), so it lists wrap-up answers with no change. (agent decision)

## Launch guards

- `assertKoraIntroLaunchable` (`server/src/actions/launch-guards.ts`) and the suite Launch tab's blocker check only the intro pages for questions, with the refusal copy updated to say "before the Kora review". A new check refuses to launch a non-Kora action whose form has a review page, since a form task would show it as an empty page. It runs in the same guard and the same Launch-tab blocker. (agent decision)

## Admin

- **Builder.** On a Kora review task's Form tab, the outline offers "Add Kora review" while the form has no review page. The review page shows in the outline as "Kora review". On the canvas it is a placeholder saying the review happens there, with no insert points. It moves and deletes like any page. Other forms never offer it. (agent decision, following the marker requirement)
- **Form tab banners.** The existing info banner explains the split when there is a review page:
  - pages before the Kora review are its intro
  - pages after it are an optional wrap-up members see once they finish
  - with a question in the wrap-up, members don't get the built-in exit survey
  - wrap-up answers appear on the Responses tab, not in KORA's export
  - the form's outputs aren't shown for Kora tasks

  The danger banner lists only questions on intro pages. (agent decision)
- **Setup help text.** The "Kora review" help text in `SetupSection.tsx` says the task completes "when they finish their first assignment". That stopped being true with per-action assignments (`01a209ec-c2eb-7000-a57f-ddacf107ab18-kora-member-action-spec`). It is corrected here, since this PR changes how staff understand a Kora task. (agent decision)
- **Duplicating and editing.** Duplicating a task already copies its form schema (`useActionCommands.ts`), review page included, so the next action starts from the last one's wrap-up. Form edits are live as for any form, and each response keeps the snapshot it was answered under (`responses-table/columns.ts`). (reconstructed from existing code)

## Rejected alternatives

- **A follow-up form** sent to members who completed the action (existing `FollowUpForm`). It needs little new code but gives members a second task and notification, and the user chose the marker. (agent proposal, not taken)
- **Editable text for the built-in survey** stored on `KoraProject`. Its answers would still go to KORA, against the requirement that wrap-up answers are for Alliance staff. (agent proposal, not taken)

## Tests

- Common unit tests for the page split, intro-only question listing, wrap-up-question detection, and the review-page validation rules.
- Server e2e tests:
  - wrap-up submit: refused before completion, refused twice, refused on a form action, saved and listed by the form-responses endpoint
  - `collectExitSurvey` across extra, action with wrap-up, and action without
  - launch guards: wrap-up questions allowed, intro questions refused, a review page on a form action refused
- Frontend tests:
  - the intro stops at the review page
  - Finished shows the wrap-up once, and Skip, Submit and reload lead to "Task complete"
  - no wrap-up in NoneLeft
- Admin tests for the Form tab banners, the Launch-tab blocker, and adding the review page in the builder. (agent decision)
