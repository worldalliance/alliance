import { MigrationInterface, QueryRunner } from "typeorm";

export class EvergreenEngine1797365257676 implements MigrationInterface {
    name = 'EvergreenEngine1797365257676'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "new_member_sequence" ("id" integer NOT NULL DEFAULT '1', "firstActionId" integer, "secondActionId" integer, "firstConfiguredAt" TIMESTAMP WITH TIME ZONE, "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "CHK_new_member_sequence_distinct" CHECK ("firstActionId" IS NULL OR "secondActionId" IS NULL OR "firstActionId" <> "secondActionId"), CONSTRAINT "CHK_new_member_sequence_singleton" CHECK ("id" = 1), CONSTRAINT "PK_11acde1ae021180af4fd0be3ca8" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "action" ADD CONSTRAINT "CHK_action_always_on_outside_weeks" CHECK ("availability" <> 'always_on' OR ("suiteId" IS NULL AND NOT "onboarding"))`);
        await queryRunner.query(`ALTER TABLE "new_member_sequence" ADD CONSTRAINT "FK_75e4cc59bd22ce2be7d894b83f9" FOREIGN KEY ("firstActionId") REFERENCES "action"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "new_member_sequence" ADD CONSTRAINT "FK_d41da17d41d77e40476e541c60c" FOREIGN KEY ("secondActionId") REFERENCES "action"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "new_member_sequence" DROP CONSTRAINT "FK_d41da17d41d77e40476e541c60c"`);
        await queryRunner.query(`ALTER TABLE "new_member_sequence" DROP CONSTRAINT "FK_75e4cc59bd22ce2be7d894b83f9"`);
        await queryRunner.query(`ALTER TABLE "action" DROP CONSTRAINT "CHK_action_always_on_outside_weeks"`);
        await queryRunner.query(`DROP TABLE "new_member_sequence"`);
    }

}
