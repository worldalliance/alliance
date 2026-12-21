# Evidence

## Standalone repro

Method: a static page mirroring `navbar.tsx` (a fixed nav with a 300ms width transition and an observer publishing `--nav-width`; a sibling fixed header with `left: var(--nav-width)`, 8px vertical padding, a 40px button, and an observer publishing its height), driven by Playwright in installed Chrome at 1280×800. The nav was collapsed and expanded twice, then the header's top padding set to 40px; `error` events mentioning `ResizeObserver` were counted. The page is not kept; the description above is enough to rebuild it.

Result, 2026-12-21, Playwright 1.59.1 with `channel: "chrome"`, Chrome 159.0.8154.110 on macOS:

| Observed element | Loop errors | Last published height | Header height |
| --- | --- | --- | --- |
| Header, `border-box` | 35 | 88 | 88 |
| Zero-width probe in the header | 0 | 88 | 88 |
