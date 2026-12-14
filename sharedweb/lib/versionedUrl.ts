/**
 * `url` as no cache has answered it for another `version`: a replaced video's
 * files can keep their names.
 */
export function versionedUrl(url: string, version: string): string {
  const versioned = new URL(url, window.location.href);
  versioned.searchParams.set("version", version);
  return versioned.href;
}

/** hls.js's `xhrSetup`, for the playlists and segments it asks for. */
export const versionedXhrSetup =
  (version: string) => (xhr: XMLHttpRequest, url: string) =>
    xhr.open("GET", versionedUrl(url, version), true);
