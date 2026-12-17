---
user: chonboncode
task: The output view on the task success screen shows broken cards that don't match the results posted elsewhere on the platform, such as Activity or a person's profile; find why and fix it.
---

# Requirements

- The member's answers card on the task success screen ("Task complete!") draws the form's output view the same way Activity and a member's profile draw a posted completion. (user-originated)
- A radio question in the output view shows the full question with its options and the member's choice, as Activity does, not the bare answer text (for example "Yes" "Yes"). (user-originated)
- When the member's response has no content for the output view to show, such as an output that would read "I donated to ." with its answer blank, the success screen shows no answers card, as Activity shows none. (user-originated)
- These fixes hold for every task, not only the tasks the reports came from, so the same breaks can't recur. (user-originated)
- The success screen shows exactly what was posted to Activity: an answer the member kept private doesn't show there. (agent-proposed, user-approved)
- The success screen shows no answers card when no answer is posted: when every answer was kept private, and also when no answers were given. (user-originated)
- The success screen and Activity build the card from one shared function, the success screen from the saved response its submit returns, so the two can't drift apart. A preview, which saves nothing, builds it from the answers it holds. (agent-proposed, user-approved)
- Every output question's sharing checkbox reads "Don't show my response to other members"; none reads "Post my response to Activity". (user-originated)
- No answers card appears unless staff built an output view in the admin that draws a question marked for output; a view whose questions aren't marked for output draws nothing, preview included. (user-originated)
- The completed-task card under "View task" on the action page shows exactly what was posted too, so it hides answers the member kept private. (agent-proposed, user-approved)
