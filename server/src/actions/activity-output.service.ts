import { ExceptionEvent } from "@alliance/common/analytics";
import { postedOutput } from "@alliance/common/forms/posted-output";
import { formRandomizationKey } from "@alliance/common/forms/randomization-key";
import { Injectable, Logger } from "@nestjs/common";
import { PosthogService } from "src/posthog/posthog.service";
import {
  FormResponse,
  loadedFormResponseSnapshot,
  parseFormResponse,
  type ParsedFormResponse,
} from "src/tasks/entities/formresponse.entity";
import { memberSnapshotSchema } from "src/tasks/form-snapshot-schema";
import { ActionActivity } from "./entities/action-activity.entity";

@Injectable()
export class ActivityOutputService {
  private readonly logger = new Logger(ActivityOutputService.name);

  constructor(private readonly posthogService: PosthogService) {}

  /** `ownView` shows the member their own answers, including private ones. */
  buildOutputFormResponse(
    activity: ActionActivity,
    { ownView = false }: { ownView?: boolean } = {},
  ): ParsedFormResponse | undefined {
    if (!activity.taskFormResponse) {
      return undefined;
    }

    const response = parseFormResponse(
      Object.assign(new FormResponse(), activity.taskFormResponse),
    );
    const snapshot = loadedFormResponseSnapshot(activity.taskFormResponse);
    const { output, malformedListFieldIds } = postedOutput({
      schema: memberSnapshotSchema(snapshot, {
        assignedRow: response.assignedRow,
        userId: null,
      }),
      answers: response.answers,
      publicAnswers: ownView
        ? Object.fromEntries(
            Object.keys(response.answers).map((key) => [key, true]),
          )
        : (response.publicAnswers ?? {}),
      validatorResults: response.visibilityValidatorResults,
      deviceType: response.deviceType ?? undefined,
      formulaChoices: response.formulaChoices,
      randomizationKey: formRandomizationKey({
        formId: response.formId,
        activeUserKey: activity.userId ? String(activity.userId) : null,
      }),
      memberStats: response.memberStats,
    });
    for (const fieldId of malformedListFieldIds) {
      const message = `Form response ${response.id}: stored answer for list field ${fieldId} is not a list of rows`;
      this.logger.error(message);
      this.posthogService.captureException({
        event: ExceptionEvent.MalformedListAnswer,
        error: new Error(message),
        properties: { formResponseId: response.id, fieldId },
      });
    }
    if (!output) {
      return undefined;
    }
    return Object.assign(response, {
      answers: output.answers,
      publicAnswers: output.publicAnswers,
      visibilityValidatorResults: {},
      formulaChoices: output.formulaChoices,
      formSnapshot: { ...snapshot, schema: output.schema },
    });
  }
}
