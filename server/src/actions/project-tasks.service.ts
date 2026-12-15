import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { assertLive, softDeleteCascade } from "src/datasources/soft-delete";
import { DataSource, type EntityManager } from "typeorm";
import { Action } from "./entities/action.entity";
import { ProjectTask } from "./entities/project-task.entity";
import { taskNameFor } from "./project-task-groups";

const taskGone = (taskId: number) =>
  new NotFoundException(`Project task ${taskId} not found`);

/** Keeps every action in a project in exactly one of that project's tasks. */
@Injectable()
export class ProjectTasksService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  /** Puts the action, already locked by the caller, in a new task of `projectId`, or in none when null. */
  async moveToNewTask(
    em: EntityManager,
    params: { action: Pick<Action, "id" | "name">; projectId: number | null },
  ): Promise<void> {
    const { action, projectId } = params;
    const previousTaskId = await this.currentTaskId(em, action.id);
    const task =
      projectId === null
        ? null
        : await em.save(
            em.create(ProjectTask, {
              projectId,
              name: taskNameFor(action.name),
            }),
          );
    await em.update(Action, action.id, { projectTaskId: task?.id ?? null });
    if (previousTaskId !== null) {
      await this.deleteIfEmpty(em, previousTaskId);
    }
  }

  /** Moves the action into `taskId`, a task of its own project, or into a new task of its own when null. Resolves to the project. */
  async moveAction(params: {
    actionId: number;
    taskId: number | null;
  }): Promise<number> {
    const { actionId, taskId } = params;
    return this.dataSource.transaction(async (em) => {
      const action = await em.findOne(Action, {
        where: { id: actionId },
        relations: { project: true },
        lock: { mode: "for_no_key_update", tables: ["action"] },
      });
      if (!action) throw new NotFoundException(`Action ${actionId} not found`);
      if (!action.project) {
        throw new BadRequestException("This action isn't in a project");
      }
      const projectId = action.project.id;
      if (taskId === null) {
        await this.moveToNewTask(em, { action, projectId });
        return projectId;
      }
      const task = await em.findOneBy(ProjectTask, { id: taskId });
      if (!task) throw taskGone(taskId);
      if (task.projectId !== projectId) {
        throw new BadRequestException(
          "A task can only hold actions of its own project",
        );
      }
      const previousTaskId = await this.currentTaskId(em, actionId);
      if (previousTaskId === taskId) return projectId;
      await assertLive(em, {
        rows: [{ target: ProjectTask, id: taskId }],
        gone: () => taskGone(taskId),
      });
      await em.update(Action, actionId, { projectTaskId: taskId });
      if (previousTaskId !== null) {
        await this.deleteIfEmpty(em, previousTaskId);
      }
      return projectId;
    });
  }

  async rename(params: { taskId: number; name: string }): Promise<ProjectTask> {
    const { taskId, name } = params;
    return this.dataSource.transaction(async (em) => {
      const task = await em.findOne(ProjectTask, {
        where: { id: taskId },
        relations: { actions: true },
        lock: { mode: "for_no_key_update", tables: ["project_task"] },
      });
      if (!task) throw taskGone(taskId);
      task.name = name;
      await em.update(ProjectTask, taskId, { name });
      return task;
    });
  }

  private async currentTaskId(
    em: EntityManager,
    actionId: number,
  ): Promise<number | null> {
    const row = await em.findOne(Action, {
      where: { id: actionId },
      select: { id: true, projectTaskId: true },
    });
    return row?.projectTaskId ?? null;
  }

  /** Locks the task before counting, so a concurrent move into it waits and then finds it gone. */
  private async deleteIfEmpty(
    em: EntityManager,
    taskId: number,
  ): Promise<void> {
    const task = await em.findOne(ProjectTask, {
      where: { id: taskId },
      lock: { mode: "pessimistic_write" },
    });
    if (!task) return;
    if (await em.exists(Action, { where: { projectTaskId: taskId } })) {
      return;
    }
    await softDeleteCascade(em, { target: ProjectTask, ids: [taskId] });
  }
}
