import { type AnyField } from "@alliance/common/forms/form-schema";
import {
  outputPublicToggle,
  type PublicToggle,
} from "@alliance/shared/forms/outputPublicToggle";
import { View } from "react-native";
import Checkbox, { CheckboxSize } from "../system/Checkbox";

export function PublicToggleCheckbox({
  toggle,
  disabled,
  onChange,
  onGreen = false,
}: {
  toggle: PublicToggle;
  disabled: boolean;
  onChange: (sharePublicly: boolean) => void;
  onGreen?: boolean;
}) {
  return (
    <View className="mt-2">
      <Checkbox
        checked={toggle.checked}
        disabled={disabled}
        onChange={(next) => onChange(toggle.sharePubliclyWhen(next))}
        label={toggle.label}
        size={CheckboxSize.Compact}
        onGreen={onGreen}
      />
    </View>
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
