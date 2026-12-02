# Evidence

## App Store and Google Play badge rules

Checked 2026-11-25 by a research subagent reading each page.

- Apple, App Store marketing guidelines (vendor recommendation; binding through the Marketing Agreement): https://developer.apple.com/app-store/marketing/guidelines/
  - Use only Apple's badge artwork, unmodified, not angled or animated; the grey border on the black badge stays.
  - Minimum 40 px tall on screen; clear space a quarter of the badge height (a tenth where space is very limited).
  - Black is preferred, and is required beside other platforms' badges; the App Store badge comes first in a row of badges.
  - About 50 localised badges exist; never make your own localisation.
  - A credit line for Apple's trademarks belongs wherever legal notices appear.
- Apple, App Review Guideline 2.3.10 (vendor rule, enforced at review): https://developer.apple.com/app-store/review/guidelines/ — an iOS app does not include names, icons or imagery of other mobile platforms or app marketplaces, so a Google Play badge cannot appear inside the iOS app.
- Google Play badge guidelines (vendor recommendation): https://partnermarketinghub.withgoogle.com/brands/google-play/google-play/lockups-icons-badges/
  - Use the most recent official artwork, unmodified and not low resolution.
  - Minimum 28 px tall on screen; clear space a quarter of the badge height.
  - Beside other store badges, the Google Play badge is the same size or larger.
- WCAG 2.2 technique H30 and SC 2.5.3 Label in Name (formal standard): an image that is a link's only content has alt text naming the link's function, and the accessible name contains the image's visible text, so `alt="Download on the App Store"` and `alt="Get it on Google Play"`.
- No vendor or research source covers showing both badges on desktop, only the matching store's on mobile web, or a QR code on desktop; those are common practice.

## Old app builds and unknown element kinds

Read 2026-11-25 on `origin/main`: `findUnknownFormElementKind` in `shared/formrenderer.ts`, through `useFormSchemaMaps`, turns any element kind missing from `KNOWN_FORM_ELEMENT_KINDS_RECORD` into `UnrenderableReason.OutdatedClient` for the whole form (`common/src/forms/unrenderable.ts`). `apps/mobile/lib/storeUpdate.ts` offers store updates but forces no minimum version.

## Google Play badge padding

Measured 2026-11-25 by decoding the alpha channel of `sharedweb/forms/store-badges/google-play.png` (Google's `en_badge_web_generic.png`): a 646×250 image whose opaque pixels fill rows 41–208, so the badge is 168 rows tall with 41 transparent rows above and below. At 62px tall that is a ~41.7px badge with ~10.2px of padding on each side.

## Photo upload fields

Checked 2026-12-01 by reading each page.

- Carbon, file uploader (common practice): https://carbondesignsystem.com/components/file-uploader/usage — a tertiary button when the page already has a primary one, left aligned; dropping a file is a separate drop-zone variant.
- DWP Design System, file upload (common practice, stated as hypotheses without test results): https://design-system.dwp.gov.uk/research/file-upload/discoverable — dragging is a desktop pattern, with a visible button that opens native options on mobile.
- WCAG 2.2 SC 2.5.7 (formal standard): https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html — anything done by dragging also works with a single pointer without dragging.
- No source found compares photo field layouts by how many people add a photo.

Read 2026-12-01: the dashed-box field had no drop handling (`sharedweb/forms/ImageUploadField.tsx`, `useImagePick.ts`). Measured 2026-12-01 from Tailwind's hex values against white: its zinc-200 icon is 1.27:1 and its zinc-300 border 1.48:1.

## City field shift

Measured 2026-12-01 in Chromium with scrollbars shown (playwright, `--hide-scrollbars` removed), 1280×800, on the preview of this branch: typing in the city field opened its suggestions, the task flow's scroll area gained a 15px scrollbar (client width 1209 → 1194), and the page heading moved from x 370.5 to 363.
