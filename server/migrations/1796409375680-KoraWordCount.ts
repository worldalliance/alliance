import { MigrationInterface, QueryRunner } from "typeorm";

export class KoraWordCount1796409375680 implements MigrationInterface {
    name = 'KoraWordCount1796409375680'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "kora_transcript" ADD "wordCount" integer`);
        // Matches wordCount in src/kora/kora-upload.ts: the class is JS's \s, which Postgres's \s doesn't fully cover.
        await queryRunner.query(`
            UPDATE "kora_transcript" t SET "wordCount" = (
                SELECT COUNT(*) FROM jsonb_array_elements(t."content"->'conversation') turn,
                    regexp_split_to_table(turn->>'text', '[\\t\\n\\v\\f\\r \\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]+') word
                WHERE word <> ''
            )`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "kora_transcript" DROP COLUMN "wordCount"`);
    }

}
