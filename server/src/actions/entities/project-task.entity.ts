import {
  CreateDateColumnTz,
  DeleteDateColumnTz,
  UpdateDateColumnTz,
} from "src/datasources/basecolumns";
import type { Relation } from "src/utils/Repository";
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from "typeorm";
import { Action } from "./action.entity";
import { Project } from "./project.entity";

/**
 * One task on a project's timeline. Its actions are cohort variants of the
 * same task, each for a different group of members, and all belong to the
 * task's project.
 */
@Entity()
export class ProjectTask {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Index()
  @Column()
  projectId: number;

  @ManyToOne(() => Project, (project) => project.tasks, {
    nullable: false,
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "projectId" })
  project?: Relation<Project>;

  @OneToMany(() => Action, (action) => action.projectTask)
  actions?: Relation<Action>[];

  /** Unique members admitted to any of the task's actions; ActionParticipantsService writes it. */
  @Column({ default: 0, update: false })
  membersJoined: number;

  /** Orders recomputations of `membersJoined`; one lands only over an older one. */
  @Column({ type: "bigint", update: false, generated: "increment" })
  membersJoinedComputation: string;

  @CreateDateColumnTz()
  createdAt: Date;

  @UpdateDateColumnTz()
  updatedAt: Date;

  @DeleteDateColumnTz()
  deletedAt: Date | null;
}

export function loadedProjectTaskActions(
  task: Pick<ProjectTask, "id" | "actions">,
): Relation<Action>[] {
  if (!task.actions) {
    throw new Error(`actions of project task ${task.id} not loaded`);
  }
  return task.actions;
}
