import { type ReactNode } from "react";
import { type ActionDto } from "../client";
import { DrawnCopyContext, type DrawnCopy } from "./drawnCopy";
import {
  useListedTask,
  useTaskFlowSource,
  type TaskFlowSource,
} from "./useTaskFlowSource";

type TaskPreviewViews = {
  /** Shown until the task has loaded, and for good when it can't be. */
  blank: ReactNode;
  renderForm: (source: TaskFlowSource) => ReactNode;
  renderKoraReview: () => ReactNode;
};

/**
 * A drawn copy of the first page the task `actionId` opens on, by its kind.
 * The views say when they have drawn; a task that can't be drawn never does,
 * so no card offers a swipe onto a blank page.
 */
export function TaskPreview({
  copy,
  actionId,
  ...views
}: TaskPreviewViews & { copy: DrawnCopy; actionId: number }) {
  const action = useListedTask(actionId);
  return (
    <DrawnCopyContext.Provider value={copy}>
      {action ? <ListedTask action={action} {...views} /> : views.blank}
    </DrawnCopyContext.Provider>
  );
}

function ListedTask({
  action,
  ...views
}: TaskPreviewViews & { action: ActionDto }) {
  switch (action.taskKind) {
    case "form":
      return <FormTask action={action} {...views} />;
    case "kora_review":
      return views.renderKoraReview();
    default:
      action.taskKind satisfies never;
      return views.blank;
  }
}

function FormTask({
  action,
  blank,
  renderForm,
}: Pick<TaskPreviewViews, "blank" | "renderForm"> & { action: ActionDto }) {
  const source = useTaskFlowSource(action);
  return source ? renderForm(source) : blank;
}
