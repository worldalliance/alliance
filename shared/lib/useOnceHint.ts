import { useCallback, useEffect, useState } from "react";
import { type FlowPositionStorage } from "../forms/useFlowPosition";

/** Names the next-task card's swipe hint, on either platform. */
export const SWIPE_HINT_KEY = "next-task-swipe-hint";

export type HintStorage = Pick<FlowPositionStorage, "getItem" | "setItem">;

/**
 * Whether a hint the member sees once is showing. The first mount to find it
 * unseen shows it and records it as seen at once, so later mounts never
 * show it; it stays up on that mount until `used`. It stays hidden until
 * `storage` answers, so it never flashes for someone who has seen it.
 * Until `enabled`, it neither shows nor counts as seen. `storage` must be
 * referentially stable.
 */
export function useOnceHint(params: {
  key: string;
  storage: HintStorage;
  enabled?: boolean;
}): {
  showing: boolean;
  used: () => void;
} {
  const { key, storage, enabled = true } = params;
  const [showing, setShowing] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    void storage.getItem(key).then((seen) => {
      if (!live || seen !== null) return;
      setShowing(true);
      void storage.setItem(key, "1");
    });
    return () => {
      live = false;
    };
  }, [key, storage, enabled]);
  const used = useCallback(() => setShowing(false), []);
  return { showing, used };
}
