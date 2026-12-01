---
user: Alex Dorey
task: Add an opt-in "share with other members" choice to the end of a KORA review session
---

# Requirements

Spec references are to `KORA_SPEC.md` version 6.1 (19 November 2026): section 1, A3 (consent), A7 (end-of-session feedback) and A9 (nothing left to review).

## The question

- After the A7 feedback submit and on the A9 "nothing left to review" screen, show one optional question: "Would you like to let other Alliance members know you took part?" (user-originated)
- Radio options, each showing a live preview built from the reviewer's own session (user-originated):
  - "Don't share", the default and pre-selected.
  - A, ages: "Gabi D. reviewed 2 simulated chatbot conversations with children aged 7 and 15."
  - B, topics: "Gabi D. reviewed 2 simulated chatbot conversations about online safety and boundaries."
  - C, KORA Bench: "Gabi D. reviewed 2 simulated chatbot conversations to help test whether KORA Bench, which rates how safely AI chatbots talk to children, grades them the way people do."
- Under the options: "Only other Alliance members will see this. Your answers and highlights are never shared. You can remove it at any time from your settings." (user-originated; "from your settings" replaces "from your account page" because the list lives in Settings, agent-proposed, user-approved)
- The question is offered only for review sessions started from a KORA review action. Sessions started from the project page have no action and don't see it. (agent-proposed, user-approved)

## Where it appears

- Saving a choice other than "Don't share" posts the statement where members already see each other's activity: the completion card that finishing a KORA review action already creates in the activity feed. The frozen statement becomes that card's body. "Don't share" leaves today's plain completion card unchanged. (agent-proposed, user-approved)
- A shared statement can't be edited by the member; it can only be removed. Removing it leaves the plain completion card. (agent-proposed, user-approved)
- Saving "Don't share" posts nothing. (user-originated)

## The statement

- Name: first name plus last initial ("Gabi D."). (user-originated)
- The name is frozen with the statement at share time. A member who has "Show my name to other members" off when sharing gets "Someone" in place of their name; changing that setting later doesn't change statements already shared. (agent-proposed, user-approved)
- Count only transcripts with status `done` in the assignment; skipped (`opted_out`), `released` and `pending` ones don't count. (user-originated)
- Count wording: "a simulated chatbot conversation" for 1, otherwise "N simulated chatbot conversations". (user-originated)
- Ages, only in option A, from `content.childAge` with duplicates removed and sorted ascending (user-originated):
  - one conversation: "with a 17-year-old"
  - all the same age: "with 17-year-olds"
  - 2 or 3 different ages: "with children aged 7, 14 and 17" / "with children aged 7 and 15"
  - 4 or more different ages: "with children aged 7 to 17"
- Topics, option B: each risk id maps to a soft public label in one file, with a TODO saying KORA owns the wording. Never the risk names from `categories_and_risks.yaml` or their parent category names. Two labels join with "and"; three or more use the first two plus "and other topics". (user-originated)
- Option C is fixed wording plus the count, with no ages, topics or results. (user-originated)
- No statement includes verdicts, confidence, highlights, Q4 text, scenario titles, model names, or anything that ties an age to a topic. (user-originated)

## Storage and privacy

- Store the choice on `kora_assignment` (`shareChoice`: none | ages | topics | bench, plus `sharedAt`), and freeze the statement text when it is shared. (user-originated)
- A "What you have shared" list on the members' web Settings page, in the Privacy card, with a remove control per item. There is no separate KORA account page. (user-originated)
- Removing a statement, or deleting the account, takes the post down. (user-originated)
- The choice and statement never appear in the KORA export (`docs/kora/kora_export.schema.yaml`): they are identity-linked and KORA only receives pseudonymised data. (user-originated)
- Don't edit the consent text or any KORA-owned wording; list what should change there in the handoff. (user-originated)

## Tests

- Unit-test the statement builder (user-originated):
  - ages [17,14,17,15,7] → "aged 7 to 17"
  - ages [17,17,14,7] → "aged 7, 14 and 17"
  - ages [7,15] → "aged 7 and 15"
  - ages [17] → "with a 17-year-old"
  - done=3, released=1 → counts 3
- Test that "Don't share" posts nothing and that the export doesn't change. (user-originated)
