import { formatEnvProblems } from "@alliance/common/env";
import { webRuntimeConfigFor } from "@alliance/common/web-runtime-config";
import { setWebRuntimeConfig } from "@alliance/sharedweb/lib/runtimeConfig";
import { milliseconds } from "date-fns";
import { PassThrough } from "node:stream";

import { createReadableStreamFromReadable } from "@react-router/node";
import { isbot } from "isbot";
import type { RenderToPipeableStreamOptions } from "react-dom/server";
import { renderToPipeableStream } from "react-dom/server";
import type { EntryContext } from "react-router";
import { ServerRouter } from "react-router";

// Runs before the route modules evaluate, since React Router's server build
// imports this entry first and root.tsx reads the API URL at module scope.
// Kept out of sharedweb so client bundles never import the committed config.
const config = webRuntimeConfigFor(
  // eslint-disable-next-line config-module/env-reads -- the server reads this at runtime; no client bundle imports this file
  process.env.DEPLOYMENT || process.env.NODE_ENV,
);
if (!config.ok) {
  throw new Error(
    formatEnvProblems({
      heading: "Invalid web runtime config",
      problems: config.error,
    }),
  );
}
setWebRuntimeConfig(config.value);

export const streamTimeout = milliseconds({ seconds: 5 });

export default function handleRequest(
  request: Request,
  responseStatusCode: number,
  responseHeaders: Headers,
  routerContext: EntryContext,
) {
  return new Promise((resolve, reject) => {
    let shellRendered = false;
    const userAgent = request.headers.get("user-agent");

    // Ensure requests from bots and SPA Mode renders wait for all content to load before responding
    // https://react.dev/reference/react-dom/server/renderToPipeableStream#waiting-for-all-content-to-load-for-crawlers-and-static-generation
    const readyOption: keyof RenderToPipeableStreamOptions =
      (userAgent && isbot(userAgent)) || routerContext.isSpaMode
        ? "onAllReady"
        : "onShellReady";

    const { pipe, abort } = renderToPipeableStream(
      <ServerRouter context={routerContext} url={request.url} />,
      {
        [readyOption]() {
          shellRendered = true;
          const body = new PassThrough();
          const stream = createReadableStreamFromReadable(body);

          responseHeaders.set("Content-Type", "text/html");

          resolve(
            new Response(stream, {
              headers: responseHeaders,
              status: responseStatusCode,
            }),
          );

          pipe(body);
        },
        onShellError(error: unknown) {
          reject(error);
        },
        onError(error: unknown) {
          responseStatusCode = 500;
          // Log streaming rendering errors from inside the shell.  Don't log
          // errors encountered during initial shell rendering since they'll
          // reject and get logged in handleDocumentRequest.
          if (shellRendered) {
            console.error(error);
          }
        },
      },
    );

    // Abort the rendering stream after the `streamTimeout` so it has time to
    // flush down the rejected boundaries
    setTimeout(abort, streamTimeout + milliseconds({ seconds: 1 }));
  });
}
