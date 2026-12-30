# Evidence

## Where a period separates from the link before it

Measured 2026-12-29 in Storybook with Playwright, rendering `FormMarkdownWrapper` and `AppMarkdownWrapper` at each container width from 90 to 640px and comparing the line of the link's last letter with the line of the period after it. Counts are widths, out of 551, where the two were on different lines. "Before" is `1acd80bbe`.

Chromium 147 and WebKit (Playwright revision 2272) gave the same counts. Firefox didn't finish loading the page, so it is unmeasured.

| Case | Before | After |
| --- | --- | --- |
| Form link, external-link icon before the change | 43 | 0 |
| Action link, inline flag before and projects icon after, in forms and elsewhere | 47 | 0 |
| Link with no icon | 0 | 0 |

An inline icon is what allows the break; a link ending in text keeps its period.
