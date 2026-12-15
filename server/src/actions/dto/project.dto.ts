import {
  ApiProperty,
  IntersectionType,
  PartialType,
  PickType,
} from "@nestjs/swagger";
import { Transform } from "class-transformer";
import {
  IsInt,
  IsNotEmpty,
  IsString,
  MaxLength,
  ValidateIf,
} from "class-validator";
import { OptionalSlugField, slugGiven } from "src/datasources/slug-column";
import { Project } from "../entities/project.entity";
import type { ProjectStep } from "../project-steps";
import type { ProjectWithSteps } from "../projects.service";
import { ProjectTaskDto } from "./project-task.dto";

export const PROJECT_NAME_MAX_LENGTH = 100;

export class ProjectDto extends PickType(Project, ["id", "name", "category"]) {
  constructor(input: Project) {
    super();
    this.id = input.id;
    this.name = input.name;
    this.category = input.category;
  }
}

export class AdminProjectDto extends IntersectionType(
  ProjectDto,
  PickType(Project, ["summary", "image"]),
) {
  @ApiProperty()
  slug: string;

  constructor(input: Project) {
    super();
    this.id = input.id;
    this.name = input.name;
    this.category = input.category;
    this.summary = input.summary;
    this.image = input.image;
    this.slug = input.slug;
  }
}

export class ProjectStepDto {
  @ApiProperty()
  actionId: number;

  @ApiProperty()
  actionName: string;

  @ApiProperty({ type: Date, nullable: true })
  memberActionAt: Date | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: "Null only for an action the task backfill hasn't grouped yet",
  })
  projectTaskId: number | null;

  constructor(input: ProjectStep) {
    this.actionId = input.action.id;
    this.actionName = input.action.name;
    this.memberActionAt = input.memberActionAt;
    this.projectTaskId = input.action.projectTaskId;
  }
}

export class ProjectWithStepsDto extends AdminProjectDto {
  @ApiProperty({
    type: () => ProjectStepDto,
    isArray: true,
    description: "The project's actions, ordered by member-action start",
  })
  steps: ProjectStepDto[];

  @ApiProperty({
    type: () => ProjectTaskDto,
    isArray: true,
    description: "The project's tasks, each grouping one or more steps",
  })
  tasks: ProjectTaskDto[];

  constructor(input: ProjectWithSteps) {
    super(input.project);
    this.steps = input.steps.map((step) => new ProjectStepDto(step));
    this.tasks = input.tasks.map((task) => new ProjectTaskDto(task));
  }
}

export class ProjectNameDto {
  @ApiProperty({ maxLength: PROJECT_NAME_MAX_LENGTH })
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(PROJECT_NAME_MAX_LENGTH)
  name: string;
}

export class CreateProjectDto extends ProjectNameDto {
  @OptionalSlugField()
  @ValidateIf(slugGiven)
  slug?: string;
}

export class UpdateProjectDto extends PartialType(
  IntersectionType(
    ProjectNameDto,
    PickType(Project, ["category", "summary", "image"]),
  ),
) {
  @OptionalSlugField()
  @ValidateIf(slugGiven)
  slug?: string;
}

export class AssignProjectDto {
  @ApiProperty({ type: Number, nullable: true })
  @ValidateIf((dto: AssignProjectDto) => dto.projectId !== null)
  @IsInt()
  projectId: number | null;
}
