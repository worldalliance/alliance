import { DrawnCopy, DrawnPage } from "@alliance/shared/lib/drawnCopy";
import { Undrawn } from "@alliance/shared/lib/TaskPreview";
import * as tasksHomePreviewModule from "./TasksHomePreview";

let tasksHomeReady = true;
/** Keeps the tasks page beneath the end card from finishing loading until the next test. */
export const holdTasksHome = () => {
  tasksHomeReady = false;
};

function StubTasksHome({ onDrawn }: { onDrawn?: (drawn: boolean) => void }) {
  return (
    <DrawnPage copy={DrawnCopy.First} onDrawn={onDrawn}>
      <div data-testid="tasks-home-preview" />
      {tasksHomeReady ? null : <Undrawn>{null}</Undrawn>}
    </DrawnPage>
  );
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
