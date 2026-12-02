import { Assert } from "@alliance/common/types";
import { BadRequestException, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { writeUnderLive } from "src/datasources/soft-delete";
import { ReminderGroupService } from "src/notifs/reminder-group.service";
import {
  assertNoPartitionLaunch,
  followGrid,
} from "src/suite-partitions/partition-guards";
import { Form } from "src/tasks/entities/form.entity";
import { FormSnapshotService } from "src/tasks/formsnapshot.service";
import { parseFormSchemaOrThrow } from "src/tasks/parse-form-schema";
import { User } from "src/user/entities/user.entity";
import type { IsRelation, Relations } from "src/utils/Repository";
import { type Repository } from "typeorm";
import { parseCohortExpressionForSaveOrThrow } from "./cohort-reference-validation";
import { ExportActionDto } from "./dto/action.dto";
import { ActionEvent } from "./entities/action-event.entity";
import { ActionReviewer } from "./entities/action-reviewer.entity";
import { ActionSuite } from "./entities/action-suite.entity";
import {
  Action,
  CustomActionStat,
  parseAction,
  type ParsedAction,
} from "./entities/action.entity";
import { FormSlugSequence, insertForm } from "./form-slug";
import { GeneralUpdatesService } from "./general-updates.service";
import { assertKoraActionFormsDisplayOnly } from "./kora-intro-form";

@Injectable()
export class ActionImportExportService {
  constructor(
    @InjectRepository(Action)
    private readonly actionRepository: Repository<Action>,
    @InjectRepository(Form)
    private readonly formRepository: Repository<Form>,
    private readonly reminderGroupService: ReminderGroupService,
    private readonly generalUpdates: GeneralUpdatesService,
    private readonly formSnapshotService: FormSnapshotService,
  ) {}

  async exportAction(
    id: number,
    events?: boolean,
    reminders?: boolean,
    taskForm?: boolean,
    suite?: boolean,
  ): Promise<ExportActionDto> {
    const relations: Relations<Action> = {
      authors: true,
      events: events || undefined,
      suite: suite || undefined,
      reviewers: true,
    };

    const action = await this.actionRepository.findOneOrFail({
      where: { id },
      relations,
    });

    const taskFormEntity =
      taskForm && action.taskFormId !== null
        ? await this.formRepository.findOneOrFail({
            where: { id: action.taskFormId },
            relations: { formSnapshot: true },
          })
        : undefined;

    const reminderGroups = reminders
      ? await this.reminderGroupService.getReminderGroupsForEvent(action.id)
      : undefined;

    return new ExportActionDto(action, {
      taskForm: taskFormEntity,
      reminderGroups,
    });
  }

  async importAction(json: string): Promise<ParsedAction> {
    const importaction = JSON.parse(json) as ExportActionDto;

    const {
      taskForm,
      reminderGroups: _reminderGroups,
      suite,
      events,
      activities: _activities,
      authors,
      updates: _updates,
      followUpForms: _followUpForms,
      reviewers,
      project: _project,
      // Ids name different rows in another environment; `taskForm` carries the form itself.
      prerequisiteActionIds: _prerequisiteActionIds,
      taskFormId: _taskFormId,
      // Regenerated, so importing a copy beside its original can't conflict.
      slug: _slug,
      ...actionCols
    } = importaction;

    // typecheck to ensure that we don't override any relations in prod
    type _actionCols_relations = {
      [K in keyof typeof actionCols as K extends keyof Action
        ? K
        : never]: IsRelation<(typeof actionCols)[K]> extends true
        ? K
        : undefined;
    }[keyof typeof actionCols];
    type _ensure_ImportActionDto_noRelations = Assert<
      _actionCols_relations extends undefined ? true : false
    >;

    const cohortExpression =
      actionCols.cohortExpression == null
        ? undefined
        : await parseCohortExpressionForSaveOrThrow({
            em: this.actionRepository.manager,
            value: actionCols.cohortExpression,
          });

    const pastedForm = taskForm && {
      title: taskForm.title,
      schema: await this.parseTaskFormSchemaOrThrow(taskForm),
    };

    let suiteIdToSync: number | undefined;
    const result = await this.actionRepository.manager.transaction(
      async (em) => {
        const actionRepo = em.getRepository(Action);
        const suiteRepo = em.getRepository(ActionSuite);
        const eventRepo = em.getRepository(ActionEvent);

        const inserted = await actionRepo.insert({
          ...actionCols,
          // Exports taken before the column was NOT NULL can carry null.
          customStatType: actionCols.customStatType ?? CustomActionStat.NONE,
          // Exports taken before blank thumbnails were cleared can carry one.
          squareThumbnailImage: actionCols.squareThumbnailImage?.trim() || null,
          cohortExpression,
          id: undefined,
        });

        const actionId = inserted.identifiers[0].id as number;

        if (reviewers?.length) {
          await em.getRepository(ActionReviewer).insert(
            [...reviewers]
              .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
              .map((reviewer, position) => ({
                name: reviewer.name,
                url: reviewer.url ?? null,
                icon: reviewer.icon ?? null,
                position,
                actionId,
              })),
          );
        }

        if (suite) {
          let foundSuite = await suiteRepo.findOne({
            where: { name: suite.name },
            lock: { mode: "for_key_share" },
          });
          if (!foundSuite) {
            foundSuite = await suiteRepo.save(
              suiteRepo.create({ name: suite.name }),
            );
          }
          await actionRepo.update(actionId, { suite: { id: foundSuite.id } });
          suiteIdToSync = foundSuite.id;
        }

        if (authors?.length) {
          await writeUnderLive(em, {
            parents: authors.map((a) => ({ target: User, id: a.id })),
            notFound: "That author is gone",
            write: () =>
              actionRepo
                .createQueryBuilder()
                .relation(Action, "authors")
                .of(actionId)
                .add(authors.map((a) => ({ id: a.id }))),
          });
        }

        if (pastedForm) {
          const snapshot = await this.formSnapshotService.findOrCreate(
            pastedForm.schema,
            em,
          );
          const newTaskForm = await insertForm(em, {
            form: {
              title: pastedForm.title,
              formSnapshotId: snapshot.id,
              formSnapshot: snapshot,
            },
            placement: { actionId, sequence: FormSlugSequence.Main },
          });
          await actionRepo.update(actionId, { taskFormId: newTaskForm.id });
        }

        if (events?.length) {
          await eventRepo.insert(
            events.map((e) => ({
              ...e,
              updates: undefined,
              id: undefined,
              action: { id: actionId },
            })),
          );
        }
        await assertKoraActionFormsDisplayOnly(
          em,
          await actionRepo.findOneByOrFail({ id: actionId }),
        );
        await followGrid(em, { actionIds: [actionId], entering: true });
        await assertNoPartitionLaunch(em, [actionId]);

        return actionRepo.findOneOrFail({
          where: { id: actionId },
          relations: { reviewers: true, events: true, followUpForms: true },
        });
      },
    );
    await this.generalUpdates.syncGeneralUpdateDatesForSuites([suiteIdToSync]);
    return parseAction(result);
  }

  // Snapshot ids name different snapshots in another environment, so the
  // pasted form keeps its content and the snapshot is matched by hash.
  private async parseTaskFormSchemaOrThrow(taskForm: Form) {
    if (!taskForm.formSnapshot) {
      throw new BadRequestException(
        "The pasted task form has no content (formSnapshot.schema)",
      );
    }
    return parseFormSchemaOrThrow({
      formRepository: this.formRepository,
      schema: taskForm.formSnapshot.schema,
      formId: undefined,
    });
  }
}
