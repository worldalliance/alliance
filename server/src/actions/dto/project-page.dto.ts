import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import type {
  ProjectPage,
  ProjectPageHeader,
  ProjectPageTask,
} from "../project-page";
import { ActionDto } from "./action.dto";
import { GeneralUpdateDto } from "./general-update.dto";

export class ProjectPageHeaderDto {
  @ApiProperty({
    type: Number,
    nullable: true,
    description:
      "Null when the action is in no project; the header is then the action",
  })
  id: number | null;

  @ApiProperty()
  name: string;

  @ApiProperty({
    description:
      "The project's summary, else the latest launched task's short description",
  })
  summary: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: "The project's image, else the latest launched task's",
  })
  image: string | null;

  constructor(input: ProjectPageHeader) {
    this.id = input.id;
    this.name = input.name;
    this.summary = input.summary;
    this.image = input.image;
  }
}

export class ProjectPageTaskDto {
  @ApiProperty({
    type: Number,
    nullable: true,
    description:
      "Null for an action in no project, or one the task backfill hasn't grouped yet",
  })
  id: number | null;

  @ApiProperty()
  name: string;

  @ApiProperty({
    type: Number,
    isArray: true,
    description:
      "Every variant action of the task, including ones the viewer can't see",
  })
  actionIds: number[];

  @ApiProperty({
    type: () => ActionDto,
    description:
      "The variant the viewer sees: the one they're assigned or took part in, else the one the URL names, else the earliest launched",
  })
  @Type(() => ActionDto)
  action: ActionDto;

  @ApiProperty({
    description: "Unique members admitted to any variant",
  })
  membersJoined: number;

  @ApiProperty({
    description: "Unique members who completed any variant",
  })
  membersCompleted: number;

  constructor(input: ProjectPageTask) {
    this.id = input.id;
    this.name = input.name;
    this.actionIds = input.actionIds;
    this.action = input.action;
    this.membersJoined = input.membersJoined;
    this.membersCompleted = input.membersCompleted;
  }
}

export type ProjectPageContent = Extract<ProjectPage, { projectLayout: true }>;

export class ProjectPageContentDto {
  @ApiProperty({ type: () => ProjectPageHeaderDto })
  header: ProjectPageHeaderDto;

  @ApiProperty({
    type: () => ProjectPageTaskDto,
    isArray: true,
    description:
      "The tasks the viewer sees, oldest launch first, unlaunched last",
  })
  tasks: ProjectPageTaskDto[];

  @ApiProperty({
    type: () => GeneralUpdateDto,
    isArray: true,
    description:
      "Started general updates attached to a suite of a shown task; none for a signed-out viewer",
  })
  generalUpdates: GeneralUpdateDto[];

  constructor(input: ProjectPageContent) {
    this.header = new ProjectPageHeaderDto(input.header);
    this.tasks = input.tasks.map((task) => new ProjectPageTaskDto(task));
    this.generalUpdates = input.generalUpdates.map(
      (update) => new GeneralUpdateDto(update),
    );
  }
}

export class ProjectPageDto {
  @ApiProperty({
    description:
      "Whether this viewer gets the project layout: staff always, members once the release switch is on. When false, render the action page as before from `openAction`",
  })
  projectLayout: boolean;

  @ApiProperty({
    type: () => ActionDto,
    description:
      "The open task's action. With the project layout, the variant the viewer sees; without, the action the URL names",
  })
  @Type(() => ActionDto)
  openAction: ActionDto;

  @ApiPropertyOptional({
    type: () => ProjectPageContentDto,
    description: "Set exactly when `projectLayout` is",
  })
  @Type(() => ProjectPageContentDto)
  content?: ProjectPageContentDto;

  constructor(input: ProjectPage) {
    this.projectLayout = input.projectLayout;
    this.openAction = input.openAction;
    this.content = input.projectLayout
      ? new ProjectPageContentDto(input)
      : undefined;
  }
}
