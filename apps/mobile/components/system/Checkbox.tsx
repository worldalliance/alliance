import { cn } from "@alliance/shared/styles/util";
import { Check } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { colors } from "../../lib/style/colors";
import InlineLabelMarkdownWrapper from "../InlineLabelMarkdownWrapper";

export enum CheckboxSize {
  Small = "sm",
  Medium = "md",
  /** The small box beside small label text, for a secondary option. */
  Compact = "compact",
}

// `mt-0.5` centers the smaller box on the label's first line; `md` is tall
// enough not to need it.
const boxClasses: Record<CheckboxSize, string> = {
  [CheckboxSize.Small]: "w-5 h-5 mt-0.5 mr-3",
  [CheckboxSize.Medium]: "w-6 h-6 mr-2",
  [CheckboxSize.Compact]: "w-5 h-5 mr-2",
};

const iconSizes: Record<CheckboxSize, number> = {
  [CheckboxSize.Small]: 14,
  [CheckboxSize.Medium]: 16,
  [CheckboxSize.Compact]: 14,
};

const smallLabel: Record<CheckboxSize, boolean> = {
  [CheckboxSize.Small]: false,
  [CheckboxSize.Medium]: false,
  [CheckboxSize.Compact]: true,
};

type CheckboxProps = {
  checked: boolean;
  onChange?: (next: boolean) => void;
  disabled?: boolean;
  label?: string | null;
  error?: boolean;
  size?: CheckboxSize;
  className?: string;
  /** On a green background, where the usual green box and dark label don't show. */
  onGreen?: boolean;
};

export default function Checkbox({
  checked,
  onChange,
  disabled,
  label,
  error,
  size = CheckboxSize.Medium,
  className,
  onGreen = false,
}: CheckboxProps) {
  const borderClass = onGreen
    ? "border-white"
    : checked
      ? "border-green"
      : error
        ? "border-red-500"
        : "border-zinc-400";

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      disabled={disabled}
      onPress={() => onChange?.(!checked)}
      className={cn("flex-row items-start", className)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
    >
      <View
        className={cn(
          "rounded border items-center justify-center",
          boxClasses[size],
          borderClass,
          disabled && "opacity-60",
          checked && !onGreen ? "bg-green" : "bg-white",
        )}
      >
        {checked && (
          <Check
            size={iconSizes[size]}
            color={onGreen ? colors.green : "#fff"}
            strokeWidth={3}
          />
        )}
      </View>
      {label ? (
        <View className="flex-1">
          <InlineLabelMarkdownWrapper
            small={smallLabel[size]}
            color={onGreen ? "#fff" : undefined}
          >
            {label}
          </InlineLabelMarkdownWrapper>
        </View>
      ) : null}
    </TouchableOpacity>
  );
}
