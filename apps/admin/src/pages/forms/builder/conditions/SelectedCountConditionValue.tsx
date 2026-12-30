import { SelectedCountComparison } from "@alliance/common/forms/visible-if-formula";
import { NumberInput } from "../../../../ui/NumberInput";
import { Select } from "../../../../ui/Select";
import { FieldGroup } from "../../../../ui/templates/Form";

const COMPARISON_LABELS: Record<SelectedCountComparison, string> = {
  [SelectedCountComparison.GreaterThan]: "More than",
  [SelectedCountComparison.AtLeast]: "At least",
  [SelectedCountComparison.LessThan]: "Fewer than",
  [SelectedCountComparison.AtMost]: "At most",
  [SelectedCountComparison.Equals]: "Exactly",
};

const COMPARISONS = Object.values(SelectedCountComparison);

function isComparison(value: string): value is SelectedCountComparison {
  return COMPARISONS.some((comparison) => comparison === value);
}

export function SelectedCountConditionValue({
  comparison,
  count,
  onChange,
}: {
  comparison: SelectedCountComparison;
  count: number;
  onChange: (next: {
    comparison: SelectedCountComparison;
    count: number;
  }) => void;
}) {
  return (
    <FieldGroup label="Options selected">
      <div className="flex gap-2">
        <Select
          aria-label="Count comparison"
          value={comparison}
          onChange={(event) => {
            const next = event.target.value;
            if (isComparison(next)) onChange({ comparison: next, count });
          }}
        >
          {COMPARISONS.map((option) => (
            <option key={option} value={option}>
              {COMPARISON_LABELS[option]}
            </option>
          ))}
        </Select>
        <NumberInput
          integer
          aria-label="Number of options selected"
          min={0}
          className="w-20 shrink-0"
          value={count}
          onChange={(next) => onChange({ comparison, count: next })}
        />
      </div>
    </FieldGroup>
  );
}
