import { forEachCondition } from "@alliance/common/forms/form-conditions";
import { type FormSchema } from "@alliance/common/forms/form-schema";
import { R } from "@alliance/common/result";
import { useEffect, useMemo, useRef, useState } from "react";
import { useKeepForRepeat, useKeptFromFirst } from "../lib/drawnCopy";
import { parseVisibilityValidatorResults } from "../parsed-dtos";
import { runCustomValidator } from "./runCustomValidator";

export function referencedValidatorIds(schema: FormSchema): number[] {
  const ids = new Set<number>();
  forEachCondition(schema, (condition) => {
    if (condition.kind === "validator") {
      ids.add(condition.validatorId);
    }
  });
  return Array.from(ids);
}

/**
 * Runs every validator a `visibleIfFormula` references and caches the verdicts
 * by validator id. A completed response replays its saved verdicts instead, so
 * a read-only form shows the pages the submitter actually saw.
 */
export function useVisibilityValidatorResults(args: {
  schema: FormSchema;
  readOnly: boolean;
  /** The response's raw jsonb blob, validated here rather than by the caller. */
  savedResults?: Record<string, unknown> | null;
  /** Whether anyone, a member or a previewing admin, can run a validator. A guest fails them all. */
  signedIn: boolean;
  /** Admin preview: run validators for this user rather than the caller. */
  previewUserId?: string | number;
}): {
  results: Record<number, boolean>;
  /** A run failed, so its verdict reads as hidden without being known. */
  failed: boolean;
} {
  const { schema, readOnly, savedResults, signedIn, previewUserId } = args;

  const visibilityValidatorIds = useMemo(
    () => referencedValidatorIds(schema),
    [schema],
  );

  const keptName = ["validatorVerdicts", ...visibilityValidatorIds];
  const kept = useKeptFromFirst<Record<number, boolean>>(keptName);
  const [results, setResults] = useState<Record<number, boolean>>(kept ?? {});
  useKeepForRepeat(keptName, results);
  const [failedIds, setFailedIds] = useState<ReadonlySet<number>>(new Set());

  // A response saved before a validator was added has no verdict for it, and a
  // missing verdict reads as hidden, so default to passing.
  const readOnlyResults = useMemo(() => {
    const defaults: Record<number, boolean> = {};
    for (const id of visibilityValidatorIds) {
      defaults[id] = true;
    }
    return {
      ...defaults,
      ...R.unwrapOr(parseVisibilityValidatorResults(savedResults), {}),
    };
  }, [visibilityValidatorIds, savedResults]);

  // Drop verdicts for validators the schema no longer references. Returning
  // `prev` when there are none matters: a fresh object here re-runs the fetch
  // below, which would request every validator a second time on mount.
  useEffect(() => {
    if (readOnly) {
      return;
    }
    setResults((prev) => {
      const referenced = new Set(visibilityValidatorIds);
      const kept = Object.entries(prev).filter(([id]) =>
        referenced.has(Number(id)),
      );
      if (kept.length === Object.keys(prev).length) {
        return prev;
      }
      return Object.fromEntries(kept);
    });
  }, [visibilityValidatorIds, readOnly]);

  const guestResults = useMemo(
    () => Object.fromEntries(visibilityValidatorIds.map((id) => [id, false])),
    [visibilityValidatorIds],
  );

  // Verdicts belong to the user they ran for. Keeping an empty `prev` matters
  // for the same reason as above.
  const ranFor = useRef(previewUserId);
  useEffect(() => {
    if (ranFor.current === previewUserId) return;
    ranFor.current = previewUserId;
    setResults((prev) => (Object.keys(prev).length ? {} : prev));
    setFailedIds((prev) => (prev.size ? new Set() : prev));
  }, [previewUserId]);

  useEffect(() => {
    if (readOnly || !signedIn) {
      return;
    }
    const missingIds = visibilityValidatorIds.filter((id) => !(id in results));
    if (!missingIds.length) {
      return;
    }

    let cancelled = false;
    void (async () => {
      const entries = await Promise.all(
        missingIds.map(async (validatorId) => {
          try {
            const response = await runCustomValidator({
              validatorId,
              previewUserId,
            });
            if (!response.data || response.error) {
              throw response.error ?? new Error("Missing validator response");
            }
            return { validatorId, isValid: response.data.isValid, ok: true };
          } catch (error) {
            console.error(
              `Failed to evaluate visibility validator ${validatorId}`,
              error,
            );
            return { validatorId, isValid: false, ok: false };
          }
        }),
      );
      if (cancelled) return;
      setResults((prev) => {
        const next = { ...prev };
        for (const { validatorId, isValid } of entries) {
          next[validatorId] = isValid;
        }
        return next;
      });
      setFailedIds((prev) => {
        const next = new Set(prev);
        for (const { validatorId, ok } of entries) {
          if (ok) next.delete(validatorId);
          else next.add(validatorId);
        }
        return next;
      });
    })();

    return () => {
      cancelled = true;
    };
  }, [visibilityValidatorIds, results, readOnly, signedIn, previewUserId]);

  const failed =
    !readOnly &&
    signedIn &&
    visibilityValidatorIds.some((id) => failedIds.has(id));
  return useMemo(
    () => ({
      results: readOnly ? readOnlyResults : signedIn ? results : guestResults,
      failed,
    }),
    [readOnly, readOnlyResults, signedIn, results, guestResults, failed],
  );
}
