# Evidence

## Bun `setSystemTime` at the epoch

Method: in a Bun test, `setSystemTime(new Date(0))` then `Date.now()`, and the same with `new Date(1)`. Date: 2026-11-30. Bun 1.3.6 and 1.4.4, the version CI pins.

Result: on 1.3.6, `new Date(0)` left `Date.now()` at the real current time; `new Date(1)` gave `1`. On 1.4.4, `new Date(0)` gave `0`. The OTA test's trace through es-toolkit 1.49.0's `throttle` (which compares `Date.now()` against the last call) matches: the first check's timestamp is real time, so the 61-minute check's elapsed time is negative and it is dropped.
