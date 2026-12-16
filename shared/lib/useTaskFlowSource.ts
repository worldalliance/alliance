import { type FormSchema } from "@alliance/common/forms/form-schema";
import { useEffect, useMemo, useRef } from "react";
import { type ActionDto } from "../client";
import {
  useFlowPosition,
  type FlowPosition,
  type FlowPositionStorage,
} from "../forms/useFlowPosition";
import {
  TaskFlowMode,
  useTaskFlow,
  type TaskFlowFormState,
} from "../forms/useTaskFlow";
import { parseStoredFormSchema } from "../parsed-dtos";
import { useActionsQuery } from "./actionsListPage";
import { useTaskForm } from "./useTaskForm";

export type TaskFlowSource = {
  action: ActionDto;
  schema: FormSchema;
  formId: number;
  taskFormId: number;
  formSnapshotId: number;
};

/** The member's task `actionId` from the cached list; `missing` once the list has loaded without it. */
export function useListedTask(actionId: number): {
  action: ActionDto | null;
  missing: boolean;
} {
  const { data: actions, isFetching } = useActionsQuery({ enabled: true });
  const action = actions?.find((candidate) => candidate.id === actionId);
  return {
    action: action ?? null,
    missing: actions !== undefined && !isFetching && !action,
  };
}

/**
 * What the flow of `action` opens with, from its cached form: null until that
 * loads, and for good when `unavailable`, its form missing, refused or unreadable.
 */
export function useTaskFlowSource(action: ActionDto): {
  source: TaskFlowSource | null;
  unavailable: boolean;
} {
  const { taskFormId } = action;
  const { data: form, isError } = useTaskForm(taskFormId);
  const schema = useMemo(
    () => (form ? parseStoredFormSchema(form.schema) : null),
    [form],
  );
  const source = useMemo(
    () =>
      form && schema && taskFormId !== null
        ? {
            action,
            schema,
            formId: form.id,
            taskFormId,
            formSnapshotId: form.formSnapshotId,
          }
        : null,
    [action, form, schema, taskFormId],
  );
  return {
    source,
    unavailable:
      source === null && (taskFormId === null || isError || form !== undefined),
  };
}

const noop = () => {};

/** A flow position that reads where the member left off but never moves it, for a preview of the flow. */
const previewPosition = (position: FlowPosition): FlowPosition => ({
  ...position,
  save: noop,
  clear: noop,
});

/**
 * The flow of `source` begun where the member left off, for a drawn copy of
 * its first screen. Calls `onReady` once it has begun, or can't.
 */
export function usePreviewedFlow(params: {
  source: TaskFlowSource;
  form: TaskFlowFormState;
  storage: FlowPositionStorage;
  onReady?: () => void;
}) {
  const { source, form, storage, onReady } = params;
  const position = useFlowPosition({
    taskFormId: source.taskFormId,
    formSnapshotId: source.formSnapshotId,
    storage,
  });
  const flow = useTaskFlow({
    actionId: source.action.id,
    mode: TaskFlowMode.Live,
    form,
    position: previewPosition(position),
    onExit: noop,
  });
  const ready =
    position.loaded &&
    (form.draftSettled || form.draftFailed) &&
    form.visibilitySettled;
  useReportReady(ready, flow.begin);
  useReportReady(ready || form.visibilityFailed, onReady);
  return flow;
}

/** Calls `onReady` once, when `ready` first holds, for a preview of a task's first screen to say it has drawn. */
export function useReportReady(ready: boolean, onReady?: () => void) {
  const reported = useRef(false);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;
  useEffect(() => {
    if (!ready || reported.current) return;
    reported.current = true;
    onReadyRef.current?.();
  }, [ready]);
}
