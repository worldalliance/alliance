import { type FormSchema } from "@alliance/common/forms/form-schema";
import { useEffect, useMemo, useRef } from "react";
import { type ActionDto } from "../client";
import { type FlowPosition } from "../forms/useFlowPosition";
import { useActionsQuery } from "./actionsListPage";
import { useTaskForm } from "./useTaskForm";

export type TaskFlowSource = {
  action: ActionDto;
  schema: FormSchema;
  formId: number;
  taskFormId: number;
  formSnapshotId: number;
};

/**
 * What the flow of `actionId`, one of the member's tasks, opens with, from
 * the cached task list and form; null until the form loads, or when the task
 * has none.
 */
export function useTaskFlowSource(
  actionId: number | null,
): TaskFlowSource | null {
  const { data: actions } = useActionsQuery({ enabled: actionId !== null });
  const action = actions?.find((candidate) => candidate.id === actionId);
  const taskFormId = action?.taskFormId ?? null;
  const { data: form } = useTaskForm(taskFormId, {
    enabled: taskFormId !== null,
  });
  return useMemo(
    () =>
      action && form && taskFormId !== null
        ? {
            action,
            // Every task form reader casts it: the client types the stored schema loosely.
            schema: form.schema as unknown as FormSchema,
            formId: form.id,
            taskFormId,
            formSnapshotId: form.formSnapshotId,
          }
        : null,
    [action, form, taskFormId],
  );
}

/** A flow position that reads where the member left off but never moves it, for a preview of the flow. */
export const previewPosition = (position: FlowPosition): FlowPosition => ({
  ...position,
  save: () => {},
  clear: () => {},
});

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
