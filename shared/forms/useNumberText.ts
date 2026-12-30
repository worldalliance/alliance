import type {
  FormValue,
  NumberField,
} from "@alliance/common/forms/form-schema";
import { useState } from "react";
import type { FormValueUpdater } from "./formValueUpdater";

type TypedNumber = { text: string; answer: number | "" };

/** Counted as written, so "4.00" has two and "12e-3" three. */
function decimalPlaces(text: string): number {
  const places = /\.(\d*)/.exec(text)?.[1].length ?? 0;
  const exponent = /e(.+)/i.exec(text)?.[1] ?? 0;
  return Math.max(0, places - Number(exponent));
}

/** Without the sign, the point, the exponent and the zeros at either end. */
function significantDigits(text: string): string {
  return text.replace(/e.*|\D/gi, "").replace(/^0+|0+$/g, "");
}

/**
 * A box's text with a point as its decimal separator and without an unfinished
 * exponent, or null when it can't be a number or the start of one.
 */
export function readNumberText(
  typed: string,
  separator: "," | ".",
): string | null {
  const text = typed
    .trim()
    .replace(separator, ".")
    .replace(/e[-+]?$/i, "");
  return /^[-+]?(\d*\.?\d*|(\d+\.?\d*|\.\d+)e[-+]?\d+)$/i.test(text) &&
    Math.abs(Number(text)) !== Infinity
    ? text
    : null;
}

function toAnswer(text: string, field: NumberField): number | "" {
  const parsed = Number(text);
  if (text === "" || !Number.isFinite(parsed)) return "";
  // Scaling can change a number that is already within the limit.
  if (
    !field.allowDecimals ||
    field.decimalPlaces === undefined ||
    decimalPlaces(String(parsed)) <= field.decimalPlaces
  ) {
    return parsed;
  }
  const factor = Math.pow(10, field.decimalPlaces);
  return Math.round(parsed * factor) / factor;
}

function committedText(
  { text, answer }: TypedNumber,
  field: NumberField,
): string {
  const limit = field.allowDecimals ? (field.decimalPlaces ?? Infinity) : 0;
  const shown = String(answer);
  // A number holds about 16 digits, so a longer text can differ from its answer.
  const keepsText =
    answer !== "" &&
    decimalPlaces(text) <= limit &&
    significantDigits(text) === significantDigits(shown);
  return keepsText ? text : shown;
}

/**
 * The text of a number field's box, which a number can't hold: "4." and "4.00"
 * are both 4. `onType` takes the box's whole text, which must be a number or
 * the start of one, and returns the text the box then shows. It answers with
 * that text as a number, or with "" while it is incomplete, such as "-".
 * A character that would take the text past the field's decimal limit is
 * refused, and longer text put in at once, such as a paste, is rounded.
 * `onCommit` is for when the member leaves the box or submits from it.
 */
export function useNumberText({
  field,
  value,
  onChange,
}: {
  field: NumberField;
  value: FormValue | undefined;
  onChange?: (value: FormValueUpdater) => void;
}) {
  const [typed, setTyped] = useState<TypedNumber | null>(null);
  const current = value ?? "";
  // Something else set the answer, such as a restored draft.
  if (typed && typed.answer !== current) setTyped(null);

  const text = typed?.text ?? String(current);
  const limit = field.allowDecimals ? field.decimalPlaces : undefined;

  return {
    text,
    onType: (next: string): string => {
      // A stored answer can already be past the limit, and stays editable.
      const passesLimit =
        limit !== undefined &&
        decimalPlaces(next) > Math.max(0, limit, decimalPlaces(text));
      if (passesLimit && next.length === text.length + 1) return text;

      const answer = toAnswer(next, field);
      const shown = passesLimit
        ? committedText({ text: next, answer }, field)
        : next;
      setTyped({ text: shown, answer });
      onChange?.(answer);
      return shown;
    },
    onCommit: () => {
      // The last edit may still be queued in the same batch.
      setTyped(
        (latest) => latest && { ...latest, text: committedText(latest, field) },
      );
    },
  };
}
