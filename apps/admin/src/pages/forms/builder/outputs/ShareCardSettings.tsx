import type { FormSchema } from "@alliance/common/forms/form-schema";
import {
  DEFAULT_PROJECT_LABEL,
  DEFAULT_SHARE_CARD_BACKGROUNDS,
  type ShareCard,
} from "@alliance/common/forms/share-card";
import { shareCardProjectFields } from "@alliance/common/forms/share-card-validate";
import { Input } from "../../../../ui/Input";
import { Select } from "../../../../ui/Select";
import { CheckboxField, Field } from "../../../../ui/templates/Form";
import { InspectorGroup } from "../kit/InspectorGroup";

const NEW_CARD: ShareCard = {
  headline: "",
  callToAction: "Join me",
  backgrounds: DEFAULT_SHARE_CARD_BACKGROUNDS,
};

const VARIABLES_HELP = "Takes variables, like #{tasksDone}.";

export function ShareCardSettings({
  schema,
  onChange,
}: {
  schema: FormSchema;
  onChange: (shareCard: ShareCard | undefined) => void;
}) {
  const card = schema.shareCard;
  const projectFields = shareCardProjectFields(schema);
  const update = (changes: Partial<ShareCard>) =>
    card && onChange({ ...card, ...changes });
  const text = (params: {
    label: string;
    value: string | undefined;
    help: string;
    set: (value: string) => void;
  }) => (
    <Field label={params.label} help={params.help}>
      {(control) => (
        <Input
          {...control}
          type="text"
          value={params.value ?? ""}
          onChange={(event) => params.set(event.target.value)}
        />
      )}
    </Field>
  );

  return (
    <InspectorGroup title="Share card">
      <CheckboxField
        label="Offer a share card"
        help="Members copy a link to their card on the completion screen; its preview is the card. A link keeps showing the card it was copied with."
        checked={card !== undefined}
        onChange={(event) =>
          onChange(event.target.checked ? NEW_CARD : undefined)
        }
      />
      {card && (
        <>
          {text({
            label: "Headline",
            value: card.headline,
            help: VARIABLES_HELP,
            set: (headline) => update({ headline }),
          })}
          {text({
            label: "Caption",
            value: card.caption,
            help: `Shown beside the faces of members who acted alongside them. ${VARIABLES_HELP}`,
            set: (caption) => update({ caption: caption || undefined }),
          })}
          <Field
            label="Project"
            help="The update-cards question whose answer the card shows."
          >
            {(control) => (
              <Select
                {...control}
                value={card.projectFieldId ?? ""}
                onChange={(event) =>
                  update({ projectFieldId: event.target.value || undefined })
                }
              >
                <option value="">No project</option>
                {projectFields.map((field) => (
                  <option key={field.id} value={field.id}>
                    {field.label || field.id}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          {card.projectFieldId !== undefined &&
            text({
              label: "Project label",
              value: card.projectLabel,
              help: `Left empty, it reads "${DEFAULT_PROJECT_LABEL}".`,
              set: (projectLabel) =>
                update({ projectLabel: projectLabel || undefined }),
            })}
          {text({
            label: "Call to action",
            value: card.callToAction,
            help: VARIABLES_HELP,
            set: (callToAction) => update({ callToAction }),
          })}
        </>
      )}
    </InspectorGroup>
  );
}
