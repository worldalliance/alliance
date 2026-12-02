import type { FormSchema } from "@alliance/common/forms/form-schema";
import {
  CATEGORIES,
  KoraTopic,
  TOPIC_FEED_PHRASE,
} from "@alliance/kora-review/categories";
import {
  FormResponse,
  type ParsedFormResponse,
} from "src/tasks/entities/formresponse.entity";
import { FormSnapshot } from "src/tasks/entities/formsnapshot.entity";

export const KORA_OUTPUT_VIEW_ID = "kora-review-output";

const topicOf = new Map<string, KoraTopic>(
  CATEGORIES.map((c) => [c.id, c.topic]),
);
// en-GB joins as "a, b and c".
const listFormat = new Intl.ListFormat("en-GB", {
  style: "long",
  type: "conjunction",
});

/** The member's Kora output sentence for the categories of the conversations they rated; null when they rated none. */
export function koraOutputSentence(params: {
  name: string;
  ratedCategories: string[];
}): string | null {
  const { name, ratedCategories } = params;
  if (ratedCategories.length === 0) return null;
  const topics = new Set(
    ratedCategories.flatMap((category) => {
      const topic = topicOf.get(category);
      return topic ? [topic] : [];
    }),
  );
  const phrases = Object.values(KoraTopic)
    .filter((topic) => topics.has(topic))
    .map((topic) => TOPIC_FEED_PHRASE[topic]);
  const count = ratedCategories.length;
  const conversations = `${count} simulated chatbot ${count === 1 ? "conversation" : "conversations"}`;
  const about = phrases.length ? ` about ${listFormat.format(phrases)}` : "";
  return `${name} reviewed ${conversations}${about}.`;
}

/**
 * The sentence as the output view activity cards already draw. Nothing is
 * stored: the ids are placeholders no client looks up.
 */
export function koraOutputResponse(sentence: string): ParsedFormResponse {
  const schema: FormSchema = {
    pages: [],
    outputViews: [
      {
        type: "default",
        id: KORA_OUTPUT_VIEW_ID,
        blocks: [
          { type: "display", kind: "text", id: "sentence", text: sentence },
        ],
      },
    ],
  };
  return Object.assign(new FormResponse(), {
    id: 0,
    formId: 0,
    formSnapshotId: 0,
    formSnapshot: Object.assign(new FormSnapshot(), { id: 0, schema }),
    answers: {},
    // Cards draw an output only when publicAnswers has an entry.
    publicAnswers: { [KORA_OUTPUT_VIEW_ID]: true },
    deviceType: null,
    visibilityValidatorResults: {},
    formulaChoices: {},
    assignedRow: null,
  });
}
