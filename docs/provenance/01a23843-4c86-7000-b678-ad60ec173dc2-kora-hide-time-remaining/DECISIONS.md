# Decisions

- The home API is unchanged, and the hero still offers "Stop here" when `remainingMinutes` is null, since that is null for an open assignment exactly when it has no budget. A `budgeted` field was tried first and dropped: the frontend reading it breaks "Stop here" when the server is rolled back without the frontend, and guarding against that cost a fallback, a BACKCOMPAT marker and a later contract PR, all for a signal the API already gives. Agent decision.
- The action card's "15 minutes" estimate, shown before starting, is not a countdown and is left alone. Agent decision.
- "Almost done" near the end and "N of M" were considered and not chosen; "N of M" can't work because the server picks each next conversation as the reviewer goes (`server/src/kora/kora-pool.ts`), so the total isn't known in advance. Agent finding.
- The home copy drops "N reviewed. About M minutes remaining", superseding that part of the home-copy decision in 01a2340d-fe8c-7000-9446-e7074cd1aa9f-kora-estimated-time-assignments. Agent decision, following the requirements.
