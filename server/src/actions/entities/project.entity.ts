import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import {
  Allow,
  ArrayUnique,
  IsArray,
  IsDefined,
  IsEmpty,
  IsEnum,
  IsOptional,
  IsString,
} from "class-validator";
import {
  CreateDateColumnTz,
  DeleteDateColumnTz,
  UpdateDateColumnTz,
} from "src/datasources/basecolumns";
import { SlugColumn } from "src/datasources/slug-column";
import type { Relation } from "src/utils/Repository";
import { trimToNull } from "src/utils/transforms";
import {
  Column,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
} from "typeorm";
import { ActionCategory } from "../action-category";
import { Action } from "./action.entity";
import { ProjectTask } from "./project-task.entity";

export const PROJECT_SLUG_INDEX = "IDX_project_slug_live";

/**
 * A series of actions run week after week toward one goal. Step order comes
 * from each action's `member_action` event date, not a stored position.
 */
@Entity()
export class Project {
  // Fields

  @PrimaryGeneratedColumn()
  @ApiProperty()
  @Allow()
  id: number;

  @Index({ unique: true, where: '"deletedAt" IS NULL' })
  @Column()
  @ApiProperty()
  @Allow()
  name: string;

  @SlugColumn(PROJECT_SLUG_INDEX)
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
    description: "Alliance goals the project works towards, or meta",
  })
  @IsArray()
  @ArrayUnique()
  @IsEnum(ActionCategory, { each: true })
  category: ActionCategory[];

  @Column({ type: "text", nullable: true })
  @ApiProperty({
    type: String,
    nullable: true,
    description:
      "Header summary; unset falls back to the latest launched task's short description",
  })
  @IsOptional()
  @IsString()
  @Transform(trimToNull)
  summary: string | null;

  @Column({ type: "varchar", nullable: true })
  @ApiProperty({
    type: String,
    nullable: true,
    description:
      "Header image URL; unset falls back to the latest launched task's image",
  })
  @IsOptional()
  @IsString()
  @Transform(trimToNull)
  image: string | null;

  @CreateDateColumnTz()
  @ApiProperty()
  @Type(() => Date)
  @Allow()
  createdAt: Date;

  @UpdateDateColumnTz()
  @ApiProperty()
  @Type(() => Date)
  @Allow()
  updatedAt: Date;

  // Relations

  @OneToMany(() => Action, (action) => action.project)
  @ApiPropertyOptional({ type: () => Action, isArray: true })
  @Type(() => Action)
  @IsOptional()
  actions?: Relation<Action>[];

  @OneToMany(() => ProjectTask, (task) => task.project)
  @Type(() => ProjectTask)
  @IsOptional()
  @IsEmpty()
  tasks?: Relation<ProjectTask>[];

  @DeleteDateColumnTz()
  @IsOptional()
  @IsEmpty()
  deletedAt: Date | null;
}
