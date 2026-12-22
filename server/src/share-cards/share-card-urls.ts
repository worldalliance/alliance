import { apiBaseUrl } from "src/images/images.service";
import { siteBaseUrl } from "src/search/approutes";

/** The page a shared card's link opens, which unfurls to the card. */
export const shareCardPageUrl = (token: string) =>
  `${siteBaseUrl()}/share/${token}`;

/** The card's image, which link previews and the page show. */
export const shareCardImageUrl = (token: string) =>
  `${apiBaseUrl()}/shareCards/${token}/image.png`;
