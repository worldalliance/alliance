import { ApiProperty } from "@nestjs/swagger";
import {
  CreateDateColumnTz,
  DeleteDateColumnTz,
  UpdateDateColumnTz,
} from "src/datasources/basecolumns";
import { Column, Entity, PrimaryGeneratedColumn } from "typeorm";

@Entity()
export class Video {
  @PrimaryGeneratedColumn()
  @ApiProperty()
  id: number;

  @Column()
  @ApiProperty()
  key: string;

  /**
   * The folder of the conversion that replaced the files under `key`, which
   * itself never changes: saved forms and installed apps hold it.
   */
  @Column({ type: "varchar", nullable: true })
  contentKey: string | null;

  @Column()
  @ApiProperty()
  originalFilename: string;

  @Column()
  @ApiProperty()
  mime: string;

  @Column()
  @ApiProperty()
  size: number;

  @CreateDateColumnTz()
  dateCreated: Date;

  @UpdateDateColumnTz()
  dateUpdated: Date;

  @DeleteDateColumnTz()
  deletedAt: Date | null;
}
