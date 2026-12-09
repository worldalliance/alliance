# Decisions

- The budget stays the one constant `KORA_ACTION_BUDGET_SECONDS`, so the long-transcript cutoff derived from it drops with it, from 3,750 to 3,000 words at 250 words per minute. A transcript a member can't read within the budget stays out of the action and goes to "review more", as before. (agent decision)
- The exit survey's "Did the session take about 15 minutes?" now says 12 minutes, since the question asks whether the session matched its target. Answers before and after the change compare against different targets. (agent decision)
- The first transcript of an assignment is still given whatever its estimate, and the budget still counts estimates rather than time spent. Both can push a session past 12 minutes; this task only changes the target. (reconstructed from existing code)
- Tests keep literal values scaled to 720 seconds rather than deriving them from the constant, so each test still reads as a concrete case. (agent decision)
