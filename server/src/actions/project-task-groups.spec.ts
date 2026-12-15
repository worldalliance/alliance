import { proposeTaskGroups, taskNameFor } from "./project-task-groups";

describe("taskNameFor", () => {
  it("strips a leading Optionally and capitalises", () => {
    expect(taskNameFor("Optionally make a plan")).toBe("Make a plan");
    expect(taskNameFor("Make a plan")).toBe("Make a plan");
  });
});

describe("proposeTaskGroups", () => {
  it("groups same-project actions whose names match after stripping Optionally", () => {
    expect(
      proposeTaskGroups({
        actions: [
          { id: 171, name: "Optionally make a plan", projectId: 28 },
          { id: 169, name: "Make a plan", projectId: 28 },
          { id: 173, name: "Donate food", projectId: 28 },
          { id: 5, name: "Make a plan", projectId: 3 },
        ],
        existingTasks: [],
      }),
    ).toEqual([
      {
        projectId: 3,
        name: "Make a plan",
        actionIds: [5],
        existingTaskId: null,
      },
      {
        projectId: 28,
        name: "Make a plan",
        actionIds: [169, 171],
        existingTaskId: null,
      },
      {
        projectId: 28,
        name: "Donate food",
        actionIds: [173],
        existingTaskId: null,
      },
    ]);
  });

  it("joins an existing task of the same name in the same project", () => {
    expect(
      proposeTaskGroups({
        actions: [{ id: 9, name: "Optionally donate food", projectId: 28 }],
        existingTasks: [
          { id: 4, name: "Donate food", projectId: 28 },
          { id: 5, name: "Donate food", projectId: 29 },
        ],
      }),
    ).toEqual([
      { projectId: 28, name: "Donate food", actionIds: [9], existingTaskId: 4 },
    ]);
  });
});
