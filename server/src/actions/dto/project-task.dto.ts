import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import {
  IsInt,
  IsNotEmpty,
  IsString,
  MaxLength,
  ValidateIf,
} from "class-validator";
import {
  loadedProjectTaskActions,
  type ProjectTask,
} from "../entities/project-task.entity";

export const PROJECT_TASK_NAME_MAX_LENGTH = 200;

export class ProjectTaskRefDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  name: string;

  constructor(input: ProjectTask) {
    this.id = input.id;
    this.name = input.name;
  }
}

export class ProjectTaskDto extends ProjectTaskRefDto {
  @ApiProperty({
    type: Number,
    isArray: true,
    description: "The task's variant actions, by id",
  })
  actionIds: number[];

  constructor(input: ProjectTask) {
    super(input);
    this.actionIds = loadedProjectTaskActions(input)
      .map((action) => action.id)
      .sort((a, b) => a - b);
  }
}

export class UpdateProjectTaskDto {
  @ApiProperty({ maxLength: PROJECT_TASK_NAME_MAX_LENGTH })
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(PROJECT_TASK_NAME_MAX_LENGTH)
  name: string;
}

export class MoveToProjectTaskDto {
  @ApiProperty({
    type: Number,
    nullable: true,
    description:
      "A task of the action's own project, or null to give the action a task of its own",
  })
  @ValidateIf((dto: MoveToProjectTaskDto) => dto.taskId !== null)
  @IsInt()
  taskId: number | null;
}
