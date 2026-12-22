import type {
  DateField,
  EmailField,
  NumberField,
  TextareaField,
  TextField,
} from "@alliance/common/forms/form-schema";
import { useGroupChatNote } from "@alliance/shared/forms/groupChatNote";
import { useNumberText } from "@alliance/shared/forms/useNumberText";
import { cn } from "@alliance/shared/styles/util";
import { useLocales } from "expo-localization";
import { TextInput, type TextInputProps, View } from "react-native";
import CharacterLimitNotice from "../system/CharacterLimitNotice";
import Text from "../system/Text";
import { fieldAccessibilityLabel } from "./fieldAccessibilityLabel";
import {
  type FieldInputProps,
  inputClasses,
  RenderLabel,
  renderValidationMessage,
} from "./fieldParts";

const TEXTAREA_LINE_HEIGHT = 24;
const TEXTAREA_VERTICAL_PADDING = 12;

const singleLineInputProps = (
  field: TextField | EmailField | DateField,
): TextInputProps => {
  switch (field.kind) {
    case "text":
      return { placeholder: field.placeholder };
    case "email":
      return {
        placeholder: "example@email.com",
        autoCapitalize: "none",
        keyboardType: "email-address",
      };
    case "date":
      return { placeholder: "YYYY-MM-DD" };
    default:
      throw new Error(`unknown kind: ${field satisfies never}`);
  }
};

export function SingleLineInputField({
  field,
  value,
  onChange,
  onFocus,
  disabled,
  errorMessage,
  isOutputView,
  hideLabel,
  required,
}: FieldInputProps<TextField | EmailField | DateField>) {
  const inputBase = inputClasses({ hasError: errorMessage !== null, disabled });
  return (
    <View>
      <RenderLabel
        field={field}
        isOutputView={isOutputView}
        hideLabel={hideLabel}
        required={required}
      />
      <TextInput
        {...singleLineInputProps(field)}
        accessibilityLabel={fieldAccessibilityLabel(field)}
        className={inputBase}
        value={(value as string) ?? ""}
        onChangeText={(text) => onChange?.(text)}
        onFocus={onFocus}
        placeholderTextColor="#9ca3af"
        editable={!disabled}
      />
      {renderValidationMessage(errorMessage)}
    </View>
  );
}

export function TextareaInputField({
  field,
  value,
  onChange,
  onFocus,
  disabled,
  errorMessage,
  isOutputView,
  hideLabel,
  required,
}: FieldInputProps<TextareaField>) {
  const inputBase = inputClasses({ hasError: errorMessage !== null, disabled });
  const rows = disabled ? 1 : field.rows || 3;
  return (
    <View>
      <RenderLabel
        field={field}
        isOutputView={isOutputView}
        hideLabel={hideLabel}
        required={required}
      />
      <TextInput
        accessibilityLabel={fieldAccessibilityLabel(field)}
        className={cn(inputBase, "text-base")}
        style={{
          lineHeight: TEXTAREA_LINE_HEIGHT,
          paddingVertical: TEXTAREA_VERTICAL_PADDING,
          minHeight:
            rows * TEXTAREA_LINE_HEIGHT + TEXTAREA_VERTICAL_PADDING * 2,
        }}
        value={(value as string) ?? ""}
        onChangeText={(text) => onChange?.(text)}
        onFocus={onFocus}
        placeholder={field.placeholder}
        placeholderTextColor="#9ca3af"
        editable={!disabled}
        multiline
        textAlignVertical="top"
        scrollEnabled={false}
        maxLength={field.maxLength}
      />
      {field.postToGroupChat && !disabled && !isOutputView && <GroupChatNote />}
      {field.maxLength && (
        <CharacterLimitNotice
          value={(value as string) ?? ""}
          max={field.maxLength}
          readOnly={disabled}
        />
      )}
      {renderValidationMessage(errorMessage)}
    </View>
  );
}

function GroupChatNote() {
  const note = useGroupChatNote();
  return note && <Text className="mt-1 text-sm text-zinc-600">{note}</Text>;
}

export function NumberInputField({
  field,
  value,
  onChange,
  onFocus,
  disabled,
  errorMessage,
  isOutputView,
  hideLabel,
  required,
}: FieldInputProps<NumberField>) {
  const inputBase = inputClasses({ hasError: errorMessage !== null, disabled });
  const { text, onType, onCommit } = useNumberText({ field, value, onChange });
  // Other separators only go with digits this box can't read.
  const separator = useLocales()[0].decimalSeparator === "," ? "," : ".";
  return (
    <View>
      <RenderLabel
        field={field}
        isOutputView={isOutputView}
        hideLabel={hideLabel}
        required={required}
      />
      <TextInput
        accessibilityLabel={fieldAccessibilityLabel(field)}
        className={inputBase}
        value={text.replace(".", separator)}
        onChangeText={(typed) => {
          const next = typed
            .trim()
            .replace(separator, ".")
            .replace(/e[-+]?$/i, "");
          if (
            !/^[-+]?(\d*\.?\d*|(\d+\.?\d*|\.\d+)e[-+]?\d+)$/i.test(next) ||
            Math.abs(Number(next)) === Infinity
          ) {
            return;
          }
          onType(next);
        }}
        onBlur={onCommit}
        onFocus={onFocus}
        keyboardType={field.allowDecimals ? "decimal-pad" : "numeric"}
        editable={!disabled}
      />
      {renderValidationMessage(errorMessage)}
    </View>
  );
}
