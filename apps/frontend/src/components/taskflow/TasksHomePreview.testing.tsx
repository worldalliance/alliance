import { useReportReady } from "@alliance/shared/lib/useTaskFlowSource";
import * as tasksHomePreviewModule from "./TasksHomePreview";

let tasksHomeReady = true;
/** Keeps the tasks page beneath the end card from finishing loading until the next test. */
export const holdTasksHome = () => {
  tasksHomeReady = false;
};

function StubTasksHome({ onReady }: { onReady?: () => void }) {
  useReportReady(tasksHomeReady, onReady);
  return <div data-testid="tasks-home-preview" />;
}

/** Stands a marker in for the tasks page beneath the end card, which has its own tests. Call at file scope. */
export const stubTasksHomePreview = () => {
  let stub: { mockRestore: () => void } | null = null;
  beforeEach(() => {
    tasksHomeReady = true;
    stub = jest
      .spyOn(tasksHomePreviewModule, "default")
      .mockImplementation(StubTasksHome);
  });
  afterEach(() => stub?.mockRestore());
};
