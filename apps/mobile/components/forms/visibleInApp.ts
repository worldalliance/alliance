import { type DisplayKind } from "@alliance/common/forms/display-blocks";
import {
  isQuestionField,
  type PageItem,
} from "@alliance/common/forms/form-schema";

const SHOWN_IN_APP = {
  header: true,
  text: true,
  quote: true,
  label: true,
  divider: true,
  spacer: true,
  html: true,
  images: true,
  video: true,
  biglink: true,
  copytext: true,
  chatTranscript: true,
  expertMessage: true,
  previousAnswer: true,
  userLocation: true,
  accordion: true,
  // A member viewing this already has the app, and App Review 2.3.10 bars
  // Google Play from the iOS app.
  downloadApp: false,
} as const satisfies Record<DisplayKind, boolean>;

/** Hides the display blocks the app leaves out, so they take no space, box or step. */
export const visibleInApp =
  (isVisibleByConditions: (element: PageItem) => boolean) =>
  (element: PageItem): boolean =>
    (isQuestionField(element) || SHOWN_IN_APP[element.kind]) &&
    isVisibleByConditions(element);
