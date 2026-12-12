// Postgres cheat sheet: { group, e, items: [[title, code, lang?]] }
(function (SD) {
  'use strict';
  SD.pgCheats = [
    { group: 'Connect & psql', e: '🖥️', items: [
      ['Connect', `psql -h localhost -p 5432 -U app_user -d app_db
psql "postgresql://app_user:secret@localhost:5432/app_db?sslmode=require"`, 'sh'],
      ['Explore', `\\l          -- list databases
\\c app_db   -- connect to a database
\\dn         -- list schemas
\\dt         -- list tables (\\dt+ shows sizes)
\\d users    -- describe a table (\\d+ for more)
\\di         -- list indexes
\\df         -- list functions
\\du         -- list roles
\\dx         -- list installed extensions`],
      ['Handy toggles', `\\x auto      -- expanded output when rows are wide
\\timing on   -- show how long each query takes
\\pset null '∅'  -- make NULLs visible
\\e           -- edit the last query in $EDITOR
\\watch 2     -- re-run the last query every 2 s
\\i file.sql  -- run a file
\\conninfo    -- who and where am I?
\\q           -- quit`],
      ['Import / export CSV', `\\copy users FROM 'users.csv' WITH (FORMAT csv, HEADER)
\\copy (SELECT * FROM orders WHERE created_at > now() - interval '1 day') TO 'orders.csv' WITH (FORMAT csv, HEADER)`],
      ['~/.psqlrc starter', `\\set QUIET 1
\\pset null '∅'
\\x auto
\\timing on
\\set HISTSIZE 10000
\\set COMP_KEYWORD_CASE upper
\\set QUIET 0`, 'conf'],
    ] },
    { group: 'Create & change tables', e: '🧱', items: [
      ['A good default table', `CREATE TABLE users (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email       text NOT NULL UNIQUE,
  name        text NOT NULL,
  status      text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'banned')),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);`],
      ['Foreign key', `CREATE TABLE orders (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     bigint NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  total       numeric(12,2) NOT NULL CHECK (total >= 0),
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON orders (user_id);  -- FKs are NOT indexed automatically`],
      ['ALTER TABLE', `ALTER TABLE users ADD COLUMN phone text;
ALTER TABLE users ALTER COLUMN name SET NOT NULL;
ALTER TABLE users RENAME COLUMN name TO full_name;
ALTER TABLE users DROP COLUMN phone;
ALTER TABLE users ADD CONSTRAINT email_lower CHECK (email = lower(email)) NOT VALID;
ALTER TABLE users VALIDATE CONSTRAINT email_lower;`],
      ['Safe migration preamble', `SET lock_timeout = '3s';
SET statement_timeout = '15min';
CREATE INDEX CONCURRENTLY IF NOT EXISTS orders_created_idx ON orders (created_at);`],
    ] },
    { group: 'Everyday queries', e: '🔎', items: [
      ['Insert & get the id back', `INSERT INTO users (email, name) VALUES ('ana@example.com', 'Ana')
RETURNING id, created_at;`],
      ['Upsert', `INSERT INTO users (email, name) VALUES ('ana@example.com', 'Ana B.')
ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, updated_at = now();`],
      ['Latest row per group (DISTINCT ON)', `SELECT DISTINCT ON (user_id) user_id, id, total, created_at
FROM orders
ORDER BY user_id, created_at DESC;`],
      ['Conditional counts (FILTER)', `SELECT count(*)                                    AS all_orders,
       count(*) FILTER (WHERE total > 100)         AS big_orders,
       sum(total) FILTER (WHERE created_at > now() - interval '7 days') AS last_week
FROM orders;`],
      ['Running total & rank (window)', `SELECT user_id, created_at, total,
       sum(total) OVER (PARTITION BY user_id ORDER BY created_at) AS running_total,
       rank()     OVER (ORDER BY total DESC)                      AS rank_overall
FROM orders;`],
      ['Top N per group (LATERAL)', `SELECT u.id, u.name, o.*
FROM users u
CROSS JOIN LATERAL (
  SELECT id, total FROM orders WHERE user_id = u.id ORDER BY total DESC LIMIT 3
) o;`],
      ['Keyset pagination (fast)', `SELECT * FROM orders
WHERE (created_at, id) < ($1, $2)  -- last row of the previous page
ORDER BY created_at DESC, id DESC
LIMIT 50;`],
      ['Rows with no match (anti-join)', `SELECT u.* FROM users u
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.user_id = u.id);`],
      ['Fill gaps in a time series', `SELECT d::date AS day, coalesce(count(o.id), 0) AS orders
FROM generate_series(current_date - 29, current_date, interval '1 day') d
LEFT JOIN orders o ON o.created_at >= d AND o.created_at < d + interval '1 day'
GROUP BY d ORDER BY d;`],
      ['Fake data, fast', `INSERT INTO users (email, name)
SELECT 'user' || g || '@example.com', 'User ' || g
FROM generate_series(1, 1000000) g;`],
    ] },
    { group: 'JSONB', e: '🧾', items: [
      ['Read values', `SELECT data -> 'address' ->> 'city'   AS city,     -- ->> returns text
       data #>> '{tags,0}'               AS first_tag
FROM products;`],
      ['Filter & index', `SELECT * FROM products WHERE data @> '{"color": "red"}';
CREATE INDEX products_data_gin ON products USING gin (data jsonb_path_ops);`],
      ['Update in place', `UPDATE products SET data = jsonb_set(data, '{price}', '19.99') WHERE id = 1;
UPDATE products SET data = data || '{"on_sale": true}' WHERE id = 1;
UPDATE products SET data = data - 'legacy_field';`],
      ['Rows from JSON array', `SELECT p.id, t.tag
FROM products p, jsonb_array_elements_text(p.data -> 'tags') AS t(tag);`],
    ] },
    { group: 'Transactions & locks', e: '🔁', items: [
      ['Transaction with savepoint', `BEGIN;
UPDATE accounts SET balance = balance - 100 WHERE id = 1;
SAVEPOINT before_credit;
UPDATE accounts SET balance = balance + 100 WHERE id = 2;
-- ROLLBACK TO before_credit;  -- undo only the second update
COMMIT;`],
      ['Stricter isolation', `BEGIN ISOLATION LEVEL SERIALIZABLE;
-- ... reads and writes ...
COMMIT;  -- on SQLSTATE 40001, retry the whole transaction`],
      ['Job queue pick', `UPDATE jobs SET status = 'running', started_at = now()
WHERE id = (
  SELECT id FROM jobs WHERE status = 'queued'
  ORDER BY id FOR UPDATE SKIP LOCKED LIMIT 1
)
RETURNING *;`],
      ['Who is blocking whom', `SELECT pid, pg_blocking_pids(pid) AS blocked_by, state,
       now() - query_start AS waiting, left(query, 60) AS query
FROM pg_stat_activity
WHERE cardinality(pg_blocking_pids(pid)) > 0;`],
    ] },
    { group: 'Performance', e: '⚡', items: [
      ['Explain a query', `EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM orders WHERE user_id = 42;`],
      ['Index types', `CREATE INDEX ON orders (user_id, created_at DESC);         -- multicolumn
CREATE INDEX ON users (lower(email));                      -- expression
CREATE INDEX ON orders (created_at) WHERE status = 'open';  -- partial
CREATE INDEX ON orders (user_id) INCLUDE (total);          -- covering
CREATE INDEX ON events USING brin (created_at);            -- huge append-only table`],
      ['Top queries (pg_stat_statements)', `SELECT round(total_exec_time) AS total_ms, calls,
       round(mean_exec_time::numeric, 2) AS mean_ms, left(query, 80) AS query
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 10;`],
      ['Unused indexes', `SELECT s.relname AS table, s.indexrelname AS index, s.idx_scan,
       pg_size_pretty(pg_relation_size(s.indexrelid)) AS size
FROM pg_stat_user_indexes s
JOIN pg_index i ON i.indexrelid = s.indexrelid
WHERE s.idx_scan = 0 AND NOT i.indisunique
ORDER BY pg_relation_size(s.indexrelid) DESC;`],
      ['Cache hit ratio', `SELECT round(100.0 * sum(blks_hit) / nullif(sum(blks_hit) + sum(blks_read), 0), 2) AS hit_pct
FROM pg_stat_database;`],
      ['Refresh statistics', `ANALYZE orders;
ALTER TABLE orders ALTER COLUMN status SET STATISTICS 500;
CREATE STATISTICS orders_city_zip (dependencies) ON city, zip FROM orders;`],
    ] },
    { group: 'Admin & monitoring', e: '🛠️', items: [
      ['What is running now', `SELECT pid, usename, state, wait_event_type, wait_event,
       now() - query_start AS runtime, left(query, 80) AS query
FROM pg_stat_activity
WHERE state <> 'idle' AND pid <> pg_backend_pid()
ORDER BY runtime DESC;`],
      ['Stop a query / session', `SELECT pg_cancel_backend(12345);     -- cancel the running query
SELECT pg_terminate_backend(12345);  -- kill the whole connection`],
      ['Biggest tables', `SELECT relname AS table,
       pg_size_pretty(pg_total_relation_size(relid)) AS total,
       pg_size_pretty(pg_relation_size(relid))       AS heap,
       pg_size_pretty(pg_indexes_size(relid))        AS indexes
FROM pg_statio_user_tables
ORDER BY pg_total_relation_size(relid) DESC LIMIT 10;`],
      ['Dead tuples & vacuum health', `SELECT relname, n_live_tup, n_dead_tup,
       round(100.0 * n_dead_tup / nullif(n_live_tup + n_dead_tup, 0), 1) AS dead_pct,
       last_autovacuum, last_autoanalyze
FROM pg_stat_user_tables
ORDER BY n_dead_tup DESC LIMIT 10;`],
      ['Wraparound age', `SELECT datname, age(datfrozenxid) AS xid_age,
       round(100.0 * age(datfrozenxid) / 2000000000, 1) AS pct_to_wraparound
FROM pg_database ORDER BY xid_age DESC;`],
      ['Replication lag (on primary)', `SELECT client_addr, state, sync_state,
       pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn)) AS lag_bytes,
       replay_lag
FROM pg_stat_replication;`],
      ['Change settings', `SHOW work_mem;
SET work_mem = '64MB';                   -- this session only
ALTER ROLE reporting SET work_mem = '256MB';
ALTER SYSTEM SET log_min_duration_statement = '500ms';
SELECT pg_reload_conf();
SELECT name, setting, context FROM pg_settings WHERE pending_restart;`],
    ] },
    { group: 'Users & security', e: '🛡️', items: [
      ['App role (least privilege)', `CREATE ROLE app_user LOGIN PASSWORD 'change-me';
GRANT CONNECT ON DATABASE app_db TO app_user;
GRANT USAGE ON SCHEMA public TO app_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_user;`],
      ['Read-only role', `CREATE ROLE analyst LOGIN PASSWORD 'change-me';
GRANT pg_read_all_data TO analyst;   -- PG 14+`],
      ['Row-level security', `ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON invoices
  USING (tenant_id = current_setting('app.tenant_id')::bigint);
-- in the app, per transaction:
SET LOCAL app.tenant_id = '42';`],
      ['pg_hba.conf lines', `# TYPE  DATABASE  USER      ADDRESS        METHOD
local   all       postgres                 peer
host    app_db    app_user  10.0.0.0/16    scram-sha-256
hostssl all       all       0.0.0.0/0      scram-sha-256`, 'conf'],
    ] },
    { group: 'Backup & restore', e: '💾', items: [
      ['Logical backup & restore', `pg_dump -Fc -d app_db -f app_db.dump        # custom format, compressed
pg_restore -d app_db_copy -j 4 app_db.dump  # parallel restore
pg_dump -d app_db --schema-only > schema.sql
pg_dumpall --roles-only > roles.sql`, 'sh'],
      ['Physical base backup', `pg_basebackup -h primary -U replicator -D /var/lib/postgresql/backup -Fp -Xs -P`, 'sh'],
      ['Point-in-time recovery', `# postgresql.conf on the restored copy
restore_command = 'cp /mnt/wal_archive/%f %p'
recovery_target_time = '2026-10-17 09:30:00+00'
recovery_target_action = 'promote'
# then: touch recovery.signal and start the server`, 'conf'],
      ['Major upgrade', `pg_upgrade -b /usr/lib/postgresql/17/bin -B /usr/lib/postgresql/18/bin \\
  -d /var/lib/postgresql/17/main -D /var/lib/postgresql/18/main --link --check`, 'sh'],
    ] },
  ];
})(window.SD);
