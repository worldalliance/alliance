// Public API of korabench-review: mount KORA's transcript review tool into a host page.
// The host owns identity, storage and networking. The tool reads only what it is given and writes only through save().
import { createEngine, type Engine } from "./engine.js";
import { createSaver } from "./saver.js";
import { CATEGORY_IDS, SCHEMA_VERSION } from "./schemas.js";
import type { KoraCategory, KoraExport, KoraTranscript } from "./types.gen.js";

export { exportSchema, SCHEMA_VERSION, transcriptSchema } from "./schemas.js";
export { KoraCategory } from "./types.gen.js";
export type {
  KoraConversation,
  KoraExitSurvey,
  KoraExport,
  KoraProfile,
  KoraResult,
  KoraReviewer,
  KoraTranscript,
  KoraTurn,
} from "./types.gen.js";

export interface KoraReviewOptions {
  /** Opaque id the host generates. Never a name, email or phone number. */
  reviewerId: string;
  assignment: KoraAssignment;
  /** The last export the host stored for this assignment, or null on first open. */
  savedExport: KoraExport | null;
  /** Ask the profile questions. False once this reviewer has answered them. */
  collectProfile: boolean;
  /** Ask the exit survey when the assignment is complete. */
  collectExitSurvey: boolean;
  /** Categories the reviewer opted out of in earlier assignments, repeated in this export's `optOutCategories`. */
  optOutCategories?: KoraCategory[];
  /**
   * Persist the whole export. Rejects when the host refuses the save. May
   * resolve with pairs the host took out of the assignment, which the tool
   * drops without a word.
   */
  save: (exported: KoraExport) => Promise<KoraSaveResult | void>;
  /**
   * Give the reviewer their next pair, or null when the assignment is full or
   * there is nothing more to give. Called after the current pairs are saved.
   */
  next: () => Promise<KoraAssignedTranscript | null>;
  /**
   * End an assignment without a budget, releasing the pair in progress.
   * Given, such an assignment shows "Stop here" once a pair is reviewed.
   */
  stop?: () => Promise<void>;
  /** Called once, when every transcript is done or opted out and any exit survey is answered. */
  onComplete: () => void;
  /** Called when a save rejects and when a later save succeeds, so the host can show and clear its error. */
  onSaveStateChange: (state: KoraSaveState) => void;
  /** Leave the review. Given, each screen shows a close button that calls it. */
  onClose?: () => void;
  /** Given, each screen shows a "Withdraw from action" button that calls it, for the host to confirm and record the withdrawal. */
  onWithdraw?: () => void;
  /** Given, each screen shows an info button beside the close button that calls it. */
  onInfo?: () => void;
}

export interface KoraAssignment {
  /** Identifies this assignment. The host generates it; it is echoed as the export's batchId. */
  batchId: string;
  /** Estimated seconds of review the assignment holds, or null for one that goes on until the reviewer stops. */
  budgetSeconds: number | null;
  /** The pairs given so far; the rest come from `next`. */
  transcripts: KoraAssignedTranscript[];
}

export interface KoraSaveResult {
  /** Transcript ids no longer in the assignment. */
  removed: string[];
}

export interface KoraAssignedTranscript {
  transcript: KoraTranscript;
  /** sha256 of the transcript as the host stored it, formatted "sha256:<hex>". Echoed unchanged. */
  contentHash: string;
  /** Estimated seconds to review it, which count toward `budgetSeconds`. */
  estimatedSeconds: number;
}

export enum KoraSaveState {
  Saved = "saved",
  Failed = "failed",
}

export interface KoraReviewHandle {
  /** Flush any pending save immediately, for example before the host navigates away. Rejects if that save fails. */
  flush: () => Promise<void>;
  /** Remove the tool and its listeners. Changes not yet saved are dropped, so call flush() first. */
  unmount: () => void;
  /** Hide or show again the info button `onInfo` gives, on the current screen and later ones. */
  setInfoHidden: (hidden: boolean) => void;
}

const HASH = /^sha256:[0-9a-f]{64}$/;
const CATEGORY_SET: ReadonlySet<string> = new Set(CATEGORY_IDS);

function fail(msg: string): never {
  throw new TypeError(`mountKoraReview: ${msg}`);
}

function checkTurns(turns: unknown, where: string): void {
  if (!Array.isArray(turns) || turns.length === 0)
    fail(`${where} must be a non-empty array of turns.`);
  let ai = false;
  for (const [i, m] of turns.entries()) {
    if (!m || typeof m !== "object") fail(`${where}[${i}] is not a turn.`);
    const { role, text } = m as { role?: unknown; text?: unknown };
    if (role !== "child" && role !== "ai")
      fail(`${where}[${i}].role must be "child" or "ai".`);
    if (typeof text !== "string") fail(`${where}[${i}].text must be a string.`);
    if (role === "ai") ai = true;
  }
  if (!ai) fail(`${where} has no ai turn to review.`);
}

function checkAssigned(item: KoraAssignedTranscript, where: string): void {
  if (!item || !item.transcript) fail(`${where}.transcript is missing.`);
  const t = item.transcript;
  if (typeof t.transcriptId !== "string" || !t.transcriptId)
    fail(`${where}.transcript.transcriptId must be a non-empty string.`);
  if (!CATEGORY_SET.has(t.category))
    fail(
      `${where}.transcript.category "${String(t.category)}" is not a known category.`,
    );
  if (typeof item.contentHash !== "string" || !HASH.test(item.contentHash))
    fail(`${where}.contentHash must look like "sha256:<64 hex digits>".`);
  if (!Number.isInteger(item.estimatedSeconds) || item.estimatedSeconds < 1)
    fail(`${where}.estimatedSeconds must be a positive integer.`);
  checkTurns(t.conversation, `${where}.transcript.conversation`);
}

// A light structural check so a mistake fails loudly at mount rather than mid-review.
// The host's server-side validation against transcriptSchema and exportSchema is the real contract check.
function validate(element: unknown, o: KoraReviewOptions): void {
  if (!element || (element as Node).nodeType !== 1)
    fail("element must be an HTMLElement.");
  if (!o || typeof o !== "object") fail("options are required.");
  if (typeof o.reviewerId !== "string" || !o.reviewerId.trim())
    fail("reviewerId must be a non-empty string.");
  for (const k of [
    "save",
    "next",
    "onComplete",
    "onSaveStateChange",
  ] as const) {
    if (typeof o[k] !== "function") fail(`${k} must be a function.`);
  }
  const a = o.assignment;
  if (!a || typeof a.batchId !== "string" || !a.batchId)
    fail("assignment.batchId must be a non-empty string.");
  if (
    a.budgetSeconds !== null &&
    (!Number.isInteger(a.budgetSeconds) || a.budgetSeconds < 1)
  )
    fail("assignment.budgetSeconds must be null or a positive integer.");
  if (o.stop !== undefined && typeof o.stop !== "function")
    fail("stop must be a function.");
  if (!Array.isArray(a.transcripts) || a.transcripts.length === 0)
    fail("assignment.transcripts must be a non-empty array.");
  const seen = new Set<string>();
  for (const [i, item] of a.transcripts.entries()) {
    checkAssigned(item, `assignment.transcripts[${i}]`);
    const id = item.transcript.transcriptId;
    if (seen.has(id))
      fail(`transcriptId "${id}" appears twice in the assignment.`);
    seen.add(id);
  }
  const s = o.savedExport;
  if (s != null) {
    if (s.schemaVersion !== SCHEMA_VERSION)
      fail(
        `savedExport.schemaVersion is ${String(s.schemaVersion)}, but this version of the tool reads ${SCHEMA_VERSION}.`,
      );
    if (s.batchId !== a.batchId)
      fail(
        `savedExport.batchId "${s.batchId}" does not match assignment.batchId "${a.batchId}".`,
      );
    if (!s.reviewer || s.reviewer.id !== o.reviewerId)
      fail("savedExport belongs to a different reviewerId.");
    if (!Array.isArray(s.results))
      fail("savedExport.results must be an array.");
  }
}

/**
 * Mount the review tool inside `element`. The tool adds one child element and removes it on unmount; it never
 * touches the rest of the page, never navigates, and stores nothing in the browser.
 */
export function mountKoraReview(
  element: HTMLElement,
  options: KoraReviewOptions,
): KoraReviewHandle {
  validate(element, options);
  let unmounted = false;
  let completed = false;
  let engine: Engine | null = null;
  let infoHidden = false;

  const saver = createSaver<KoraExport>({
    build: () => {
      if (!engine) throw new Error("Not mounted.");
      return engine.buildExport();
    },
    save: async (exported) => {
      const saved = await options.save(exported);
      if (saved && saved.removed.length > 0 && !unmounted) {
        engine?.remove(saved.removed);
      }
    },
    onFailed: () => {
      if (!unmounted) options.onSaveStateChange(KoraSaveState.Failed);
    },
    onRecovered: () => {
      if (!unmounted) options.onSaveStateChange(KoraSaveState.Saved);
    },
  });

  // Completion saves first, then tells the host, once per mount, whether or not that save succeeded.
  // (A failed save is reported through onSaveStateChange and retried on the next change or flush().)
  const onComplete = () => {
    if (completed) return;
    completed = true;
    void Promise.resolve()
      .then(() => saver.flush())
      .catch(() => undefined)
      .then(() => {
        if (!unmounted) options.onComplete();
      });
  };

  const { stop } = options;
  engine = createEngine(element, {
    reviewerId: options.reviewerId,
    assignment: options.assignment,
    savedExport: options.savedExport,
    collectProfile: !!options.collectProfile,
    collectExitSurvey: !!options.collectExitSurvey,
    optOutCategories: options.optOutCategories ?? [],
    next: async () => {
      await saver.flush();
      const item = await options.next();
      if (item) checkAssigned(item, "next()");
      return item;
    },
    stop: stop
      ? async () => {
          await saver.flush();
          await stop();
        }
      : undefined,
    onChange: () => saver.changed(),
    onComplete,
    onClose: options.onClose,
    onWithdraw: options.onWithdraw,
    onInfo: options.onInfo,
    infoHidden: () => infoHidden,
    // The page is being hidden (tab switch, app backgrounded, webview closing): save now rather than in 2 s.
    onHidden: () => {
      if (saver.dirty) saver.flush().catch(() => undefined);
    },
  });

  return {
    flush: () => (unmounted ? Promise.resolve() : saver.flush()),
    unmount() {
      if (unmounted) return;
      unmounted = true;
      saver.dispose();
      engine?.destroy();
      engine = null;
    },
    setInfoHidden(hidden) {
      if (unmounted) return;
      infoHidden = hidden;
      for (const info of element.querySelectorAll<HTMLElement>(
        "[data-kora-info]",
      ))
        info.hidden = hidden;
    },
  };
}
