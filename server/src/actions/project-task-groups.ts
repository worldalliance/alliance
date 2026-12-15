const OPTIONALLY_PREFIX = /^optionally\s+/i;

/** A variant's name with any leading "Optionally " removed, first letter capitalised. */
export function taskNameFor(actionName: string): string {
  const stripped = actionName.trim().replace(OPTIONALLY_PREFIX, "");
  return stripped.charAt(0).toUpperCase() + stripped.slice(1);
}

const groupKey = (name: string) => taskNameFor(name).toLowerCase();

export type GroupableAction = { id: number; name: string; projectId: number };
export type ExistingTask = { id: number; name: string; projectId: number };

export type TaskGroupProposal = {
  projectId: number;
  name: string;
  actionIds: number[];
  /** The task the actions join; null proposes a new one. */
  existingTaskId: number | null;
};

/**
 * Groups actions in the same project whose names match once a leading
 * "Optionally " is stripped, case-insensitively. A group whose name matches an
 * existing task in its project joins that task.
 */
export function proposeTaskGroups(params: {
  actions: GroupableAction[];
  existingTasks: ExistingTask[];
}): TaskGroupProposal[] {
  const existingByKey = new Map(
    params.existingTasks.map((task) => [
      `${task.projectId}:${groupKey(task.name)}`,
      task,
    ]),
  );
  const groups = new Map<string, TaskGroupProposal>();
  for (const action of [...params.actions].sort((a, b) => a.id - b.id)) {
    const key = `${action.projectId}:${groupKey(action.name)}`;
    const group = groups.get(key);
    if (group) {
      group.actionIds.push(action.id);
      continue;
    }
    const existing = existingByKey.get(key);
    groups.set(key, {
      projectId: action.projectId,
      name: existing?.name ?? taskNameFor(action.name),
      actionIds: [action.id],
      existingTaskId: existing?.id ?? null,
    });
  }
  return [...groups.values()].sort(
    (a, b) => a.projectId - b.projectId || a.actionIds[0] - b.actionIds[0],
  );
}
