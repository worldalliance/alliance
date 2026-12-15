import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { throwIfSlugTaken } from "src/datasources/slug-column";
import {
  softDeleteWhere,
  updateLive,
  writeUnderLive,
} from "src/datasources/soft-delete";
import { EditableContent } from "src/forum/entities/editablecontent.entity";
import { followGrid } from "src/suite-partitions/partition-guards";
import { Form } from "src/tasks/entities/form.entity";
import { User } from "src/user/entities/user.entity";
import type {
  Relations,
  Repository as TypedRepository,
} from "src/utils/Repository";
import {
  DeepPartial,
  type EntityManager,
  ILike,
  In,
  type Repository,
} from "typeorm";
import { UserService } from "../user/user.service";
import { ActionFormLinksService } from "./action-form-links.service";
import { dropEchoedImages, rewriteRenderedImages } from "./action-image-input";
import { replaceReviewers } from "./action-reviewers";
import { isActionUpdatePublished } from "./action-update-visibility";
import { ActionVisibilityService } from "./action-visibility.service";
import { assertAlwaysOnOutsideSuites } from "./always-on-guards";
import { CohortDecisionStaffService } from "./cohort-decision-staff.service";
import {
  assertNotInACohort,
  parseCohortExpressionForSaveOrThrow,
  parseCohortExpressionOrThrow,
} from "./cohort-reference-validation";
import { CohortResolutionSession } from "./cohort-resolution-session";
import { CohortResolverService } from "./cohort-resolver.service";
import { ActionReviewerDto } from "./dto/action-reviewer.dto";
import {
  CreateActionDto,
  SetPriorityDto,
  UpdateActionDto,
} from "./dto/action.dto";
import { ActionStatus } from "./entities/action-event.entity";
import { ActionReviewer } from "./entities/action-reviewer.entity";
import { ActionSuite } from "./entities/action-suite.entity";
import {
  Action,
  ACTION_SLUG_INDEX,
  parseAction,
  type ParsedAction,
} from "./entities/action.entity";
import { FormSlugSequence, slugFormForAction } from "./form-slug";
import { GeneralUpdatesService } from "./general-updates.service";
import { assertLaunchAllowed } from "./launch-guards";
import {
  assertNotAPrerequisite,
  assertPrerequisitesValid,
} from "./prerequisite-validation";
import { setPriorities, shiftPrioritiesAfterInsertion } from "./priority-order";
import { renameSoleActionSuite } from "./sole-action-suite";

const ACTION_PARENT_GONE = "That suite, author or form is gone";

@Injectable()
export class ActionsService {
  private readonly logger = new Logger(ActionsService.name);

  constructor(
    @InjectRepository(Action)
    private actionRepository: Repository<Action>,
    @InjectRepository(ActionReviewer)
    private readonly actionReviewerRepository: Repository<ActionReviewer>,
    @InjectRepository(EditableContent)
    private readonly editableContentRepository: TypedRepository<EditableContent>,
    private userService: UserService,
    private readonly cohortResolverService: CohortResolverService,
    private readonly cohortDecisionStaffService: CohortDecisionStaffService,
    private readonly actionVisibility: ActionVisibilityService,
    private readonly generalUpdates: GeneralUpdatesService,
    private readonly formLinks: ActionFormLinksService,
  ) {}

  async findActionById(id: number): Promise<Action | null> {
    return this.actionRepository.findOne({ where: { id } });
  }

  /** Reviewers are ordered by the position the admin sent them in. */
  private reviewerRows(reviewers: ActionReviewerDto[]): ActionReviewer[] {
    return reviewers.map((reviewer, position) =>
      this.actionReviewerRepository.create({
        name: reviewer.name,
        url: reviewer.url ?? null,
        icon: reviewer.icon ?? null,
        position,
      }),
    );
  }

  async create(createActionDto: CreateActionDto): Promise<ParsedAction> {
    const saved = await this.insertAction(
      this.actionRepository.manager,
      createActionDto,
    );
    await this.afterActionInserted(saved);
    return parseAction(saved);
  }

  /** Joins `em`'s transaction when one is active; then call `afterActionInserted`. */
  async insertAction(
    em: EntityManager,
    createActionDto: CreateActionDto,
  ): Promise<Action> {
    const { suiteId, authorIds, reviewers, ...rest } = createActionDto;
    rewriteRenderedImages(rest, this.logger);
    if (rest.cohortExpression != null) {
      rest.cohortExpression = await parseCohortExpressionForSaveOrThrow({
        em: this.actionRepository.manager,
        value: rest.cohortExpression,
      });
    }
    if (rest.taskFormId != null) {
      await this.formLinks.assertFormIdNotUsedAsVariant(rest.taskFormId);
    }
    const action = this.actionRepository.create(rest);
    action.reviewers = this.reviewerRows(reviewers ?? []);
    action.followUpForms = [];
    action.events = [];

    if (suiteId) {
      const suite = await em.findOneOrFail(ActionSuite, {
        where: { id: suiteId },
      });
      action.suite = suite;
    }

    if (authorIds !== undefined) {
      action.authors = authorIds.length
        ? await this.userService.findByIds(authorIds)
        : [];
    }

    return writeUnderLive(em, {
      parents: [
        ...(action.suite ? [{ target: ActionSuite, id: action.suite.id }] : []),
        ...(action.authors ?? []).map(({ id }) => ({ target: User, id })),
        ...(rest.taskFormId == null
          ? []
          : [{ target: Form, id: rest.taskFormId }]),
      ],
      notFound: ACTION_PARENT_GONE,
      write: async (em) => {
        const inserted = await em.save(Action, action);
        await assertPrerequisitesValid({ em, actionIds: [inserted.id] });
        await followGrid(em, { actionIds: [inserted.id], entering: true });
        // A partitioned suite's grid may have set the optional flag.
        inserted.optional = (
          await em.findOneByOrFail(Action, { id: inserted.id })
        ).optional;
        if (rest.taskFormId != null) {
          await slugFormForAction(em, {
            formId: rest.taskFormId,
            actionId: inserted.id,
            sequence: FormSlugSequence.Main,
          });
        }
        return inserted;
      },
    }).catch((error: unknown) => {
      throwIfSlugTaken({
        error,
        indexName: ACTION_SLUG_INDEX,
        slug: rest.slug,
      });
      throw error;
    });
  }

  async afterActionInserted(saved: Action): Promise<void> {
    await shiftPrioritiesAfterInsertion(this.actionRepository.manager);
    await this.generalUpdates.syncGeneralUpdateDatesForSuites([
      saved.suite?.id,
    ]);
  }

  async findAll(): Promise<ParsedAction[]> {
    const actions = await this.actionRepository.find({
      relations: {
        events: true,
        activities: true,
        suite: true,
      },
    });
    return actions.map(parseAction);
  }

  async findAllSorted(
    relations:
      | Omit<Relations<Action>, "usersCompleted" | "status">
      | undefined = undefined,
    limit?: number,
  ): Promise<ParsedAction[]> {
    // Sort by:
    // 1. Soonest upcoming event (sooner first)
    // 2. Latest past member action event (later first)
    // 3. Priority (higher priority first)

    const qb = this.actionRepository
      .createQueryBuilder("a")
      .select("a.id", "id")
      .leftJoin("a.events", "e")
      .addSelect(
        `
    MIN(CASE WHEN e.date > NOW() THEN e.date END)
  `,
        "soonest_future_event_date",
      )
      .addSelect(
        `
    MAX(CASE
      WHEN e.newStatus = :memberAction THEN e.date
    END)
  `,
        "latest_memberaction_event_date",
      )
      .setParameter("memberAction", ActionStatus.MemberAction)
      .groupBy("a.id")
      .orderBy(
        "CASE WHEN MIN(CASE WHEN e.date > NOW() THEN e.date END) IS NULL THEN 1 ELSE 0 END",
        "ASC",
      ) // actions with future events first
      .addOrderBy("soonest_future_event_date", "ASC") // earliest future event first
      .addOrderBy(
        "CASE WHEN MAX(CASE WHEN e.newStatus = :memberAction THEN e.date END) IS NULL THEN 1 ELSE 0 END",
        "ASC",
      ) // actions with past member-action events next
      .addOrderBy("latest_memberaction_event_date", "DESC") // latest member-action event first
      .addOrderBy("a.priority", "ASC"); // higher priority first

    if (limit) {
      qb.limit(limit);
    }
    const actionIds = (await qb.getRawMany<{ id: number }>()).map(
      (row) => row.id,
    );

    if (actionIds.length === 0) {
      return [];
    }

    const actionsWithRelations = await this.actionRepository.find({
      where: { id: In(actionIds) },
      relations,
      relationLoadStrategy: "query",
    });

    const actionMap = new Map(actionsWithRelations.map((a) => [a.id, a]));
    return actionIds.map((id) => parseAction(actionMap.get(id)!));
  }

  async findIdBySlug(slug: string): Promise<number> {
    const action = await this.actionRepository.findOne({
      where: { slug },
      select: { id: true },
    });
    if (!action) throw new NotFoundException(`Action "${slug}" not found`);
    return action.id;
  }

  async findOneOrFail(params: {
    id: number;
    userId?: number;
    serverSide?: boolean;
    /**
     * Admin surfaces need the unpublished updates they are about to write —
     * everything else gets the member-visible set, so a new caller is safe by
     * default rather than by remembering to filter.
     */
    includeUnpublishedUpdates?: boolean;
    /** Share per-user leaf lookups; see SingleMemberCohortService.computeIsInCohortExpression. */
    session?: CohortResolutionSession;
  }): Promise<ParsedAction> {
    const {
      id,
      userId,
      serverSide = false,
      includeUnpublishedUpdates = false,
      session,
    } = params;

    const user = userId
      ? await this.userService.findOne(userId, {
          tags: true,
          contractEvents: true,
          awayRanges: true,
        })
      : null;
    const fetched = await this.actionRepository.findOne({
      where: { id },
      relations: {
        events: true,
        activities: true,
        updates: { schemaSnapshot: true },
        suite: true,
        project: true,
        projectTask: true,
        authors: true,
        followUpForms: { form: true },
        reviewers: true,
      },
      relationLoadStrategy: "query",
    });
    const action = fetched ? parseAction(fetched) : null;

    if (action && !includeUnpublishedUpdates) {
      const now = new Date();
      action.updates = action.updates?.filter((update) =>
        isActionUpdatePublished(update, now),
      );
    }

    if (
      !action ||
      !(
        (await this.actionVisibility.userCanOpenAction({
          action,
          user,
          session,
        })) || serverSide
      )
    ) {
      throw new NotFoundException("Action not found");
    }
    return action;
  }

  setPriorityOrder(dto: SetPriorityDto): Promise<void> {
    return setPriorities(this.actionRepository.manager, dto);
  }

  async update(
    id: number,
    updateActionDto: UpdateActionDto,
    userId: number,
  ): Promise<ParsedAction> {
    const action: DeepPartial<Action> | null =
      await this.actionRepository.findOne({
        where: { id },
        relations: {
          authors: true,
          suite: true,
        },
      });

    if (!action) {
      throw new NotFoundException("Action not found");
    }
    const oldSuiteId = action.suite?.id;

    const { suiteId, authorIds, reviewers, ...rest } = updateActionDto;
    dropEchoedImages({ next: rest, stored: action, logger: this.logger });
    if (rest.cohortExpression != null) {
      rest.cohortExpression = await parseCohortExpressionForSaveOrThrow({
        em: this.actionRepository.manager,
        value: rest.cohortExpression,
        stored: action.cohortExpression,
      });
    }

    if (
      rest.optional === false &&
      action.optional === true &&
      (await this.cohortDecisionStaffService.hasDecisions(id))
    ) {
      throw new BadRequestException(
        "Optional can't change to mandatory once members have cohort decisions for this action.",
      );
    }

    if (rest.taskFormId != null && rest.taskFormId !== action.taskFormId) {
      await this.formLinks.assertFormIdNotUsedAsVariant(rest.taskFormId);
    }

    action.suite = { id: suiteId ?? undefined };

    if (authorIds !== undefined) {
      action.authors = authorIds.length
        ? await this.userService.findByIds(authorIds)
        : [];
    }

    const previousTaskFormId = action.taskFormId;
    const newName = rest.name === action.name ? undefined : rest.name;
    Object.assign(action, rest);

    const suiteAfter = suiteId === undefined ? oldSuiteId : suiteId;
    // One transaction keeps a failed save from dropping replaced reviewers.
    // The suite is locked before the action, the order a partition save takes.
    await writeUnderLive(this.actionRepository.manager, {
      parents: [
        ...(suiteAfter == null
          ? []
          : [{ target: ActionSuite, id: suiteAfter }]),
        ...(action.authors ?? []).flatMap((author) =>
          author.id === undefined ? [] : [{ target: User, id: author.id }],
        ),
        ...(rest.taskFormId == null || rest.taskFormId === previousTaskFormId
          ? []
          : [{ target: Form, id: rest.taskFormId }]),
      ],
      notFound: ACTION_PARENT_GONE,
      saved: {
        target: Action,
        id,
        notFound: "Action not found",
      },
      write: async (em) => {
        if (reviewers !== undefined) {
          action.reviewers = await replaceReviewers({
            em,
            actionId: id,
            rows: this.reviewerRows(reviewers),
          });
        }
        await assertAlwaysOnOutsideSuites(em, { actionId: id, suiteId });
        await em.save(Action, action);
        await followGrid(em, {
          actionIds: [id],
          entering: suiteId != null && suiteId !== oldSuiteId,
        });
        await assertLaunchAllowed(em, [id]);
        if (newName !== undefined && suiteId != null) {
          await renameSoleActionSuite(em, {
            suiteId,
            actionId: id,
            name: newName,
          });
        }
        if (rest.prerequisiteActionIds !== undefined) {
          await assertPrerequisitesValid({ em, actionIds: [id] });
        }
        if (rest.taskFormId != null && rest.taskFormId !== previousTaskFormId) {
          await slugFormForAction(em, {
            formId: rest.taskFormId,
            actionId: id,
            sequence: FormSlugSequence.Main,
          });
        }
      },
    }).catch((error: unknown) => {
      throwIfSlugTaken({
        error,
        indexName: ACTION_SLUG_INDEX,
        slug: rest.slug,
      });
      throw error;
    });
    const newSuiteId = action.suite?.id;
    await this.generalUpdates.syncGeneralUpdateDatesForSuites([
      oldSuiteId,
      newSuiteId,
    ]);

    return this.findOneOrFail({ id, userId });
  }

  async remove(id: number) {
    const action = await this.actionRepository.findOne({
      where: { id },
      relations: { suite: true },
    });
    await this.actionRepository.manager.transaction(async (em) => {
      await softDeleteWhere(em, { target: Action, where: { id } });
      await assertNotAPrerequisite({ em, actionId: id });
      await assertNotInACohort({ em, actionId: id });
    });
    await this.generalUpdates.syncGeneralUpdateDatesForSuites([
      action?.suite?.id,
    ]);
  }

  async findByName(
    name: string,
    requestingUserId: number,
  ): Promise<ParsedAction[]> {
    const [actions, user] = await Promise.all([
      this.actionRepository.find({
        where: { name: ILike(`%${name}%`) },
        relations: { events: true },
      }),
      this.actionVisibility.loadUserForActionVisibility(requestingUserId),
    ]);
    return this.actionVisibility.listableActions({
      actions: actions.map(parseAction),
      user,
    });
  }

  archive(id: number): Promise<ParsedAction> {
    return this.setArchived({ id, archived: true });
  }

  unarchive(id: number): Promise<ParsedAction> {
    return this.setArchived({ id, archived: false });
  }

  // updateLive() rather than save(): saving the loaded action would also diff
  // its relations, unlinking any follow-up form added since the load.
  private async setArchived(params: {
    id: number;
    archived: boolean;
  }): Promise<ParsedAction> {
    const { id, archived } = params;
    await updateLive(this.actionRepository.manager, {
      target: Action,
      id,
      changes: { archived },
      notFound: "Action not found",
    });
    return parseAction(
      await this.actionRepository.findOneOrFail({
        where: { id },
        relations: { reviewers: true, events: true, followUpForms: true },
      }),
    );
  }

  async evaluateCohortExpressionBatch(expression: unknown): Promise<number[]> {
    const parsed = parseCohortExpressionOrThrow(expression);
    const result =
      await this.cohortResolverService.resolveCohortMemberIds(parsed);
    return Array.from(result);
  }
}
