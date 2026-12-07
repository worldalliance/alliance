import { R } from "@alliance/common/result";

const STAND_IN_ORIGIN = "https://same-site.invalid";

/**
 * The target as a path on this site, or the fallback. Resolved rather than
 * prefix-matched, since `//host`, `/\host` and a tab after the slash reach
 * another site despite starting with "/", and a path that resolves to `//host`,
 * as `/.//host` does, would reach one as an href. A stand-in origin keeps a
 * server render agreeing with the browser's.
 */
export function sameSitePath(target: string | null, fallback: string): string {
  if (!target?.startsWith("/")) return fallback;
  const url = R.fromThrowable(() => new URL(target, STAND_IN_ORIGIN));
  return url.ok &&
    url.value.origin === STAND_IN_ORIGIN &&
    !url.value.pathname.startsWith("//")
    ? url.value.pathname + url.value.search + url.value.hash
    : fallback;
}
