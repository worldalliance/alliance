import type { SQL } from "bun";
import { ONBOARDING_ACTION_IDS } from "./build";

export type Row = Record<string, unknown>;

export const KEPT_ACTION_IDS = [...ONBOARDING_ACTION_IDS, 75];
const KEPT = `{${KEPT_ACTION_IDS.join(",")}}`;

export const insert = async (tx: SQL, table: string, rows: Row[]) => {
  if (rows.length === 0) return;
  const columns = Object.keys(rows[0]);
  const values: unknown[] = [];
  const tuples = rows.map((row) => {
    const placeholders = columns.map((column) => {
      const value = row[column];
      const json =
        value !== null && typeof value === "object" && !(value instanceof Date);
      values.push(json ? JSON.stringify(value) : value);
      // Bun encodes a string bound to a jsonb column as a JSON string.
      return json ? `$${values.length}::text::jsonb` : `$${values.length}`;
    });
    return `(${placeholders.join(", ")})`;
  });
  await tx.unsafe(
    `INSERT INTO "${table}" (${columns.map((c) => `"${c}"`).join(", ")}) VALUES ${tuples.join(", ")}`,
    values,
  );
};

/**
 * Deletes every person and everything tied to one, every action but the kept
 * ones, and what only those actions used. Leaves `pref_template` holding the
 * notification preferences every seeded user shares.
 */
export async function clearContent(tx: SQL, database: string) {
  const [{ count }] = await tx.unsafe(
    `SELECT count(*)::int AS count FROM action WHERE id = ANY($1::int[])`,
    [KEPT],
  );
  if (count !== KEPT_ACTION_IDS.length)
    throw new Error(
      `expected actions ${KEPT_ACTION_IDS} in ${database}; load the seed first`,
    );
  await tx.unsafe(`CREATE TEMP TABLE pref_template ON COMMIT DROP AS
    SELECT DISTINCT kind, channel, enabled, source FROM notification_preference
    WHERE "userId" = (SELECT min("userId") FROM notification_preference)`);

  for (const table of [
    "notification_associated_users",
    "notification",
    "notification_preference",
    "comment_likes_user",
    "comment",
    "post_likes_user",
    "post_authors_user",
    "post_experts_user",
    "post_tag",
    "post",
    "action_activity_likes_user",
    "action_activity",
    "editable_content",
    "friend",
    "contract_event",
    "participant",
    "conversation",
    "tag_users_user",
    "user_away_range",
    "share_url",
    "action_reminder_users_user",
    "action_reminder",
    "action_manual_cohort_users_user",
    "action_participating_groups_group",
    "action_authors_user",
    "community_leaders_user",
    "community_users_user",
    "community",
    "group_users_user",
    "user_action",
    "daily_stats_record",
    "action_stats_record",
    "action_update_snapshot_history",
    "action_update",
    "user",
  ]) {
    await tx.unsafe(`DELETE FROM "${table}"`);
  }
  await tx.unsafe(
    `DELETE FROM action_event WHERE "actionId" <> ALL($1::int[])`,
    [KEPT],
  );
  await tx.unsafe(`DELETE FROM action WHERE id <> ALL($1::int[])`, [KEPT]);
  await tx.unsafe(
    `DELETE FROM action_suite WHERE id NOT IN (SELECT "suiteId" FROM action WHERE "suiteId" IS NOT NULL)`,
  );
  await tx.unsafe(
    `DELETE FROM form_snapshot_history WHERE "formId" NOT IN (SELECT "taskFormId" FROM action WHERE "taskFormId" IS NOT NULL)`,
  );
  await tx.unsafe(
    `DELETE FROM form WHERE id NOT IN (SELECT "taskFormId" FROM action WHERE "taskFormId" IS NOT NULL)`,
  );
  await tx.unsafe(
    `DELETE FROM form_snapshot WHERE id NOT IN (SELECT "formSnapshotId" FROM form UNION SELECT "formSnapshotId" FROM form_snapshot_history)`,
  );
  await tx.unsafe(`DELETE FROM "group" WHERE id NOT IN (1, 2, 3)`);
  await tx.unsafe(`DELETE FROM tag WHERE name <> 'non-US'`);
}

export const resetSequences = (tx: SQL) =>
  tx.unsafe(`DO $$ DECLARE r RECORD; BEGIN
    FOR r IN SELECT s.relname AS seq, t.relname AS tbl, a.attname AS col FROM pg_class s
      JOIN pg_depend d ON d.objid = s.oid JOIN pg_class t ON t.oid = d.refobjid
      JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = d.refobjsubid
      JOIN pg_namespace n ON n.oid = s.relnamespace WHERE s.relkind = 'S' AND n.nspname = 'public'
    LOOP EXECUTE format('SELECT setval(%L, COALESCE((SELECT max(%I) FROM %I), 0) + 1, false)', quote_ident(r.seq), r.col, r.tbl); END LOOP;
  END $$`);

/**
 * Moves the timestamps this transaction's column defaults stamped, which the
 * seed loader would otherwise shift into the future, back to `at`.
 */
export const backdateDefaults = (tx: SQL, at: Date) =>
  tx.unsafe(
    `DO $$ DECLARE r RECORD; BEGIN
      FOR r IN SELECT table_name, column_name FROM information_schema.columns
        WHERE table_schema = 'public' AND data_type IN ('timestamp with time zone', 'timestamp without time zone')
      LOOP EXECUTE format('UPDATE %I SET %I = %L WHERE %I = now()', r.table_name, r.column_name, '${at.toISOString()}', r.column_name); END LOOP;
    END $$`,
  );
