import type {
  ContributionDetail,
  ContributionQuestion,
  PersonalSentence,
} from "@alliance/common/forms/contribution";
import type { AnyField } from "@alliance/common/forms/form-schema";
import { useFormQuestionFieldsMap } from "@alliance/shared/lib/useFormSchema";
import { useMemo } from "react";
import { useAllActions } from "../../../../lib/useAllActions";
import Button, { ButtonVariant } from "../../../../ui/Button";
import { Select } from "../../../../ui/Select";
import { Field } from "../../../../ui/templates/Form";
import { Textarea } from "../../../../ui/Textarea";
import {
  DETAIL_FORM_LABELS,
  findQuestion,
  taskQuestions,
  type TaskQuestion,
} from "./contributionQuestions";

const NO_FIELDS: readonly AnyField[] = [];
const NO_QUESTION: ContributionQuestion = { fieldIds: [""] };

const replaceAt = <T,>(items: readonly T[], index: number, next: T): T[] =>
  items.map((item, at) => (at === index ? next : item));
const removeAt = <T,>(items: readonly T[], index: number): T[] =>
  items.filter((_, at) => at !== index);

export function PersonalSentenceEditor({
  actionId,
  sentence,
  onChange,
  onRemove,
}: {
  actionId: number;
  sentence: PersonalSentence;
  onChange: (sentence: PersonalSentence) => void;
  onRemove: () => void;
}) {
  const { text, details, when } = sentence;
  const { allActions } = useAllActions();
  const formOf = (id: number | undefined) =>
    allActions.find((action) => action.id === (id ?? actionId))?.taskFormId ??
    0;
  const asked = [
    NO_QUESTION,
    ...details.flatMap(({ questions }) => questions),
    ...(when ? [when.question] : []),
  ];
  const { byForm, retryFailed } = useFormQuestionFieldsMap([
    ...new Set(asked.map((question) => formOf(question.actionId))),
  ]);
  const questionsOf = (id: number | undefined) =>
    taskQuestions(byForm[formOf(id)] ?? NO_FIELDS);
  const tasks = useMemo(
    () => allActions.filter(({ taskFormId }) => taskFormId !== null),
    [allActions],
  );
  const pickerProps = { actionId, tasks, questionsOf, onRetry: retryFailed };
  const setDetail = (index: number, next: ContributionDetail) =>
    onChange({ ...sentence, details: replaceAt(details, index, next) });

  return (
    <div className="flex flex-col gap-3 border-l border-line pl-3">
      <Field
        label="Personal sentence"
        help="Write {1} for detail 1, or {1 test/tests} to add its noun. A part in [ ] is left out when its detail is missing."
      >
        {(control) => (
          <Textarea
            {...control}
            rows={3}
            value={text}
            placeholder="You donated food[ to {1}]."
            onChange={(event) =>
              onChange({ ...sentence, text: event.target.value })
            }
          />
        )}
      </Field>
      {details.map((detail, index) => (
        <DetailEditor
          key={index}
          name={`Detail ${index + 1}`}
          detail={detail}
          pickerProps={pickerProps}
          onChange={(next) => setDetail(index, next)}
          onRemove={() =>
            onChange({ ...sentence, details: removeAt(details, index) })
          }
        />
      ))}
      <Button
        variant={ButtonVariant.Ghost}
        size="small"
        disabled={!questionsOf(undefined).some(({ forms }) => forms.length > 0)}
        onClick={() => {
          const first = questionsOf(undefined).find(
            ({ forms }) => forms.length > 0,
          );
          if (!first) return;
          onChange({
            ...sentence,
            details: [
              ...details,
              { form: first.forms[0], questions: [{ fieldIds: first.ids }] },
            ],
          });
        }}
      >
        Add detail
      </Button>
      {when ? (
        <>
          <QuestionPicker
            {...pickerProps}
            name="Only for members who answered"
            question={when.question}
            accepts={({ choices }) => choices.length > 0}
            onChange={(question, picked) =>
              onChange({
                ...sentence,
                when: { question, choice: picked?.choices[0]?.value ?? "" },
              })
            }
          />
          <Field label="With">
            {(control) => (
              <Select
                {...control}
                value={when.choice}
                onChange={(event) =>
                  onChange({
                    ...sentence,
                    when: { ...when, choice: event.target.value },
                  })
                }
              >
                {findQuestion(
                  questionsOf(when.question.actionId),
                  when.question,
                )?.choices.map(({ label, value }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Button
            variant={ButtonVariant.Ghost}
            size="small"
            onClick={() => onChange({ text, details })}
          >
            Show whatever they answered
          </Button>
        </>
      ) : (
        <Button
          variant={ButtonVariant.Ghost}
          size="small"
          disabled={
            !questionsOf(undefined).some(({ choices }) => choices.length > 0)
          }
          onClick={() => {
            const first = questionsOf(undefined).find(
              ({ choices }) => choices.length > 0,
            );
            if (!first) return;
            onChange({
              ...sentence,
              when: {
                question: { fieldIds: first.ids },
                choice: first.choices[0].value,
              },
            });
          }}
        >
          Show only for an answer
        </Button>
      )}
      <Button variant={ButtonVariant.Ghost} size="small" onClick={onRemove}>
        Remove sentence
      </Button>
    </div>
  );
}

type PickerProps = {
  /** The card's task. */
  actionId: number;
  tasks: { id: number; name: string }[];
  questionsOf: (actionId: number | undefined) => TaskQuestion[];
  onRetry: () => void;
};

function DetailEditor({
  name,
  detail,
  pickerProps,
  onChange,
  onRemove,
}: {
  name: string;
  detail: ContributionDetail;
  pickerProps: PickerProps;
  onChange: (detail: ContributionDetail) => void;
  onRemove: () => void;
}) {
  const { form, questions } = detail;
  const [first] = questions;
  const forms =
    findQuestion(pickerProps.questionsOf(first.actionId), first)?.forms ?? [];
  return (
    <>
      {questions.map((question, index) => (
        <QuestionPicker
          key={index}
          {...pickerProps}
          name={index === 0 ? name : `${name}, or else`}
          question={question}
          accepts={(candidate) =>
            index === 0
              ? candidate.forms.length > 0
              : candidate.forms.includes(form)
          }
          onChange={(next, picked) =>
            onChange({
              form:
                !picked || picked.forms.includes(form) ? form : picked.forms[0],
              questions: replaceAt(questions, index, next),
            })
          }
          onRemove={
            index === 0
              ? onRemove
              : () => onChange({ form, questions: removeAt(questions, index) })
          }
        />
      ))}
      <Field label={`${name} shows`}>
        {(control) => (
          <Select
            {...control}
            value={form}
            onChange={(event) => {
              const next = forms.find((value) => value === event.target.value);
              if (next) onChange({ form: next, questions });
            }}
          >
            {(forms.includes(form) ? forms : [form]).map((value) => (
              <option key={value} value={value}>
                {DETAIL_FORM_LABELS[value]}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Button
        variant={ButtonVariant.Ghost}
        size="small"
        onClick={() =>
          onChange({
            form,
            questions: [...questions, { ...first, ...NO_QUESTION }],
          })
        }
      >
        Look somewhere else too
      </Button>
    </>
  );
}

function QuestionPicker({
  actionId,
  tasks,
  questionsOf,
  onRetry,
  name,
  question,
  accepts,
  onChange,
  onRemove,
}: PickerProps & {
  name: string;
  question: ContributionQuestion;
  accepts: (question: TaskQuestion) => boolean;
  /** `picked` is undefined while a task has been chosen but no question of it. */
  onChange: (
    question: ContributionQuestion,
    picked: TaskQuestion | undefined,
  ) => void;
  onRemove?: () => void;
}) {
  const [firstId] = question.fieldIds;
  const questions = questionsOf(question.actionId).filter(accepts);
  const picked = findQuestion(questions, question);
  return (
    <div className="flex flex-col gap-1.5">
      <Field label={name}>
        {(control) => (
          <Select
            {...control}
            value={picked?.ids[0] ?? firstId}
            onFocus={questions.length === 0 ? onRetry : undefined}
            onChange={(event) => {
              const next = questions.find(
                ({ ids }) => ids[0] === event.target.value,
              );
              if (next) onChange({ ...question, fieldIds: next.ids }, next);
            }}
          >
            {!picked && (
              <option value={firstId}>
                {firstId ? "Missing question" : "Choose a question…"}
              </option>
            )}
            {questions.map(({ ids, label }) => (
              <option key={ids[0]} value={ids[0]}>
                {ids.length > 1
                  ? `${label} (asked in ${ids.length} places)`
                  : label}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Select
        aria-label={`Task asking ${name}`}
        value={String(question.actionId ?? actionId)}
        onChange={(event) => {
          const id = Number(event.target.value);
          onChange(
            { ...(id !== actionId && { actionId: id }), ...NO_QUESTION },
            undefined,
          );
        }}
      >
        <option value={String(actionId)}>This card&apos;s task</option>
        {tasks
          .filter(({ id }) => id !== actionId)
          .map((task) => (
            <option key={task.id} value={String(task.id)}>
              {task.name}
            </option>
          ))}
      </Select>
      {onRemove && (
        <Button variant={ButtonVariant.Ghost} size="small" onClick={onRemove}>
          Remove
        </Button>
      )}
    </div>
  );
}
