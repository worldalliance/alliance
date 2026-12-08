import { MigrationInterface, QueryRunner } from "typeorm";

export class GroupJoinTextOffForExisting1796700598792 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            INSERT INTO "notification_preference" ("userId", "kind", "channel", "enabled", "source")
            SELECT "id", 'group_member_joined', 'text', false, 'migrated' FROM "user"
            ON CONFLICT ("userId", "kind", "channel") DO NOTHING
        `);
    }

    // Irreversible: the inserted rows can't be told apart from the overhaul migration's `migrated` rows for this cell.
    public async down(): Promise<void> {}

}
