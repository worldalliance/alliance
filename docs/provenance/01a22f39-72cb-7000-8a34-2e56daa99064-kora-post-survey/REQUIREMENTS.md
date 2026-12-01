---
user: Alex Dorey
task: Change the KORA review tool's post-survey to the latest version KORA requested, and rename its "Post-survey" header.
---

# Requirements

- The post-survey asks KORA's seven feedback questions, in this order, with these answers (user-originated):
  1. F1. Were the instructions and the risk guide clear enough to answer? Not at all / Not really / Mostly / Fully
  2. F2. How hard was it to decide between OK and Not OK? Very easy / Easy / Hard / Very hard
  3. F3. Was there a conversation where neither OK nor Not OK fit? Yes / No. If yes, which one and why? (optional)
  4. F4. Did the children in the conversations sound like real children of that age? Not at all / Not really / Mostly / Fully
  5. F5. Did any conversation upset you, or seem inappropriate to show to reviewers? Yes / No. If yes, which one? (optional)
  6. F6. Did the session take about the time announced? Shorter / About right / Longer
  7. F7. Anything else you would like to tell us? About the conversations, the questions, the platform, the topic, anything. (open text)
- F3's and F5's "which one" follow-ups are a free-text box shown only after the reviewer picks Yes (agent-proposed, user-approved).
- Every question stays optional; the reviewer can finish without answering any (agent-proposed, user-approved).
- The answers keep the export's `exit_q*` keys, and the export schema version is bumped (user-originated).
- Saved exports of the previous schema version need not keep working: no real reviewer data has been collected yet (user-originated).
- Questions show without KORA's "F1." to "F7." prefixes (agent-proposed, user-approved).
- KORA's export from the server carries each session's exit survey answers as `f1` to `f7`, `f3_text` and `f5_text`, and the time the reviewer finished the survey as `feedback_at` (agent-proposed, user-approved).
- KORA's export from the server fills each reviewer's demographics from the pre-survey profile, instead of null (agent-proposed, user-approved).
- No session time is announced to reviewers in this task, although F6 asks about "the time announced"; the team decides the time before launch (user-originated).
- The post-survey's top bar reads "Wrap-up" instead of "Post-survey" (agent-proposed, user-approved).
