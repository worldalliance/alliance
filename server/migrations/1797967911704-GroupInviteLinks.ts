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

        // Locks each personal link to the group it fills today: the one with the most room among those its owner leads. Everyone else's is staff-placed, so a pick saved while the group picker was live is dropped.
        await queryRunner.query(`
            WITH "groups" AS (
                SELECT c."id", c."maxCapacity" - (
                    (SELECT count(*) FROM "community_users_user" m JOIN "user" u ON u."id" = m."userId" AND u."deletedAt" IS NULL WHERE m."communityId" = c."id")
                    - (SELECT count(*) FROM "community_leaders_user" l JOIN "user" u ON u."id" = l."userId" AND u."deletedAt" IS NULL WHERE l."communityId" = c."id")
                ) AS "free"
                FROM "community" c
                WHERE c."deletedAt" IS NULL
            ), "destinations" AS (
                SELECT member."id" AS "userId", (
                    SELECT g."id"
                    FROM "groups" g
                    JOIN "community_users_user" m ON m."communityId" = g."id" AND m."userId" = member."id"
                    JOIN "community_leaders_user" l ON l."communityId" = g."id" AND l."userId" = member."id"
                    ORDER BY coalesce(g."free", -1) DESC, g."id"
                    LIMIT 1
                ) AS "communityId"
                FROM "user" member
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
