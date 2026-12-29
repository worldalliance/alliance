import { MigrationInterface, QueryRunner } from "typeorm";

export class MemberStatsOnFormResponse1798047725720 implements MigrationInterface {
    name = 'MemberStatsOnFormResponse1798047725720'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "form_response" ADD "memberStats" jsonb`);
        await queryRunner.query(`ALTER TABLE "share_card" DROP CONSTRAINT "FK_0b0217a2112dc82c1a9a91fe6d6"`);
        await queryRunner.query(`ALTER TABLE "share_card" DROP CONSTRAINT "FK_0ef44a0f31278f7b968712ff256"`);
        await queryRunner.query(`ALTER TABLE "share_card" DROP CONSTRAINT "FK_88eeaa829c1fb74565bd7c99123"`);
        await queryRunner.query(`DROP INDEX "public"."UQ_share_card_formId_userId_backgroundId"`);
        await queryRunner.query(`DROP INDEX "public"."UQ_share_card_token"`);
        await queryRunner.query(`DROP TABLE "share_card"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "share_card" ("id" SERIAL NOT NULL, "token" text NOT NULL, "formId" integer NOT NULL, "userId" integer NOT NULL, "formResponseId" integer NOT NULL, "backgroundId" text NOT NULL, "content" jsonb NOT NULL, "inviteUrl" text NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_81855bb1a4249fac313a591e589" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_share_card_token" ON "share_card" ("token") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_share_card_formId_userId_backgroundId" ON "share_card" ("formId", "userId", "backgroundId") `);
        await queryRunner.query(`ALTER TABLE "share_card" ADD CONSTRAINT "FK_88eeaa829c1fb74565bd7c99123" FOREIGN KEY ("formId") REFERENCES "form"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "share_card" ADD CONSTRAINT "FK_0ef44a0f31278f7b968712ff256" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "share_card" ADD CONSTRAINT "FK_0b0217a2112dc82c1a9a91fe6d6" FOREIGN KEY ("formResponseId") REFERENCES "form_response"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "form_response" DROP COLUMN "memberStats"`);
    }

}
