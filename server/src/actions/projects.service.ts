import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { throwIfSlugTaken } from "src/datasources/slug-column";
import { assertLive, softDeleteCascade } from "src/datasources/soft-delete";
import { isUniqueViolation } from "src/utils/db-errors";
import { type EntityManager, Repository } from "typeorm";
import type { ActionCategory } from "./action-category";
import { Action } from "./entities/action.entity";
import { ProjectTask } from "./entities/project-task.entity";
import { Project, PROJECT_SLUG_INDEX } from "./entities/project.entity";
import {
  byProjectStepOrder,
  type ProjectStep,
  toProjectStep,
} from "./project-steps";
import { ProjectTasksService } from "./project-tasks.service";

export type ProjectWithSteps = {
  project: Project;
  steps: ProjectStep[];
  tasks: ProjectTask[];
};

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
    @InjectRepository(Action)
    private readonly actionRepository: Repository<Action>,
    private readonly projectTasks: ProjectTasksService,
  ) {}

  findAll(): Promise<Project[]> {
    return this.projectRepository.find({ order: { name: "ASC" } });
  }

  async findOneBySlug(slug: string): Promise<Project> {
    const project = await this.projectRepository.findOneBy({ slug });
    if (!project) throw new NotFoundException(`Project "${slug}" not found`);
    return project;
  }

  async findOneWithSteps(id: number): Promise<ProjectWithSteps> {
    const project = await this.projectRepository.findOne({
      where: { id },
      relations: { actions: { events: true }, tasks: { actions: true } },
    });
    if (!project) throw new NotFoundException(`Project ${id} not found`);

    const steps = (project.actions ?? [])
      .map(toProjectStep)
      .sort(byProjectStepOrder);
    const stepIndex = new Map(steps.map((step, i) => [step.action.id, i]));
    const firstStep = (task: ProjectTask) =>
      Math.min(
        ...(task.actions ?? []).map((a) => stepIndex.get(a.id) ?? Infinity),
      );
    const tasks = (project.tasks ?? []).sort(
      (a, b) => firstStep(a) - firstStep(b) || a.id - b.id,
    );
    return { project, steps, tasks };
  }

  async create(params: { name: string; slug?: string }): Promise<Project> {
    return this.saveName(this.projectRepository.create(params));
  }

  async update(params: {
    id: number;
    name?: string;
    category?: ActionCategory[];
    slug?: string;
    summary?: string | null;
    image?: string | null;
  }): Promise<Project> {
    return this.projectRepository.manager.transaction(async (em) => {
      const project = await em.findOne(Project, {
        where: { id: params.id },
        lock: { mode: "for_no_key_update" },
      });
      if (!project) {
        throw new NotFoundException(`Project ${params.id} not found`);
      }
      if (params.name !== undefined) project.name = params.name;
      if (params.category !== undefined) project.category = params.category;
      if (params.slug !== undefined) project.slug = params.slug;
      if (params.summary !== undefined) project.summary = params.summary;
      if (params.image !== undefined) project.image = params.image;
      return this.saveName(project, em);
    });
  }

  async remove(id: number): Promise<void> {
    await this.projectRepository.manager.transaction(async (em) => {
      const project = await em.findOneBy(Project, { id });
      if (!project) throw new NotFoundException(`Project ${id} not found`);
      await em.update(Action, { project: { id } }, { project: null });
      await softDeleteCascade(em, { target: Project, ids: [project.id] });
    });
  }

  async assign(params: {
    actionId: number;
    projectId: number | null;
  }): Promise<void> {
    const { actionId, projectId } = params;
    await this.actionRepository.manager.transaction(async (em) => {
      // Locked so a deletion of either cannot commit before the assignment.
      const action = await em.findOne(Action, {
        where: { id: actionId },
        relations: { project: true },
        lock: { mode: "for_no_key_update", tables: ["action"] },
      });
      if (!action) {
        throw new NotFoundException(`Action ${actionId} not found`);
      }
      if (projectId !== null) {
        await assertLive(em, {
          rows: [{ target: Project, id: projectId }],
          gone: () => new NotFoundException(`Project ${projectId} not found`),
        });
      }
      if ((action.project?.id ?? null) === projectId) return;
      await em.update(Action, actionId, {
        project: projectId === null ? null : { id: projectId },
      });
      await this.projectTasks.moveToNewTask(em, { action, projectId });
    });
  }

  private async saveName(
    project: Project,
    em: EntityManager = this.projectRepository.manager,
  ): Promise<Project> {
    try {
      return await em.save(project);
    } catch (error) {
      throwIfSlugTaken({
        error,
        indexName: PROJECT_SLUG_INDEX,
        slug: project.slug,
      });
      if (isUniqueViolation(error)) {
        throw new ConflictException(
          `A project named "${project.name}" already exists`,
        );
      }
      throw error;
    }
  }
}
