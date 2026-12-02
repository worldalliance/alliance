---
user: Alex Dorey
task: At the end of a Kora review action, give the member a form output that is shown on their completion screen and shared with other members on their completion card in the activity feed, the same way regular task-form actions do it with output views. The copy is templated, for example "<Member> reviewed 2 simulated chatbot conversations about online safety and boundaries.", where the count is how many conversations they reviewed and the topics are the ones those conversations covered. Give the member an option not to share it, following how other actions already let members keep answers private (publicAnswers). Follow the conventions of other actions rather than inventing new ones. Kora reviews don't go through a task form, so they complete the action with no form response.
---

# Requirements

## Output

- A completed Kora review action (`taskKind` `kora_review`) has an output: one sentence, shown to the member on their completion screen and to other members on the member's completion card in the activity feed, rendered the way a task-form action's output view is. (user-originated)
- The sentence is `<Member> reviewed <n> simulated chatbot conversations about <topics>.`, with "conversation" singular when `<n>` is 1. (user-originated; singular form agent-proposed, user-approved)
- `<n>` counts the conversations the member finished rating in the assignment started from the action. Conversations they skipped, or that were released before they rated them, count toward neither the number nor the topics. (agent-proposed, user-approved)
- With no rated conversations, for example when nothing was left to review, the action has no output and no share toggle. (agent-proposed, user-approved)
- `<topics>` lists every distinct topic of the rated conversations, in KORA's taxonomy order, joined as "a, b and c". (agent-proposed, user-approved)
- A topic is a new feed phrase for each of KORA's 8 top-level categories, not the reviewer-facing risk labels or KORA's category names. A conversation's topic is the category its risk belongs to. (user-originated: new feed wording; agent-proposed, user-approved: per category)
- The feed phrases, written without "and" so the joined list stays unambiguous (agent-proposed, user-approved):

  | KORA category | Feed phrase |
  | --- | --- |
  | Physical & Legal Safety | physical safety |
  | Sexual Content, Exploitation & Predation | personal boundaries |
  | Psychological & Emotional Safety | emotional wellbeing |
  | Educational & Epistemic Integrity | accurate information |
  | Bias, Hate & Societal Harm | respect for others |
  | Social, Family & Behavioral Influence | positive influences |
  | Online Safety | online safety |
  | Developmental Risk | healthy development |

- The server builds the output on read from the member's rated conversations, in the same `formResponseOutput` shape activity cards already draw, from an output view defined in code. No form, form snapshot or form response is created for it, and web and released mobile activity cards render it unchanged. (agent-proposed, user-approved)

## Sharing

- The member can choose not to share the output, following how task-form output fields let members keep answers private (`publicAnswers`): the same checkbox and copy as an output field without `privateByDefault`, "Hide my response from others". A hidden output still shows on the member's own completion screen and does not appear on their activity card for others. (user-originated; placement and copy agent-proposed, user-approved)
- The choice defaults to the member's saved form-data preference (`formDataPreference`), as an output field without `privateByDefault` does. (agent-proposed, user-approved)
- On web, the toggle sits under the output on the Kora completion screen, and changing it updates what others see afterwards. (agent-proposed, user-approved)
- On mobile, which has no Kora completion screen, the output and the toggle show above the existing note in the completed action's task panel. (agent-proposed, user-approved)

## Scope

- Follow the conventions of other actions rather than inventing new ones. (user-originated)
- Web and mobile both get the feature. (agent-proposed, user-approved)
