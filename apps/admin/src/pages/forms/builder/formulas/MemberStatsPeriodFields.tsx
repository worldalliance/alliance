import {
  isBackwardsPeriod,
  type MemberStatsPeriod,
} from "@alliance/common/forms/member-stats";
import { DateField } from "../../../../ui/DateField";
import { Field, FieldGroup } from "../../../../ui/templates/Form";

export type MemberStatsPeriodEdit = {
  period: MemberStatsPeriod | undefined;
  /** Undefined once both dates are blank. */
  onChange: (period: MemberStatsPeriod | undefined) => void;
};

/** The dates every member stat in the form counts, edited beside any of them. */
export function MemberStatsPeriodFields({
  period = {},
  onChange,
}: MemberStatsPeriodEdit) {
  const setEnd = (end: keyof MemberStatsPeriod) => (day: string) => {
    const next = { ...period, [end]: day || undefined };
    onChange(next.from || next.to ? next : undefined);
  };
  return (
    <FieldGroup
      label="Count tasks that opened"
      help="Shared by every member stat in this form. Leave blank for all time."
      error={
        isBackwardsPeriod(period)
          ? "The start date must be on or before the end date."
          : null
      }
    >
      <div className="flex flex-wrap gap-4">
        <Field label="From" mark="optional">
          {(control) => (
            <DateField
              {...control}
              value={period.from ?? ""}
              onChange={setEnd("from")}
            />
          )}
        </Field>
        <Field label="To" mark="optional">
          {(control) => (
            <DateField
              {...control}
              value={period.to ?? ""}
              onChange={setEnd("to")}
            />
          )}
        </Field>
      </div>
    </FieldGroup>
  );
}
