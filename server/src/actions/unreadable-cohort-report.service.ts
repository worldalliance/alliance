import { ExceptionEvent } from "@alliance/common/analytics";
import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { PosthogService } from "src/posthog/posthog.service";
import type { Repository } from "typeorm";
import { Action } from "./entities/action.entity";
import { FollowUpForm } from "./entities/follow-up-form.entity";
import { parseStoredCohort, UnreadableCohort } from "./unreadable-cohort";

@Injectable()
export class UnreadableCohortReportService {
  private readonly logger = new Logger(UnreadableCohortReportService.name);

  constructor(
    @InjectRepository(Action)
    private readonly actionRepository: Repository<Action>,
    @InjectRepository(FollowUpForm)
    private readonly followUpFormRepository: Repository<FollowUpForm>,
    private readonly posthog: PosthogService,
  ) {}

  /** Reports every unreadable stored cohort in one exception, so a bad row doesn't alert on each read. */
  async report(): Promise<void> {
    const [actions, forms] = await Promise.all([
      this.actionRepository.find({
        select: { id: true, cohortExpression: true },
        order: { id: "ASC" },
      }),
      this.followUpFormRepository.find({
        select: { id: true, cohortExpression: true },
        order: { id: "ASC" },
      }),
    ]);
    const unreadable = [
      ...actions.map((row) => ({ name: `action ${row.id}`, row })),
      ...forms.map((row) => ({ name: `follow-up form ${row.id}`, row })),
    ].flatMap(({ name, row }) => {
      const cohort = parseStoredCohort(row.cohortExpression);
      return cohort instanceof UnreadableCohort
        ? [`${name} (${cohort.describe()})`]
        : [];
    });
    if (unreadable.length === 0) return;
    const error = new Error(
      `Stored cohorts can't be read: ${unreadable.join(", ")}`,
    );
    this.logger.error(error.message);
    this.posthog.captureException({
      event: ExceptionEvent.StoredCohortUnreadable,
      error,
    });
  }
}
