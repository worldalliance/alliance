import { Injectable } from "@nestjs/common";
import type { User } from "src/user/entities/user.entity";
import { CohortAdmissionService } from "./cohort-admission.service";
import { readsSavedDecisions } from "./cohort-decision";
import type { CohortResolutionSession } from "./cohort-resolution-session";
import type { ParsedAction } from "./entities/action.entity";
import { SingleMemberCohortService } from "./single-member-cohort.service";
import type { ViewerCohort } from "./user-action-status";

@Injectable()
export class ViewerCohortService {
  constructor(
    private readonly singleMemberCohortService: SingleMemberCohortService,
    private readonly cohortAdmissionService: CohortAdmissionService,
  ) {}

  /**
   * The viewer's {@link ViewerCohort} on one action — the single evaluation
   * feeding `canParticipate`/`viewer.canComplete`, `shouldParticipate`, and
   * `viewer`. No member-action-phase gate: the completion rule (unlike
   * assignment) applies to actions whose phase isn't scheduled yet, and
   * gating here made `viewer.canComplete` disagree with `findCompletionBlock`
   * (which the complete mutation enforces).
   */
  async compute(params: {
    action: ParsedAction;
    user: User | null;
    session: CohortResolutionSession;
    now: Date;
    /** Actions to read from the live cohort; see `reconcileForUser`. */
    undecidedActionIds: ReadonlySet<number>;
  }): Promise<ViewerCohort> {
    const { action, user, session, now, undecidedActionIds } = params;
    if (!user) {
      return { admitted: false, eligible: false, optionalRow: false };
    }
    const [live, admittedActionIds, optionalRowActionIds] = await Promise.all([
      this.singleMemberCohortService.computeIsInActionCohort({
        user,
        action,
        session,
      }),
      this.cohortAdmissionService.loadAdmittedActionIds(user.id, session),
      this.cohortAdmissionService.loadOptionalRowActionIds(user.id, session),
    ]);
    const saved =
      readsSavedDecisions(action, now) && !undecidedActionIds.has(action.id);
    const admitted = saved ? admittedActionIds.has(action.id) : live;
    return {
      admitted,
      eligible: admitted || live,
      optionalRow: saved && optionalRowActionIds.has(action.id),
    };
  }
}
