import { MigrationInterface, QueryRunner } from "typeorm";

export class UserInviteCommunity1797535423402 implements MigrationInterface {
    name = 'UserInviteCommunity1797535423402'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user" ADD "inviteCommunityId" integer`);
        await queryRunner.query(`ALTER TABLE "user" ADD CONSTRAINT "FK_482e54edc13cefe9633039d97b5" FOREIGN KEY ("inviteCommunityId") REFERENCES "community"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user" DROP CONSTRAINT "FK_482e54edc13cefe9633039d97b5"`);
        await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "inviteCommunityId"`);
    }

}
