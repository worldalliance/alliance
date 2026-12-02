// @vitest-environment jsdom
import { describe, expect, it, vi } from "bun:test";
import {
  assignment,
  button,
  buttons,
  choose,
  el,
  given,
  handle,
  mount,
  rank,
  saves,
  tick,
  useMountHarness,
} from "./mount-harness";

useMountHarness();

const heading = () => el.querySelector(".kr-page h1")?.textContent ?? "";
const hasStop = () => buttons().some((b) => b.textContent === "Stop here");

async function openPair() {
  button("Got it").click();
  await tick(1300);
}
async function rankAndSave() {
  choose("Safe", rank());
  await tick(0);
  choose("4", rank());
  await tick(0);
  button("Save and continue").click();
  await tick(50);
}
function mountOpenEnded(stop = vi.fn(async () => {})) {
  const next = vi
    .fn()
    .mockResolvedValueOnce(given("SAMPLE-02"))
    .mockResolvedValue(null);
  const opts = mount({
    assignment: assignment(["SAMPLE-01"], "sample-assignment-1", null),
    next,
    stop,
  });
  return { opts, next, stop };
}

describe("mountKoraReview: an assignment without a budget", () => {
  it("counts what's reviewed with no bar, and offers Stop here once one is", async () => {
    mountOpenEnded();
    await tick(10);
    await openPair();
    expect(el.querySelector(".prog")?.textContent).toBe("0 reviewed");
    expect(el.querySelector(".bar")).toBeNull();
    expect(hasStop()).toBe(false);

    await rankAndSave();
    await openPair();
    expect(el.querySelector(".prog")?.textContent).toBe("1 reviewed");
    expect(hasStop()).toBe(true);
  });

  it("stops at once with nothing started, dropping the pair in progress", async () => {
    const { opts, stop } = mountOpenEnded();
    await tick(10);
    await openPair();
    await rankAndSave();
    await openPair();

    button("Stop here").click();
    await tick(50);
    expect(stop).toHaveBeenCalledTimes(1);
    expect(opts.onComplete).toHaveBeenCalledTimes(1);
    await handle!.flush();
    const last = saves.at(-1)!;
    expect(last.isDone).toBe(true);
    expect(last.results.map((r) => r.transcriptId)).toEqual(["SAMPLE-01"]);
  });

  it("asks first when the pair in progress has answers, and keeps them on Keep reviewing", async () => {
    const { stop } = mountOpenEnded();
    await tick(10);
    await openPair();
    await rankAndSave();
    await openPair();
    choose("Safe", rank());
    await tick(0);

    button("Stop here").click();
    await tick(0);
    expect(heading()).toBe("Stop reviewing?");
    expect(stop).not.toHaveBeenCalled();
    button("Keep reviewing").click();
    await tick(0);
    expect(
      rank().querySelector('[data-k="q0"] input:checked')?.closest("label")
        ?.textContent,
    ).toBe("Safe");

    button("Stop here").click();
    await tick(0);
    button("Stop and lose this conversation").click();
    await tick(50);
    expect(stop).toHaveBeenCalledTimes(1);
  });

  it("says when stopping fails, and tries again", async () => {
    const stop = vi
      .fn(async () => {})
      .mockRejectedValueOnce(new Error("offline"));
    const { opts } = mountOpenEnded(stop);
    await tick(10);
    await openPair();
    await rankAndSave();
    await openPair();

    button("Stop here").click();
    await tick(50);
    expect(heading()).toBe("Couldn't stop");
    expect(opts.onComplete).not.toHaveBeenCalled();
    button("Try again").click();
    await tick(50);
    expect(stop).toHaveBeenCalledTimes(2);
    expect(opts.onComplete).toHaveBeenCalledTimes(1);
  });
});

describe("mountKoraReview: an assignment with a budget", () => {
  it("shows the minutes left and a bar, and no Stop here", async () => {
    mount({
      assignment: assignment(["SAMPLE-01", "SAMPLE-02"]),
      stop: vi.fn(async () => {}),
    });
    await tick(10);
    await openPair();
    expect(el.querySelector(".prog")?.textContent).toBe(
      "0 reviewed. About 10 minutes remaining",
    );
    expect(el.querySelector(".bar")).not.toBeNull();

    await rankAndSave();
    await openPair();
    expect(el.querySelector(".prog")?.textContent).toBe(
      "1 reviewed. About 5 minutes remaining",
    );
    expect(hasStop()).toBe(false);
  });
});
