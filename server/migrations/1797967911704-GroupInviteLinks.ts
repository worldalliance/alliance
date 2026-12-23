import { MigrationInterface, QueryRunner } from "typeorm";

export class GroupInviteLinks1797967911704 implements MigrationInterface {
    name = 'GroupInviteLinks1797967911704'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Added in place: check constraints and indexes on these columns name the type, so it can't be swapped.
        await queryRunner.query(`ALTER TYPE "public"."share_url_inviteassignmentkind_enum" ADD VALUE IF NOT EXISTS 'none'`);
        await queryRunner.query(`ALTER TYPE "public"."user_inviteassignmentkind_enum" ADD VALUE IF NOT EXISTS 'none'`);

        // A retargeted primary link becomes an ordinary older link, so it can't take a per-group link's place.
        await queryRunner.query(`UPDATE "share_url" SET "duplicate" = true WHERE "kind" = 'invite' AND "userId" IS NOT NULL AND "duplicate" = false AND "inviteAssignmentKind" IS NOT NULL`);
        await queryRunner.query(`DROP INDEX "public"."UQ_share_url_user_invite"`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_share_url_user_invite" ON "share_url" ("userId") WHERE "kind" = 'invite' AND "userId" IS NOT NULL AND "inviteAssignmentKind" IS NULL AND "duplicate" = false AND "deletedAt" IS NULL`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_share_url_user_no_group_invite" ON "share_url" ("userId") WHERE "inviteAssignmentKind" <> 'community' AND "duplicate" = false AND "deletedAt" IS NULL`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_share_url_user_group_invite" ON "share_url" ("userId", "inviteAssignmentCommunityId") WHERE "inviteAssignmentKind" = 'community' AND "duplicate" = false AND "deletedAt" IS NULL`);

        // Locks each member's personal link to the group it fills today: their pick, then a group they lead, then the one with the most room.
        await queryRunner.query(`
            WITH "groups" AS (
                SELECT c."id", c."allowMemberInvites", c."maxCapacity" - (
                    (SELECT count(*) FROM "community_users_user" m JOIN "user" u ON u."id" = m."userId" AND u."deletedAt" IS NULL WHERE m."communityId" = c."id")
                    - (SELECT count(*) FROM "community_leaders_user" l JOIN "user" u ON u."id" = l."userId" AND u."deletedAt" IS NULL WHERE l."communityId" = c."id")
                ) AS "free"
                FROM "community" c
                WHERE c."deletedAt" IS NULL
            ), "destinations" AS (
                SELECT DISTINCT ON (member."id") member."id" AS "userId", g."id" AS "communityId"
                FROM "user" member
                JOIN "community_users_user" m ON m."userId" = member."id"
                JOIN "groups" g ON g."id" = m."communityId"
                LEFT JOIN "community_leaders_user" l ON l."communityId" = g."id" AND l."userId" = member."id"
                WHERE member."deletedAt" IS NULL
                    AND (l."userId" IS NOT NULL OR (g."allowMemberInvites" AND g."free" > 0))
                ORDER BY member."id",
                    (g."id" IS NOT DISTINCT FROM member."inviteCommunityId") DESC,
                    (l."userId" IS NOT NULL) DESC,
                    coalesce(g."free", -1) DESC,
                    g."id"
            )
            UPDATE "user" SET "inviteCommunityId" = d."communityId"
            FROM "destinations" d
            WHERE "user"."id" = d."userId" AND "user"."inviteCommunityId" IS DISTINCT FROM d."communityId"
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // The enum keeps its unused 'none' value; Postgres can't drop one in place.
        await queryRunner.query(`DROP INDEX "public"."UQ_share_url_user_group_invite"`);
        await queryRunner.query(`DROP INDEX "public"."UQ_share_url_user_no_group_invite"`);
        await queryRunner.query(`DROP INDEX "public"."UQ_share_url_user_invite"`);
        await queryRunner.query(`UPDATE "share_url" SET "duplicate" = true WHERE "kind" = 'invite' AND "userId" IS NOT NULL AND "inviteAssignmentKind" IS NOT NULL`);
        await queryRunner.query(`UPDATE "share_url" SET "inviteAssignmentKind" = NULL WHERE "inviteAssignmentKind"::text = 'none'`);
        await queryRunner.query(`UPDATE "user" SET "inviteAssignmentKind" = NULL WHERE "inviteAssignmentKind"::text = 'none'`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_share_url_user_invite" ON "share_url" ("userId") WHERE "kind" = 'invite' AND "userId" IS NOT NULL AND "duplicate" = false AND "deletedAt" IS NULL`);
    }

}
