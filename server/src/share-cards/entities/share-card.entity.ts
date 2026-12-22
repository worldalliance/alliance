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
import { z } from "zod";

export const storedShareCardContentSchema = z.strictObject({
  memberName: z.string(),
  memberPhoto: z.string().nullable(),
  text: z.strictObject({
    headline: z.string(),
    caption: z.string().nullable(),
    projectLabel: z.string(),
    callToAction: z.string(),
  }),
  /** Kept with each face's member, so one who later withdraws can be left out. */
  faces: z.array(
    z.strictObject({
      userId: z.number().int(),
      photo: z.string().nullable(),
      name: z.string(),
    }),
  ),
  project: z
    .strictObject({
      name: z.string(),
      image: z.string().nullable(),
      updateTitle: z.string().nullable(),
    })
    .nullable(),
});
export type StoredShareCardContent = z.infer<
  typeof storedShareCardContentSchema
>;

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

  /** What the card shows, resolved when it is first shared: a {@link StoredShareCardContent}. Its pictures are large, so it loads only when asked for. */
  @Column({ type: "jsonb", select: false })
  content: unknown;

  /** Where the link sends a visitor: the member's group invite or open invite. */
  @Column({ type: "text" })
  inviteUrl: string;

  @CreateDateColumnTz()
  createdAt: Date;
}
