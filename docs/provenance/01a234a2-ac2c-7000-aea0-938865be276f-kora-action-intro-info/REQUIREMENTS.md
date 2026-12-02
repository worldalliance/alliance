---
user: Alex Dorey
task: For the Kora type action, add an "Info" control next to the review's close X that shows two pages of background on KORA and the multi-week project, which the member also sees when they first arrive at the review.
---

# Requirements

- A Kora review action's review shows two information pages, "Learn about KORA" and "Learn about our multi-week project with KORA", before the review the first time the member arrives at it. (user-originated)
- An info control sits next to the review's close X and reopens the two pages. It is icon-only, using Lucide's `info` icon (a circled "i"), with no "Info" text. (user-originated)
- Closing the intro pages with their X takes the member to the review, not out of the task. (user-originated)
- The control lives in the kora-review engine's own header, beside its X, on every review screen. (agent-proposed, user-approved)
- The pages' content is hardcoded copy in the repository, shared by the web task panel and the mobile app's WebView. (agent-proposed, user-approved)
- "First arrival" is remembered per action in the browser's local storage, so a member sees the pages again on a new device or browser. (agent-proposed, user-approved)
- Page 2 shows the project overview diagram, `apps/frontend/src/assets/kora-project-overview.svg`, where `KORA_THUMBNAIL_PLACEHOLDER` stood. (user-originated)
- Tapping the overview diagram opens it enlarged, since its captions are too small to read on a phone. (agent-proposed, user-approved)
- Page 1 embeds the YouTube video https://www.youtube.com/watch?v=3CkSRdX5xxg where `YOUTUBE_KORA_INTRO_PLACEHOLDER` stood. (user-originated)
- The page copy is the user's text, verbatim:

  Page 1, "Learn about KORA": the video, then "*You can watch this video or read the following background information.*", then four paragraphs on children's chatbot use (Common Sense Media survey link), KORA as a research nonprofit building an open-source benchmark (korabench.ai), its use in a lawsuit against Google and by Mistral, and the Alliance's partnership to evaluate whether KORA's standards match what everyday people consider safe for children.

  Page 2, "Learn about our multi-week project with KORA": a paragraph on this week's task and up to three more, the overview diagram, then three paragraphs on how KORA will use the results, the earlier apgard transcript review (`/actions/139`), and the Alliance as a channel for public oversight.

  The exact text lives in `apps/frontend/src/components/koraIntroPages.ts`. (user-originated)
