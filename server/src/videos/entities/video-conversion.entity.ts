import {
  VideoCaptions,
  VideoConversionStatus,
} from "@alliance/common/video-conversion";
import { ApiProperty } from "@nestjs/swagger";
import {
  CreateDateColumnTz,
  UpdateDateColumnTz,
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
import { Video } from "./video.entity";

export const ONE_PROCESSING_INDEX = "UQ_video_conversion_one_processing";

/** One uploaded file on its way to being a video's HLS files. */
@Entity()
@Index(["videoId"])
@Index(ONE_PROCESSING_INDEX, ["sourceBucket", "videoId"], {
  unique: true,
  where: `"status" = 'processing'`,
})
export class VideoConversion {
  @PrimaryGeneratedColumn()
  @ApiProperty()
  id: number;

  @ManyToOne(() => Video, { nullable: true, onDelete: "CASCADE" })
  @JoinColumn({ name: "videoId" })
  video?: Relation<Video> | null;

  /** The video it replaces, or the one it became. */
  @Column({ type: "integer", nullable: true })
  @ApiProperty({ type: Number, nullable: true })
  videoId: number | null;

  @Column({
    type: "enum",
    enum: VideoConversionStatus,
    default: VideoConversionStatus.Uploading,
  })
  @ApiProperty({
    enum: VideoConversionStatus,
    enumName: "VideoConversionStatus",
  })
  status: VideoConversionStatus;

  @Column()
  @ApiProperty()
  originalFilename: string;

  @Column({ type: "enum", enum: VideoCaptions })
  captions: VideoCaptions;

  /**
   * Also says whose row it is: the nightly sync copies production's rows to
   * staging, which leaves alone those naming another environment's bucket.
   */
  @Column()
  sourceBucket: string;

  @Column()
  sourceKey: string;

  @Column({ type: "varchar", nullable: true })
  captionsKey: string | null;

  /** The folder in the assets bucket its files go to, new at every start. */
  @Column()
  outputKey: string;

  @Column({ type: "varchar", nullable: true })
  jobId: string | null;

  /** Shown to admins. */
  @Column({ type: "text", nullable: true })
  @ApiProperty({ type: String, nullable: true })
  failureReason: string | null;

  @CreateDateColumnTz()
  @ApiProperty()
  dateCreated: Date;

  @UpdateDateColumnTz()
  dateUpdated: Date;
}
