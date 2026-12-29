import type {
  Contribution,
  PersonalSentence,
} from "@alliance/common/forms/contribution";
import Button, { ButtonVariant } from "../../../../ui/Button";
import { Field } from "../../../../ui/templates/Form";
import { Textarea } from "../../../../ui/Textarea";
import { PersonalSentenceEditor } from "./PersonalSentenceEditor";

const EMPTY_SENTENCE: PersonalSentence = { text: "", details: [] };

/** What a card tells members they did: sentences made from their own answers, and one for members none of those fit. */
export function ContributionEditor({
  actionId,
  contribution,
  onChange,
}: {
  /** The card's task. */
  actionId: number;
  contribution: Contribution | undefined;
  onChange: (contribution: Contribution | undefined) => void;
}) {
  const text = contribution?.text ?? "";
  const personal = contribution?.personal ?? [];
  const update = (next: { text: string; personal: PersonalSentence[] }) =>
    onChange(
      next.text || next.personal.length > 0
        ? {
            text: next.text,
            ...(next.personal.length > 0 && { personal: next.personal }),
          }
        : undefined,
    );

  return (
    <div className="flex flex-col gap-3">
      {personal.map((sentence, index) => (
        <PersonalSentenceEditor
          key={index}
          actionId={actionId}
          sentence={sentence}
          onChange={(next) =>
            update({
              text,
              personal: personal.map((other, at) =>
                at === index ? next : other,
              ),
            })
          }
          onRemove={() =>
            update({ text, personal: personal.filter((_, at) => at !== index) })
          }
        />
      ))}
      <Button
        variant={ButtonVariant.Ghost}
        size="small"
        onClick={() =>
          update({ text, personal: [...personal, EMPTY_SENTENCE] })
        }
      >
        Add personal sentence
      </Button>
      <Field
        label="Sentence for everyone else"
        help="Shown to members who completed this task but whom no personal sentence fits. Left empty, their card shows the update's text."
      >
        {(control) => (
          <Textarea
            {...control}
            rows={2}
            value={text}
            onChange={(event) => update({ text: event.target.value, personal })}
          />
        )}
      </Field>
    </div>
  );
}
