/**
 * Puts every project action that has no project task into one. Actions in the
 * same project whose names match once a leading "Optionally " is stripped
 * become one task, joining an existing task of that name if there is one;
 * every other action gets a task of its own. Staff fix groups in admin after.
 *
 * Prints the proposed groups and exits; pass --apply to write them. Re-running
 * is safe: an action already in a task is left alone. An action whose task
 * belongs to a different project aborts before anything is written.
 *
 *   (cd server && bun scripts/backfill-project-tasks.ts)
 *   (cd server && bun scripts/backfill-project-tasks.ts --apply)
 */
import { In, IsNull, Not } from "typeorm";
import { Action } from "../src/actions/entities/action.entity";
import { ProjectTask } from "../src/actions/entities/project-task.entity";
import { Project } from "../src/actions/entities/project.entity";
import { proposeTaskGroups } from "../src/actions/project-task-groups";
import dataSource from "../src/datasources/dataSource";

const apply = process.argv.includes("--apply");

async function main() {
  await dataSource.initialize();
  const queryRunner = dataSource.createQueryRunner();
  await queryRunner.startTransaction();

  try {
    const em = queryRunner.manager;
    const actions = await em.find(Action, {
      where: { project: { id: Not(IsNull()) } },
      relations: { project: true, projectTask: true },
      order: { id: "ASC" },
      lock: { mode: "pessimistic_write", tables: ["action"] },
    });
    const misplaced = actions.filter(
      (action) =>
        action.projectTask &&
        action.projectTask.projectId !== action.project!.id,
    );
    if (misplaced.length) {
      throw new Error(
        `actions whose task is in another project: ${misplaced.map((a) => a.id).join(", ")}`,
      );
    }

    const ungrouped = actions.filter((action) => action.projectTaskId === null);
    const projectIds = [...new Set(ungrouped.map((a) => a.project!.id))];
    const [projects, existingTasks] = await Promise.all([
      em.findBy(Project, { id: In(projectIds) }),
      em.findBy(ProjectTask, { projectId: In(projectIds) }),
    ]);
    const projectName = new Map(projects.map((p) => [p.id, p.name]));
    const actionName = new Map(ungrouped.map((a) => [a.id, a.name]));

    const proposals = proposeTaskGroups({
      actions: ungrouped.map((action) => ({
        id: action.id,
        name: action.name,
        projectId: action.project!.id,
      })),
      existingTasks,
    });
    if (proposals.length === 0) console.log("Every project action has a task.");

    for (const proposal of proposals) {
      const target =
        proposal.existingTaskId === null
          ? `new task "${proposal.name}"`
          : `existing task ${proposal.existingTaskId} "${proposal.name}"`;
      console.log(`${projectName.get(proposal.projectId)}: ${target}`);
      for (const id of proposal.actionIds) {
        console.log(`  ${id} ${actionName.get(id)}`);
      }
      const taskId =
        proposal.existingTaskId ??
        (
          await em.save(
            em.create(ProjectTask, {
              projectId: proposal.projectId,
              name: proposal.name,
            }),
          )
        ).id;
      await em.update(
        Action,
        { id: In(proposal.actionIds) },
        { projectTaskId: taskId },
      );
    }

    if (apply) {
      await queryRunner.commitTransaction();
      console.log(
        "Applied. The next usersJoined reload (every 10 minutes) fills in each task's member count.",
      );
    } else {
      await queryRunner.rollbackTransaction();
      console.log("Dry run; pass --apply to write.");
    }
  } catch (error) {
    await queryRunner.rollbackTransaction();
    throw error;
  } finally {
    await queryRunner.release();
    await dataSource.destroy();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
