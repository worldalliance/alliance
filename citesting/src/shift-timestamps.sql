-- Moves every timestamp and date column of the public schema's tables by the
-- interval in alliance.shift_by. alliance.shift_only, a comma-separated list
-- of tables, limits it to those; alliance.shift_skip leaves those out.
DO $$
DECLARE
  r RECORD;
  delta interval := current_setting('alliance.shift_by')::interval;
  only_tables text[] := string_to_array(nullif(current_setting('alliance.shift_only', true), ''), ',');
  skip_tables text[] := coalesce(string_to_array(nullif(current_setting('alliance.shift_skip', true), ''), ','), '{}');
  moved bigint := 0;
  n bigint;
BEGIN
  -- One UPDATE per table, since check constraints compare its date columns.
  FOR r IN
    SELECT c.table_name,
      string_agg(format('%1$I = %1$I + $1', c.column_name), ', ' ORDER BY c.column_name) AS assignments
    FROM information_schema.columns c
    JOIN information_schema.tables t
      ON t.table_schema = c.table_schema AND t.table_name = c.table_name
    WHERE c.table_schema = 'public'
      AND t.table_type = 'BASE TABLE'
      AND c.data_type IN ('timestamp with time zone', 'timestamp without time zone', 'date')
      AND (only_tables IS NULL OR c.table_name = ANY (only_tables))
      AND NOT c.table_name = ANY (skip_tables)
    GROUP BY c.table_name
    ORDER BY c.table_name
  LOOP
    EXECUTE format('UPDATE %I SET %s', r.table_name, r.assignments) USING delta;
    GET DIAGNOSTICS n = ROW_COUNT;
    moved := moved + n;
  END LOOP;
  RAISE NOTICE 'shifted % rows by %', moved, delta;
END
$$;
