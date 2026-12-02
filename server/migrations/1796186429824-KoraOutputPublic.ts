import { MigrationInterface, QueryRunner } from "typeorm";

export class KoraOutputPublic1796186429824 implements MigrationInterface {
    name = 'KoraOutputPublic1796186429824'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "action_activity" ADD "koraOutputPublic" boolean`);
        await queryRunner.query(`
            UPDATE "action_activity" AS activity
            SET "koraOutputPublic" = ("user"."formDataPreference" = 'public')
            FROM "action", "user"
            WHERE activity."actionId" = "action"."id"
              AND activity."userId" = "user"."id"
              AND activity."type" = 'user_completed'
              AND "action"."taskKind" = 'kora_review'
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "action_activity" DROP COLUMN "koraOutputPublic"`);
    }

}
