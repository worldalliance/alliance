import { RadioDisplay } from "@alliance/common/forms/action-cards";
import type { RadioField } from "@alliance/common/forms/form-schema";
import Button, { ButtonVariant } from "../../../../ui/Button";
import { CheckboxField } from "../../../../ui/templates/Form";
import { InspectorGroup } from "../kit/InspectorGroup";
import { AddItemButton } from "../kit/ItemList";
import { ActionCardOptions } from "./ActionCardOptions";
import {
  DuplicateOptionsWarning,
  RequiredToggle,
  duplicateOptionValues,
} from "./CommonControls";
import { FieldLabelEditor } from "./FieldLabelEditor";
import { FieldWrapper } from "./FieldWrapper";
import {
  DefaultChoice,
  OptionLabelInput,
  OptionSection,
  OptionValueInput,
} from "./OptionRows";
import {
  DefaultKind,
  editOption,
  newOption,
  removeOption,
  type OptionDefaults,
} from "./optionRules";
import type { BaseFieldProps } from "./types";

export function EditableRadioField({
  field,
  onUpdate,
  previousFields,
  laterFields,
}: BaseFieldProps<RadioField>) {
  const options = field.options ?? [];
  const duplicates = duplicateOptionValues(options);
  const defaults: OptionDefaults = {
    kind: DefaultKind.One,
    value: field.defaultValue,
  };
  const cards = field.display === RadioDisplay.ActionCards;
  const choiceOptions = (
    <>
      {options.length > 0 && (
        <OptionSection
          label="Options"
          options={options}
          indices={options.map((_, index) => index)}
          onReorder={(next) => onUpdate({ options: next })}
          onRemove={(index) =>
            onUpdate(removeOption({ options, index, defaults }))
          }
        >
          {(index) => (
            <>
              <OptionLabelInput
                value={options[index].label}
                onChange={(label) =>
                  onUpdate(
                    editOption({
                      options,
                      index,
                      updates: { label },
                      defaults,
                    }),
                  )
                }
              />
              <div className="flex items-center gap-2">
                <OptionValueInput
                  value={options[index].value}
                  duplicate={duplicates.has(options[index].value)}
                  onChange={(value) =>
                    onUpdate(
                      editOption({
                        options,
                        index,
                        updates: { value },
                        defaults,
                      }),
                    )
                  }
                />
                <DefaultChoice
                  kind={DefaultKind.One}
                  group={`${field.id}-default`}
                  checked={field.defaultValue === options[index].value}
                  onChange={() =>
                    onUpdate({ defaultValue: options[index].value })
                  }
                />
              </div>
            </>
          )}
        </OptionSection>
      )}
      <DuplicateOptionsWarning duplicates={duplicates} />
      <div className="flex flex-wrap gap-2">
        <AddItemButton
          onClick={() =>
            onUpdate({ options: [...options, newOption(options.length)] })
          }
        >
          Add option
        </AddItemButton>
        <Button
          variant={ButtonVariant.Ghost}
          size="small"
          disabled={field.defaultValue == null}
          onClick={() => onUpdate({ defaultValue: null })}
        >
          Clear default
        </Button>
      </div>
    </>
  );

  return (
    <FieldWrapper
      field={field}
      onUpdate={onUpdate}
      previousFields={previousFields}
      laterFields={laterFields}
    >
      <InspectorGroup>
        <FieldLabelEditor
          value={field.label}
          onChange={(v) => onUpdate({ label: v })}
        />
        <RequiredToggle
          checked={field.required}
          onChange={(checked) => onUpdate({ required: checked })}
        />
        <CheckboxField
          label="Randomize options"
          checked={!!field.randomizeOptions}
          onChange={(event) =>
            onUpdate({ randomizeOptions: event.target.checked })
          }
        />
      </InspectorGroup>

      <InspectorGroup title="Options">
        <CheckboxField
          label="Show as update cards"
          help="Each option is a task with an update, shown as a card with its latest update."
          checked={cards}
          onChange={(event) =>
            onUpdate({
              display: event.target.checked
                ? RadioDisplay.ActionCards
                : undefined,
            })
          }
        />
        {cards && (
          <>
            <CheckboxField
              label="Show what the member did"
              help="Each card has sentences to write about what the member did, filled in from their own answers."
              checked={!!field.showContributions}
              onChange={(event) =>
                onUpdate({ showContributions: event.target.checked })
              }
            />
            <CheckboxField
              label="Add a favorite button"
              help="The member picks one card as their favorite, which is the answer. Without it, the cards are for browsing and the question can't be required."
              checked={!!field.favoriteButton}
              onChange={(event) =>
                onUpdate({ favoriteButton: event.target.checked })
              }
            />
          </>
        )}
        {cards ? (
          <ActionCardOptions
            options={options}
            showContributions={!!field.showContributions}
            onChange={(next) => onUpdate({ options: next })}
          />
        ) : (
          choiceOptions
        )}
      </InspectorGroup>
    </FieldWrapper>
  );
}
