import type { FormValue } from "@alliance/common/forms/form-schema";
import { NumberInput } from "../../../../ui/NumberInput";

export const readNumberSample = (
  sample: FormValue | undefined,
): { value: number; error?: string } => ({
  value: typeof sample === "number" ? sample : 0,
});

/** The whole number a count or random input is previewed with. */
export function NumberSample({
  inputName,
  value,
  onChange,
}: {
  inputName: string;
  value: FormValue | undefined;
  onChange: (next: number) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-caption text-fg-muted">
      <span className="shrink-0">Preview with</span>
      <NumberInput
        integer
        min={0}
        value={readNumberSample(value).value}
        onChange={onChange}
        aria-label={`Preview with, for ${inputName}`}
        className="w-28"
      />
    </label>
  );
}
