import { MigrationInterface, QueryRunner } from "typeorm";

export class KoraEstimatedSeconds1796170029691 implements MigrationInterface {
    name = 'KoraEstimatedSeconds1796170029691'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "kora_transcript" ADD "estimatedSeconds" integer`);
        // Matches estimatedReadSeconds in src/kora/kora-upload.ts: the messages' words at 250 a minute.
        await queryRunner.query(`
            UPDATE "kora_transcript" t SET "estimatedSeconds" = GREATEST(1, CEIL((
                SELECT COUNT(*) FROM jsonb_array_elements(t."content"->'conversation') turn,
                    regexp_split_to_table(turn->>'text', '\\s+') word
                WHERE word <> ''
            ) * 60.0 / 250))`);
        await queryRunner.query(`ALTER TABLE "kora_transcript" ALTER COLUMN "estimatedSeconds" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "kora_batch" ALTER COLUMN "transcriptsPerAssignment" DROP NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "kora_batch" ALTER COLUMN "transcriptsPerAssignment" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "kora_transcript" DROP COLUMN "estimatedSeconds"`);
    }

}
