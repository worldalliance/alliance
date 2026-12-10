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
 * the start of one, and answers with it rounded to the field's decimal limit,
 * or with "" while it is incomplete, such as "-".
 * The text itself is held to the limit only by `onCommit`, for when the member
 * leaves the box or submits from it: rewriting it moves the caret, and the next
 * key would land in the wrong place.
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

  return {
    text: typed?.text ?? String(current),
    onType: (text: string) => {
      const answer = toAnswer(text, field);
      setTyped({ text, answer });
      onChange?.(answer);
    },
    onCommit: () => {
      // The last edit may still be queued in the same batch.
      setTyped(
        (latest) => latest && { ...latest, text: committedText(latest, field) },
      );
    },
  };
}
