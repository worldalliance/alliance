# Decisions

## Cause

The success screen resolved the output view on the client from the live form and the just-submitted answers, with two differences from Activity (agent decision, from reading the code):

- It passed `plain` to `OutputRenderer`, which drew each answer as bare text without its question. Activity draws a `field`-format block through `RenderField`, so a radio shows its question, options and choice.
- Activity's server (`ActivityOutputService.buildOutputFormResponse`) posts no output when no answer to a question marked for output is shown. The client had no such check, so an output view of display blocks alone, such as a sentence interpolating a blank answer, still drew a card.

## Fix

- The rule "no shown output answer, no output" moves from the server into `outputAnswers` in `common/src/forms/output-resolution.ts`, used by both the server and `useOutputItems`, so the two can't drift.
- `useOutputItems` applies it when `ownView` is set, which now marks a member's own raw response. Callers pass `ownView` explicitly instead of `TaskAnswersCard` forcing it, because Kora's output is built by the server as display blocks alone with no answers and has already passed the server's check; forcing the rule on it would hide it.
- `plain` mode is removed from the web and mobile renderers and answer cards, with `plainAnswer`, since nothing else used it. This reverses the earlier choice to show completion answers as plain text (commit 00ba04fd5 and follow-ups).

## Assumptions

- The success screen still shows the member their own answers that they chose not to post to Activity (`ownView`, reconstructed from existing code). The user asked for a match with what is posted; hiding a member's private answers from themself on their own success screen is a product change left for the user to decide.
- The success screen still resolves from the live form and client answers rather than the stored response, so it uses no saved visibility-validator results, device type, random-input seed or saved formula choices (reconstructed from existing code). Forms whose output depends on those can still differ from Activity; rendering from the stored response needs the submit call to return it.
