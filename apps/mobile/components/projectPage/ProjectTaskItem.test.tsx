import type { ProjectPageTaskDto } from "@alliance/shared/client";
import { makeAction, makeEvent } from "@alliance/shared/lib/testFixtures";
import { render, screen } from "@testing-library/react";
import { expect, it } from "bun:test";
import ProjectTaskItem from "./ProjectTaskItem";

const task = (
  overrides: Partial<ProjectPageTaskDto["action"]> = {},
): ProjectPageTaskDto => ({
  id: 71,
  name: "Invite a company to join a food waste pact",
  actionIds: [162, 163, 164],
  action: makeAction({ id: 163, ...overrides }),
  membersJoined: 183,
  membersCompleted: 133,
});

it("counts the task's members across its variants, not the shown variant's", () => {
  render(
    <ProjectTaskItem
      task={task({ usersJoined: 54, usersCompleted: 27 })}
      launch={makeEvent({ title: "Members taking action" })}
      highlighted={false}
      open={false}
    />,
  );

  expect(screen.getByText("133 / 183 members completed")).toBeTruthy();
  expect(screen.queryByText("Always on")).toBeNull();
});

it("badges an always-on task", () => {
  render(
    <ProjectTaskItem
      task={task({ availability: "always_on" })}
      launch={null}
      highlighted={false}
      open={false}
    />,
  );

  expect(screen.getByText("Always on")).toBeTruthy();
  expect(screen.getByText("Not launched yet")).toBeTruthy();
});

it("links a closed task to its page and expands the open one in place", () => {
  const { unmount } = render(
    <ProjectTaskItem
      task={task()}
      launch={null}
      highlighted={false}
      open={false}
    />,
  );
  expect(screen.getByRole("link")).toBeTruthy();
  unmount();

  render(
    <ProjectTaskItem task={task()} launch={null} highlighted={false} open>
      <div>Task form</div>
    </ProjectTaskItem>,
  );
  expect(screen.queryByRole("link")).toBeNull();
  expect(screen.getByText("Task form")).toBeTruthy();
});
