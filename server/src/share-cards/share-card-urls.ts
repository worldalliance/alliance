import { devPorts, PortCaller } from "@alliance/common/dev-ports";
import { isDeployed } from "@alliance/common/node-env";
import { env } from "src/config/env";
import { siteBaseUrl } from "src/search/approutes";

/** The page a shared card's link opens, which unfurls to the card. */
export const shareCardPageUrl = (token: string) =>
  `${siteBaseUrl()}/share/${token}`;

/** The card's image, which link previews and the page show. */
export function shareCardImageUrl(token: string): string {
  const api = isDeployed(env("NODE_ENV"))
    ? `${env("APP_URL")}/api`
    : `http://localhost:${devPorts(PortCaller.Server).server}`;
  return `${api}/shareCards/${token}/image.png`;
}
