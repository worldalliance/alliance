import { formSchema } from "@alliance/common/forms/form-schema";
import { GUEST_HEADER } from "@alliance/common/guest";
import { describeSchemaIssues } from "@alliance/common/zod-issues";
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  Request,
  Res,
  UseGuards,
} from "@nestjs/common";
import { ApiOkResponse, ApiResponse } from "@nestjs/swagger";
import type { Request as ExpressRequest, Response } from "express";
import {
  ActionActivityDto,
  OptOutActionDto,
} from "src/actions/dto/action-activity.dto";
import { AuthService } from "src/auth/auth.service";
import { AdminGuard } from "src/auth/guards/admin.guard";
import { AuthGuard } from "src/auth/guards/auth.guard";
import { AuthOptionalGuard } from "src/auth/guards/authoptional.guard";
import { Public } from "src/auth/public.decorator";
import { extractGuestToken, type JwtRequest } from "src/auth/tokens";
import { respondentId } from "./entities/formresponse.entity";
import { FormDraftService } from "./form-draft.service";
import { FormResponseHistoryDto } from "./form-response-history.dto";
import { FormResponseQueryService } from "./form-response-query.service";
import { FormResponseWriterService } from "./form-response-writer.service";
import {
  FormSnapshotMigrationDto,
  MigrateResponseSnapshotsDto,
  MigrateResponseSnapshotsResultDto,
} from "./form-snapshot-migration.dto";
import { FormSubmissionService } from "./form-submission.service";
import {
  CreateFormDto,
  FormAggregateViewsDto,
  FormDraftDto,
  FormDto,
  FormResponseCountDto,
  FormResponseDto,
  FormResponsesByFormsDto,
  FormSummaryDto,
  GuestFormResponseDto,
  LinkedGuestDraftDto,
  MaybeFormDraftDto,
  SaveFormDraftDto,
  SetOutputSharingDto,
  SubmitFollowUpFormDto,
  SubmitFormDto,
  UpdateFormDto,
  UpdateFormSlugDto,
} from "./form.dto";
import {
  VisibilityProfilesDto,
  VisibilityProfilesRequestDto,
} from "./member-visibility.dto";
import { MemberVisibilityService } from "./member-visibility.service";
import { TasksService } from "./tasks.service";
import {
  CountVariableAggregatesDto,
  VariableAggregatesDto,
} from "./variable-aggregates.dto";

const formulaSourcesChangedResponse = {
  status: 409,
  description:
    "The member's answers to a form an options formula reads changed since the form loaded them.",
} as const;

@Controller("tasks")
export class TasksController {
  constructor(
    private readonly tasksService: TasksService,
    private readonly formResponseQueryService: FormResponseQueryService,
    private readonly formSubmissionService: FormSubmissionService,
    private readonly formDraftService: FormDraftService,
    private readonly authService: AuthService,
    private readonly formResponseWriterService: FormResponseWriterService,
    private readonly memberVisibilityService: MemberVisibilityService,
  ) {}

  @Post("visibilityProfiles")
  @UseGuards(AdminGuard)
  @ApiOkResponse({ type: VisibilityProfilesDto })
  async visibilityProfilesAdmin(
    @Body() body: VisibilityProfilesRequestDto,
  ): Promise<VisibilityProfilesDto> {
    const schema = formSchema.safeParse(body.schema);
    if (!schema.success) {
      throw new BadRequestException(
        `The form schema is invalid: ${describeSchemaIssues(schema.error).join("; ")}`,
      );
    }
    const profiles = await this.memberVisibilityService.profiles({
      schema: schema.data,
      userIds: body.userIds,
    });
    if (!profiles.ok) {
      throw new NotFoundException(
        `No user has id ${profiles.error.unknownUserIds.join(", ")}`,
      );
    }
    return new VisibilityProfilesDto({ profiles: profiles.value });
  }

  @Post("submitForm/:id")
  @UseGuards(AuthGuard)
  @ApiOkResponse({ type: FormResponseDto })
  @ApiResponse(formulaSourcesChangedResponse)
  async submitForm(
    @Request() req: JwtRequest,
    @Param("id", ParseIntPipe) id: number,
    @Body() body: SubmitFormDto,
  ): Promise<FormResponseDto> {
    return new FormResponseDto({
      response: await this.formSubmissionService.submitForm(
        +id,
        req.user.sub,
        body,
      ),
      memberId: req.user.sub,
    });
  }

  @Post("submitPublicForm/:id")
  @Public()
  @ApiOkResponse({ type: FormResponseDto })
  async submitPublicForm(
    @Request() req: ExpressRequest,
    @Res({ passthrough: true }) res: Response,
    @Param("id", ParseIntPipe) id: number,
    @Body() body: SubmitFormDto,
  ): Promise<FormResponseDto> {
    const authenticatedUserId =
      await this.authService.getAuthenticatedUserId(req);
    if (authenticatedUserId !== null) {
      throw new BadRequestException(
        "Authenticated users must use /tasks/submitForm/:id",
      );
    }
    const incomingToken = extractGuestToken(req);
    const { guestId, guestToken } =
      await this.authService.createGuestSession(incomingToken);
    this.authService.setGuestCookie(res, guestToken);
    res.setHeader(GUEST_HEADER, guestToken);
    return new FormResponseDto({
      response: await this.formSubmissionService.submitFormPublic({
        formId: +id,
        submitFormDto: body,
        guestId,
      }),
      memberId: null,
    });
  }

  @Post("submitFollowUpForm/:followUpFormId")
  @UseGuards(AuthGuard)
  @ApiOkResponse({ type: FormResponseDto })
  @ApiResponse(formulaSourcesChangedResponse)
  async submitFollowUpForm(
    @Request() req: JwtRequest,
    @Param("followUpFormId", ParseIntPipe) followUpFormId: number,
    @Body() body: SubmitFollowUpFormDto,
  ): Promise<FormResponseDto> {
    return new FormResponseDto({
      response: await this.formSubmissionService.submitFollowUpForm(
        followUpFormId,
        req.user.sub,
        body,
      ),
      memberId: req.user.sub,
    });
  }

  @Post("createForm")
  @UseGuards(AdminGuard)
  @ApiOkResponse({ type: FormDto })
  async createFormAdmin(@Body() body: CreateFormDto): Promise<FormDto> {
    return new FormDto(await this.tasksService.createForm(body));
  }

  @Get("listForms")
  @UseGuards(AdminGuard)
  @ApiOkResponse({ type: [FormSummaryDto] })
  async listFormsAdmin(): Promise<FormSummaryDto[]> {
    const summaries = await this.tasksService.listForms();
    return summaries.map((summary) => new FormSummaryDto(summary));
  }

  @Get("responses/:id")
  @UseGuards(AdminGuard)
  @ApiOkResponse({ type: [FormResponseDto] })
  async getFormResponsesAdmin(
    @Param("id", ParseIntPipe) id: number,
  ): Promise<FormResponseDto[]> {
    return this.formResponseQueryService.getFormResponses(id);
  }

  @Post("responses/byForms")
  @UseGuards(AdminGuard)
  @ApiOkResponse({ type: [FormResponseDto] })
  async getFormResponsesByFormsAdmin(
    @Body() body: FormResponsesByFormsDto,
  ): Promise<FormResponseDto[]> {
    return this.formResponseQueryService.getFormResponsesForForms(body.formIds);
  }

  @Post("responses/counts")
  @UseGuards(AdminGuard)
  @ApiOkResponse({ type: [FormResponseCountDto] })
  async getFormResponseCountsAdmin(
    @Body() body: FormResponsesByFormsDto,
  ): Promise<FormResponseCountDto[]> {
    const counts =
      await this.formResponseQueryService.getFormResponseCountsForForms(
        body.formIds,
      );
    return counts.map((count) => new FormResponseCountDto(count));
  }

  @Get("forms/:formId/snapshotMigration")
  @UseGuards(AdminGuard)
  @ApiOkResponse({ type: FormSnapshotMigrationDto })
  async getResponseSnapshotMigrationAdmin(
    @Param("formId", ParseIntPipe) formId: number,
  ): Promise<FormSnapshotMigrationDto> {
    return new FormSnapshotMigrationDto(
      await this.tasksService.getResponseSnapshotMigration(formId),
    );
  }

  @Patch("forms/:formId/responseSnapshots")
  @UseGuards(AdminGuard)
  @ApiOkResponse({ type: MigrateResponseSnapshotsResultDto })
  @ApiResponse({
    status: 409,
    description:
      "The form snapshot changed since the migration was reviewed (optimistic-concurrency conflict).",
  })
  async migrateResponseSnapshotsAdmin(
    @Param("formId", ParseIntPipe) formId: number,
    @Body() body: MigrateResponseSnapshotsDto,
  ): Promise<MigrateResponseSnapshotsResultDto> {
    return new MigrateResponseSnapshotsResultDto(
      await this.tasksService.migrateResponseSnapshots(
        formId,
        body.responseIds,
        body.targetSnapshotId,
      ),
    );
  }

  @Patch("myResponse/:responseId/sharing")
  @UseGuards(AuthGuard)
  @ApiOkResponse({ type: FormResponseDto })
  async setOutputSharing(
    @Param("responseId", ParseIntPipe) responseId: number,
    @Request() req: JwtRequest,
    @Body() body: SetOutputSharingDto,
  ): Promise<FormResponseDto> {
    return new FormResponseDto({
      response: await this.formResponseWriterService.setOutputSharing({
        responseId,
        userId: req.user.sub,
        sharePublicly: body.sharePublicly,
      }),
      memberId: req.user.sub,
    });
  }

  @Get("myResponse/:id")
  @UseGuards(AuthGuard)
  @ApiOkResponse({ type: FormResponseDto })
  async getMyFormResponse(
    @Param("id", ParseIntPipe) id: number,
    @Request() req: JwtRequest,
  ): Promise<FormResponseDto> {
    return new FormResponseDto({
      response: await this.formResponseQueryService.getMyFormResponse(
        req.user.sub,
        id,
      ),
      memberId: req.user.sub,
    });
  }

  @Get("myResponseHistory/:id")
  @UseGuards(AuthGuard)
  @ApiOkResponse({ type: FormResponseHistoryDto })
  async getMyFormResponseHistory(
    @Param("id", ParseIntPipe) id: number,
    @Request() req: JwtRequest,
  ): Promise<FormResponseHistoryDto> {
    return new FormResponseHistoryDto(
      await this.formResponseQueryService.getFormResponseHistory({
        userId: req.user.sub,
        formId: id,
      }),
    );
  }

  @Get("responseHistory/:formId/user/:userId")
  @UseGuards(AdminGuard)
  @ApiOkResponse({ type: FormResponseHistoryDto })
  async getMemberFormResponseHistoryAdmin(
    @Param("formId", ParseIntPipe) formId: number,
    @Param("userId", ParseIntPipe) userId: number,
  ): Promise<FormResponseHistoryDto> {
    return new FormResponseHistoryDto(
      await this.formResponseQueryService.getFormResponseHistory({
        userId,
        formId,
      }),
    );
  }

  /** Anyone who can open the form, guests included, gets the same counts. */
  @Get("variableAggregates/:formId/snapshot/:formSnapshotId")
  @UseGuards(AuthOptionalGuard)
  @ApiOkResponse({ type: VariableAggregatesDto })
  async getVariableAggregates(
    @Param("formId", ParseIntPipe) formId: number,
    @Param("formSnapshotId", ParseIntPipe) formSnapshotId: number,
  ): Promise<VariableAggregatesDto> {
    return new VariableAggregatesDto(
      await this.formResponseQueryService.countFormVersionAggregates({
        formId,
        formSnapshotId,
      }),
    );
  }

  /** Counts any questions, for previewing a form not yet saved. */
  @Post("variableAggregates")
  @UseGuards(AdminGuard)
  @ApiOkResponse({ type: VariableAggregatesDto })
  async countVariableAggregatesAdmin(
    @Body() body: CountVariableAggregatesDto,
  ): Promise<VariableAggregatesDto> {
    return new VariableAggregatesDto(
      await this.formResponseQueryService.countVariableAggregates(body),
    );
  }

  @Get("guestResponse/:id")
  @Public()
  @ApiOkResponse({ type: GuestFormResponseDto })
  async getGuestFormResponse(
    @Request() req: ExpressRequest,
    @Param("id", ParseIntPipe) id: number,
  ): Promise<GuestFormResponseDto> {
    const token = extractGuestToken(req);
    const guestPayload = token
      ? await this.authService.verifyGuestToken(token)
      : null;
    if (!guestPayload) {
      return new GuestFormResponseDto();
    }
    return new GuestFormResponseDto(
      await this.formResponseQueryService.getGuestFormResponse(
        guestPayload.sub,
        id,
      ),
    );
  }

  @Get("draft/:id")
  @UseGuards(AuthGuard)
  @ApiOkResponse({ type: LinkedGuestDraftDto })
  async getLinkedGuestDraft(
    @Param("id", ParseIntPipe) id: number,
    @Query("actionId", ParseIntPipe) actionId: number,
    @Request() req: JwtRequest,
  ): Promise<LinkedGuestDraftDto> {
    return new LinkedGuestDraftDto({
      draft:
        await this.formResponseQueryService.getLinkedGuestDraftFormResponse({
          userId: req.user.sub,
          formId: id,
          actionId,
        }),
      userId: req.user.sub,
    });
  }

  @Put("formDraft/:id")
  @UseGuards(AuthGuard)
  @ApiOkResponse({ type: FormDraftDto })
  async saveFormDraft(
    @Param("id", ParseIntPipe) id: number,
    @Body() body: SaveFormDraftDto,
    @Request() req: JwtRequest,
  ): Promise<FormDraftDto> {
    return new FormDraftDto(
      await this.formDraftService.saveFormDraft({
        userId: req.user.sub,
        formId: id,
        dto: body,
      }),
    );
  }

  @Get("formDraft/:id")
  @UseGuards(AuthGuard)
  @ApiOkResponse({ type: MaybeFormDraftDto })
  async getFormDraft(
    @Param("id", ParseIntPipe) id: number,
    @Request() req: JwtRequest,
  ): Promise<MaybeFormDraftDto> {
    return new MaybeFormDraftDto(
      await this.formDraftService.getFormDraft(req.user.sub, id),
    );
  }

  @Get("slug/:id")
  @ApiOkResponse({ type: FormDto })
  async getForm(
    @Param("id", ParseIntPipe) id: number,
    @Request() req: ExpressRequest,
  ): Promise<FormDto> {
    return new FormDto(
      await this.tasksService.getMemberForm(
        id,
        await this.authService.getAuthenticatedUserId(req),
      ),
    );
  }

  /** The stored form, unfilled: what the builder edits and clones. */
  @Get("adminForm/:id")
  @UseGuards(AdminGuard)
  @ApiOkResponse({ type: FormDto })
  async getFormAdmin(@Param("id", ParseIntPipe) id: number): Promise<FormDto> {
    return new FormDto(await this.tasksService.getForm(id));
  }

  @Get("aggregateViews/:id")
  @UseGuards(AuthGuard)
  @ApiOkResponse({ type: FormAggregateViewsDto })
  async getFormAggregateViews(
    @Param("id", ParseIntPipe) id: number,
  ): Promise<FormAggregateViewsDto> {
    return new FormAggregateViewsDto(
      await this.tasksService.findFormAggregateViews(id),
    );
  }

  @Put("updateForm/:formId")
  @UseGuards(AdminGuard)
  @ApiOkResponse({ type: FormDto })
  @ApiResponse({
    status: 409,
    description:
      "The form was changed by someone else since it was opened (optimistic-concurrency conflict).",
  })
  async updateFormAdmin(
    @Param("formId", ParseIntPipe) formId: number,
    @Body() body: UpdateFormDto,
  ): Promise<FormDto> {
    return new FormDto(await this.tasksService.updateForm(+formId, body));
  }

  @Patch("forms/:formId/slug")
  @UseGuards(AdminGuard)
  @ApiOkResponse()
  @ApiResponse({
    status: 409,
    description:
      "Another live form of the same action, or with no action, has the slug.",
  })
  async updateFormSlugAdmin(
    @Param("formId", ParseIntPipe) formId: number,
    @Body() body: UpdateFormSlugDto,
  ): Promise<void> {
    await this.tasksService.renameFormSlug({ formId, slug: body.slug });
  }

  @Delete(":id")
  @UseGuards(AdminGuard)
  @ApiOkResponse()
  @ApiResponse({
    status: 409,
    description:
      "Another form's current version has a formula reading this form's answers.",
  })
  async deleteFormAdmin(@Param("id", ParseIntPipe) id: number): Promise<void> {
    return this.tasksService.deleteForm(id);
  }

  @Post("optout/:id")
  @UseGuards(AuthGuard)
  @ApiOkResponse({ type: ActionActivityDto })
  async optout(
    @Request() req: JwtRequest,
    @Param("id", ParseIntPipe) id: number,
    @Body() body: OptOutActionDto,
  ): Promise<ActionActivityDto> {
    if (!body.partialFormData) {
      throw new BadRequestException("Partial form data is required");
    }
    return new ActionActivityDto(
      await this.formSubmissionService.optoutForm(
        id,
        body.actionId,
        req.user.sub,
        {
          reason: body.reason,
          outOfTime: body.outOfTime,
          isMoral: body.isMoral,
        },
        body.partialFormData,
      ),
    );
  }

  @Post("formsForUserSID/:userId")
  @UseGuards(AdminGuard)
  @ApiOkResponse({ type: [FormResponseDto] })
  async getFormsForUserSIDAdmin(
    @Param("userId", ParseIntPipe) userId: number,
  ): Promise<FormResponseDto[]> {
    return (await this.formResponseQueryService.getFormsForUserSID(userId)).map(
      (response) =>
        new FormResponseDto({ response, memberId: respondentId(response) }),
    );
  }
}
