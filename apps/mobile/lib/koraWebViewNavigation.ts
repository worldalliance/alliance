import { KORA_REVIEW_PATH } from "@alliance/common/kora";

/**
 * Whether the Kora review's WebView loads `url` itself: the sign-in handoff,
 * the review page it opened on, and the project's review, which an action's
 * finished review links to for reviewing more. Any other page opens in the
 * phone's browser, so a link can't replace the review.
 */
export function koraWebViewKeeps({
  url,
  redeemUrl,
  path,
}: {
  url: string;
  redeemUrl: string;
  path: string;
}): boolean {
  if (url === "about:blank") return true;
  if (url.startsWith(`${redeemUrl}?`)) return true;
  if (!URL.canParse(url)) return false;
  const { protocol, pathname } = new URL(url);
  return (
    (protocol === "https:" || protocol === "http:") &&
    (pathname === path || pathname === KORA_REVIEW_PATH)
  );
}
