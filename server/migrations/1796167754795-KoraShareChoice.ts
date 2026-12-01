import { MigrationInterface, QueryRunner } from "typeorm";

export class KoraShareChoice1796167754795 implements MigrationInterface {
    name = 'KoraShareChoice1796167754795'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."KoraShareChoice" AS ENUM('none', 'ages', 'topics', 'bench')`);
        await queryRunner.query(`ALTER TABLE "kora_assignment" ADD "shareChoice" "public"."KoraShareChoice" NOT NULL DEFAULT 'none'`);
        await queryRunner.query(`ALTER TABLE "kora_assignment" ADD "sharedStatement" text`);
        await queryRunner.query(`ALTER TABLE "kora_assignment" ADD "sharedAt" TIMESTAMP WITH TIME ZONE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "kora_assignment" DROP COLUMN "sharedAt"`);
        await queryRunner.query(`ALTER TABLE "kora_assignment" DROP COLUMN "sharedStatement"`);
        await queryRunner.query(`ALTER TABLE "kora_assignment" DROP COLUMN "shareChoice"`);
        await queryRunner.query(`DROP TYPE "public"."KoraShareChoice"`);
    }

}
