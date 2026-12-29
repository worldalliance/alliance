import type { RadioField } from "@alliance/common/forms/form-schema";
import { useMemo } from "react";
import {
  ActionUpdateStatus,
  actionUpdateStatus,
} from "../../../../lib/actionUpdateStatus";
import { useAllActions } from "../../../../lib/useAllActions";
import { useAllActionUpdatesAdmin } from "../../../../lib/useAllActionUpdatesAdmin";
import { Select } from "../../../../ui/Select";
import { AddItemButton } from "../kit/ItemList";
import { ContributionEditor } from "./ContributionEditor";
import { OptionSection } from "./OptionRows";

type Option = RadioField["options"][number];

/**
 * The tasks an update-cards question shows, one card per option. Only tasks
 * with a published or scheduled update are offered, since a card shows one.
 */
export function ActionCardOptions({
  options,
  showContributions,
  onChange,
}: {
  options: Option[];
  /** Whether each card has a sentence to write about what the member did. */
  showContributions: boolean;
  onChange: (options: Option[]) => void;
}) {
  const actions = useAllActions();
  const updates = useAllActionUpdatesAdmin();
  const allActionsLoading = actions.allActionsLoading || updates.isPending;
  const allActionsLoadFailed = actions.allActionsLoadFailed || updates.isError;
  const allActions = useMemo(() => {
    const now = new Date();
    const updated = new Set(
      (updates.data ?? [])
        .filter(
          (update) =>
            actionUpdateStatus(update, now) !== ActionUpdateStatus.Draft,
        )
        .map(({ actionId }) => actionId),
    );
    return actions.allActions.filter(({ id }) => updated.has(id));
  }, [actions.allActions, updates.data]);
  const pick = (index: number, actionId: string) => {
    const action = allActions.find(({ id }) => String(id) === actionId);
    if (!action) return;
    onChange(
      options.map((option, at) =>
        at === index
          ? { label: action.name, value: String(action.id) }
          : option,
      ),
    );
  };
  return (
    <>
      {options.length > 0 && (
        <OptionSection
          label="Update cards"
          options={options}
          indices={options.map((_, index) => index)}
          onReorder={onChange}
          onRemove={(index) =>
            onChange(options.filter((_, at) => at !== index))
          }
          below={(index) =>
            showContributions &&
            options[index].value !== "" && (
              <ContributionEditor
                key={options[index].value}
                actionId={Number(options[index].value)}
                contribution={options[index].contribution}
                onChange={(contribution) =>
                  onChange(
                    options.map((option, at) =>
                      at === index ? { ...option, contribution } : option,
                    ),
                  )
                }
              />
            )
          }
        >
          {(index) => (
            <Select
              aria-label={`Task for card ${index + 1}`}
              value={options[index].value}
              disabled={allActionsLoading}
              onChange={(event) => pick(index, event.target.value)}
            >
              <option value="">
                {allActionsLoading
                  ? "Loading tasks…"
                  : allActionsLoadFailed
                    ? "Couldn't load tasks"
                    : "Choose a task…"}
              </option>
              {options[index].value !== "" &&
                !allActions.some(
                  ({ id }) => String(id) === options[index].value,
                ) && (
                  <option value={options[index].value}>
                    {options[index].label || `Task ${options[index].value}`}
                  </option>
                )}
              {allActions.map((action) => (
                <option key={action.id} value={String(action.id)}>
                  {action.name}
                </option>
              ))}
            </Select>
          )}
        </OptionSection>
      )}
      <AddItemButton
        onClick={() => onChange([...options, { label: "", value: "" }])}
      >
        Add update card
      </AddItemButton>
    </>
  );
}
