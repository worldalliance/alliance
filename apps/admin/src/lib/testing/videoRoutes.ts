import type { RouteTable } from "@alliance/shared/lib/testing/serveApi";

/** What a video block reads besides its own video: an empty library. */
export const videoRoutes: RouteTable = {
  "GET /videos": () => Response.json({ videos: [] }),
};
