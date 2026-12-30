---
user: sidsquid
task: Fix the notification-keywords test for the updated missed-action copy
---

- `#{missedactioncontext}` for a member who was assigned a suite before renders "Please remember that the Alliance depends on you. We plan projects based on the number of people we expect to participate." (user-originated)
- `#{missedactioncontext}` on a member's first assigned suite renders that same paragraph, then the existing "To learn more about our model, you can watch this video." paragraph, then "If you miss several tasks in a row, we will suspend your contract and no longer assign you tasks." (user-originated)
- The `misseddeadline.pug` email template uses the same first-assigned-suite paragraphs. (user-originated)
- The tests for `#{missedactioncontext}` expect this copy. (user-originated)
