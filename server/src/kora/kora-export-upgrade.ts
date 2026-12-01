import { SCHEMA_VERSION } from "@alliance/kora-review/schemas";

const fields = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === "object" && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : null;

const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/**
 * A stored export in the current schema's shape. Versions 4 and 5 had other exit
 * survey questions, whose answers don't carry over, and a third reaction,
 * which KORA never received. Version 4's profile had other age bands, which
 * can't be mapped. Version 6 is version 6.1 without its added education answers.
 * Any other export is returned as it is.
 *
 * BACKCOMPAT(kora-export-v5): remove once no kora_assignment.export has schemaVersion 4, 5 or 6.
 */
export function currentExport(stored: unknown): unknown {
  const exported = fields(stored);
  const version = exported?.schemaVersion;
  if (exported && version === 6)
    return { ...exported, schemaVersion: SCHEMA_VERSION };
  if (!exported || (version !== 4 && version !== 5)) return stored;
  return {
    ...exported,
    schemaVersion: SCHEMA_VERSION,
    profile: version === 4 ? null : exported.profile,
    exitSurvey: null,
    results: list(exported.results).map((result) => ({
      ...fields(result),
      reactions: list(fields(result)?.reactions).filter(
        (r) => fields(r)?.kind !== "notable",
      ),
    })),
  };
}
