# Decisions

- **The search files go back to their exact state before #1118**, `SearchBar.tsx`, its test, `NavbarTopBar.tsx`, `navbar.test.tsx`, and the admin shortcuts' own `isMac`, rather than keeping parts of the field's behaviour, since the request was to revert. (agent interpretation)
- **The page layout now detects classic scroll bars.** The search bar's spacer did this for the sticky headings' inset tracks; `TwoColumnLayout` measures a probe of its own when `stickyHeadings` is set. (agent decision)
- **`homeLayout.ts` is gone.** It existed so the top bar and the tasks page shared column geometry; with one user left, the tasks page and `TwoColumnLayout` hold their values inline again, as before #1118. (agent decision)
