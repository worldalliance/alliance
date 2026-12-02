import addFormats from "ajv-formats";
import Ajv2020 from "ajv/dist/2020.js";
import { afterEach, beforeEach, expect, vi } from "bun:test";
import { createHash } from "node:crypto";
import samplePairs from "../samples/transcripts.json";
import { CONTENT_WARNING } from "../src/categories.js";
import {
  exportSchema,
  mountKoraReview,
  type KoraAssignment,
  type KoraExport,
  type KoraReviewHandle,
  type KoraReviewOptions,
  type KoraTranscript,
} from "../src/index.js";
import { advanceTimersByTimeAsync } from "./timers";

const ajv = new Ajv2020({ strict: true, allErrors: true });
addFormats(ajv);
const validExport = ajv.compile(exportSchema);
export const expectValid = (e: KoraExport) =>
  expect(validExport(e), JSON.stringify(validExport.errors)).toBe(true);

export const pairs = samplePairs as KoraTranscript[];
export const hash = (t: KoraTranscript) =>
  "sha256:" + createHash("sha256").update(JSON.stringify(t)).digest("hex");
/** Each sample pair is estimated at five minutes. */
export const ESTIMATED_SECONDS = 300;
export const given = (id: string) => {
  const transcript = pairs.find((p) => p.transcriptId === id)!;
  return {
    transcript,
    contentHash: hash(transcript),
    estimatedSeconds: ESTIMATED_SECONDS,
  };
};
/** By default the budget holds exactly the pairs given. */
export const assignment = (
  ids: string[],
  batchId = "sample-assignment-1",
  budgetSeconds: number | null = ids.length * ESTIMATED_SECONDS,
): KoraAssignment => ({
  batchId,
  budgetSeconds,
  transcripts: ids.map(given),
});
export const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));

export let el: HTMLElement;
export let handle: KoraReviewHandle | null = null;
export let saves: KoraExport[];
export function mount(over: Partial<KoraReviewOptions> = {}) {
  const opts: KoraReviewOptions = {
    reviewerId: "rv_8f3a2c71",
    assignment: assignment(["SAMPLE-01", "SAMPLE-02", "SAMPLE-03"]),
    savedExport: null,
    collectProfile: false,
    collectExitSurvey: false,
    save: vi.fn(async (e: KoraExport) => {
      saves.push(clone(e));
    }),
    next: vi.fn(async () => null),
    onComplete: vi.fn(),
    onSaveStateChange: vi.fn(),
    ...over,
  };
  handle = mountKoraReview(el, opts);
  return opts;
}
export const buttons = (root: ParentNode = el) => [
  ...root.querySelectorAll("button"),
];
export const button = (text: string | RegExp, root: ParentNode = el) => {
  const b = buttons(root).find((x) =>
    typeof text === "string"
      ? x.textContent?.trim() === text
      : text.test(x.textContent ?? ""),
  );
  if (!b)
    throw new Error(
      `No button "${String(text)}". Have: ${buttons(root)
        .map((x) => x.textContent?.trim())
        .join(" | ")}`,
    );
  return b;
};
/** Picks the radio button labelled `text`. */
export function choose(text: string, root: ParentNode) {
  const input = [
    ...root.querySelectorAll<HTMLInputElement>('input[type="radio"]'),
  ].find((i) => i.closest("label")?.textContent?.trim() === text);
  if (!input) throw new Error(`No radio button "${text}".`);
  input.checked = true;
  input.dispatchEvent(new Event("change"));
}
export const rank = () => el.querySelector(".rank") as HTMLElement;

let passWarnings = true;
/** Leaves content warnings up for the test to answer, instead of `tick` pressing Continue on them. */
export const keepWarnings = () => {
  passWarnings = false;
};
export async function tick(ms = 0) {
  await advanceTimersByTimeAsync(ms);
  if (!passWarnings || !el.textContent?.includes(CONTENT_WARNING.skipAllLabel))
    return;
  button(CONTENT_WARNING.continueLabel).click();
  await advanceTimersByTimeAsync(0);
}

export function unmount() {
  handle?.unmount();
  handle = null;
}

export function useMountHarness() {
  const realFetch = globalThis.fetch;
  beforeEach(() => {
    vi.useFakeTimers();
    passWarnings = true;
    saves = [];
    document.body.innerHTML = "";
    el = document.createElement("div");
    document.body.append(el);
    globalThis.fetch = vi.fn(() => {
      throw new Error("The tool must not make network requests.");
    }) as unknown as typeof fetch;
  });
  afterEach(() => {
    unmount();
    globalThis.fetch = realFetch;
    vi.useRealTimers();
  });
}
