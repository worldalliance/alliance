# Decisions

- The OTA test was wrong, not `reportOtaFailuresHourly`. It placed minute 0 at the Unix epoch, and on Bun 1.3.6 `setSystemTime(new Date(0))` resets the clock to real time (EVIDENCE.md), so the first check failure was stamped with the real date and the 61-minute check looked earlier than it, staying throttled. On 1.3.6 it failed on every date and time of day; CI's Bun 1.4.4 honours the epoch, so it passed there. The test now offsets from a fixed 2026 date, which passes on both. (agent decision)
