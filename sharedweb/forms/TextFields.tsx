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
import TextareaAutosize from "react-textarea-autosize";
import CharacterLimitNotice from "../ui/CharacterLimitNotice";
import LargeCheckbox from "../ui/LargeCheckbox";
import { deviceStorage } from "./deviceStorage";
import {
  type FieldInputProps,
  fieldInputClassName,
  RenderLabel,
  sharedInputClasses,
  useQuestionLabelId,
  ValidationMessage,
} from "./fieldParts";
import { textareaMinRows } from "./textareaMinRows";

const singleLineInputProps = (field: TextField | EmailField | DateField) => {
  switch (field.kind) {
    case "text":
      return {
        type: "text",
        placeholder: field.placeholder,
        normal:
          "border border-zinc-300 focus:ring-1 focus:ring-green focus:border-transparent",
        error:
          "border border-red-500 focus:ring-1 focus:ring-red-500 focus:border-transparent",
      };
    case "email":
      return { type: "email", placeholder: "example@email.com" };
    case "date":
      return { type: "date" };
    default:
      throw new Error(`unknown kind: ${field satisfies never}`);
  }
};

export function SingleLineInputField({
  field,
  value,
  onChange,
  disabled,
  errorMessage,
  labelRightAddon,
  isOutputView,
  hideLabel,
  required,
}: FieldInputProps<TextField | EmailField | DateField>) {
  const labelId = useQuestionLabelId(field);
  const hasError = errorMessage !== null;
  const { type, placeholder, normal, error } = singleLineInputProps(field);
  return (
    <div className="space-y-1">
      <RenderLabel
        field={field}
        labelId={labelId}
        error={errorMessage}
        labelRightAddon={labelRightAddon}
        isOutputView={isOutputView}
        hideLabel={hideLabel}
        required={required}
      />
      <input
        aria-labelledby={labelId}
        type={type}
        value={(value as string) ?? ""}
        onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        required={required}
        disabled={disabled}
        aria-invalid={hasError}
        className={fieldInputClassName({
          base: sharedInputClasses,
          hasError,
          normal,
          error,
        })}
        placeholder={placeholder}
      />
      <ValidationMessage message={errorMessage} />
    </div>
  );
}

export function TextareaInputField({
  field,
  value,
  onChange,
  disabled,
  errorMessage,
  labelRightAddon,
  isOutputView,
  isPreview,
  hideLabel,
  required,
}: FieldInputProps<TextareaField> & { isPreview?: boolean }) {
  const labelId = useQuestionLabelId(field);
  const hasError = errorMessage !== null;
  return (
    <div className="space-y-1">
      <RenderLabel
        field={field}
        labelId={labelId}
        error={errorMessage}
        labelRightAddon={labelRightAddon}
        isOutputView={isOutputView}
        hideLabel={hideLabel}
        required={required}
      />
      <TextareaAutosize
        aria-labelledby={labelId}
        minRows={textareaMinRows({
          rows: field.rows,
          disabled,
          isPreview,
        })}
        translate="no"
        maxLength={field.maxLength}
        value={(value as string) ?? ""}
        onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        required={required}
        disabled={disabled}
        aria-invalid={hasError}
        className={fieldInputClassName({
          base: sharedInputClasses + " resize-none overflow-hidden notranslate",
          hasError,
        })}
        placeholder={field.placeholder}
      />
      <ValidationMessage message={errorMessage} />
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
    </div>
  );
}

function GroupChatPicks({ fieldId }: { fieldId: string }) {
  const picker = useGroupChatPicker(fieldId, deviceStorage);
  if (!picker) return null;
  return (
    <div className="space-y-2">
      {picker.groups.length > 1 && (
        <fieldset className="space-y-2 pt-1">
          <legend className="mb-1 font-medium">Send to</legend>
          {picker.groups.map(({ id, name, picked }) => (
            <LargeCheckbox
              key={id}
              label={name}
              checked={picked}
              onChange={() => picker.toggle(id)}
            />
          ))}
        </fieldset>
      )}
      <p className="text-sm text-zinc-600">{groupChatNote(picker)}</p>
    </div>
  );
}

export function NumberInputField({
  field,
  value,
  onChange,
  disabled,
  errorMessage,
  labelRightAddon,
  isOutputView,
  hideLabel,
  required,
}: FieldInputProps<NumberField>) {
  const labelId = useQuestionLabelId(field);
  const hasError = errorMessage !== null;
  const { text, onType, onCommit } = useNumberText({ field, value, onChange });
  const numberStep = field.allowDecimals ? "any" : (field.step ?? 1);
  // The browser checks and steps the box's text, not the answer, so the range
  // reaches to text just past it whose rounded answer is within it.
  const roundsUpToMin =
    field.min !== undefined &&
    Number(text) < field.min &&
    Number(value) >= field.min;
  const roundsDownToMax =
    field.max !== undefined &&
    Number(text) > field.max &&
    Number(value) <= field.max;
  return (
    <div className="space-y-1">
      <RenderLabel
        field={field}
        labelId={labelId}
        error={errorMessage}
        labelRightAddon={labelRightAddon}
        isOutputView={isOutputView}
        hideLabel={hideLabel}
        required={required}
      />
      <input
        aria-labelledby={labelId}
        type="number"
        value={text}
        onChange={onChange ? (e) => onType(e.target.value) : undefined}
        onBlur={onCommit}
        onKeyDown={(e) => {
          // Enter submits without a blur.
          if (e.key === "Enter") onCommit();
        }}
        required={required}
        disabled={disabled}
        min={roundsUpToMin ? text : field.min}
        max={roundsDownToMax ? text : field.max}
        step={numberStep}
        aria-invalid={hasError}
        className={fieldInputClassName({ base: sharedInputClasses, hasError })}
      />
      <ValidationMessage message={errorMessage} />
    </div>
  );
}
