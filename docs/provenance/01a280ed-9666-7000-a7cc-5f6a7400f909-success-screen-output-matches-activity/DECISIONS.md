# Decisions

## Cause

The success screen resolved the output view on the client from the live form and the just-submitted answers, while Activity posts what the server builds from the saved response (agent decision, from reading the code). They differed in four ways:

- The success screen drew answers as bare text (`plain` mode), so a radio read "Yes" without its question. Activity draws a `field`-format block through `RenderField`.
- The server posts nothing unless an answer to a question marked for output is given and public. The client had no such check, so it drew cards Activity never posts, such as a sentence interpolating a blank answer, or a view whose questions aren't marked for output.
- The success screen showed answers the member kept private (`ownView`).
- It used no saved visibility-validator results, device type, random-input seed or saved formula choices.

## Fix

The evidence for the cause and the fix is in `EVIDENCE.md`.

- The server's builder moves into `postedOutput` in `common/src/forms/posted-output.ts`. Activity's `ActivityOutputService` and both success screens call it, so the two can't drift apart.
- A live flow's success screen draws the response the submit call returns (`submitTaskForm` now resolves to it); the action page's completed card draws `completedFormResponse` the same way. A preview, which saves nothing, builds the response from the flow's own answers, public flags, validator results, device and resolved options (`completionSubmission` in `shared/forms/postedOutput.ts`).
- `ownView` and `plain` mode are removed, with `plainAnswer`, since nothing else used them. This reverses the earlier choice to show completion answers as plain text (commit 00ba04fd5 and follow-ups).
- Activity now resolves a `random` input with the submitter's randomization key, so a posted sentence shows the pick the member saw, as their own screens do. The success screen resolves it with the form's own key, so a signed-out guest, who has no Activity post, sees the pick they saw while answering.
- Both build the post from the schema with the member's assigned row filled in, and the post drops every member's own display content (`manualUserContent`). Before, Activity built it from the stored snapshot, so a row placeholder such as `#{row.displayName}` in a drawn label or sentence posted unfilled, and the success screen kept the submitter's own content, which Activity drops so other members never see it. The Activity feed query selects `assignedRow`, without which a feed post drew its placeholders blank while the single-activity page filled them.
- `useOutputItems` takes only a submission: its schema, answer, device and validator overrides had no product caller left, and an override is how the success screen could differ from Activity.
- Kora's output is already built by the server as display blocks alone, so its card draws it as it comes.
- `publicToggle` always offers "Don't show my response to other members", checked while the answer is kept; `privateByDefault` now only sets the starting value, through `useFormSchemaMaps`.

## Assumptions

- No code in the server, admin or agent skills creates an output view; one exists only when it is in the form's schema. "Follow up on your climate action plan records request" (form 177) has had one since its first snapshot, drawing a question not marked for output, so with this fix it draws nothing.
