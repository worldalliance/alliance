import { R, type Result } from "@alliance/common/result";
import {
  fromKoraConversation,
  readKoraConversations,
} from "@alliance/kora-review/convert";
import { transcriptSchema } from "@alliance/kora-review/schemas";
import type { KoraTranscript } from "@alliance/kora-review/types";
import addFormats from "ajv-formats";
import Ajv2020, { type ErrorObject } from "ajv/dist/2020";
import { createHash } from "node:crypto";

export type RejectedLine = { line: number; problems: string[] };

export type CheckedTranscript = {
  id: string;
  category: string;
  content: Record<string, unknown>;
  contentHash: string;
  estimatedSeconds: number;
  wordCount: number;
};

export const WORDS_PER_MINUTE = 250;

export const wordCount = (texts: string[]): number =>
  texts.flatMap((text) => text.trim().split(/\s+/).filter(Boolean)).length;

/** Reading time of the conversation's messages at WORDS_PER_MINUTE, in whole seconds. */
export function estimatedReadSeconds(conversation: { text: string }[]): number {
  const words = wordCount(conversation.map((turn) => turn.text));
  return Math.max(1, Math.ceil((words / WORDS_PER_MINUTE) * 60));
}

/** KORA's estimated_completion_time when given, else the reading time. */
function estimatedSeconds(params: {
  record: unknown;
  content: KoraTranscript;
}): Result<number, string> {
  const given =
    params.record &&
    typeof params.record === "object" &&
    "estimated_completion_time" in params.record
      ? params.record.estimated_completion_time
      : undefined;
  if (given === undefined) {
    return R.success(estimatedReadSeconds(params.content.conversation));
  }
  return typeof given === "number" && Number.isInteger(given) && given > 0
    ? R.success(given)
    : R.failure(
        `estimated_completion_time must be a positive whole number of seconds, not ${JSON.stringify(given)}`,
      );
}

export function koraAjv(): Ajv2020 {
  const ajv = new Ajv2020({ strict: true, allErrors: true });
  addFormats(ajv);
  return ajv;
}

const validTranscript = koraAjv().compile<KoraTranscript>(transcriptSchema);

export function ajvProblems(
  errors: ErrorObject[] | null | undefined,
): string[] {
  return (errors ?? []).map(
    (e) => `${e.instancePath || "the transcript"} ${e.message ?? "is invalid"}`,
  );
}

/** A stored transcript's content. It was checked on upload, so one that no longer fits the schema fails loudly. */
export function storedTranscript(row: {
  id: string;
  content: unknown;
}): KoraTranscript {
  if (validTranscript(row.content)) return row.content;
  throw new Error(
    `Transcript ${row.id}'s stored content doesn't match transcriptSchema: ${ajvProblems(validTranscript.errors).join("; ")}`,
  );
}

export function contentHash(content: unknown): string {
  return `sha256:${createHash("sha256").update(JSON.stringify(content)).digest("hex")}`;
}

/** Converts every line of KORA's file and reports every line that fails, so an upload is all or nothing. */
export function checkTranscripts(params: {
  text: string;
  existingIds: ReadonlySet<string>;
  retiredIds: ReadonlySet<string>;
}): Result<CheckedTranscript[], RejectedLine[]> {
  const rejected: RejectedLine[] = [];
  const checked: CheckedTranscript[] = [];
  const seen = new Map<string, number>();
  const records = readKoraConversations(params.text);
  for (const record of records) {
    if (!record.ok) {
      rejected.push({
        line: record.line,
        problems: [`couldn't be read: ${record.error}`],
      });
      continue;
    }
    const content = fromKoraConversation(record.record);
    const valid = validTranscript(content) ? content : null;
    const estimate = valid
      ? estimatedSeconds({ record: record.record, content: valid })
      : null;
    const problems = estimate ? [] : ajvProblems(validTranscript.errors);
    if (estimate && !estimate.ok) problems.push(estimate.error);
    const id = content.transcriptId;
    if (typeof id !== "string") {
      rejected.push({ line: record.line, problems });
      continue;
    }
    const earlier = seen.get(id);
    if (earlier !== undefined) {
      problems.push(`repeats transcript ${id} from line ${earlier}`);
    } else if (params.retiredIds.has(id)) {
      problems.push(
        `transcript ${id} belongs to a retired batch, so reactivate that batch instead`,
      );
    } else if (params.existingIds.has(id)) {
      problems.push(
        `transcript ${id} was already uploaded in an earlier batch`,
      );
    }
    seen.set(id, earlier ?? record.line);
    if (problems.length > 0 || !estimate?.ok || !valid) {
      rejected.push({ line: record.line, problems });
      continue;
    }
    checked.push({
      id,
      category: String(content.category),
      content,
      contentHash: contentHash(content),
      estimatedSeconds: estimate.value,
      wordCount: wordCount(valid.conversation.map((turn) => turn.text)),
    });
  }
  if (rejected.length > 0) return R.failure(rejected);
  if (checked.length === 0) {
    return R.failure([
      { line: 1, problems: ["the file holds no transcripts"] },
    ]);
  }
  return R.success(checked);
}
