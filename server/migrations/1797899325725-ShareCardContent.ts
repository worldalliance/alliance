import { MigrationInterface, QueryRunner } from "typeorm";

export class ShareCardContent1797899325725 implements MigrationInterface {
    name = 'ShareCardContent1797899325725'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Cards exist only in local databases, since the table ships with this
        // column; they hold no content to keep, and sharing again remakes them.
        await queryRunner.query(`DELETE FROM "share_card"`);
        await queryRunner.query(`ALTER TABLE "share_card" ADD "content" jsonb NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "share_card" DROP COLUMN "content"`);
    }

}
