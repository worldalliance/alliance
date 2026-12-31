# Evidence

## What the browser's number box accepts

Measured 2026-12-30 in Playwright's Chromium on Linux, on a bare `<input type="number" step="any">`, by typing and by pasting from a textarea.

| Input             | `en-US`    | `de-DE`   |
| ----------------- | ---------- | --------- |
| typed `4,5`       | `45`       | `4.5`     |
| typed `1,000`     | `1000`     | `1.000`   |
| typed `1.000`     | `1.000`    | `1.000`   |
| pasted `1,234.50` | `1234.50`  | `1.23450` |
| pasted `$12.50`   | `12.50`    | `12.50`   |
| pasted `33.33333` | `33.33333` | `33.33333` |

## An iPhone's keypad

Not measured: that the decimal keypad's one separator key follows the phone's region while `navigator.language` gives only the language, and that the keypad has no minus key, are from the agent's knowledge of iOS. The missing minus key matches ALL-2787, which reports it for the mobile app.
