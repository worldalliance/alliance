import type React from "react";
import { useState } from "react";
import { Input } from "./Input";

type NumberInputProps = Omit<
  React.ComponentProps<"input">,
  "type" | "value" | "min" | "max" | "onChange" | "onBlur"
> & {
  value: number;
  min?: number;
  max?: number;
  /** Whole numbers only. */
  integer?: boolean;
  onChange: (value: number) => void;
};

/**
 * A number that is always set. What is typed stays as typed until the box is
 * left, so it can be emptied to type another number. One above `max` is held
 * to it; one below `min`, often a number half typed, is ignored.
 */
export function NumberInput({
  value,
  min = -Infinity,
  max = Infinity,
  integer = false,
  onChange,
  ...props
}: NumberInputProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const [seen, setSeen] = useState(value);

  const read = (text: string): number | null => {
    const parsed = text.trim() === "" ? NaN : Number(text);
    if (!Number.isFinite(parsed) || parsed < min) return null;
    return Math.min(max, integer ? Math.trunc(parsed) : parsed);
  };

  if (seen !== value) {
    setSeen(value);
    if (draft !== null && read(draft) !== value) setDraft(null);
  }

  return (
    <Input
      step={integer ? 1 : "any"}
      inputMode={integer && min >= 0 ? "numeric" : undefined}
      {...props}
      type="number"
      min={Number.isFinite(min) ? min : undefined}
      max={Number.isFinite(max) ? max : undefined}
      value={draft ?? value}
      onChange={(event) => {
        setDraft(event.target.value);
        const next = read(event.target.value);
        if (next !== null && next !== value) onChange(next);
      }}
      onBlur={() => setDraft(null)}
    />
  );
}
