import { GENERIC_FAILURE, refusalMessage } from "@alliance/common/errorMessage";
import { R, type Result } from "@alliance/common/result";
import type { Client } from "@hey-api/client-fetch";
import { z } from "zod";
import { CreateClientConfig } from "../client/client.gen";

const isReactNative = (): boolean =>
  typeof navigator !== "undefined" && navigator.product === "ReactNative";

export const AuthEvents = {
  onUnauthorized: () => {
    if (isReactNative()) {
      return;
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("auth:unauthorized"));
    }
  },
};

let refreshing: Promise<Result<boolean, Error>> | null = null;

/** R.success(false), after announcing `auth:unauthorized`, when the session is
 * refused; R.failure when the refresh couldn't settle whether it is valid. */
export const refreshSession = (): Promise<Result<boolean, Error>> => {
  refreshing ??= R.fromPromise(
    import("../client/sdk.gen")
      .then(({ authRefreshTokens }) => authRefreshTokens())
      .then(({ response }) => {
        if (response.ok) return true;
        if (response.status === 401) {
          AuthEvents.onUnauthorized();
          return false;
        }
        throw new Error(GENERIC_FAILURE, { cause: response.status });
      }),
  ).finally(() => {
    refreshing = null;
  });
  return refreshing;
};

export const createClientConfig: CreateClientConfig = (config) => {
  // eslint-disable-next-line no-restricted-globals -- the generated client's transport
  const originalFetch = (config?.fetch ?? fetch).bind(globalThis);

  const wrappedFetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = new Request(input, init);
    // WebKit sends a clone of a multipart request with its files emptied, and
    // cannot read the body back to copy it, so a multipart request is not
    // retried. The refresh still lets the caller's next attempt through.
    const retryReq = req.headers
      .get("Content-Type")
      ?.startsWith("multipart/form-data")
      ? null
      : req.clone();

    const res = await originalFetch(req);

    if (
      res.status !== 401 ||
      req.url.includes("auth/refresh") ||
      // It only asks whose session this is: a refresh would renew that session
      // or announce that it has ended.
      req.url.includes("auth/session") ||
      window?.location?.pathname?.includes("/login") ||
      window?.location?.pathname?.includes("/signup")
    ) {
      return res;
    }

    if (!R.unwrap(await refreshSession()) || retryReq === null) return res;
    const retryRes = await originalFetch(retryReq);
    if (retryRes.status !== 401) {
      return retryRes;
    } else {
      console.error(retryRes);
    }
    AuthEvents.onUnauthorized();

    return res;
  };
  const baseUrl = config?.baseUrl;

  return {
    baseUrl,
    // The app authenticates by header and keeps its tokens in secure storage. A
    // cookie it still carries would sign it in besides, as a session it can
    // neither see nor end.
    credentials: isReactNative() ? "omit" : "include",
    fetch: wrappedFetch,
    throwOnError: false,
  };
};

// Attach the HTTP status because the error body may omit it.
export const registerErrorStatus = (client: Client): void => {
  client.interceptors.error.use((error, response) => ({
    ...(typeof error === "object" && error !== null && !Array.isArray(error)
      ? error
      : { body: error }),
    statusCode: response.status,
  }));
};

const thrownStatusSchema = z.object({
  statusCode: z.number().int().min(400).max(599),
});

/** The status registerErrorStatus put on a thrown error response, or
 * undefined for an error that never reached the server. */
export const thrownStatus = (error: unknown): number | undefined =>
  thrownStatusSchema.safeParse(error).data?.statusCode;

/** An Error for a failed SDK call, carrying the response's status so
 * retryUnlessRefused skips a refusal. */
export const statusError = (message: string, response: Response): Error =>
  Object.assign(new Error(message), { statusCode: response.status });

/** Rejection handler for a delete: a 404 means another client already
 * deleted it, so the caller carries on as if its own delete worked. */
export const rethrowUnlessNotFound = (error: unknown): void => {
  if (thrownStatus(error) !== 404) throw error;
};

export const thrownRefusalMessage = (params: {
  error: unknown;
  fallback: string;
  sessionExpired: string;
}): string => {
  const status = thrownStatus(params.error);
  if (status === undefined) return params.fallback;
  return refusalMessage({ ...params, status });
};

/** The server's copy for a refusal it named with one of `codes`, at any
 * status, including the 503 of a failed delivery. */
export const namedRefusalMessage = (
  error: unknown,
  codes: z.ZodType<string>,
): string =>
  z.object({ error: codes, message: z.string() }).safeParse(error).data
    ?.message ??
  thrownRefusalMessage({
    error,
    fallback: GENERIC_FAILURE,
    sessionExpired: GENERIC_FAILURE,
  });
