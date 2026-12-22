import { CreateDateColumnTz } from "src/datasources/basecolumns";
import { Form } from "src/tasks/entities/form.entity";
import { FormResponse } from "src/tasks/entities/formresponse.entity";
import { User } from "src/user/entities/user.entity";
import type { Relation } from "src/utils/Repository";
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import type { ShareCardContent } from "../share-card-render";

/**
 * A member's card for a form with one background. It is created when they
 * first copy its link and never changes after, so a link always shows the
 * card it was copied with.
 */
@Entity()
@Index(
  "UQ_share_card_formId_userId_backgroundId",
  ["formId", "userId", "backgroundId"],
  { unique: true },
)
export class ShareCard {
  @PrimaryGeneratedColumn()
  id: number;

  /** The unguessable part of the card's public link. */
  @Index("UQ_share_card_token", { unique: true })
  @Column({ type: "text" })
  token: string;

  @Column()
  formId: number;

  @ManyToOne(() => Form, { onDelete: "CASCADE" })
  @JoinColumn({ name: "formId" })
  form?: Relation<Form>;

  @Column()
  userId: number;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user?: Relation<User>;

  @Column()
  formResponseId: number;

  @ManyToOne(() => FormResponse, { onDelete: "CASCADE" })
  @JoinColumn({ name: "formResponseId" })
  formResponse?: Relation<FormResponse>;

  @Column({ type: "text" })
  backgroundId: string;

  /** What the card shows, resolved when it is first shared. */
  @Column({ type: "jsonb" })
  content: ShareCardContent;

  /** Where the link sends a visitor: the member's group invite or open invite. */
  @Column({ type: "text" })
  inviteUrl: string;

  @CreateDateColumnTz()
  createdAt: Date;
}
