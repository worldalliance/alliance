import { hasMemberActionStarted } from "@alliance/common/actionEvent";
import { ActionTaskKind } from "@alliance/common/actionTask";
import { ForbiddenException, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { User } from "src/user/entities/user.entity";
import { In, type Repository } from "typeorm";
import { CohortAdmissionService } from "./cohort-admission.service";
import { CohortResolutionSession } from "./cohort-resolution-session";
import { ActionStatus } from "./entities/action-event.entity";
import {
  Action,
  actionStatusAt,
  loadedActionEvents,
  parseAction,
  type ParsedAction,
  VisibilityMode,
} from "./entities/action.entity";
import { SingleMemberCohortService } from "./single-member-cohort.service";
import {
  assertNotInStaffPreview,
  isStaffPreviewActiveFor,
} from "./staff-preview";

const ACTION_VISIBILITY_USER_RELATIONS = {
  tags: true,
  contractEvents: true,
  awayRanges: true,
} as const;

type ActionAccessParams = {
  action: ParsedAction;
  user: User | null;
  session?: CohortResolutionSession;
  now?: Date;
};

function canHaveAuthorPreview(action: ParsedAction, now: Date): boolean {
  return (
    !action.publicOnly &&
    !hasMemberActionStarted(loadedActionEvents(action), now)
  );
}

@Injectable()
export class ActionVisibilityService {
  constructor(
    @InjectRepository(Action)
    private readonly actionRepository: Repository<Action>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly cohortAdmissionService: CohortAdmissionService,
    private readonly singleMemberCohortService: SingleMemberCohortService,
  ) {}

  /** The newest Kora review action whose page opens for a signed-out visitor, as the Kora project's participants are. */
  async newestOpenKoraReviewActionId(): Promise<number | null> {
    const actions = await this.actionRepository.find({
      where: { taskKind: ActionTaskKind.KoraReview },
      relations: { events: true },
      order: { id: "DESC" },
    });
    for (const action of actions.map(parseAction)) {
      if (await this.userCanOpenAction({ action, user: null })) {
        return action.id;
      }
    }
    return null;
  }

  /** Whether the action's page opens for the user: a public-only action opens for anyone, and an unarchived one for its authors, though feeds leave both out. */
  async userCanOpenAction(params: ActionAccessParams): Promise<boolean> {
    const { action, user } = params;
    return (
      (await this.opensWithoutAuthorship(params)) ||
      (!!user &&
        !action.archived &&
        (await this.isActionAuthor({ actionId: action.id, userId: user.id })))
    );
  }

  async opensWithoutAuthorship(params: ActionAccessParams): Promise<boolean> {
    return params.action.publicOnly || this.userCanSeeAction(params);
  }

  /** Whether the user opens the action only as its author, before members can start taking action: they see it read-only. */
  async isAuthorPreview(params: {
    action: ParsedAction;
    user: User;
    now: Date;
  }): Promise<boolean> {
    const { action, user, now } = params;
    return (
      canHaveAuthorPreview(action, now) &&
      (await this.isActionAuthor({ actionId: action.id, userId: user.id })) &&
      !(await this.userCanSeeAction({ action, user, now }))
    );
  }

  /** Refuses a member's write to an action they only preview, as staff or as its author. */
  async assertNotInPreview(params: {
    action: ParsedAction;
    userId: number;
  }): Promise<void> {
    const { action, userId } = params;
    const now = new Date();
    assertNotInStaffPreview(action);
    if (!canHaveAuthorPreview(action, now)) {
      return;
    }
    const user = await this.loadUserForActionVisibility(userId);
    if (user && (await this.isAuthorPreview({ action, user, now }))) {
      throw new ForbiddenException("This action hasn't launched yet");
    }
  }

  private isActionAuthor(params: {
    actionId: number;
    userId: number;
  }): Promise<boolean> {
    return this.actionRepository.exists({
      where: { id: params.actionId, authors: { id: params.userId } },
    });
  }

  async userCanSeeAction(params: ActionAccessParams): Promise<boolean> {
    const { action, user, session, now = new Date() } = params;
    if (user?.admin) {
      return true;
    }
    if (action.archived) {
      return false;
    }
    if (user && isStaffPreviewActiveFor({ user, action, now })) {
      return true;
    }
    if (
      actionStatusAt(loadedActionEvents(action), now) === ActionStatus.Draft
    ) {
      return false;
    }
    if (action.visibilityMode === VisibilityMode.Public) {
      return true;
    }

    if (!user) {
      return false;
    }
    if (action.visibilityMode === VisibilityMode.AllMembers) {
      return true;
    }

    const shared = session ?? new CohortResolutionSession();
    if (
      (
        await this.cohortAdmissionService.loadAdmittedActionIds(user.id, shared)
      ).has(action.id)
    ) {
      return true;
    }
    return this.singleMemberCohortService.computeIsInActionCohort({
      user,
      action,
      session: shared,
    });
  }

  /** The actions the user's action feed and search list: the ones they can see, less public-only ones. */
  async listableActions(params: {
    actions: ParsedAction[];
    user: User | null;
    session?: CohortResolutionSession;
  }): Promise<ParsedAction[]> {
    const listable = await this.visibleActionIdsAmong({
      actions: params.actions,
      user: params.user,
      session: params.session ?? new CohortResolutionSession(),
      allows: async (access) =>
        !access.action.publicOnly && (await this.userCanSeeAction(access)),
    });
    return params.actions.filter((action) => listable.has(action.id));
  }

  async loadUserForActionVisibility(userId?: number): Promise<User | null> {
    if (userId == null) {
      return null;
    }
    return this.userRepository.findOne({
      where: { id: userId },
      relations: ACTION_VISIBILITY_USER_RELATIONS,
    });
  }

  private async loadActionsForVisibility(
    actionIds: number[],
  ): Promise<ParsedAction[]> {
    const actions = await this.actionRepository.find({
      where: { id: In(actionIds) },
      relations: { events: true },
    });
    return actions.map(parseAction);
  }

  private async visibleActionIdsAmong(params: {
    actions: ParsedAction[];
    user: User | null;
    session: CohortResolutionSession;
    now?: Date;
    allows: (params: ActionAccessParams) => Promise<boolean>;
  }): Promise<Set<number>> {
    const { actions, user, session, now, allows } = params;
    const visible = new Set<number>();
    for (const action of actions) {
      if (await allows({ action, user, session, now })) {
        visible.add(action.id);
      }
    }
    return visible;
  }

  async visibleActionIdsForUser(params: {
    actionIds: Iterable<number>;
    user?: User | null;
    userId?: number;
    session?: CohortResolutionSession;
  }): Promise<Set<number>> {
    const uniqueIds = [...new Set(params.actionIds)];
    if (uniqueIds.length === 0) {
      return new Set();
    }

    const session = params.session ?? new CohortResolutionSession();
    const user =
      params.user !== undefined
        ? params.user
        : await this.loadUserForActionVisibility(params.userId);

    return this.visibleActionIdsAmong({
      actions: await this.loadActionsForVisibility(uniqueIds),
      user,
      session,
      allows: (access) => this.userCanSeeAction(access),
    });
  }

  /**
   * The actions whose pages open for each user, among the ones asked about for
   * that user, by user id. Loads each action, user, and saved cohort decision
   * once for the batch; a cohort action still evaluates its live cohort per
   * member the saved decisions don't admit, and an unarchived action that
   * doesn't otherwise open for a member costs one authorship query.
   */
  async openableActionIdsForUsers(params: {
    actionIdsByUser: ReadonlyMap<number, Iterable<number>>;
    now: Date;
  }): Promise<Map<number, Set<number>>> {
    const askedByUser = new Map(
      [...params.actionIdsByUser].map(([userId, ids]) => [
        userId,
        new Set(ids),
      ]),
    );
    const userIds = [...askedByUser.keys()];
    const askingIds = userIds.filter((userId) => askedByUser.get(userId)?.size);
    const actionIds = [
      ...new Set([...askedByUser.values()].flatMap((ids) => [...ids])),
    ];
    if (actionIds.length === 0) {
      return new Map(userIds.map((userId) => [userId, new Set()]));
    }

    const [users, actions] = await Promise.all([
      this.userRepository.find({
        where: { id: In(askingIds) },
        relations: ACTION_VISIBILITY_USER_RELATIONS,
        relationLoadStrategy: "query",
      }),
      this.loadActionsForVisibility(actionIds),
    ]);

    const session = new CohortResolutionSession();
    if (
      actions.some(
        (action) =>
          action.visibilityMode === VisibilityMode.ParticipatingGroups,
      )
    ) {
      await this.cohortAdmissionService.prefetchAdmittedActionIds(
        users.filter((user) => !user.admin).map((user) => user.id),
        session,
      );
    }
    const userById = new Map(users.map((user) => [user.id, user]));
    // One recipient at a time: a live cohort evaluation issues queries per
    // member, and the push dispatcher's batches would otherwise put hundreds
    // on the shared pool at once.
    const openable = new Map(
      userIds.map((userId) => [userId, new Set<number>()]),
    );
    for (const userId of askingIds) {
      openable.set(
        userId,
        await this.visibleActionIdsAmong({
          actions: actions.filter((action) =>
            askedByUser.get(userId)?.has(action.id),
          ),
          user: userById.get(userId) ?? null,
          session,
          now: params.now,
          allows: (access) => this.userCanOpenAction(access),
        }),
      );
    }
    return openable;
  }
}
