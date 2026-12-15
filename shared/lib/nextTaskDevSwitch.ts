import { useEffect, useState } from "react";
import { type HintStorage } from "./useOnceHint";

// DEV-SWITCH(next-task): development only, so the owner can review the
// completion screen with no next task and replay the swipe hint.

const NO_NEXT_KEY = "next-task-dev-no-next";

export type NextTaskDevSwitch = {
  /** Shows the completion screen as if no task came next. */
  noNext: boolean;
  /** Bumped each time the swipe hint should replay. */
  hintReplays: number;
};

let shared: NextTaskDevSwitch = { noNext: false, hintReplays: 0 };
const listeners = new Set<(state: NextTaskDevSwitch) => void>();
const update = (patch: Partial<NextTaskDevSwitch>) => {
  shared = { ...shared, ...patch };
  listeners.forEach((listener) => listener(shared));
};

/** The switch's state on this device, kept in `storage` so it outlasts a reload. */
export function useNextTaskDevSwitch(
  storage: HintStorage,
): NextTaskDevSwitch & {
  setNoNext: (noNext: boolean) => void;
  replayHint: () => void;
} {
  const [state, setState] = useState(shared);
  useEffect(() => {
    listeners.add(setState);
    void storage
      .getItem(NO_NEXT_KEY)
      .then((noNext) => update({ noNext: noNext === "1" }));
    return () => {
      listeners.delete(setState);
    };
  }, [storage]);
  return {
    ...state,
    setNoNext: (noNext) => {
      update({ noNext });
      void storage.setItem(NO_NEXT_KEY, noNext ? "1" : "0");
    },
    replayHint: () => update({ hintReplays: shared.hintReplays + 1 }),
  };
}
