import type { NewMemberSequenceDto } from "@alliance/shared/client";
import { useActionsAdmin } from "@alliance/shared/lib/useActionsAdmin";
import { useState, type FormEvent } from "react";
import { adminRefusalMessage } from "../../lib/adminRefusal";
import { formatDateTime } from "../../lib/formatDate";
import { LAUNCH_TIME_ZONE } from "../../lib/launchTimeZone";
import { useLeaveGuard } from "../../lib/useLeaveGuard";
import { PlaceId } from "../../places";
import { Select } from "../../ui/Select";
import {
  Field,
  FormSection,
  SAVE_FAILED_FALLBACK,
  SaveBar,
  SaveState,
} from "../../ui/templates/Form";
import { Page, PageBody } from "../../ui/templates/Page";
import {
  ErrorState,
  FormSkeleton,
  LOAD_FAILED_FALLBACK,
} from "../../ui/templates/States";
import { useNewMemberSequence } from "./useNewMemberSequence";

type Picks = { first: number | null; second: number | null };

const picksOf = (sequence: NewMemberSequenceDto): Picks => ({
  first: sequence.firstAction?.id ?? null,
  second: sequence.secondAction?.id ?? null,
});

export default function FirstTasksPage() {
  const { sequence, update } = useNewMemberSequence();
  const actions = useActionsAdmin();
  return (
    <Page place={PlaceId.FirstTasks}>
      <PageBody width="form">
        {sequence.isLoadingError ? (
          <ErrorState
            title="Couldn't load new members' first tasks"
            reason={adminRefusalMessage(sequence.error, LOAD_FAILED_FALLBACK)}
            onRetry={() => void sequence.refetch()}
            retrying={sequence.isFetching}
          />
        ) : !sequence.data ? (
          <FormSkeleton fields={2} />
        ) : (
          <FirstTasksForm
            // A save that lands resets the draft to what the server stored.
            key={JSON.stringify(picksOf(sequence.data))}
            stored={sequence.data}
            alwaysOn={(actions.data ?? []).filter(
              (action) => action.availability === "always_on",
            )}
            actionsLoading={actions.isPending}
            actionsFailed={actions.isLoadingError}
            update={update}
          />
        )}
      </PageBody>
    </Page>
  );
}

function FirstTasksForm({
  stored,
  alwaysOn,
  actionsLoading,
  actionsFailed,
  update,
}: {
  stored: NewMemberSequenceDto;
  alwaysOn: readonly { id: number; name: string }[];
  actionsLoading: boolean;
  actionsFailed: boolean;
  update: ReturnType<typeof useNewMemberSequence>["update"];
}) {
  const [picks, setPicks] = useState<Picks>(() => picksOf(stored));
  const saved = picksOf(stored);
  const dirty = picks.first !== saved.first || picks.second !== saved.second;
  useLeaveGuard(dirty);

  const state = update.isPending
    ? SaveState.Saving
    : update.isError
      ? SaveState.Failed
      : dirty
        ? SaveState.Dirty
        : update.isSuccess
          ? SaveState.Saved
          : SaveState.Clean;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (update.isPending) return;
    update.mutate({ firstActionId: picks.first, secondActionId: picks.second });
  };

  const select = (slot: keyof Picks, label: string, help: string) => (
    <Field
      label={label}
      help={help}
      error={actionsFailed ? "Couldn't load the always-on tasks." : undefined}
    >
      {(control) => (
        <Select
          {...control}
          value={picks[slot] ?? ""}
          disabled={actionsLoading}
          onChange={(event) =>
            setPicks((current) => ({
              ...current,
              [slot]: event.target.value ? Number(event.target.value) : null,
            }))
          }
        >
          <option value="">None</option>
          {alwaysOn.map((action) => (
            <option key={action.id} value={action.id}>
              {action.name}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );

  const both = picks.first !== null && picks.second !== null;
  return (
    <form onSubmit={submit} noValidate>
      <FormSection
        title="New members' first tasks"
        description={
          stored.firstConfiguredAt
            ? `Members who first signed their agreement on or after ${formatDateTime(stored.firstConfiguredAt, { timeZone: LAUNCH_TIME_ZONE })} do these first.`
            : "Not set up yet: members who first sign their agreement after both tasks are saved do these first."
        }
        footer={
          <SaveBar
            state={state}
            error={
              update.isError
                ? adminRefusalMessage(update.error, SAVE_FAILED_FALLBACK)
                : null
            }
            note={
              both
                ? "On save, a new member's required task is the first of these they haven't done, and the week's tasks are optional for them until they've done both."
                : "With either task set to None, nobody does first tasks and the week's tasks work as usual."
            }
            onDiscard={() => setPicks(saved)}
          />
        }
      >
        <p className="text-fg-muted">
          Only always-on tasks can be picked. Make a task always-on from its
          Details tab.
        </p>
        {select("first", "First task", "Required until the member does it.")}
        {select(
          "second",
          "Second task",
          "Required next, until the member does it.",
        )}
      </FormSection>
    </form>
  );
}
