# Decisions

- The intro lives in `KoraActionReview`, which both the web task panel and the standalone page the mobile app's WebView loads render, so mobile needs no native change. (agent decision)
- While the intro is open, the review stays mounted but hidden. Unmounting it would remount the engine from the first fetch's `savedExport`, dropping answers given since. (agent decision)
- Active review time pauses while the intro is open, because reading background isn't review time and the counter listens to input across the whole window. (agent decision)
- The info button has "About this project" as its accessible name and its browser tooltip. Being icon-only departs from the UX guidelines, which allow icon-only controls only for close, search, send, delete and settings. The user asked for it. Leaving the intro moves focus back to that button. (agent decision)
- The intro's X is labelled "Back to review". Closing it also counts the pages as read, so a member who dismisses them on first arrival isn't shown them again. (agent decision)
- The intro's titles are plain `h1`s, not `TaskFlowTitle`. `TaskFlowTitle` is a dialog title, and the WebView page has no dialog around it, so it crashed there. (agent decision)
- The copy lives in `apps/frontend` rather than `shared/`, because only the web app renders it. (agent decision)
- `YouTubeEmbed` is extracted from `AllianceIntroYouTubeEmbed`, so the Alliance intro video and the KORA video share one player setup. (agent decision)
- The overview opens in the app's existing `ImageLightboxModal`, whose zoom makes the captions readable on a phone. The diagram is a button named "Enlarge the project overview", with its steps as the button's description rather than as image alt text, which the button's name would hide. (agent decision)
