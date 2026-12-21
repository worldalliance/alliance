import {
  MEMBER_STAT_DESCRIPTIONS,
  MEMBER_STAT_LABELS,
  MemberStat,
} from "@alliance/common/forms/member-stats";
import { Select } from "../../../../ui/Select";
import type { InputModeHelp } from "./VariableHelpModal";

export const MEMBER_STAT_INPUT_HELP: InputModeHelp = {
  notes:
    "A whole number about the member filling in the form. Guests have none, so text using it shows the reference as written.",
  example: (input) => `${input} < 3 ? "a few tasks" : "many tasks"`,
};

export function MemberStatPicker({
  inputName,
  stat,
  onChange,
}: {
  inputName: string;
  stat: MemberStat;
  onChange: (stat: MemberStat) => void;
}) {
  return (
    <>
      <Select
        value={stat}
        aria-label={`Stat read by ${inputName}`}
        onChange={(event) => {
          const picked = Object.values(MemberStat).find(
            (candidate) => candidate === event.target.value,
          );
          if (picked) onChange(picked);
        }}
        className="w-64 shrink-0"
      >
        {Object.values(MemberStat).map((candidate) => (
          <option key={candidate} value={candidate}>
            {MEMBER_STAT_LABELS[candidate]}
          </option>
        ))}
      </Select>
      <p className="basis-full text-caption text-fg-muted">
        {MEMBER_STAT_DESCRIPTIONS[stat]}.
      </p>
    </>
  );
}
