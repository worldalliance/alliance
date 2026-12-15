import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, LessThan, type Repository } from "typeorm";
import {
  findLatestCompletions,
  TERMINAL_ACTIVITY_TYPES,
} from "./action-activity-status";
import { isActionUpdatePublished } from "./action-update-visibility";
import { ActionVisibilityService } from "./action-visibility.service";
import { ActionActivity } from "./entities/action-activity.entity";
import { Action, parseAction } from "./entities/action.entity";
import { GeneralUpdate } from "./entities/general-update.entity";
import { Project } from "./entities/project.entity";
import {
  MEMBER_FEED_RELATIONS,
  MemberActionsService,
} from "./member-actions.service";
import {
  getsProjectLayout,
  PROJECT_LAYOUT_FOR_MEMBERS,
} from "./project-layout";
import {
  planProjectTasks,
  type ProjectPage,
  projectPageHeader,
  type ProjectPageTask,
  uniqueCompleters,
} from "./project-page";

@Injectable()
export class ProjectPageService {
  constructor(
    @InjectRepository(Action)
    private readonly actionRepository: Repository<Action>,
    @InjectRepository(ActionActivity)
    private readonly activityRepository: Repository<ActionActivity>,
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
    @InjectRepository(GeneralUpdate)
    private readonly generalUpdateRepository: Repository<GeneralUpdate>,
    private readonly memberActions: MemberActionsService,
    private readonly actionVisibility: ActionVisibilityService,
  ) {}

  /** The project page `/actions/:actionId` shows; 404s where that action's page doesn't open for the viewer. */
  async findPage(params: {
    actionId: number;
    userId?: number;
  }): Promise<ProjectPage> {
    const { actionId, userId } = params;
    const urlAction = await this.memberActions.findOneDto(actionId, userId);
    const viewer =
      await this.actionVisibility.loadUserForActionVisibility(userId);
    if (
      !getsProjectLayout({ viewer, forMembers: PROJECT_LAYOUT_FOR_MEMBERS })
    ) {
      return { projectLayout: false, openAction: urlAction };
    }

    const now = new Date();
    const projectId = urlAction.project?.id ?? null;
    const project =
      projectId === null
        ? null
        : await this.projectRepository.findOneByOrFail({ id: projectId });
    const projectActions =
      projectId === null
        ? []
        : (
            await this.actionRepository.find({
              where: { project: { id: projectId } },
              relations: {
                ...MEMBER_FEED_RELATIONS,
                updates: { schemaSnapshot: true },
                suite: true,
                project: true,
                projectTask: true,
              },
              relationLoadStrategy: "query",
            })
          ).map(parseAction);
    for (const action of projectActions) {
      action.updates = action.updates?.filter((update) =>
        isActionUpdatePublished(update, now),
      );
    }
    const feed =
      projectActions.length === 0
        ? []
        : await this.memberActions.buildMemberFeed(projectActions, userId);
    const planned = planProjectTasks({ urlAction, projectActions, feed });
    const open = planned.find((task) => task.actionIds.includes(actionId));
    if (!open)
      throw new Error(`action ${actionId} is in none of its page's tasks`);
    const openAction =
      open.shownActionId === actionId
        ? urlAction
        : await this.memberActions.findOneDto(open.shownActionId, userId);
    const allActionIds = planned.flatMap((task) => task.actionIds);
    const completions = findLatestCompletions(
      await this.activityRepository.find({
        where: {
          actionId: In(allActionIds),
          type: In(TERMINAL_ACTIVITY_TYPES),
        },
      }),
    );
    const byId = new Map(feed.map((action) => [action.id, action]));
    byId.set(openAction.id, openAction);
    const shown = (id: number) => {
      const action = byId.get(id);
      if (!action) throw new Error(`shown action ${id} has no DTO`);
      return action;
    };
    const tasks: ProjectPageTask[] = planned.map(
      ({ shownActionId, ...task }) => ({
        ...task,
        action: shown(shownActionId),
        membersCompleted: uniqueCompleters({
          actionIds: task.actionIds,
          completions,
        }),
      }),
    );
    const suiteIds = [
      ...new Set(tasks.flatMap((task) => task.action.suite?.id ?? [])),
    ];
    const generalUpdates =
      userId && suiteIds.length > 0
        ? await this.generalUpdateRepository.find({
            where: { startDate: LessThan(now), suites: { id: In(suiteIds) } },
            relations: { schemaSnapshot: true },
            order: { startDate: "ASC" },
          })
        : [];

    return {
      projectLayout: true,
      openAction,
      header: projectPageHeader({ project, tasks, openAction, now }),
      tasks,
      generalUpdates,
    };
  }
}
