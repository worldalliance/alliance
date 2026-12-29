import { z } from "zod";
import type { AnyField } from "./form-schema";

/** How a detail writes the answer it takes. */
export enum DetailForm {
  /** A number above zero, or how many rows a list has. */
  Amount = "amount",
  /** Every number asked for, added up. */
  Total = "total",
  /** Short typed words, as written. */
  Words = "words",
  /** Typed words as written, or in quotation marks when they're long or a sentence of their own. */
  Quote = "quote",
  /** The weight or bags named in typed words, such as "about 10 lbs" or "two trash bags". */
  Weight = "weight",
  /** How many of the questions were answered. */
  Count = "count",
}

const questionSchema = z.strictObject({
  /** The task that asks it, when not the card's own. */
  actionId: z.number().int().positive().optional(),
  /** More than one where a task asks it once per version. */
  fieldIds: z.array(z.string()).min(1),
});
export type ContributionQuestion = z.infer<typeof questionSchema>;

const detailSchema = z.strictObject({
  form: z.enum(DetailForm),
  /** Where to look, in order: the first with an answer is used, or all of them for a total or a count. */
  questions: z.array(questionSchema).min(1),
});
export type ContributionDetail = z.infer<typeof detailSchema>;

const personalSentenceSchema = z.strictObject({
  /**
   * Takes its details as `{1}`, `{2}`, or with a noun as `{1 test/tests}`. A
   * part in `[brackets]` is left out when a detail in it has no answer.
   */
  text: z.string(),
  details: z.array(detailSchema),
  /** Shown only to members who gave this answer. */
  when: z
    .strictObject({ question: questionSchema, choice: z.string() })
    .optional(),
});
export type PersonalSentence = z.infer<typeof personalSentenceSchema>;

/** What an update card tells members who completed its task that they did. */
export const contributionSchema = z.strictObject({
  /** For everyone no personal sentence fits, or blank to show them none. */
  text: z.string(),
  /** Every one that fits the member shows, in place of `text`. */
  personal: z.array(personalSentenceSchema).optional(),
});
export type Contribution = z.infer<typeof contributionSchema>;

/** The ways a question's answer can be written, the usual one first. */
export function detailForms(field: AnyField): DetailForm[] {
  switch (field.kind) {
    case "number":
      return [DetailForm.Amount, DetailForm.Total];
    case "list":
      return [DetailForm.Amount];
    case "text":
    case "textarea":
      return [DetailForm.Words, DetailForm.Quote, DetailForm.Weight];
    case "radio":
      return [DetailForm.Count];
    default:
      return [];
  }
}

type Answers = Readonly<Record<string, unknown>>;
/** The member's own answers to a task, or undefined when they haven't completed it. */
export type AnswersOf = (actionId: number | undefined) => Answers | undefined;

const PLACEHOLDER = /(\$?)\{(\d+)(?: ([^{}/]+)\/([^{}/]+))?\}/g;
const OPTIONAL_PART = /\[([^[\]]*)\]/g;

const MAX_WORDS_LENGTH = 100;
const MAX_QUOTE_LENGTH = 160;
/** Unlike the one in "St. Mary's". */
const SENTENCE_END = /(?<=[a-z]{3})[.!] /;
const NO_ANSWER =
  /^(n\/?a|none|yes|no|done|nothing|nowhere|unsure|not sure|tbd|idk|0|[-–.]+)$/i;
/** As in "I will donate" or "We collected and donated", which the sentence already says. */
const LEAD_IN =
  /^(?:i|we)(?:['’](?:ll|m|re|ve))?\s+(?:(?:will|have|also|plan to|am going to|are going to|going to)\s+)*(?:(?:collect|donat|gather)(?:e|ed|ing)?|gave|give|brought|bring|took|take|dropped off|drop off)(?:\s+and\s+(?:donated|dropped off|gave))?\s+/i;
/** As in "will donate it to", "Dropped off at" or "To", before a place. */
const PLACE_LEAD_IN =
  /^(?:(?:i|we)(?:['’](?:ll|m|re|ve))?\s+)?(?:(?:will|have|also|plan to|am going to|are going to|going to)\s+)*(?:(?:donat(?:e|ed|ing)|gave|give|brought|bring|took|take|dropped|drop)\s+(?:off\s+)?(?:(?:it|them|food|the food)\s+)?(?:off\s+)?)?(?:to|at)\s+(?=\S)/i;

/** The typed lines as one, or null when they don't say anything. */
function typedLine(answer: unknown): string | null {
  if (typeof answer !== "string") return null;
  const line = answer
    .split("\n")
    .map((part) =>
      part.replace(/^\s*[-–•*]\s+/, "").replace(/[.,;:!\s–—-]+$/, ""),
    )
    .filter((part) => part.trim())
    .join(", ")
    .replace(/\s+/g, " ")
    .trim();
  return /[\p{L}\p{N}]/u.test(line) && !NO_ANSWER.test(line) ? line : null;
}

/** Words as they read within a sentence about the member, or null when they wouldn't. */
function withinSentence(typed: string): string | null {
  // Not a capital one within a name, such as "Our Daily Bread".
  const words = typed.replace(/\b(my|our)\b|^(My|Our)(?= [a-z])/g, "your");
  if (
    !words ||
    words.length > MAX_WORDS_LENGTH ||
    words.includes("?") ||
    SENTENCE_END.test(words) ||
    // "ME" and "US" are places.
    /\b([Ii]|[Ww]e|me|us)\b/.test(words)
  ) {
    return null;
  }
  return words;
}

/** The first sentence typed, as a place reads after "to" or "in". */
function wordsOf(answer: unknown): string | null {
  const [first] = typedLine(answer)?.split(SENTENCE_END) ?? [];
  return first ? withinSentence(first.replace(PLACE_LEAD_IN, "")) : null;
}

/** Typed words after a colon, in quotation marks when they don't read as part of the sentence. */
function quoteOf(answer: unknown): string | null {
  const line = typedLine(answer);
  if (!line) return null;
  const rest = line.replace(LEAD_IN, "");
  // As in "I donated to the shelter", whose words only make sense whole.
  const cutShort = rest !== line && /^(?:it|them|to|at|off)\b/i.test(rest);
  return (cutShort ? null : withinSentence(rest)) ?? quoted(line);
}

/** The member's exact words in quotation marks, cut after a whole word when long. */
function quoted(typed: string): string {
  const line = typed.replace(/^["“”]+|[.,;:!\s]*["“”]+$/g, "");
  if (line.length <= MAX_QUOTE_LENGTH) return `“${line}”`;
  const cut = line
    .slice(0, MAX_QUOTE_LENGTH)
    .replace(/[\s.,;:!–—-]*\s\S*$/, "");
  return `“${cut}…”`;
}

const NUMBER = String.raw`\d[\d,]*(?:\.\d+)?|\.\d+`;
const WEIGHT = new RegExp(
  String.raw`(less than|under|about|around|approximately|approx\.?|roughly|over|more than|~|<|>)?\s*(?<![\d./,])(${NUMBER})(?:\s*(?:-|–|to)\s*(${NUMBER}))?\s*(kilograms?|kilos?|kgs?|pounds?|lbs?|ounces?|oz|grams?|g)\b`,
  "i",
);

function qualifier(written: string | undefined): string {
  if (!written) return "";
  if (/^(less|under|<)/i.test(written)) return "less than ";
  if (/^(over|more|>)/i.test(written)) return "over ";
  return "about ";
}

function weightUnit(written: string, one: boolean): string {
  if (/^k/i.test(written)) return "kg";
  if (/^g/i.test(written)) return "g";
  if (/^o/i.test(written)) return "oz";
  return one ? "lb" : "lbs";
}

function weightOf(answer: unknown): string | null {
  const match = typeof answer === "string" ? WEIGHT.exec(answer) : null;
  if (!match) return null;
  const [, about, low, high, unit] = match;
  // As in "5G router".
  if (unit === "G") return null;
  if (Number((high ?? low).replaceAll(",", "")) === 0) return null;
  const amount = high ? `${low}–${high}` : low;
  return `${qualifier(about)}${amount} ${weightUnit(unit, amount === "1")}`;
}

const BAGS =
  /(?<![\d./,])\b(?:(?:about|around|over)\s+)?(?:(?!0+(?:\.0+)?\s)\d+(?:\.\d+)?|(?:half\s+)?an?|one|two|three|four|five|six|seven|eight|nine|ten)(?:\s*(?:-|–|to|or)\s*\d+(?:\.\d+)?)?\s+(?:(?!of\b|and\b)[a-z-]+\s+){0,2}(?:bags?|box(?:es)?|bins?|suitcases?)\b/i;

const bagsOf = (answer: unknown): string | null =>
  typeof answer === "string"
    ? (BAGS.exec(answer)?.[0].toLowerCase() ?? null)
    : null;

function amountOf(answer: unknown): number | null {
  const amount = Array.isArray(answer)
    ? answer.length
    : typeof answer === "number" || typeof answer === "string"
      ? Number(answer)
      : 0;
  return Number.isFinite(amount) && amount > 0 ? amount : null;
}

const isAnswered = (answer: unknown) =>
  answer !== undefined && answer !== null && answer !== "";

function detailValue(
  answers: readonly unknown[],
  form: DetailForm,
): string | number | null {
  const first = <T>(read: (answer: unknown) => T | null) =>
    answers.map(read).find((value) => value !== null) ?? null;
  switch (form) {
    case DetailForm.Amount:
      return first(amountOf);
    case DetailForm.Total: {
      const total = answers.reduce<number>(
        (sum, answer) => sum + (amountOf(answer) ?? 0),
        0,
      );
      return total || null;
    }
    case DetailForm.Words:
      return first(wordsOf);
    case DetailForm.Quote:
      return first(quoteOf);
    case DetailForm.Weight:
      return first((answer) => weightOf(answer) ?? bagsOf(answer));
    case DetailForm.Count:
      return answers.filter(isAnswered).length || null;
    default:
      throw new Error(`unknown detail form: ${form satisfies never}`);
  }
}

/** The text with its details written in, or null when one outside brackets is missing. */
export function writeSentence(
  text: string,
  values: readonly (string | number | null)[],
): string | null {
  const fill = (part: string): string | null => {
    let missing = false;
    const written = part.replace(
      PLACEHOLDER,
      (_, dollar: string, position: string, one?: string, other?: string) => {
        const value = values[Number(position) - 1] ?? null;
        if (value === null) {
          missing = true;
          return "";
        }
        if (typeof value === "string") return `${dollar}${value}`;
        const cents = dollar !== "" && !Number.isInteger(value);
        const amount = value.toLocaleString("en-US", {
          minimumFractionDigits: cents ? 2 : 0,
          maximumFractionDigits: 2,
        });
        const noun = value === 1 ? one : other;
        return `${dollar}${amount}${noun ? ` ${noun}` : ""}`;
      },
    );
    return missing ? null : written;
  };
  // Optional parts one at a time, so an answer holding a bracket isn't read as one.
  const parts = text.split(OPTIONAL_PART);
  const written = parts.map((part, index) =>
    index % 2 === 1 ? (fill(part) ?? "") : fill(part),
  );
  return written.includes(null) ? null : written.join("").trim() || null;
}

function answersTo(question: ContributionQuestion, answersOf: AnswersOf) {
  const answers = answersOf(question.actionId);
  return answers ? question.fieldIds.map((id) => answers[id]) : [];
}

function personalText(
  { text, details, when }: PersonalSentence,
  answersOf: AnswersOf,
): string | null {
  if (
    when &&
    !answersTo(when.question, answersOf).some(
      (answer) => String(answer) === when.choice,
    )
  ) {
    return null;
  }
  return writeSentence(
    text,
    details.map(({ form, questions }) =>
      detailValue(
        questions.flatMap((question) => answersTo(question, answersOf)),
        form,
      ),
    ),
  );
}

export function contributionText(params: {
  contribution: Contribution;
  answersOf: AnswersOf;
}): string | null {
  const { text, personal = [] } = params.contribution;
  const fitting = personal.flatMap(
    (sentence) => personalText(sentence, params.answersOf) ?? [],
  );
  return fitting.join(" ") || text.trim() || null;
}

/** Tasks other than the card's own whose answers the contribution reads. */
export function contributionActionIds(contribution: Contribution): number[] {
  return (contribution.personal ?? []).flatMap(({ details, when }) =>
    [
      ...details.flatMap(({ questions }) => questions),
      ...(when ? [when.question] : []),
    ].flatMap(({ actionId }) => actionId ?? []),
  );
}

const placeholdersIn = (text: string) =>
  Array.from(text.matchAll(PLACEHOLDER), (match) => Number(match[2]));

/** Why a personal sentence can't be saved, or null. */
function sentenceError({
  text,
  details,
  when,
}: PersonalSentence): string | null {
  if (!text.trim()) return "has a personal sentence with no words";
  const questions = [
    ...details.flatMap((detail) => detail.questions),
    ...(when ? [when.question] : []),
  ];
  if (questions.some(({ fieldIds }) => fieldIds.includes("")))
    return "has a detail with no question picked";
  if (when?.choice === "")
    return "needs the answer that shows its personal sentence";
  const withoutOptional = text.replace(OPTIONAL_PART, "");
  if (/[[\]]/.test(withoutOptional))
    return "has a [ or ] without its pair in a personal sentence";
  if (/[{}]/.test(text.replace(PLACEHOLDER, "")))
    return "has something in { } that isn't a detail's number, such as {1}";
  const used = placeholdersIn(text);
  const unknown = used.find((n) => n < 1 || n > details.length);
  if (unknown !== undefined)
    return `uses {${unknown}}, but its personal sentence has no detail ${unknown}`;
  const unused = details.findIndex((_, index) => !used.includes(index + 1));
  if (unused !== -1)
    return `doesn't use detail ${unused + 1}. Write {${unused + 1}} in its sentence or remove it`;
  if (!when && placeholdersIn(withoutOptional).length === 0)
    return "has a personal sentence everyone would see. Choose who sees it, or write a detail outside [ ]";
  return null;
}

/** Why a card's contribution can't be saved. */
export function contributionErrors(params: {
  card: string;
  contribution: Contribution;
}): string[] {
  return (params.contribution.personal ?? []).flatMap((sentence) => {
    const error = sentenceError(sentence);
    return error ? `"${params.card}" ${error}` : [];
  });
}
