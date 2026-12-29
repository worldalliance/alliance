import { elementInternalDescriptor } from "@alliance/common/forms/element-descriptors";
import type {
  AnyField,
  FormSchema,
  OutputViewSchema,
} from "@alliance/common/forms/form-schema";
import { outputFieldPublicToggle, taskFlow } from "@alliance/shared/lib/copy";
import Badge from "../../../../ui/Badge";
import Button, { ButtonVariant } from "../../../../ui/Button";
import { cn } from "../../../../ui/cn";
import { Input } from "../../../../ui/Input";
import { Select } from "../../../../ui/Select";
import { CheckboxField, Field } from "../../../../ui/templates/Form";
import { PaneHeader } from "../../../../ui/templates/Workspace";
import { InspectorGroup } from "../kit/InspectorGroup";
import { HEADER_TRUNCATES } from "../paneHeader";
import { VIEW_LAYOUTS } from "./outputSelection";

const HEADER = cn(HEADER_TRUNCATES, "z-20 bg-canvas");

/** What the member sees and is asked on the success screen, for the whole form. */
function SuccessScreenSettings({
  schema,
  onSchemaChange,
}: {
  schema: FormSchema;
  onSchemaChange: (schema: FormSchema) => void;
}) {
  return (
    <InspectorGroup title="Success screen">
      <Field
        label="Caption"
        help={
          <>
            Shown under &ldquo;{taskFlow.complete}&rdquo;. Left empty, it reads
            &ldquo;{taskFlow.completeUpdate}&rdquo;
          </>
        }
      >
        {(control) => (
          <Input
            {...control}
            type="text"
            value={schema.completionSubtitle ?? ""}
            onChange={(event) =>
              onSchemaChange({
                ...schema,
                completionSubtitle: event.target.value || undefined,
              })
            }
          />
        )}
      </Field>
      <CheckboxField
        label="Ask about sharing here"
        help={
          <>
            One &ldquo;{outputFieldPublicToggle.hidePublicly}&rdquo; checkbox
            for the whole output view, instead of one below each output
            question.
          </>
        }
        checked={schema.askSharingOnCompletion ?? false}
        onChange={(event) =>
          onSchemaChange({
            ...schema,
            askSharingOnCompletion: event.target.checked || undefined,
          })
        }
      />
    </InspectorGroup>
  );
}

/** What the inspector says when "All output views" is selected. */
export function AllViewsInspector({
  schema,
  onSchemaChange,
  outputFields,
}: {
  schema: FormSchema;
  onSchemaChange: (schema: FormSchema) => void;
  outputFields: AnyField[];
}) {
  return (
    <>
      <PaneHeader title="All output views" className={HEADER} />
      <div className="flex flex-col gap-5 px-card py-4">
        <SuccessScreenSettings
          schema={schema}
          onSchemaChange={onSchemaChange}
        />
        <InspectorGroup title="Current output fields">
          {outputFields.length > 0 ? (
            <ul
              aria-label="Current output fields"
              className="flex flex-wrap gap-1.5"
            >
              {outputFields.map((field) => (
                <li key={field.id}>
                  <Badge>{elementInternalDescriptor(field)}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-fg-muted">
              No output fields selected yet. Mark questions as output fields on
              the Form tab.
            </p>
          )}
        </InspectorGroup>
      </div>
    </>
  );
}

/** One view's title and layout, and removing it. */
export function ViewInspector({
  schema,
  onSchemaChange,
  view,
  onUpdate,
  onRemove,
  isLast,
}: {
  schema: FormSchema;
  onSchemaChange: (schema: FormSchema) => void;
  view: OutputViewSchema;
  onUpdate: (updates: Partial<OutputViewSchema>) => void;
  onRemove: () => void;
  isLast: boolean;
}) {
  return (
    <>
      <PaneHeader title={view.title || "Untitled view"} className={HEADER} />
      <div className="flex flex-col gap-5 px-card py-4">
        <Field label="View title">
          {(control) => (
            <Input
              {...control}
              type="text"
              value={view.title || ""}
              onChange={(event) => onUpdate({ title: event.target.value })}
              placeholder="Output view title"
            />
          )}
        </Field>
        <Field label="Layout">
          {(control) => (
            <Select
              {...control}
              value={view.type || "default"}
              onChange={(event) => {
                const layout = VIEW_LAYOUTS.find(
                  (candidate) => candidate.value === event.target.value,
                );
                if (layout) onUpdate({ type: layout.value });
              }}
            >
              {VIEW_LAYOUTS.map((layout) => (
                <option key={layout.value} value={layout.value}>
                  {layout.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <SuccessScreenSettings
          schema={schema}
          onSchemaChange={onSchemaChange}
        />
        <InspectorGroup>
          <div className="flex flex-col items-start gap-1.5">
            <Button
              variant={ButtonVariant.DangerOutline}
              disabled={isLast}
              onClick={onRemove}
            >
              Remove view
            </Button>
            {isLast && (
              <p className="text-caption text-fg-muted">
                The last output view can't be removed.
              </p>
            )}
          </div>
        </InspectorGroup>
      </div>
    </>
  );
}
