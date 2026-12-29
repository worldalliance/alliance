import type {
  DateField,
  EmailField,
  NumberField,
  TextareaField,
  TextField,
} from "@alliance/common/forms/form-schema";
import { groupChatNote } from "@alliance/shared/forms/groupChatNote";
import { useGroupChatPicker } from "@alliance/shared/forms/groupChatPicks";
import { useNumberText } from "@alliance/shared/forms/useNumberText";
import { cn } from "@alliance/shared/styles/util";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useLocales } from "expo-localization";
import { TextInput, type TextInputProps, View } from "react-native";
import CharacterLimitNotice from "../system/CharacterLimitNotice";
import Checkbox from "../system/Checkbox";
import Text, { FontWeight } from "../system/Text";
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
      {field.postToGroupChat && !disabled && !isOutputView && (
        <GroupChatPicks fieldId={field.id} />
      )}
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

function GroupChatPicks({ fieldId }: { fieldId: string }) {
  const picker = useGroupChatPicker(fieldId, AsyncStorage);
  if (!picker) return null;
  return (
    <View className="mt-2 gap-2">
      {picker.groups.length > 1 && (
        <>
          <Text weight={FontWeight.Medium}>Send to</Text>
          {picker.groups.map(({ id, name, picked }) => (
            <Checkbox
              key={id}
              label={name}
              checked={picked}
              onChange={() => picker.toggle(id)}
            />
          ))}
        </>
      )}
      <Text className="text-sm text-zinc-600">{groupChatNote(picker)}</Text>
    </View>
  );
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
