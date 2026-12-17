import { type FormSchema } from "@alliance/common/forms/form-schema";
import { useEffect, useMemo, useRef } from "react";
import { type ActionDto } from "../client";
import {
  useFlowPosition,
  type FlowPosition,
  type FlowPositionStorage,
} from "../forms/useFlowPosition";
import {
  flowInputsSettled,
  TaskFlowMode,
  useTaskFlow,
  type FlowPlace,
  type TaskFlowFormState,
} from "../forms/useTaskFlow";
import { parseStoredFormSchema } from "../parsed-dtos";
import { useActionsQuery } from "./actionsListPage";
import { useKeepForRepeat, useKeptFromFirst } from "./drawnCopy";
import { useTaskForm } from "./useTaskForm";

export type TaskFlowSource = {
  action: ActionDto;
  schema: FormSchema;
  formId: number;
  taskFormId: number;
  formSnapshotId: number;
};

/** The member's task `actionId` from the cached list. */
export function useListedTask(actionId: number): ActionDto | null {
  const { data: actions } = useActionsQuery({ enabled: true });
  return actions?.find((candidate) => candidate.id === actionId) ?? null;
}

/** What the flow of `action` opens with, from its cached form: null until that loads, and while it is missing, refused or unreadable. */
export function useTaskFlowSource(action: ActionDto): TaskFlowSource | null {
  const { taskFormId } = action;
  const { data: form } = useTaskForm(taskFormId);
  const schema = useMemo(
    () => (form ? parseStoredFormSchema(form.schema) : null),
    [form],
  );
  return useMemo(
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
 * its first screen. Calls `onReady` once it has begun.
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
  const placeName = ["place", source.action.id];
  const drawnAt = useKeptFromFirst<FlowPlace>(placeName);
  const flow = useTaskFlow({
    actionId: source.action.id,
    mode: TaskFlowMode.Live,
    form,
    position: previewPosition(position),
    onExit: noop,
    drawnAt,
  });
  const { open, screenIndex, progress } = flow;
  const place = useMemo(
    (): FlowPlace | undefined => (open ? { screenIndex, progress } : undefined),
    [open, screenIndex, progress],
  );
  useKeepForRepeat(placeName, place);
  useReportReady(position.loaded && flowInputsSettled(form), flow.begin);
  useReportReady(flow.open, onReady);
  return flow;
}

/** Calls `onReady` once, when `ready` first holds. */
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
