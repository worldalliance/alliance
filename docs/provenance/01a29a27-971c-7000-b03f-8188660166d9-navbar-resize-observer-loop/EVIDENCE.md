# Evidence

## Standalone repro

Method: a static page mirroring `navbar.tsx` (a fixed nav with a 300ms width transition and an observer publishing `--nav-width`; a sibling fixed header with `left: var(--nav-width)` and an observer publishing its height), driven by Playwright in installed Chrome at 1280×800. The nav was collapsed and expanded twice, then the header's top padding set to 40px; `error` events mentioning `ResizeObserver` were counted.

Result, 2026-12-21, Playwright from the repo's lockfile with `channel: "chrome"`:

| Observed element | Loop errors | Last published height | Header height |
| --- | --- | --- | --- |
| Header, `border-box` | 66 | 66 | 66 |
| Zero-width probe in the header | 0 | 66 | 66 |
