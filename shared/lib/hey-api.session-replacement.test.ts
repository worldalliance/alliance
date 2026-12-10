import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type Mock,
  onTestFinished,
  spyOn,
} from "bun:test";
import { client } from "../client/client.gen";
import { createClientConfig } from "./hey-api";
import { routes, serveApi } from "./testing/serveApi";

serveApi(routes({}));

describe("a request that replaces the session", () => {
  const STOP = "/auth/impersonate/stop";
  const SWITCH = "/auth/impersonate/switch/7";
  const REFRESH = "/auth/refresh";
  const SAVE = "/tasks/formDraft/1";

  type Sent = {
    path: string;
    answer: (response: Response) => void;
    fail: (error: Error) => void;
    dropped: () => boolean;
  };
  let sent: Sent[] = [];
  let session: () => Response | Promise<Response>;
  let deadlines: AbortController[];
  let timeout: Mock<typeof AbortSignal.timeout>;
  const paths = () => sent.map(({ path }) => path);
  const ok = () => new Response(null);
  const refused = (status: number) => new Response(null, { status });

  const send = (path: string) =>
    client.getConfig().fetch!(
      new Request(`http://api.test${path}`, {
        method: path === SAVE ? "PUT" : "POST",
        credentials: "include",
        body: JSON.stringify({ viewedId: 104 }),
      }),
    );
  // Enough for the SDK import a refresh waits on.
  const settled = () => Bun.sleep(5);

  beforeEach(() => {
    sent = [];
    session = () => Response.json({ userId: 104, isImpersonation: true });
    // A real one left running would end a change in a later test file.
    deadlines = [];
    timeout = spyOn(AbortSignal, "timeout").mockImplementation(() => {
      const deadline = new AbortController();
      deadlines.push(deadline);
      return deadline.signal;
    });
    client.setConfig({
      fetch: createClientConfig({
        fetch: (request: Request) =>
          new Promise<Response>((answer, fail) => {
            const path = new URL(request.url).pathname;
            if (path === "/auth/session") {
              // The API is another origin, so it sees only the cookies asked for.
              void Promise.resolve(
                request.credentials === "include" ? session() : refused(401),
              ).then(answer);
            } else if (request.signal.aborted) {
              return fail(request.signal.reason);
            } else {
              sent.push({
                path,
                answer,
                fail,
                dropped: () => request.signal.aborted,
              });
            }
            request.signal.addEventListener("abort", () =>
              fail(request.signal.reason),
            );
          }),
      }).fetch,
    });
  });

  afterEach(() => timeout.mockRestore());

  it.each([
    ["is refused", () => sent[0].answer(refused(503))],
    ["isn't answered", () => sent[0].fail(new TypeError("Failed to fetch"))],
  ])("goes alone, and lets the rest follow when it %s", async (_, end) => {
    const stop = send(STOP).catch(() => null);
    const save = send(SAVE);
    await settled();
    expect(paths()).toEqual([STOP]);

    end();
    await stop;
    await settled();
    expect(paths()).toEqual([STOP, SAVE]);
    sent[1].answer(ok());
    expect((await save).status).toBe(200);
  });

  const emptyJson = () =>
    new Response(null, { headers: { "Content-Type": "application/json" } });

  it.each([
    [
      "a stop is answered",
      STOP,
      () => Response.json({ restored: true }),
      { status: 200, text: '{"restored":true}' },
    ],
    ["a switch is answered", SWITCH, ok, { status: 200, text: '""' }],
    [
      "a switch is answered with nothing, marked as JSON",
      SWITCH,
      emptyJson,
      { status: 200, text: '""' },
    ],
    [
      "told another tab has replaced it",
      STOP,
      () => refused(409),
      { status: 409, text: "" },
    ],
  ])(
    "holds the rest for good once %s, though not another like it",
    async (_, path, answer, { status, text }) => {
      const change = send(path);
      await settled();
      sent[0].answer(answer());
      const handed = await change;
      expect(handed.status).toBe(status);
      expect(await handed.text()).toBe(text);
      void send(SAVE);
      const again = send(path);
      await settled();
      expect(paths()).toEqual([path, path]);

      sent[1].answer(refused(400));
      await again;
      await settled();
      expect(paths()).toEqual([path, path]);
    },
  );

  it.each([
    ["switched to another member", { userId: 121, isImpersonation: true }],
    ["gone back to the same account", { userId: 104, isImpersonation: false }],
  ])(
    "fails as a 409, holding the rest for good, when another tab has %s meanwhile",
    async (_, holder) => {
      for (const end of [
        () => sent[0].answer(refused(400)),
        () => sent[1].fail(new TypeError("Failed to fetch")),
      ]) {
        const change = send(SWITCH);
        void send(SAVE);
        await settled();
        session = () => Response.json(holder);
        end();
        expect((await change).status).toBe(409);
      }
      await settled();
      expect(paths()).toEqual([SWITCH, SWITCH]);
    },
  );

  it("lets the rest follow, and logs, when it fails and whose session it is can't be told", async () => {
    const logged = spyOn(console, "error").mockImplementation(() => {});
    onTestFinished(() => logged.mockRestore());
    session = () => refused(503);
    const change = send(SWITCH);
    void send(SAVE);
    await settled();
    sent[0].answer(refused(400));
    expect((await change).status).toBe(400);
    await settled();
    expect(paths()).toEqual([SWITCH, SAVE]);
    expect(logged).toHaveBeenCalledTimes(1);
  });

  const lost = () =>
    new ReadableStream({
      start: (stream) => stream.error(new TypeError("Failed to fetch")),
    });

  it.each([
    ["200 never arrives", 200, lost],
    ["409 never arrives", 409, lost],
    ["200 isn't JSON", 200, () => "{"],
    ["200 isn't a stop's", 200, () => "null"],
  ])(
    "is a 409, holding the rest for good, when the body of a %s",
    async (_, status, body) => {
      const stop = send(STOP);
      void send(SAVE);
      await settled();
      sent[0].answer(new Response(body(), { status }));
      const answer = await stop;
      expect(answer.status).toBe(409);
      expect(await answer.text()).toBe("");
      await settled();
      expect(paths()).toEqual([STOP]);
    },
  );

  it("keeps a refusal whole when its deadline passes during the check after it", async () => {
    let answerCheck = (_: Response) => {};
    session = () => new Promise((resolve) => (answerCheck = resolve));
    const change = send(SWITCH);
    await settled();
    // As a browser does with a body still unread when its request is aborted.
    const body = new ReadableStream<Uint8Array>(
      {
        pull: (stream) => {
          if (sent[0].dropped()) {
            stream.error(new DOMException("Aborted", "AbortError"));
            return;
          }
          stream.enqueue(new TextEncoder().encode("No"));
          stream.close();
        },
      },
      { highWaterMark: 0 },
    );
    sent[0].answer(new Response(body, { status: 403 }));
    await settled();
    deadlines[0].abort();
    answerCheck(Response.json({ userId: 104, isImpersonation: true }));
    const refusal = await change;
    expect(refusal.status).toBe(403);
    expect(await refusal.text()).toBe("No");
  });

  it("lets the rest follow when it can't be sent at all", async () => {
    const logged = spyOn(console, "error").mockImplementation(() => {});
    onTestFinished(() => logged.mockRestore());
    const unsupported = new TypeError("AbortSignal.timeout is not a function");
    timeout.mockImplementation(() => {
      throw unsupported;
    });
    const stop = send(STOP).catch((error) => error);
    void send(SAVE);
    expect(await stop).toBe(unsupported);
    await settled();
    expect(paths()).toEqual([SAVE]);
  });

  describe("that goes unanswered", () => {
    it("is dropped in time, and lets the rest follow", async () => {
      const change = send(SWITCH).catch((error) => error);
      void send(SAVE);
      await settled();
      expect(paths()).toEqual([SWITCH]);

      deadlines[0].abort();
      expect((await change).name).toBe("AbortError");
      await settled();
      expect(sent[0].dropped()).toBe(true);
      expect(paths()).toEqual([SWITCH, SAVE]);
    });

    it("is a 409 when another tab has changed the session by then", async () => {
      const change = send(SWITCH);
      void send(SAVE);
      await settled();
      session = () => Response.json({ userId: 121, isImpersonation: true });
      deadlines[0].abort();
      expect((await change).status).toBe(409);
      await settled();
      expect(paths()).toEqual([SWITCH]);
    });

    it("lets the rest follow, and logs, when whose session it is goes unanswered too", async () => {
      const logged = spyOn(console, "error").mockImplementation(() => {});
      onTestFinished(() => logged.mockRestore());
      session = () => new Promise(() => {});
      const change = send(SWITCH).catch((error) => error);
      void send(SAVE);
      await settled();
      deadlines[0].abort();
      await settled();
      expect(paths()).toEqual([SWITCH]);

      deadlines[1].abort();
      expect((await change).name).toBe("AbortError");
      await settled();
      expect(paths()).toEqual([SWITCH, SAVE]);
      expect(logged).toHaveBeenCalledTimes(1);
    });
  });

  it("goes on holding the rest when one of two fails", async () => {
    const stop = send(STOP);
    void send(SAVE);
    void send(SWITCH);
    await settled();
    sent[0].answer(refused(503));
    await stop;
    await settled();
    expect(paths()).toEqual([STOP, SWITCH]);
  });

  it("drops the refreshes already sent, whose cookies would undo it, until it fails", async () => {
    const save = send(SAVE);
    await settled();
    sent[0].answer(refused(401));
    await settled();
    const direct = send(REFRESH);
    const stop = send(STOP);
    await settled();
    expect(paths()).toEqual([SAVE, REFRESH, REFRESH, STOP]);
    expect(sent.map(({ dropped }) => dropped())).toEqual([
      false,
      true,
      true,
      false,
    ]);

    sent[3].answer(refused(503));
    await stop;
    await settled();
    expect(paths().slice(4)).toEqual([REFRESH, REFRESH]);
    sent[4].answer(ok());
    sent[5].answer(ok());
    expect((await direct).status).toBe(200);
    await settled();
    expect(paths().slice(6)).toEqual([SAVE]);
    sent[6].answer(ok());
    expect((await save).status).toBe(200);
  });

  it("doesn't send a refresh again that failed on its own", async () => {
    const refresh = send(REFRESH);
    await settled();
    const failure = new TypeError("Failed to fetch");
    sent[0].fail(failure);
    expect(await refresh.catch((error) => error)).toBe(failure);
    expect(paths()).toEqual([REFRESH]);
  });

  it("sends a refresh again that was dropped with its body half read", async () => {
    const refresh = send(REFRESH);
    await settled();
    let drop = (_: Error) => {};
    sent[0].answer(
      new Response(
        new ReadableStream({
          start: (body) => void (drop = (e) => body.error(e)),
        }),
      ),
    );
    await settled();
    const stop = send(STOP);
    await settled();
    drop(new DOMException("Aborted", "AbortError"));
    sent[1].answer(refused(503));
    await stop;
    await settled();
    expect(paths()).toEqual([REFRESH, STOP, REFRESH]);
    sent[2].answer(ok());
    expect((await refresh).status).toBe(200);
  });

  it("holds the refresh and retry of a request refused meanwhile", async () => {
    const save = send(SAVE);
    const stop = send(STOP);
    await settled();
    sent[0].answer(refused(401));
    await settled();
    expect(paths()).toEqual([SAVE, STOP]);

    sent[1].answer(refused(503));
    await stop;
    await settled();
    expect(paths()).toEqual([SAVE, STOP, REFRESH]);
    sent[2].answer(ok());
    await settled();
    sent[3].answer(ok());
    expect((await save).status).toBe(200);
  });

  it("holds the retry of a request refreshed just before", async () => {
    void send(SAVE);
    await settled();
    sent[0].answer(refused(401));
    await settled();
    sent[1].answer(ok());
    void send(STOP);
    await settled();
    expect(paths()).toEqual([SAVE, REFRESH, STOP]);
  });
});
