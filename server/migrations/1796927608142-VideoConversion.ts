import { MigrationInterface, QueryRunner } from "typeorm";

export class VideoConversion1796927608142 implements MigrationInterface {
    name = 'VideoConversion1796927608142'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."video_conversion_status_enum" AS ENUM('uploading', 'processing', 'ready', 'failed')`);
        await queryRunner.query(`CREATE TYPE "public"."video_conversion_captions_enum" AS ENUM('attached', 'in_picture', 'not_needed')`);
        await queryRunner.query(`CREATE TABLE "video_conversion" ("id" SERIAL NOT NULL, "videoId" integer, "status" "public"."video_conversion_status_enum" NOT NULL DEFAULT 'uploading', "originalFilename" character varying NOT NULL, "captions" "public"."video_conversion_captions_enum" NOT NULL, "sourceBucket" character varying NOT NULL, "sourceKey" character varying NOT NULL, "captionsKey" character varying, "outputKey" character varying NOT NULL, "jobId" character varying, "failureReason" text, "dateCreated" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "dateUpdated" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_5f089bac3fef35a0288a04173a1" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_video_conversion_one_processing" ON "video_conversion" ("sourceBucket", "videoId") WHERE "status" = 'processing'`);
        await queryRunner.query(`CREATE INDEX "IDX_09de2a011320ec3e62c3240a47" ON "video_conversion" ("videoId") `);
        await queryRunner.query(`ALTER TABLE "video" ADD "contentKey" character varying`);
        await queryRunner.query(`ALTER TABLE "video_conversion" ADD CONSTRAINT "FK_09de2a011320ec3e62c3240a478" FOREIGN KEY ("videoId") REFERENCES "video"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "video_conversion" DROP CONSTRAINT "FK_09de2a011320ec3e62c3240a478"`);
        await queryRunner.query(`ALTER TABLE "video" DROP COLUMN "contentKey"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_09de2a011320ec3e62c3240a47"`);
        await queryRunner.query(`DROP INDEX "public"."UQ_video_conversion_one_processing"`);
        await queryRunner.query(`DROP TABLE "video_conversion"`);
        await queryRunner.query(`DROP TYPE "public"."video_conversion_captions_enum"`);
        await queryRunner.query(`DROP TYPE "public"."video_conversion_status_enum"`);
    }

}
