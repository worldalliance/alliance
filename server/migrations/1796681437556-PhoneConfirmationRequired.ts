import { MigrationInterface, QueryRunner } from "typeorm";

export class PhoneConfirmationRequired1796681437556 implements MigrationInterface {
    name = 'PhoneConfirmationRequired1796681437556'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Hand edit: accounts that exist when this runs joined before signup
        // asked for a number, so they start false; every later one owes it.
        await queryRunner.query(`ALTER TABLE "user" ADD "phoneConfirmationRequired" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "user" ALTER COLUMN "phoneConfirmationRequired" SET DEFAULT true`);
        await queryRunner.query(`COMMENT ON COLUMN "user"."phoneConfirmationRequired" IS 'Signup still owes a number confirmed by code; false for accounts created before signup asked for one'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`COMMENT ON COLUMN "user"."phoneConfirmationRequired" IS 'Signup still owes a number confirmed by code; false for accounts created before signup asked for one'`);
        await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "phoneConfirmationRequired"`);
    }

}
