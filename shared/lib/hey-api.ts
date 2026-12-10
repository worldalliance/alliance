import { GENERIC_FAILURE, refusalMessage } from "@alliance/common/errorMessage";
import { R, type Result } from "@alliance/common/result";
import type { Client } from "@hey-api/client-fetch";
import { z } from "zod";
import { CreateClientConfig } from "../client/client.gen";
import type {
  SessionHolderDto,
  StopImpersonatingResponseDto,
  ViewedMemberDto,
} from "../client/types.gen";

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

const viewedMemberSchema = z.object({
  viewedId: z.number(),
}) satisfies z.ZodType<ViewedMemberDto>;
export const sessionHolderSchema = z.object({
  userId: z.number(),
  isImpersonation: z.boolean(),
}) satisfies z.ZodType<SessionHolderDto>;

const stoppedSchema = z.object({
  restored: z.boolean(),
}) satisfies z.ZodType<StopImpersonatingResponseDto>;

const SESSION_ANSWER_TIMEOUT_MS = 10_000;

const replacesSession = (url: string): boolean =>
  /\/auth\/impersonate\/(stop|switch)\b/.test(url);

/** What a stop or a switch says once it has replaced the session. Throws on
 * anything else. */
const parseReplaced = (url: string, body: string) =>
  url.endsWith("/stop")
    ? stoppedSchema.parse(JSON.parse(body))
    : z.literal("").parse(body);

export const createClientConfig: CreateClientConfig = (config) => {
  // eslint-disable-next-line no-restricted-globals -- the generated client's transport
  const originalFetch = (config?.fetch ?? fetch).bind(globalThis);
  let refreshes = new AbortController();
  const holds = new Set<Promise<void>>();

  // Every other request waits for these answers, so neither may take forever.
  const fetchInTime = async (request: Request): Promise<Response> =>
    originalFetch(
      new Request(request, {
        signal: AbortSignal.timeout(SESSION_ANSWER_TIMEOUT_MS),
      }),
    );

  const isOvertaken = async (change: Request): Promise<boolean> => {
    const { viewedId } = viewedMemberSchema.parse(await change.json());
    const res = await fetchInTime(
      new Request(change.url.replace(/\/impersonate\/.*$/, "/session"), {
        credentials: change.credentials,
      }),
    );
    if (!res.ok) throw statusError("GET auth/session failed", res);
    const holder = sessionHolderSchema.parse(await res.json());
    return !holder.isImpersonation || holder.userId !== viewedId;
  };

  // Puts another account's session in the cookies, so every other request waits:
  // the page was loaded for the old account, and what it still saves would land
  // on the new one. They are held for good only where the caller leaves the page:
  // after an OK answer, or a 409, which says the session has changed. The browser
  // sets the cookies once an answer's headers arrive, so an OK answer that isn't
  // the route's own is a 409. Another tab can also change the session once the
  // server has read this request, so any other failure, a late answer included,
  // becomes a 409 if one has. When that can't be told either, the requests go:
  // holding them for good would lose what the page saves.
  const replaceSession = async (request: Request): Promise<Response> => {
    let release = () => {};
    const hold = new Promise<void>((resolve) => (release = resolve));
    holds.add(hold);
    // A refresh answered later would put the old session back.
    refreshes.abort();
    refreshes = new AbortController();
    const change = request.clone();
    const answer = await R.fromPromise(fetchInTime(request));
    // The deadline would end a body left unread while the check below runs.
    const body = answer.ok ? await R.fromPromise(answer.value.text()) : answer;
    if (answer.ok && answer.value.ok) {
      const replaced = R.flatMap(body, (text) =>
        R.fromThrowable(() => parseReplaced(request.url, text)),
      );
      if (replaced.ok) {
        // Safari has no static Response.json before 17.
        return new Response(JSON.stringify(replaced.value), {
          headers: { "Content-Type": "application/json" },
        });
      }
    }
    const overtaken =
      answer.ok && (answer.value.ok || answer.value.status === 409)
        ? R.success(true)
        : await R.fromPromise(isOvertaken(change));
    if (!overtaken.ok) {
      console.error("couldn't tell if the session changed", overtaken.error);
    } else if (overtaken.value) {
      // Without the server's body, which can fail to arrive and take the status
      // the caller goes by with it.
      return new Response(null, { status: 409 });
    }
    holds.delete(hold);
    release();
    return new Response(R.unwrapOr(body, ""), R.unwrap(answer));
  };

  const send = async (request: Request): Promise<Response> => {
    if (replacesSession(request.url)) return replaceSession(request);
    while (holds.size > 0) await Promise.all(holds);
    if (!request.url.includes("auth/refresh")) return originalFetch(request);
    const { signal } = refreshes;
    try {
      const res = await originalFetch(new Request(request, { signal }));
      // A drop can also land between the headers and the end of the body, where
      // the caller would be the one to read it.
      await res.clone().text();
      return res;
    } catch (error) {
      if (!signal.aborted) throw error;
      return send(request);
    }
  };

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

    const res = await send(req);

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
    const retryRes = await send(retryReq);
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
