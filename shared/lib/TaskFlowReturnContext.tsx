import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";

type LeftTask = {
  actionId: number;
  /** Whether the member had come to it from another task's next-task card. */
  continued: boolean;
};

type TaskFlowReturnValue = {
  /** The task whose flow closed because the member navigated away mid-task. */
  leftTask: LeftTask | null;
  leaveTask: (task: LeftTask) => void;
  clearLeftTask: () => void;
  /**
   * The action a completion screen's next-task card is opening. A cover
   * stands in for the flow panel until that action's flow opens in its place.
   */
  continuingActionId: number | null;
  continueInto: (actionId: number) => void;
  clearContinuing: () => void;
  /**
   * Whether a completion screen's last card is taking the member to their
   * tasks page. A cover shows that page until they are on it.
   */
  continuingHome: boolean;
  continueHome: () => void;
  clearHome: () => void;
};

/** Long enough for a slow page and form load; after it the member sees the page with its own start button or error. */
export const CONTINUE_TIMEOUT_MS = 10_000;

const TaskFlowReturnContext = createContext<TaskFlowReturnValue | null>(null);

export function TaskFlowReturnProvider({ children }: { children: ReactNode }) {
  const [leftTask, leaveTask] = useState<LeftTask | null>(null);
  const clearLeftTask = useCallback(() => leaveTask(null), []);
  const [continuingActionId, setContinuingActionId] = useState<number | null>(
    null,
  );
  const clearContinuing = useCallback(() => setContinuingActionId(null), []);
  useEffect(() => {
    if (continuingActionId === null) return;
    const timer = setTimeout(clearContinuing, CONTINUE_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [continuingActionId, clearContinuing]);
  const [continuingHome, setContinuingHome] = useState(false);
  const continueHome = useCallback(() => setContinuingHome(true), []);
  const clearHome = useCallback(() => setContinuingHome(false), []);
  useEffect(() => {
    if (!continuingHome) return;
    const timer = setTimeout(clearHome, CONTINUE_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [continuingHome, clearHome]);
  const value = useMemo(
    () => ({
      leftTask,
      leaveTask,
      clearLeftTask,
      continuingActionId,
      continueInto: setContinuingActionId,
      clearContinuing,
      continuingHome,
      continueHome,
      clearHome,
    }),
    [
      leftTask,
      clearLeftTask,
      continuingActionId,
      clearContinuing,
      continuingHome,
      continueHome,
      clearHome,
    ],
  );
  return (
    <TaskFlowReturnContext.Provider value={value}>
      {children}
    </TaskFlowReturnContext.Provider>
  );
}

export function useTaskFlowReturn(): TaskFlowReturnValue {
  const value = useContext(TaskFlowReturnContext);
  if (!value) {
    throw new Error("useTaskFlowReturn needs a TaskFlowReturnProvider");
  }
  return value;
}

/**
 * Calls `begin` once when the member is back on the task's own page after
 * leaving its flow mid-task, or arrives there from another task's next-task
 * card, as soon as the flow is `ready`; for that card, only once it is
 * `continueReady` too. The returned ref turns true when the
 * flow begins for that card, so the panel opens in place of the cover; the
 * panel resets it once it has opened. `onContinued` runs as the flow begins
 * for that card, and as it reopens if it had.
 */
export function useReopenLeftTask(params: {
  actionId: number;
  onTaskPage: boolean;
  ready: boolean;
  /** Whether the flow would open on the page its preview drew. A task only left mid-flow doesn't wait for it, as this device holds its answers. */
  continueReady?: boolean;
  begin: () => void;
  onContinued?: () => void;
}): RefObject<boolean> {
  const { actionId, onTaskPage, ready, continueReady = true } = params;
  const { leftTask, clearLeftTask, continuingActionId, clearContinuing } =
    useTaskFlowReturn();
  const beginRef = useRef(params.begin);
  beginRef.current = params.begin;
  const onContinuedRef = useRef(params.onContinued);
  onContinuedRef.current = params.onContinued;
  const opensInPlace = useRef(false);
  const left = leftTask?.actionId === actionId ? leftTask : null;
  const continuing = continuingActionId === actionId;
  const reason = useRef({ left, continuing });
  reason.current = { left, continuing };
  const returning =
    onTaskPage && ready && (continuing ? continueReady : left !== null);
  useEffect(() => {
    if (!returning) return;
    const { left, continuing } = reason.current;
    if (left) clearLeftTask();
    if (continuing) {
      opensInPlace.current = true;
      // In the same render as `begin`, so the cover's cleanup runs before the
      // panel's effects claim the immersive nav.
      clearContinuing();
    }
    if (continuing || left?.continued) onContinuedRef.current?.();
    beginRef.current();
  }, [returning, clearLeftTask, clearContinuing]);
  return opensInPlace;
}

/**
 * The action the continue cover stands in for. It outlasts the continuation
 * by `holdMs`, `leaving` meanwhile, so the next task's panel fades in over the
 * cover rather than over the page.
 */
export function useHeldContinuation(holdMs: number): {
  actionId: number | null;
  leaving: boolean;
} {
  const { continuingActionId } = useTaskFlowReturn();
  const { value, leaving } = useHeld({ value: continuingActionId, holdMs });
  return { actionId: value, leaving };
}

/**
 * Whether the tasks-page cover shows, outlasting the move by `holdMs`,
 * `leaving` meanwhile, so the page has drawn beneath it before it goes.
 */
export function useHeldHome(holdMs: number): {
  shown: boolean;
  leaving: boolean;
} {
  const { continuingHome } = useTaskFlowReturn();
  const { value, leaving } = useHeld({
    value: continuingHome ? true : null,
    holdMs,
  });
  return { shown: value !== null, leaving };
}

function useHeld<T>(params: { value: T | null; holdMs: number }): {
  value: T | null;
  leaving: boolean;
} {
  const { value, holdMs } = params;
  const [held, setHeld] = useState(value);
  if (value !== null && value !== held) setHeld(value);
  useEffect(() => {
    if (value !== null) return;
    const timer = setTimeout(() => setHeld(null), holdMs);
    return () => clearTimeout(timer);
  }, [value, holdMs]);
  return { value: value ?? held, leaving: value === null };
}

/**
 * Calls `scrollToTop` as a completion screen's last card carries the member
 * to their tasks page, so it opens at its top as its drawn copy did, wherever
 * the member had left it.
 */
export function useTopOnReturnHome(scrollToTop: () => void) {
  const { continuingHome } = useTaskFlowReturn();
  useEffect(() => {
    if (continuingHome) scrollToTop();
  }, [continuingHome, scrollToTop]);
}

/** Ends the move to the tasks page once the member is `onHome`. */
export function useHomeCover(onHome: boolean) {
  const { clearHome } = useTaskFlowReturn();
  useEffect(() => {
    if (onHome) clearHome();
  }, [onHome, clearHome]);
}

/** Short loads stay a plain cover rather than flashing a spinner. */
const COVER_SPINNER_DELAY_MS = 500;

/**
 * For the cover shown while `continuingActionId` is set, mounted afresh for
 * each one: ends the continuation once the member goes to a page other than
 * the one it started on or the task's own. Returns whether the wait has run
 * long enough to show a spinner.
 */
export function useContinueCover(params: {
  pathname: string;
  onTaskPage: boolean;
}): boolean {
  const { pathname, onTaskPage } = params;
  const { clearContinuing } = useTaskFlowReturn();
  const [startPath] = useState(pathname);
  const left = pathname !== startPath && !onTaskPage;
  useEffect(() => {
    if (left) clearContinuing();
  }, [left, clearContinuing]);

  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), COVER_SPINNER_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);
  return slow;
}
