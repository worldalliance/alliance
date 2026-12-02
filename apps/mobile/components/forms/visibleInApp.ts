import { type DisplayKind } from "@alliance/common/forms/display-blocks";
import {
  isQuestionField,
  type Page,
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

const isLeftOutOfApp = (element: PageItem) =>
  !isQuestionField(element) && !SHOWN_IN_APP[element.kind];

/**
 * A page holding a block the app leaves out goes with it, text and all. One
 * with a question that shows stays, since the server still expects its
 * answer; it doesn't expect one to a hidden question.
 */
export const isPageLeftOutOfApp = (
  { fields }: Page,
  isElementVisible: (element: PageItem) => boolean,
): boolean =>
  fields.some(isLeftOutOfApp) &&
  !fields.some((field) => isQuestionField(field) && isElementVisible(field));

/** Hides the display blocks the app leaves out, so they take no space, box or step. */
export const visibleInApp =
  (isVisibleByConditions: (element: PageItem) => boolean) =>
  (element: PageItem): boolean =>
    !isLeftOutOfApp(element) && isVisibleByConditions(element);
