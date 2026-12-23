import { type AnyField } from "@alliance/common/forms/form-schema";
import {
  outputPublicToggle,
  type PublicToggle,
} from "@alliance/shared/forms/outputPublicToggle";
import { cn } from "@alliance/shared/styles/util";

export function PublicToggleCheckbox({
  toggle,
  disabled,
  onChange,
  onGreen = false,
}: {
  toggle: PublicToggle;
  disabled: boolean;
  onChange: (sharePublicly: boolean) => void;
  /** On the green success screen, where the usual gray and green don't show. */
  onGreen?: boolean;
}) {
  return (
    <label
      className={cn(
        "mt-2 flex items-center text-sm",
        onGreen ? "text-white" : "text-gray-500",
      )}
    >
      <input
        type="checkbox"
        className={cn("mr-2 h-4 w-4", onGreen && "accent-white")}
        checked={toggle.checked}
        disabled={disabled}
        onChange={(event) =>
          onChange(toggle.sharePubliclyWhen(event.target.checked))
        }
      />
      {toggle.label}
    </label>
  );
}

export default function OutputPublicToggle({
  field,
  sharePublicly,
  disabled,
  onChange,
}: {
  field: AnyField;
  sharePublicly: boolean;
  disabled: boolean;
  onChange: (sharePublicly: boolean) => void;
}) {
  const toggle = outputPublicToggle(field, sharePublicly);
  if (!toggle) return null;
  return (
    <PublicToggleCheckbox
      toggle={toggle}
      disabled={disabled}
      onChange={onChange}
    />
  );
}
