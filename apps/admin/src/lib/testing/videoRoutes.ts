import type { RouteTable } from "@alliance/shared/lib/testing/serveApi";

/** What a video block or page reads besides its own video: an empty library. */
export const videoRoutes: RouteTable = {
  "GET /videos": () => Response.json({ videos: [] }),
  "GET /video-conversions": () =>
    Response.json({ available: true, conversions: [] }),
};
