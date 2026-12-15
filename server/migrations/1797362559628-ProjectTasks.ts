import { MigrationInterface, QueryRunner } from "typeorm";

export class ProjectTasks1797362559628 implements MigrationInterface {
    name = 'ProjectTasks1797362559628'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "project_task" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "projectId" integer NOT NULL, "membersJoined" integer NOT NULL DEFAULT '0', "membersJoinedComputation" BIGSERIAL NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_f8275249858f42bc01e47cb979d" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_a81f1f3ca71d469236a55e2bca" ON "project_task" ("projectId") `);
        await queryRunner.query(`ALTER TABLE "project" ADD "summary" text`);
        await queryRunner.query(`ALTER TABLE "project" ADD "image" character varying`);
        await queryRunner.query(`CREATE TYPE "public"."ActionAvailability" AS ENUM('weekly', 'always_on')`);
        await queryRunner.query(`ALTER TABLE "action" ADD "availability" "public"."ActionAvailability" NOT NULL DEFAULT 'weekly'`);
        await queryRunner.query(`ALTER TABLE "action" ADD "relaunchedAt" TIMESTAMP WITH TIME ZONE array NOT NULL DEFAULT '{}'`);
        await queryRunner.query(`ALTER TABLE "action" ADD "projectTaskId" integer`);
        await queryRunner.query(`ALTER TYPE "public"."action_event_newstatus_enum" ADD VALUE 'expert_action' AFTER 'office_action'`);
        await queryRunner.query(`ALTER TABLE "project_task" ADD CONSTRAINT "FK_a81f1f3ca71d469236a55e2bcaa" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "action" ADD CONSTRAINT "FK_5e783628d1b6447508097f894b0" FOREIGN KEY ("projectTaskId") REFERENCES "project_task"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "action" DROP CONSTRAINT "FK_5e783628d1b6447508097f894b0"`);
        await queryRunner.query(`ALTER TABLE "project_task" DROP CONSTRAINT "FK_a81f1f3ca71d469236a55e2bcaa"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_6e446b5ec2f5b912fb6bfa1426"`);
        await queryRunner.query(`CREATE TYPE "public"."action_event_newstatus_enum_old" AS ENUM('draft', 'planned', 'office_action', 'member_action', 'resolution', 'completed', 'failed', 'abandoned')`);
        await queryRunner.query(`ALTER TABLE "action_event" ALTER COLUMN "newStatus" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "action_event" ALTER COLUMN "newStatus" TYPE "public"."action_event_newstatus_enum_old" USING "newStatus"::"text"::"public"."action_event_newstatus_enum_old"`);
        await queryRunner.query(`ALTER TABLE "action_event" ALTER COLUMN "newStatus" SET DEFAULT 'draft'`);
        await queryRunner.query(`DROP TYPE "public"."action_event_newstatus_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."action_event_newstatus_enum_old" RENAME TO "action_event_newstatus_enum"`);
        await queryRunner.query(`CREATE INDEX "IDX_6e446b5ec2f5b912fb6bfa1426" ON "action_event" ("actionId", "newStatus", "date") `);
        await queryRunner.query(`ALTER TABLE "action" DROP COLUMN "projectTaskId"`);
        await queryRunner.query(`ALTER TABLE "action" DROP COLUMN "relaunchedAt"`);
        await queryRunner.query(`ALTER TABLE "action" DROP COLUMN "availability"`);
        await queryRunner.query(`DROP TYPE "public"."ActionAvailability"`);
        await queryRunner.query(`ALTER TABLE "project" DROP COLUMN "image"`);
        await queryRunner.query(`ALTER TABLE "project" DROP COLUMN "summary"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_a81f1f3ca71d469236a55e2bca"`);
        await queryRunner.query(`DROP TABLE "project_task"`);
    }

}
