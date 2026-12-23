import { useCallback, useEffect, useState } from "react";
import { rememberedSelection } from "./rememberedSelection";

/**
 * Manages a selection in a list of keyed items. The selection follows its
 * item when others are added or removed around it; when the item itself
 * leaves, the selection stays at its position, clamped to the list. Given
 * `rememberAs`, a name for the list, it comes back to the item last selected.
 */
export function useBoundedIndex(keys: readonly string[], rememberAs?: string) {
  const [selected, setSelected] = useState<{
    key: string | null;
    index: number;
  }>(() => {
    const key = rememberAs ? rememberedSelection.get(rememberAs) : null;
    return { key, index: key === null ? 0 : Math.max(0, keys.indexOf(key)) };
  });
  const length = keys.length;
  const found = selected.key === null ? -1 : keys.indexOf(selected.key);
  const safeIndex =
    found >= 0 ? found : Math.min(selected.index, Math.max(0, length - 1));

  useEffect(() => {
    if (length > 0 && (found < 0 || found !== selected.index)) {
      setSelected({ key: keys[safeIndex], index: safeIndex });
    }
  }, [keys, length, found, safeIndex, selected.index]);

  const setIndex = useCallback(
    (index: number) => {
      const key = keys[index] ?? null;
      setSelected({ key, index });
      if (rememberAs && key !== null) rememberedSelection.set(rememberAs, key);
    },
    [keys, rememberAs],
  );

  const goNext = useCallback(() => {
    setIndex(Math.min(length - 1, safeIndex + 1));
  }, [setIndex, length, safeIndex]);

  const goPrev = useCallback(() => {
    setIndex(Math.max(0, safeIndex - 1));
  }, [setIndex, safeIndex]);

  return {
    index: safeIndex,
    setIndex,
    goNext,
    goPrev,
    canGoNext: length > 1 && safeIndex < length - 1,
    canGoPrev: length > 1 && safeIndex > 0,
    hasMultiple: length > 1,
  };
}
