# Evidence

All measurements below are the agent's own, run with scripts kept out of the repository (`.scratch/audit/`, `.scratch/verify/`), against local copies of the staging database loaded with `scripts/load_staging_data.sh`.

## Success screen against Activity, every completion

On 2026-12-16 every completion with an output view, 4,126 in all, went through Activity's builder and through the success screen's path, and the items each draws were compared, ignoring `visibleIfFormula`, which redaction strips.

- Before the fix the success screen drew 92 cards Activity never posted, across 4 actions, and drew 3,045 completions, across 45 actions, as bare text instead of the question with its answer.
- After the first commit, which removed bare text and added the "no shown answer, no card" check, the two differed only by private answers: 1,004 completions across 47 actions, 0 unexplained.
- With the shared `postedOutput`, Activity posts exactly what it posted before for all 4,126 completions (0 differences), and 2,433 of them post a card.

## Tasks live or in staff preview

On 2026-12-16, against a staging copy dumped that day, four actions were live to members or in staff preview: "Finish setting up your account" (form 3), "Cancel unwanted subscriptions and optionally donate the money you saved" (form 175), "Help discover laws that were written substantially by AI" (form 176) and "Follow up on your climate action plan records request" (form 177, staff preview).

- Their 605 completions on staging, run through `postedOutput`: form 3 posts 1 card of 459, form 175 posts 15 of 100, all reading "I donated to <organisation>." with an organisation named, and form 176 posts 39 of 46, each radio drawn with its question. Form 177 had none.
- Form 177's only output view draws a question not marked for output, so it posts nothing; completing its preview in the browser ended on "Task complete!" with no card.
- Completing forms 175 and 176 in the browser as a staff member drew the same card on the success screen as on the completion's Activity page: "I donated to Rainforest Trust." for 175, and each question with its options and the chosen answer for 176.

## Row placeholders and per-member content

A level 1 review on 2026-12-16 found that Activity built its post before filling in the member's assigned row, and that the success screen kept the submitter's own display content. With form 177's status question marked for output and a sentence "Status for #{row.displayName}" added to its view, Activity drew both the label and the sentence with `#{row.displayName}` unfilled, while the success screen drew "Alameda County"; after the fix both draw "Alameda County". On the staging copy of 2026-12-16 no completion with an assigned row has a non-empty output view, and no snapshot has per-member content in an output view, so no existing post changes.
