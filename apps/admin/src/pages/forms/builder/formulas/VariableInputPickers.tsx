import type { AnyField } from "@alliance/common/forms/form-schema";
import {
  inputSourceFormId,
  type FieldReadingInput,
  type VariableInput,
} from "@alliance/common/forms/variable-inputs";
import type { VariableFieldScope } from "@alliance/common/forms/variables";
import type { FormOption } from "@alliance/shared/lib/useFormsAdmin";
import { FormFieldsStatus } from "@alliance/shared/lib/useFormSchema";
import {
  FormPickerError,
  formFieldsErrorReason,
} from "../../../../components/FormPickerError";
import { Select } from "../../../../ui/Select";

export type InputSources = {
  /** Readable fields of a source form, or of this form for `undefined`. */
  fieldsFor: (sourceFormId: number | undefined) => AnyField[];
  /** Every question outside a list on a stored form, readable or not. */
  questionsFor: (sourceFormId: number) => AnyField[];
  statusOf: (sourceFormId: number) => FormFieldsStatus | undefined;
  /** Every form but this one. */
  forms: FormOption[];
  /** This form, once saved, for a count input counting its own answers. */
  ownForm: FormOption | undefined;
  /** False while `forms` is loading or failed to load. */
  formsLoaded: boolean;
  scope: VariableFieldScope;
};

export const fieldChoices = (
  input: FieldReadingInput,
  sources: InputSources,
) => {
  const { kind } = input;
  switch (kind) {
    case "field":
    case "list":
    case "sourceField":
    case "sourceList":
      return sources.fieldsFor(inputSourceFormId(input));
    case "aggregate":
      return sources
        .fieldsFor(input.sourceFormId)
        .filter((field) => field.kind === "multiselect");
    case "answeredCount":
      return sources.questionsFor(input.sourceFormId);
    default:
      throw new Error(`unknown input kind: ${kind satisfies never}`);
  }
};

export enum InputMode {
  Answers = "answers",
  Counts = "counts",
  Answered = "answered",
  Random = "random",
  MemberStat = "memberStat",
}

const KIND_INPUT_MODE: Record<VariableInput["kind"], InputMode> = {
  field: InputMode.Answers,
  list: InputMode.Answers,
  sourceField: InputMode.Answers,
  sourceList: InputMode.Answers,
  aggregate: InputMode.Counts,
  answeredCount: InputMode.Answered,
  random: InputMode.Random,
  memberStat: InputMode.MemberStat,
};

export const inputModeOfInput = (input: VariableInput): InputMode =>
  KIND_INPUT_MODE[input.kind];

export function InputModePicker({
  inputName,
  mode,
  countsAvailable,
  memberInputsAvailable,
  onChange,
}: {
  inputName: string;
  mode: InputMode;
  countsAvailable: boolean;
  memberInputsAvailable: boolean;
  onChange: (mode: InputMode) => void;
}) {
  return (
    <Select
      value={mode}
      aria-label={`What ${inputName} reads`}
      onChange={(event) =>
        onChange(
          Object.values(InputMode).find(
            (mode) => mode === event.target.value,
          ) ?? InputMode.Answers,
        )
      }
      className="w-56 shrink-0"
    >
      <option value={InputMode.Answers}>Answers</option>
      <option value={InputMode.Counts} disabled={!countsAvailable}>
        Aggregate counts
      </option>
      <option value={InputMode.Answered} disabled={!countsAvailable}>
        Members who answered
      </option>
      <option value={InputMode.Random} disabled={!memberInputsAvailable}>
        Random number (stable per member)
      </option>
      <option value={InputMode.MemberStat} disabled={!memberInputsAvailable}>
        Member stats
      </option>
    </Select>
  );
}

type SourceFormPickerProps = {
  inputName: string;
  sourceFormId: number | undefined;
  counting: boolean;
  sources: InputSources;
  onChange: (sourceFormId: number | undefined) => void;
};

export function SourceFormPicker({
  inputName,
  sourceFormId,
  counting,
  sources,
  onChange,
}: SourceFormPickerProps) {
  const forms =
    counting && sources.ownForm
      ? [sources.ownForm, ...sources.forms]
      : sources.forms;
  const listed =
    sourceFormId === undefined || forms.some(({ id }) => id === sourceFormId);
  const missing = !listed && sources.formsLoaded;
  return (
    <Select
      value={sourceFormId ?? ""}
      aria-label={`Form read by ${inputName}`}
      onChange={(event) =>
        onChange(
          event.target.value === "" ? undefined : Number(event.target.value),
        )
      }
      aria-invalid={missing ? true : undefined}
      className="w-64 shrink-0"
    >
      {!counting && <option value="">This form</option>}
      {!listed && (
        <option value={sourceFormId}>
          {missing
            ? `Missing form — #${sourceFormId}`
            : `Form #${sourceFormId}`}
        </option>
      )}
      {forms.map((form) => (
        <option key={form.id} value={form.id}>
          {form === sources.ownForm ? "This form's submissions" : form.title} (
          {form.displaySlug})
        </option>
      ))}
    </Select>
  );
}

const sourceStatus = (
  input: FieldReadingInput,
  sources: InputSources,
): FormFieldsStatus => {
  const sourceFormId = inputSourceFormId(input);
  return sourceFormId === undefined
    ? FormFieldsStatus.Ready
    : (sources.statusOf(sourceFormId) ?? FormFieldsStatus.Pending);
};

const unreadFieldLabel = (params: {
  input: FieldReadingInput;
  sources: InputSources;
  choices: AnyField[];
}): string => {
  const { input, sources, choices } = params;
  const status = sourceStatus(input, sources);
  switch (status) {
    case FormFieldsStatus.Pending:
      return "Loading questions…";
    case FormFieldsStatus.LoadFailed:
    case FormFieldsStatus.SchemaUnreadable:
      return input.fieldId === "" ? "Pick a question" : input.fieldId;
    case FormFieldsStatus.Ready:
      if (input.fieldId !== "") {
        return `Missing or unusable field — ${input.fieldId}`;
      }
      return input.kind === "aggregate" && choices.length === 0
        ? "No multiselect questions on this form"
        : "Pick a question";
    default:
      throw new Error(`unknown status: ${status satisfies never}`);
  }
};

export function SourceFormLoadError({
  sourceFormId,
  sources,
}: {
  sourceFormId: number | undefined;
  sources: InputSources;
}) {
  const reason =
    sourceFormId === undefined
      ? null
      : formFieldsErrorReason(sources.statusOf(sourceFormId));
  return reason && <FormPickerError reason={reason} />;
}

type FieldPickerProps = {
  inputName: string;
  input: FieldReadingInput;
  field: AnyField | undefined;
  choices: AnyField[];
  sources: InputSources;
  onPick: (field: AnyField) => void;
};

export function FieldPicker({
  inputName,
  input,
  field,
  choices,
  sources,
  onPick,
}: FieldPickerProps) {
  return (
    <Select
      value={input.fieldId}
      aria-label={`Field read by ${inputName}`}
      onChange={(event) => {
        const picked = choices.find(
          (candidate) => candidate.id === event.target.value,
        );
        if (picked) onPick(picked);
      }}
      aria-invalid={
        !field && sourceStatus(input, sources) !== FormFieldsStatus.Pending
          ? true
          : undefined
      }
      className="min-w-48 flex-1"
    >
      {/* Without a matching option, the browser displays the first eligible
          field. */}
      {!field && (
        <option value={input.fieldId}>
          {unreadFieldLabel({ input, sources, choices })}
        </option>
      )}
      {choices.map((candidate) => (
        <option key={candidate.id} value={candidate.id}>
          {candidate.label || "(no label)"} ({candidate.kind}) — {candidate.id}
        </option>
      ))}
    </Select>
  );
}
