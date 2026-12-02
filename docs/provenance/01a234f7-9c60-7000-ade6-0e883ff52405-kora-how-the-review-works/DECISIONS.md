# Decisions

- The page joins `KORA_INTRO_PAGES` (`apps/frontend/src/components/koraIntroPages.ts`, from `01a234a2-ac2c-7000-aea0-938865be276f-kora-action-intro-info`), so it shows wherever those pages do: before the review on a member's first arrival and from the review's info button, on web and in the mobile app's WebView. (agent decision)
- The page has no video or diagram, so `KoraIntroMedia` gains `None`, which renders nothing. (agent decision)
- Members whose browser already recorded the intro pages as seen for the action don't see them again on arrival, so they meet the new page only from the info button. (reconstructed from existing code)
