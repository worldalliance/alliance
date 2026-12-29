import { useCallback, useEffect, useRef, useState } from "react";
import { type FlowPositionStorage } from "../forms/useFlowPosition";

export const SWIPE_HINT_KEY = "next-task-swipe-hint";

export type HintStorage = Pick<FlowPositionStorage, "getItem" | "setItem">;

/** How many times a member sees a hint before it stops showing. */
const SHOWINGS = 2;

export type IntroHint = { showing: boolean; used: () => void };

/**
 * Whether a hint the member sees their first `SHOWINGS` times is showing.
 * `storage` counts each showing as it starts, and the hint then stays up until
 * `used`, a change of `enabled` meanwhile counting no other. It stays hidden
 * until `storage` answers, so it never flashes for someone who has had them
 * all. Until `enabled`, it neither shows nor counts. `storage` must be
 * referentially stable.
 */
export function useIntroHint(params: {
  key: string;
  storage: HintStorage;
  enabled?: boolean;
}): IntroHint {
  const { key, storage, enabled = true } = params;
  const [showing, setShowing] = useState(false);
  const up = useRef(false);
  const usedSinceAsked = useRef(false);
  useEffect(() => {
    if (!enabled || up.current) return;
    let live = true;
    usedSinceAsked.current = false;
    storage
      .getItem(key)
      .then((stored) => {
        const shown = Number(stored ?? 0);
        if (!live || shown >= SHOWINGS) return;
        up.current = !usedSinceAsked.current;
        setShowing(up.current);
        return storage.setItem(key, String(shown + 1));
      })
      .catch((error: unknown) =>
        console.error("Failed to read or count a hint's showings", error),
      );
    return () => {
      live = false;
    };
  }, [key, storage, enabled]);
  const used = useCallback(() => {
    usedSinceAsked.current = true;
    up.current = false;
    setShowing(false);
  }, []);
  return { showing, used };
}
