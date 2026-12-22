# Evidence

## How Spotify builds Wrapped sharing (checked 2026-12-17)

- Wrapped moved from web to native iOS and Android in 2019 to be "easy to share". Its personalised share cards were rendered on the server by an image service using HTML templates and CSS in CEF, and about 535 million images were pre-generated before launch. The team underestimated the cost of the personalised card and shipped a lean v0.1: a stories container with static stories and no animation. Edge cases, such as users who only listened to podcasts, each needed handling. Source: [Spotify Unwrapped 2019](https://engineering.atspotify.com/2020/9/spotify-unwrapped-2019-how-we-built-an-in-app-experience-just-for-you), Spotify engineering blog (vendor account of its own practice).
- Share cards "hold a number of different corner cases to test". A dedicated tool supported design review of them, and components were reused from the year before. Source: [2020 Unwrapped](https://engineering.atspotify.com/2021/03/2020-unwrapped-the-people-behind-the-numbers/), Spotify engineering blog (vendor account).
- Neither post gives share image sizes or describes how sharing to each app works.

## Image sizes (checked 2026-12-17)

- Link previews: Meta recommends images of at least 1200 × 630 (about 1.91:1), under 8 MB. Source: [Images in Link Shares](https://developers.facebook.com/docs/sharing/webmasters/images) (vendor recommendation).
- Instagram Stories: a 9:16 background, at least 720 × 1280. Sharing straight to Stories needs a Facebook App ID. Source: [Sharing to Stories](https://developers.facebook.com/docs/instagram-platform/sharing-to-stories) (vendor recommendation). 1080 × 1920 comes from third-party guides, not Meta.

## What the repository does today (read 2026-12-17, `main` at 2d314341b)

- Custom component fields are marked `@deprecated do not add any new types of custom components` (`common/src/forms/field-schemas.ts`).
- Form variables already take server-computed inputs (`aggregate`, `answeredCount` in `common/src/forms/variable-inputs.ts`) and interpolate into text and visibility formulas.
- A read-only flow (a submitted task revisited) calls `onExit()` on its last screen instead of showing the completion stage (`submit` in `shared/forms/useTaskFlow.ts`).
- The `/invite?ref=` page has fixed preview meta (`apps/frontend/src/pages/static/InvitePage.tsx`). No server code renders images from layouts today; `sharp` is a server dependency.
- Reusable invite links are `community` (only a group the owner leads, rechecked at signup) or `open`. An `open` link places an invitee in the first group of the referrer's that they don't lead and that accepts automated members and has room, else queues them for manual placement (`selectCommunityForReferral` in `server/src/contract/contract.service.ts`, `REFERRAL_COMMUNITY_SELECTORS` in `server/src/contract/contract.utils.ts`).
- The user–group membership join table has no timestamp; `Community.createdAt` exists (`server/src/community/entities/community.entity.ts`).
- `Action.optional` marks optional tasks, and `server/src/utils/action-user.ts` derives per-action away status from `UserAwayRange`.
- Mobile ships JavaScript over the air under a fingerprint runtime policy (`apps/mobile/app.config.js`), so a new native module needs a store build. `expo-file-system` and `expo-clipboard` are installed; `expo-sharing` is not.
