import { MigrationInterface, QueryRunner } from "typeorm";

export class StaffTakingActionTitles1797362582262 implements MigrationInterface {
    name = 'StaffTakingActionTitles1797362582262'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`UPDATE "action_event" SET "title" = 'Staff taking action' WHERE "title" = 'Office taking action'`);
        await queryRunner.query(`UPDATE "action_event" SET "title" = 'Pending staff action' WHERE "title" = 'Pending office action'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`UPDATE "action_event" SET "title" = 'Office taking action' WHERE "title" = 'Staff taking action'`);
        await queryRunner.query(`UPDATE "action_event" SET "title" = 'Pending office action' WHERE "title" = 'Pending staff action'`);
    }

}
