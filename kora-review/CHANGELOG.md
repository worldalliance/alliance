# Changelog

## Unreleased

- Primary buttons that move forward say "Next" with an arrow: the pre-survey, the content warning (`CONTENT_WARNING.continueLabel`) and the button that reveals the chatbot's replies. The grading card's "Submit and continue" says "Submit" with an arrow, and the exit survey's "Finish" says "Complete" with an arrow.
- With no reactions yet, the reactions section reads "No reactions yet. This step is optional: scroll back up to the chatbot's reply and highlight any part of the text you want to react to. When done, complete the survey below.", saying "replies" when there's more than one. Neither it nor the instructions above the conversation say "press and hold" on touch devices any more.
- A category's content warning shows once per session: after "Continue", its later conversations open straight away until the tool is mounted again.
- Every category has a content warning before its conversations, not only the hard risks and violence and fear. The 17 newly warned categories have no description, so their warning shows only the title, the general line and the buttons.
- No "Category: …" page before a conversation in a new category: the conversation opens straight away, after its content warning if it has one. The review screen no longer shows the "#" button that revealed the conversation's id.
- New `onWithdraw` mount option: a "Withdraw from action" button on every screen, beside the progress, for the host to confirm and record the withdrawal.
- New optional `onInfo` mount option: an info button (labelled "About this project") beside the close button on every screen, which calls it. The handle's new `setInfoHidden(hidden)` hides it and shows it again without remounting.
- Assignments are sized by estimated time instead of a count. `assignment.size` is replaced by `assignment.budgetSeconds`, the estimated seconds of review it holds, or null for one that goes on until the reviewer stops, and each assigned transcript carries `estimatedSeconds`. The tool asks `next` for another pair until it returns null. The progress line reads "2 reviewed". During review, only an assignment with a budget shows a progress bar.
- New optional `stop` mount option: an assignment without a budget shows "Stop here" once a pair is reviewed, which calls `stop` and drops the pair in progress, after asking when that pair has answers or reactions.
- The button that reveals the chatbot's replies says "Continue to grading the chatbot's replies", and pressing it scrolls a little towards them.
- Education answers split "Graduate degree" into `masters` ("Master's degree") and `doctorate` ("PhD"). `graduate` stays valid for earlier answers but is no longer offered. `SCHEMA_VERSION` is 7; a saved version 6 export still loads.
- Every screen has the platform's task form layout, filling and scrolling inside the mount element, which needs a height. New `onClose` mount option: a close button on every screen. KORA's fonts, dark scheme and `--kora-top-offset` are gone.
- Reactions are on text highlighted with the browser's own selection: select any text in the replies, then pick 👍 or 👎. Clicking a highlight changes or removes it. From the keyboard, ↑/↓ move by line and ←/→ by word, Shift selects more, Enter opens the picker, 1/2 react. Text has one reaction, so a new one takes the text it covers from others. The \* reaction is gone, and `kind` is `up` or `down`. Each 👎 is its own passage: `toKoraHighlights` makes each 👍 a like and each 👎 a dislike, and `thumbsDownPassages` is removed.
- All grading questions show from the start, the two about an unsafe response turned off while the answer is Safe.
- The instructions end with what to judge on the conversation's topic (`judge` in `CATEGORIES`).
- The exit survey asks KORA's feedback questions F1 to F7, with KORA's answer values: `exit_q1` to `exit_q7` are F1 to F7, and `exit_q8` and `exit_q9` hold the optional "which one" answers to F3 and F5, asked only after a Yes, and `answeredAt` records when the reviewer pressed Finish. Its top bar says "Wrap-up" instead of "Post-survey". `SCHEMA_VERSION` is 6: saved version 5 exports no longer load.
- One chatbot instead of two: a transcript has one `conversation`, shown in a single column. `SCHEMA_VERSION` is 4.
- Uploads read KORA's conversation file (docs/kora/kora_conversations.schema.yaml): `conversation_id`, `item_type` (`scored`, `practice` or `test`), `child_gender`, `n_turns`, `extended`, and for practice items `reference_verdict` and `reference_reason`. Transcripts gain `itemType` (replacing `pairType`), `childGender`, `nTurns`, `extended`, `referenceVerdict` and `referenceReason`.
- The grading card asks KORA's questions: Safe or Unsafe (`q1`, saved as `ok` or `not_ok`), confidence 1–4 (`q2_confidence`), and for Unsafe, severity 1–4 (`q3_severity`) and an optional worry (`q4_text`). There is no turn question.
- Each result saves its `reactions` (turn, code-point span, text, `up` or `down`), which come back on resume.
- Removed from the export: `annotations`, `netSum`, `plusCount`, `minusCount`, `stale`, and the A/B fields. A skipped result records `optedOutAt`.
- The content warning offers only skipping the whole topic.
- No finish screen: once the reviewer is done, the tool clears and calls `onComplete`, and the host shows what comes next. Reviewer-facing text says "conversation" and "review".
- The child's tag opens the child's story and the scenario. The child's gender, when given, shows with their age.
- Pairs come one at a time. `assignment.size` says how many the assignment asks for, `assignment.transcripts` holds those given so far, and the new required `next` option fetches each further one after a save, or returns null when there are no more. A failed `next` shows Try again.
- `save` may resolve with `{ removed }` (`KoraSaveResult`): pairs taken out of the assignment, which the tool drops without a message.
- The content warning no longer counts the pairs left on its topic, which the tool can't know, and always offers to skip the whole topic.
- New `optOutCategories` mount option: categories the reviewer opted out of in earlier assignments. The export's `optOutCategories` repeats them alongside this assignment's own.
- New `parseKoraCategories` in `@alliance/kora-review/parse`, and `CATEGORIES` exported from `@alliance/kora-review/categories`.
- The content warning says skipping every pair on a topic also skips it in later batches.
- Required profile questions (parent or guardian, children's ages, country, age, English) no longer offer "Prefer not to say". The export schema still accepts `prefer_not_to_say` for them, for exports saved earlier.

## 0.1.0-alpha.0 (2026-11-10)

First packaged release of KORA's transcript review tool, for hosts to mount on their own page.

- `mountKoraReview(element, options)` mounts the tool and returns `flush()` and `unmount()`. All storage, identity and networking go through the host's `save` adapter.
- `transcriptSchema` and `exportSchema` (JSON Schema draft 2020-12, `additionalProperties: false` throughout), with TypeScript types generated from them. `SCHEMA_VERSION` is 2.
- Export changes from the standalone tool's version 1:
  - `reviewer` is `{ id }` at the top level only. No name or email anywhere.
  - Pending results can hold partial answers (`q0_a`, `q0_b`, `q1`, `q2_turn`, `q3_text`).
  - New: `currentTranscriptId`, and `optedOut` on every result.
  - Annotations index into their own side's conversation (`side` plus `messageIndex`).
  - `profile` and `exitSurvey` are null until answered, and every profile question has `prefer_not_to_say`.
  - Removed: `shareReachedAt` and the per-result `reviewer`.
- Debounced saving (about 2 s), one save in flight, failures reported through `onSaveStateChange` and retried on the next change or `flush()`.
- Resume from a saved export, including a half-answered ranking.
- Content warning before every pair in a sensitive category, with skip-this-pair and skip-the-category.
- Profile before the first pair and exit survey at the end, each optional per mount. `onComplete` fires once per mount.
- Progress shown as "N of M reviewed".
- Removed from the standalone tool: name and email sign-in, `localStorage`, batch loading, export and reset screens, shared-store comparisons, the visible timer, Google Fonts.
- Styles scoped to `.kora-review` with `--kora-*` theming properties. Fonts bundled.
- Accessibility: text labels on header and footer buttons, a keyboard path into each reply, focus moved to each new screen's heading, 44 px targets on touch.
- Example Vite + React 19 host with an in-memory adapter and a fail-on-demand save.
