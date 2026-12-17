import { Fragment, type ReactNode } from "react";
import { type ActionDto } from "../client";
import {
  DrawnOnce,
  DrawnPage,
  useHoldsDrawnCopy,
  type DrawnCopy,
} from "./drawnCopy";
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

/** The name a task's first page is kept under with `KeepDrawn`. */
export const taskPageName = (actionId: number) => `task-${actionId}`;

/** Never counts as drawn, so no card offers a swipe onto a blank page. */
export function Undrawn({ children }: { children: ReactNode }) {
  useHoldsDrawnCopy(true);
  return children;
}

/** A drawn copy of the first page the task `actionId` opens on, by its kind. */
export function TaskPreview({
  copy,
  actionId,
  onDrawn,
  blank: blankPage,
  ...rest
}: TaskPreviewViews & {
  copy: DrawnCopy;
  actionId: number;
  onDrawn?: (drawn: boolean) => void;
}) {
  const action = useListedTask(actionId);
  const views = { ...rest, blank: <Undrawn>{blankPage}</Undrawn> };
  return (
    <DrawnPage copy={copy} onDrawn={onDrawn}>
      <DrawnOnce name={taskPageName(actionId)}>
        {action ? <ListedTask action={action} {...views} /> : views.blank}
      </DrawnOnce>
    </DrawnPage>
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
  // A new version of the form starts over, as its flow does.
  return source ? (
    <Fragment key={source.formSnapshotId}>{renderForm(source)}</Fragment>
  ) : (
    blank
  );
}
