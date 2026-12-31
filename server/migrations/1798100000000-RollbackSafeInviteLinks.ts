import { MigrationInterface, QueryRunner } from "typeorm";

const TABLES = ["share_url", "user"] as const;

export class RollbackSafeInviteLinks1798100000000 implements MigrationInterface {
    name = 'RollbackSafeInviteLinks1798100000000'

    private async swapKinds(queryRunner: QueryRunner, kinds: string): Promise<void> {
        await queryRunner.query(`ALTER TABLE "share_url" DROP CONSTRAINT "CHK_share_url_invite_assignment"`);
        await queryRunner.query(`ALTER TABLE "user" DROP CONSTRAINT "CHK_user_invite_assignment"`);
        for (const table of TABLES) {
            const type = `${table}_inviteassignmentkind_enum`;
            await queryRunner.query(`ALTER TYPE "public"."${type}" RENAME TO "${type}_old"`);
            await queryRunner.query(`CREATE TYPE "public"."${type}" AS ENUM(${kinds})`);
            await queryRunner.query(`ALTER TABLE "${table}" ALTER COLUMN "inviteAssignmentKind" TYPE "public"."${type}" USING "inviteAssignmentKind"::text::"public"."${type}"`);
            await queryRunner.query(`DROP TYPE "public"."${type}_old"`);
        }
        await queryRunner.query(`ALTER TABLE "share_url" ADD CONSTRAINT "CHK_share_url_invite_assignment" CHECK (("inviteAssignmentKind" IS NULL OR "kind" = 'invite')
   AND ("inviteAssignmentCommunityId" IS NULL
        OR "inviteAssignmentKind" IS NOT DISTINCT FROM 'community'))`);
        await queryRunner.query(`ALTER TABLE "user" ADD CONSTRAINT "CHK_user_invite_assignment" CHECK ("inviteAssignmentCommunityId" IS NULL
   OR "inviteAssignmentKind" IS NOT DISTINCT FROM 'community')`);
    }

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "share_url" ADD "lastingInviteCommunityId" integer`);
        await queryRunner.query(`DROP INDEX "public"."UQ_share_url_user_group_invite"`);
        await queryRunner.query(`DROP INDEX "public"."UQ_share_url_user_no_group_invite"`);
        await queryRunner.query(`DROP INDEX "public"."UQ_share_url_user_invite"`);

        // Links made since GroupInviteLinks take the shape the release before it can serve: an ordinary duplicate. One into no group keeps working as a link whose group is gone, which leaves people to staff.
        await queryRunner.query(`UPDATE "share_url" SET "duplicate" = true, "lastingInviteCommunityId" = "inviteAssignmentCommunityId" WHERE "kind" = 'invite' AND "userId" IS NOT NULL AND "duplicate" = false AND "inviteAssignmentKind" IS NOT NULL`);
        for (const table of TABLES) {
            await queryRunner.query(`UPDATE "${table}" SET "inviteAssignmentKind" = 'community' WHERE "inviteAssignmentKind"::text = 'none'`);
        }

        await this.swapKinds(queryRunner, `'community', 'open'`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_share_url_user_invite" ON "share_url" ("userId") WHERE "kind" = 'invite' AND "userId" IS NOT NULL AND "duplicate" = false AND "deletedAt" IS NULL`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_share_url_user_lasting_invite" ON "share_url" ("userId", "lastingInviteCommunityId") WHERE "lastingInviteCommunityId" IS NOT NULL AND "deletedAt" IS NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."UQ_share_url_user_lasting_invite"`);
        await queryRunner.query(`DROP INDEX "public"."UQ_share_url_user_invite"`);
        await this.swapKinds(queryRunner, `'community', 'open', 'none'`);
        await queryRunner.query(`UPDATE "share_url" SET "duplicate" = false WHERE "lastingInviteCommunityId" IS NOT NULL AND "inviteAssignmentCommunityId" IS NOT NULL`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_share_url_user_invite" ON "share_url" ("userId") WHERE "kind" = 'invite' AND "userId" IS NOT NULL AND "inviteAssignmentKind" IS NULL AND "duplicate" = false AND "deletedAt" IS NULL`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_share_url_user_no_group_invite" ON "share_url" ("userId") WHERE "inviteAssignmentKind" <> 'community' AND "duplicate" = false AND "deletedAt" IS NULL`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_share_url_user_group_invite" ON "share_url" ("userId", "inviteAssignmentCommunityId") WHERE "inviteAssignmentKind" = 'community' AND "duplicate" = false AND "deletedAt" IS NULL`);
        await queryRunner.query(`ALTER TABLE "share_url" DROP COLUMN "lastingInviteCommunityId"`);
    }

}
