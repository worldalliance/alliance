import { UpdateDateColumnTz } from "src/datasources/basecolumns";
import type { Relation } from "src/utils/Repository";
import {
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from "typeorm";
import { Action } from "./action.entity";

export const NEW_MEMBER_SEQUENCE_ID = 1;

/**
 * The always-on actions every new member does first, in order. One row,
 * written by staff; with either pick empty, nobody is on the sequence.
 */
@Entity()
@Check("CHK_new_member_sequence_singleton", `"id" = ${NEW_MEMBER_SEQUENCE_ID}`)
@Check(
  "CHK_new_member_sequence_distinct",
  `"firstActionId" IS NULL OR "secondActionId" IS NULL OR "firstActionId" <> "secondActionId"`,
)
export class NewMemberSequence {
  @PrimaryColumn({ default: NEW_MEMBER_SEQUENCE_ID })
  id: number;

  @Column({ type: "int", nullable: true })
  firstActionId: number | null;

  @ManyToOne(() => Action, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "firstActionId" })
  firstAction?: Relation<Action> | null;

  @Column({ type: "int", nullable: true })
  secondActionId: number | null;

  @ManyToOne(() => Action, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "secondActionId" })
  secondAction?: Relation<Action> | null;

  /** When both picks were first set; members who signed earlier are never on the sequence. */
  @Column({ type: "timestamptz", nullable: true })
  firstConfiguredAt: Date | null;

  @UpdateDateColumnTz()
  updatedAt: Date;
}
