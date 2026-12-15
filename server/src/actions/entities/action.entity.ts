/* alliance/max-lines 550 -- one entity: the action table's columns and relations, with the helpers that read them */
import {
  eventInEffectAt,
  memberActionPhase,
  type MemberActionPhase,
} from "@alliance/common/actionEvent";
import { ActionTaskKind } from "@alliance/common/actionTask";
import {
  cohortExpressionSchema,
  type CohortExpression,
} from "@alliance/common/cohort-expression";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Expose, Transform, Type } from "class-transformer";
import {
  Allow,
  ArrayUnique,
  IsArray,
  IsDate,
  IsDefined,
  IsEmpty,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
} from "class-validator";
import { millisecondsInWeek } from "date-fns/constants";
import {
  CreateDateColumnTz,
  DeleteDateColumnTz,
  UpdateDateColumnTz,
} from "src/datasources/basecolumns";
import { SlugColumn } from "src/datasources/slug-column";
import { User } from "src/user/entities/user.entity";
import type { Relation } from "src/utils/Repository";
import { toDateTime, trimToNull } from "src/utils/transforms";
import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from "typeorm";
import { ActionCategory } from "../action-category";
import { ActionActivity } from "./action-activity.entity";
import { ActionEvent, ActionStatus } from "./action-event.entity";
import { ActionFormVariant } from "./action-form-variant.entity";
import { ActionReviewer } from "./action-reviewer.entity";
import { ActionSuite } from "./action-suite.entity";
import { ActionUpdate } from "./action-update.entity";
import {
  FollowUpForm,
  parseFollowUpForm,
  type ParsedFollowUpForm,
} from "./follow-up-form.entity";
import { ProjectTask } from "./project-task.entity";
import { Project } from "./project.entity";

export enum CustomActionStat {
  NONE = "none",
  USERS_INVITED = "users_invited",
}

/** Weekly actions run in a launch-to-deadline window; always-on ones stay open with no deadline. */
export enum ActionAvailability {
  Weekly = "weekly",
  AlwaysOn = "always_on",
}

export enum VisibilityMode {
  Public = "public",
  AllMembers = "all_members",
  ParticipatingGroups = "participating_groups",
}

/** The event in effect at `at` sets the status; with none, it's Draft. */
export function actionStatusAt(
  events: Pick<ActionEvent, "date" | "newStatus">[],
  at: Date,
): ActionStatus {
  return eventInEffectAt(events, at).event?.newStatus ?? ActionStatus.Draft;
}

export const ACTION_SLUG_INDEX = "IDX_action_slug_live";

@Entity()
@Index(["taskFormId"], { unique: true, where: '"deletedAt" IS NULL' })
@Check(
  "CHK_action_always_on_outside_weeks",
  `"availability" <> 'always_on' OR ("suiteId" IS NULL AND NOT "onboarding")`,
)
export class Action {
  // Fields

  @PrimaryGeneratedColumn()
  @ApiProperty({ description: "Unique identifier for the action" })
  @Allow()
  id: number;

  @Column()
  @ApiProperty({ description: "Name of the action" })
  @IsNotEmpty()
  name: string;

  @SlugColumn(ACTION_SLUG_INDEX)
  @IsDefined()
  slug: string;

  @Column({
    type: "enum",
    enum: ActionCategory,
    array: true,
    default: [],
  })
  @ApiProperty({
    enum: ActionCategory,
    enumName: "ActionCategory",
    isArray: true,
    description: "Alliance goals the action works towards, or meta",
  })
  @IsArray()
  @ArrayUnique()
  @IsEnum(ActionCategory, { each: true })
  category: ActionCategory[];

  @Column({ type: "varchar", nullable: true })
  @ApiProperty({
    type: String,
    nullable: true,
    description: "Image URL for the action",
  })
  @IsOptional()
  @IsString()
  @Transform(trimToNull)
  image: string | null;

  @Column({ type: "varchar", nullable: true })
  @ApiProperty({
    type: String,
    nullable: true,
    description: "Square thumbnail image URL for the action",
  })
  @IsOptional()
  @IsString()
  @Transform(trimToNull)
  squareThumbnailImage: string | null;

  @Column({ type: "varchar", nullable: true })
  @ApiProperty({
    type: String,
    nullable: true,
    description: "Square thumbnail image alt for the action",
  })
  @IsOptional()
  @IsString()
  @Transform(trimToNull)
  squareThumbnailImageAlt: string | null;

  @Column()
  @ApiProperty({ description: "markdown page body" })
  @Allow()
  body: string;

  @Column({ default: "" })
  @ApiProperty({ description: "Short description shown in cards" })
  @IsString()
  shortDescription: string;

  @Column({ type: "int", nullable: true })
  @ApiProperty({
    type: Number,
    nullable: true,
    description: "Time estimate in minutes",
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(2_147_483_647)
  timeEstimate: number | null;

  @Column({
    type: "enum",
    enum: ActionTaskKind,
    enumName: "ActionTaskKind",
    default: ActionTaskKind.Form,
  })
  @ApiProperty({ enum: ActionTaskKind, enumName: "ActionTaskKind" })
  @IsOptional()
  @IsEnum(ActionTaskKind)
  taskKind: ActionTaskKind;

  @Column({ type: "int", nullable: true })
  @ApiProperty({
    type: Number,
    nullable: true,
    description: "Form associated with the action",
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(2_147_483_647)
  taskFormId: number | null;

  @CreateDateColumnTz()
  @ApiProperty({ description: "Timestamp when the action was created" })
  @Allow()
  @Type(() => Date)
  createdAt: Date;

  @UpdateDateColumnTz()
  @ApiProperty({ description: "Timestamp when the action was last updated" })
  @Allow()
  @Type(() => Date)
  updatedAt: Date;

  @Column({ type: "jsonb", nullable: true })
  @ApiProperty({
    description: "Cohort expression tree defining who participates",
    nullable: true,
  })
  @IsOptional()
  @Type(() => Object)
  cohortExpression: unknown | null;

  /**
   * Actions whose outcome a member waits for before this action's cohort
   * decides them. The cohort expression still does the selecting.
   */
  @Column({ type: "integer", array: true, default: [] })
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true })
  prerequisiteActionIds: number[];

  @Column({ default: false })
  @ApiProperty({
    description:
      "special case for contract signing (prevent doing other onboarding actions)",
  })
  @IsDefined()
  isContractSigningAction: boolean;

  @Column({
    type: "enum",
    enum: VisibilityMode,
    default: VisibilityMode.Public,
  })
  @ApiProperty({ enum: VisibilityMode, enumName: "VisibilityMode" })
  @IsDefined()
  visibilityMode: VisibilityMode;

  /** ActionParticipantsService writes it; `update: false` keeps a
   * whole-entity save from restoring a stale count. */
  @Column({ default: 0, update: false })
  @ApiProperty()
  @Allow()
  usersJoined: number;

  /** Orders recomputations of `usersJoined`; one lands only over an older one. */
  @Column({ type: "bigint", update: false, generated: "increment" })
  @IsOptional()
  @IsEmpty()
  usersJoinedComputation: string;

  @Column({ default: 0 })
  @ApiProperty({
    description: "Number of users who have completed the action",
  })
  @Allow()
  usersCompleted: number;

  @Column({
    type: "enum",
    enum: ActionAvailability,
    enumName: "ActionAvailability",
    default: ActionAvailability.Weekly,
  })
  @ApiProperty({ enum: ActionAvailability, enumName: "ActionAvailability" })
  @IsOptional()
  @IsEnum(ActionAvailability)
  availability: ActionAvailability;

  /** When staff relaunched an always-on action, oldest first. */
  @Column({ type: "timestamptz", array: true, default: [] })
  @ApiProperty({ type: Date, isArray: true })
  @Type(() => Date)
  @IsEmpty()
  relaunchedAt: Date[];

  @Column({ default: false })
  @ApiProperty({
    description:
      "Whether the action is an onboarding action (hide for existing members)",
    default: false,
  })
  @Allow()
  onboarding: boolean;

  @Column({ default: false })
  @ApiProperty({
    default: false,
  })
  @Allow()
  archived: boolean;

  @Column({ default: 0 })
  @ApiProperty({ description: "Priority of the action" })
  @IsDefined()
  priority: number;

  @Column({ default: false })
  @ApiProperty()
  @Allow()
  optional: boolean;

  @Column({ default: false })
  @ApiProperty({
    description: "Prevent completion of the action (for old actions)",
  })
  @Allow()
  preventCompletion: boolean;

  @Column({ default: false })
  @ApiProperty({
    description:
      "Show the action to all staff until its member_action event starts, refusing participation writes until then",
  })
  @Allow()
  staffPreview: boolean;

  @Column({ default: false })
  @ApiProperty({
    description:
      "Whether the action is visible to and supposed to only be completed by non-members",
  })
  @Allow()
  publicOnly: boolean;

  @Column({ default: false })
  @ApiProperty({
    description:
      "Whether the action shows up in the tasks page after the deadline",
  })
  @Allow()
  shouldCompleteAfterDeadline: boolean;

  @Column({ default: false })
  @ApiProperty({
    description: "Whether to autocomplete action based on forum participation",
  })
  @Allow()
  isForumParticipationAction: boolean;

  @Column({ type: "int", nullable: true })
  @ApiProperty({
    type: Number,
    nullable: true,
    description:
      "Manual override: forum post id whose repliers should be autocompleted. " +
      "When set, takes precedence over any forum validator on the task form.",
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(2_147_483_647)
  forumParticipationPostId: number | null;

  @Column({ default: false })
  @ApiProperty({
    description:
      "When using forumParticipationPostId, also count replies to nested child posts",
  })
  @Allow()
  forumParticipationIncludeChildren: boolean;

  @Column({ type: "timestamptz", nullable: true })
  @ApiProperty({
    type: Date,
    nullable: true,
    description: "Date and time when the action was computed for autocomplete",
  })
  @IsOptional()
  @Transform(toDateTime)
  @IsDate()
  computedAutocompleteAt: Date | null;

  @Column({
    type: "enum",
    enum: CustomActionStat,
    default: CustomActionStat.NONE,
  })
  @Type(() => String)
  @ApiProperty({ enum: CustomActionStat, enumName: "CustomActionStat" })
  @IsEnum(CustomActionStat)
  customStatType: CustomActionStat;

  @Column({ type: "varchar", nullable: true })
  @ApiProperty({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  @Transform(trimToNull)
  customStatLabel: string | null;

  @Column({ type: "int", nullable: true })
  @ApiProperty({ type: Number, nullable: true })
  @IsOptional()
  customStatValue: number | null;

  @Column({ type: "int", nullable: true })
  @ApiProperty({ type: Number, nullable: true })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(2_147_483_647)
  customStatGoal: number | null;

  // Relations

  @OneToMany(() => ActionEvent, (event) => event.action)
  @ApiPropertyOptional({
    description: "Events associated with the action",
    type: () => ActionEvent,
    isArray: true,
  })
  @IsOptional()
  @IsArray()
  @Type(() => ActionEvent)
  events?: Relation<ActionEvent>[];

  @OneToMany(() => ActionActivity, (activity) => activity.action)
  @ApiPropertyOptional({
    description: "Activities associated with the action",
    type: () => ActionActivity,
    isArray: true,
  })
  @IsOptional()
  @IsArray()
  @Type(() => ActionActivity)
  activities?: Relation<ActionActivity>[];

  @OneToMany(() => ActionUpdate, (update) => update.action)
  @ApiPropertyOptional({
    type: () => ActionUpdate,
    isArray: true,
  })
  @IsOptional()
  @Type(() => ActionUpdate)
  updates?: Relation<ActionUpdate>[];

  @OneToMany(() => FollowUpForm, (followUpForm) => followUpForm.action)
  @ApiPropertyOptional({
    type: () => FollowUpForm,
    isArray: true,
  })
  @IsOptional()
  @Type(() => FollowUpForm)
  followUpForms?: Relation<FollowUpForm>[];

  @OneToMany(() => ActionFormVariant, (variant) => variant.action)
  @ApiPropertyOptional({
    type: () => ActionFormVariant,
    isArray: true,
  })
  @IsOptional()
  @Type(() => ActionFormVariant)
  formVariants?: Relation<ActionFormVariant>[];

  @ManyToOne(() => ActionSuite, (suite) => suite.actions, { nullable: true })
  @ApiPropertyOptional({ type: () => ActionSuite })
  @Type(() => ActionSuite)
  @IsOptional()
  suite?: Relation<ActionSuite> | null;

  @ManyToOne(() => Project, (project) => project.actions, { nullable: true })
  @ApiPropertyOptional({ type: () => Project })
  @Type(() => Project)
  @IsOptional()
  project?: Relation<Project> | null;

  /** Set exactly when `project` is, once the task backfill has run: the project task this action is a variant of. */
  @Column({ type: "int", nullable: true })
  @IsOptional()
  @IsEmpty()
  projectTaskId: number | null;

  @ManyToOne(() => ProjectTask, (task) => task.actions, {
    nullable: true,
    onDelete: "SET NULL",
  })
  @JoinColumn({ name: "projectTaskId" })
  @IsOptional()
  @IsEmpty()
  projectTask?: Relation<ProjectTask> | null;

  @ManyToMany(() => User, (user) => user.authoredActions)
  @JoinTable()
  @ApiPropertyOptional({ type: () => User, isArray: true })
  @Type(() => User)
  @IsOptional()
  authors?: Relation<User>[];

  @OneToMany(() => ActionReviewer, (reviewer) => reviewer.action, {
    cascade: true,
  })
  @ApiPropertyOptional({ type: () => ActionReviewer, isArray: true })
  @Type(() => ActionReviewer)
  @IsOptional()
  reviewers?: Relation<ActionReviewer>[];

  // TODO: drop the column and this field in a deploy after the one that adds
  // `action_reviewer`. Until then the previous release, which selects
  // `action.reviewers`, is what a rollback restores.
  @Column({ name: "reviewers", type: "jsonb", default: [], select: false })
  @IsArray()
  legacyReviewers: unknown[];

  // Methods

  @IsOptional()
  private _status: ActionStatus | null = null;
  @Expose()
  @ApiProperty({ enum: ActionStatus, enumName: "ActionStatus" })
  get status(): ActionStatus {
    if (this._status === null) {
      this._status = actionStatusAt(loadedActionEvents(this), new Date());
    }
    return this._status;
  }

  @IsOptional()
  private _memberActionPhase: MemberActionPhase<ActionEvent> | null = null;
  get memberActionPhase(): MemberActionPhase<ActionEvent> {
    if (!this._memberActionPhase) {
      this._memberActionPhase = memberActionPhase(loadedActionEvents(this));
    }
    return this._memberActionPhase;
  }

  @IsOptional()
  get deadlineWeekNumber(): number | null {
    const deadline = this.memberActionPhase.deadlineEvent?.date;
    if (!deadline) {
      return null;
    } else {
      return Math.floor(deadline.getTime() / millisecondsInWeek);
    }
  }

  @DeleteDateColumnTz()
  @IsOptional()
  @IsEmpty()
  deletedAt: Date | null;
}

/**
 * An Action whose jsonb columns have been parsed, including those of any
 * loaded follow-up form. Produce with {@link parseAction} immediately after
 * pulling an Action from the db (or any other untyped source), so the parse
 * happens exactly once and everything downstream works with a typed
 * expression.
 */
export interface ParsedAction extends Action {
  cohortExpression: CohortExpression | null;
  followUpForms?: ParsedFollowUpForm[];
}

export function parseAction(action: Action): ParsedAction {
  action.cohortExpression =
    action.cohortExpression == null
      ? null
      : cohortExpressionSchema.parse(action.cohortExpression);
  action.followUpForms = action.followUpForms?.map(parseFollowUpForm);
  // Mutate-and-cast (rather than spread) to keep the entity's getters; the
  // assignments above just validated the only fields the cast narrows.
  return action as ParsedAction;
}

export function loadedActionFollowUpForms(
  action: ParsedAction,
): ParsedFollowUpForm[] {
  if (!action.followUpForms) {
    throw new Error(`followUpForms of action ${action.id} not loaded`);
  }
  return action.followUpForms;
}

export function loadedActionEvents(
  action: Pick<Action, "events">,
): Relation<ActionEvent>[] {
  if (!action.events) {
    throw new Error("`events` relation is not loaded");
  }
  return action.events;
}

export function loadedActionFormVariants(
  action: Pick<Action, "id" | "formVariants">,
): Relation<ActionFormVariant>[] {
  if (!action.formVariants) {
    throw new Error(`formVariants of action ${action.id} not loaded`);
  }
  return action.formVariants;
}
