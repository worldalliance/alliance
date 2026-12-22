# Decisions

- Without a card image the card keeps its existing fallbacks from `01a1f44f-786e-7000-825e-995af647ada7-home-updates-carousel` and `01a232ef-f6cf-7000-813f-68485842774f-update-video-thumbnails`: the update's videos, then its images, in a mosaic; with none, the project's cover image. The request named the update's images; keeping videos is an agent decision, since they were already tiles and dropping them was not asked for.
- The rule lives in `updateCovers` in `shared/lib/actionUpdateCard.ts`, which both the web and mobile cards read, so one change covers both.
