import { KoraShareChoice } from "@alliance/common/kora";
import { Action } from "src/actions/entities/action.entity";
import {
  CreateDateColumnTz,
  DeleteDateColumnTz,
} from "src/datasources/basecolumns";
import type { Relation } from "src/utils/Repository";
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { KoraBatch } from "./kora-batch.entity";
import { KoraReviewer } from "./kora-reviewer.entity";

/** A reviewer's set of transcripts. Its id is the batchId the review tool echoes in its export. */
@Entity()
@Index(["reviewerId", "actionId"], {
  unique: true,
  where: `"actionId" IS NOT NULL AND "deletedAt" IS NULL`,
})
export class KoraAssignment {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Index()
  @Column({ type: "uuid" })
  reviewerId: string;

  @ManyToOne(() => KoraReviewer, { onDelete: "CASCADE" })
  @JoinColumn({ name: "reviewerId" })
  reviewer?: Relation<KoraReviewer>;

  /** Requested after the reviewer finished an earlier assignment. */
  @Column({ type: "boolean" })
  extra: boolean;

  /** The Kora review action it was started from, which only it completes. */
  @Column({ type: "int", nullable: true })
  actionId: number | null;

  @ManyToOne(() => Action, { onDelete: "SET NULL" })
  @JoinColumn({ name: "actionId" })
  action?: Relation<Action>;

  /** Visible, recently used review time the member's client reported. */
  @Column({ type: "int", default: 0 })
  activeSeconds: number;

  /** The latest active-time report, which caps the next one. */
  @Column({ type: "timestamptz", nullable: true })
  activeReportedAt: Date | null;

  /** The newest batch when the assignment was made; deleting that batch deletes the assignment. */
  @Column({ type: "uuid" })
  schemaBatchId: string;

  @ManyToOne(() => KoraBatch, { onDelete: "CASCADE" })
  @JoinColumn({ name: "schemaBatchId" })
  schemaBatch?: Relation<KoraBatch>;

  /** The tool's latest export, after free-text redaction; null until the first save. */
  @Column({ type: "jsonb", nullable: true })
  export: unknown | null;

  /** Creation or the latest save. Unreviewed transcripts are released after 7 days without one. */
  @Column({ type: "timestamptz" })
  lastActivityAt: Date;

  /**
   * The earliest closesAt of its transcripts' batches, null when none has one.
   * After it the assignment can't be continued and its unreviewed transcripts are released.
   */
  @Column({ type: "timestamptz", nullable: true })
  closesAt: Date | null;

  @Column({ type: "timestamptz", nullable: true })
  completedAt: Date | null;

  /** Identity-linked, so never part of KORA's pseudonymised export. */
  @Column({
    type: "enum",
    enum: KoraShareChoice,
    enumName: "KoraShareChoice",
    default: KoraShareChoice.None,
  })
  shareChoice: KoraShareChoice;

  /** The statement as it was shared, frozen, and posted as the body of the member's completion card. Null when not shared. */
  @Column({ type: "text", nullable: true })
  sharedStatement: string | null;

  @Column({ type: "timestamptz", nullable: true })
  sharedAt: Date | null;

  @CreateDateColumnTz()
  createdAt: Date;

  @DeleteDateColumnTz()
  deletedAt: Date | null;
}
