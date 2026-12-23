import { useCallback, useEffect, useRef, useState } from "react";
import { type FlowPositionStorage } from "../forms/useFlowPosition";

export const SWIPE_HINT_KEY = "next-task-swipe-hint";

export type HintStorage = Pick<FlowPositionStorage, "getItem" | "setItem">;

export type OnceHint = { showing: boolean; used: () => void };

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
}): OnceHint {
  const { key, storage, enabled = true } = params;
  const [showing, setShowing] = useState(false);
  const usedSinceAsked = useRef(false);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    usedSinceAsked.current = false;
    storage
      .getItem(key)
      .then((seen) => {
        if (!live || seen !== null) return;
        setShowing(!usedSinceAsked.current);
        return storage.setItem(key, "1");
      })
      .catch((error: unknown) =>
        console.error("Failed to read or record a hint as seen", error),
      );
    return () => {
      live = false;
    };
  }, [key, storage, enabled]);
  const used = useCallback(() => {
    usedSinceAsked.current = true;
    setShowing(false);
  }, []);
  return { showing, used };
}
