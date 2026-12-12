// Postgres lessons — 🌍 Ecosystem & real-world use.
(function (SD) {
  'use strict';
  SD.pgAdd([
    // ------------------------------------------------------------------
    {
      id: 'schema-design',
      stage: 'eco',
      level: 2,
      e: '📐',
      title: 'Schema design — the choices you live with for years',
      one: 'A set of battle-tested habits for naming, keys, column types, normalization, audit columns, soft deletes and multi-tenancy in PostgreSQL.',
      why: 'Code is easy to change; a schema holding a billion rows is not. A few early decisions — <code>int</code> vs <code>bigint</code>, <code>timestamp</code> vs <code>timestamptz</code>, float vs numeric — decide whether you get a quiet life or a painful migration two years from now.',
      analogy: { e: '🏗️', t: 'A schema is the foundation of a house. You can repaint walls (code) any weekend, but moving a load-bearing wall (a column type on a huge table) means scaffolding, permits and a long weekend.' },
      sections: [
        {
          h: 'Naming: boring, consistent, lower_snake_case',
          p: '<p>Postgres folds unquoted identifiers to lower case. <code>CREATE TABLE OrderItems</code> really creates <code>orderitems</code>. If you quote it (<code>"OrderItems"</code>) you must quote it <b>forever</b>, in every query. So:</p><ul><li>Use <b>lower_snake_case</b> for everything: tables, columns, indexes, constraints.</li><li>Pick plural (<code>orders</code>) or singular (<code>order</code>) table names and stick to it. Plural avoids reserved words like <code>user</code> and <code>order</code>.</li><li>Primary key column: <code>id</code>. Foreign keys: <code>&lt;thing&gt;_id</code> (<code>customer_id</code>).</li><li>Timestamps end in <code>_at</code> (<code>created_at</code>), dates in <code>_on</code> (<code>due_on</code>), booleans read like a question (<code>is_active</code>, <code>has_paid</code>).</li><li>Name constraints and indexes yourself (<code>orders_customer_id_idx</code>) so error messages and migrations are readable.</li></ul>',
          code: `CREATE TABLE customers (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email       text        NOT NULL,
  full_name   text        NOT NULL,
  is_active   boolean     NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT customers_email_key UNIQUE (email)
);`,
          tip: 'Avoid table or column names that are SQL keywords (<code>user</code>, <code>order</code>, <code>group</code>, <code>desc</code>). They work only when quoted, and every tool will trip on them.',
        },
        {
          h: 'Primary keys: bigint identity, or UUIDv7',
          p: '<p>Two good defaults, one bad one:</p><ul><li><b><code>bigint GENERATED ALWAYS AS IDENTITY</code></b> — small (8 bytes), fast, ordered, great index locality. The default choice for internal tables. Never use plain <code>int</code> for a busy table: it tops out at about 2.1 billion and the fix is a full table rewrite.</li><li><b>UUIDv7</b> — 16 bytes, but <b>time-ordered</b>, so new rows land at the right-hand edge of the index like a sequence. Use it when IDs are created outside the database (mobile apps, offline clients), when IDs are exposed in URLs and you don’t want them guessable, or when you merge data from many sources. PG 18 has <code>uuidv7()</code> built in; on older versions generate v7 in your application.</li><li><b>Random UUIDv4 as the primary key of a big, write-heavy table</b> — avoid if you can. Each insert hits a random leaf page of the index, so the working set is the whole index, cache hit rates fall and WAL volume rises (more full-page writes).</li></ul><p>Natural keys (email, SKU) make poor primary keys because they change. Keep them as <code>UNIQUE</code> constraints instead.</p>',
          code: `-- Internal table: bigint identity
CREATE TABLE products (
  id    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  sku   text NOT NULL UNIQUE,
  name  text NOT NULL
);

-- Publicly visible IDs: UUIDv7 (PG 18+)
CREATE TABLE orders (
  id          uuid PRIMARY KEY DEFAULT uuidv7(),
  customer_id bigint NOT NULL REFERENCES customers (id),
  placed_at   timestamptz NOT NULL DEFAULT now()
);

-- Postgres does NOT index the referencing side of a foreign key for you
CREATE INDEX orders_customer_id_idx ON orders (customer_id);`,
          tip: 'Index every foreign key column you join on or delete through. Without it, deleting a customer scans all of <code>orders</code> to check the constraint, and joins fall back to slower plans.',
        },
        {
          h: 'Column types: the opinionated cheat sheet',
          p: '<ul><li><b>Time</b>: <code>timestamptz</code>, always. It stores an absolute instant (internally UTC) and converts to the session time zone on display. <code>timestamp</code> (without time zone) is just a wall-clock reading with no zone, and it silently breaks the moment two servers or users disagree on the zone. Use <code>date</code> for calendar dates like birthdays.</li><li><b>Money</b>: <code>numeric(12,2)</code> (or an integer number of cents in <code>bigint</code>). Never <code>float</code>/<code>real</code>/<code>double precision</code> — they are binary approximations. Avoid the <code>money</code> type: its output depends on the <code>lc_monetary</code> locale setting.</li><li><b>Text</b>: <code>text</code>. <code>varchar(n)</code> has no speed advantage in Postgres; if you need a limit, add a <code>CHECK (length(col) &lt;= n)</code>, which is easy to change later. Avoid <code>char(n)</code>, which pads with spaces.</li><li><b>Integers</b>: <code>bigint</code> for IDs and counters that grow; <code>int</code> for bounded things (quantities, ages).</li><li><b>Status fields</b>: <code>text</code> + <code>CHECK (status IN (...))</code>, a lookup table, or an <code>ENUM</code>. CHECK is simplest to change; ENUM values can be added but not easily removed.</li><li><b>JSON</b>: <code>jsonb</code> for genuinely variable attributes — not as a way to skip designing columns.</li></ul>',
          code: `SELECT 0.1::float8 + 0.2::float8   AS float_sum,
       0.1::numeric + 0.2::numeric AS numeric_sum;`,
          out: `      float_sum      | numeric_sum
---------------------+-------------
 0.30000000000000004 |         0.3
(1 row)`,
          tip: 'Store a currency code next to every amount (<code>currency text NOT NULL CHECK (currency ~ \'^[A-Z]{3}$\')</code>). Amounts without a currency become a bug the day you sell abroad.',
        },
        {
          h: 'Normalize first, denormalize on purpose',
          p: '<p><b>Normalization</b> means each fact lives in exactly one place: a customer’s email is stored once, in <code>customers</code>, not copied into every order. Aim for roughly third normal form: every column depends on the key, the whole key, and nothing but the key. Benefits: no update anomalies, smaller tables, constraints that actually protect you.</p><p><b>Denormalize</b> only when you have measured a read problem, and keep the copy in sync with a mechanism the database enforces:</p><ul><li>A <b>generated column</b> for values computed from the same row.</li><li>A <b>trigger</b> maintaining a counter or summary column.</li><li>A <b>materialized view</b> for expensive reports, refreshed on a schedule.</li></ul><p>Some things are legitimately copied: an order line should store the <b>price at the time of purchase</b>, not reference the product’s current price. That is history, not duplication.</p><p>Avoid the <b>EAV</b> (entity–attribute–value) pattern — a table of <code>(entity_id, attribute_name, value text)</code>. It destroys types, constraints and query performance. Use real columns, and <code>jsonb</code> for the truly dynamic leftovers.</p>',
          code: `CREATE TABLE order_items (
  order_id    uuid    NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  product_id  bigint  NOT NULL REFERENCES products (id),
  quantity    int     NOT NULL CHECK (quantity > 0),
  unit_price  numeric(12,2) NOT NULL,          -- price at purchase time
  line_total  numeric(12,2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
  PRIMARY KEY (order_id, product_id)
);`,
        },
        {
          h: 'Audit columns and soft deletes',
          p: '<p>Give almost every table <code>created_at</code> and <code>updated_at</code>. Postgres has no “ON UPDATE now()” column option, so maintain <code>updated_at</code> with a small trigger (or in your ORM, but a trigger catches manual fixes too).</p><p><b>Soft delete</b> means marking a row deleted (<code>deleted_at timestamptz</code>) instead of removing it. It makes undo easy, but every query, unique constraint and foreign key must now remember the flag. Use partial unique indexes so a deleted customer’s email can be reused, and consider a view of live rows. For audit history, an <b>archive table</b> or audit log filled by a trigger is often cleaner than soft deletes.</p>',
          code: `CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END $$;

CREATE TRIGGER customers_set_updated_at
  BEFORE UPDATE ON customers
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Soft delete + unique email among live rows only
ALTER TABLE customers ADD COLUMN deleted_at timestamptz;
ALTER TABLE customers DROP CONSTRAINT customers_email_key;
CREATE UNIQUE INDEX customers_email_live_key
  ON customers (lower(email)) WHERE deleted_at IS NULL;

CREATE VIEW live_customers AS
  SELECT * FROM customers WHERE deleted_at IS NULL;`,
        },
        {
          h: 'Multi-tenancy: three patterns',
          p: '<p>A SaaS app serves many customers (tenants). Three common layouts:</p><ol><li><b>Shared tables with a <code>tenant_id</code> column</b> — the default. One schema, easy migrations, scales to millions of tenants. Lead your indexes with <code>tenant_id</code>, include it in foreign keys, and add <b>Row-Level Security</b> so a missing <code>WHERE tenant_id = ...</code> cannot leak data.</li><li><b>Schema per tenant</b> — each tenant gets <code>tenant_42.orders</code>. Strong logical separation and easy per-tenant export, but migrations must run N times, and catalogs bloat with many thousands of schemas.</li><li><b>Database per tenant</b> — strongest isolation, per-tenant backup/restore, but each needs its own connections, and operating thousands of databases is real work. Good for a few large enterprise customers.</li></ol><p>Many teams mix them: shared tables for the long tail, dedicated databases for a few giants. If you might ever shard (for example with Citus), the <code>tenant_id</code> column is your future distribution key.</p>',
          code: `CREATE TABLE projects (
  tenant_id  bigint NOT NULL,
  id         bigint GENERATED ALWAYS AS IDENTITY,
  name       text   NOT NULL,
  PRIMARY KEY (tenant_id, id)
);

CREATE TABLE tasks (
  tenant_id  bigint NOT NULL,
  id         bigint GENERATED ALWAYS AS IDENTITY,
  project_id bigint NOT NULL,
  title      text   NOT NULL,
  PRIMARY KEY (tenant_id, id),
  -- composite FK: a task can never point at another tenant’s project
  FOREIGN KEY (tenant_id, project_id) REFERENCES projects (tenant_id, id)
);`,
          tip: 'Composite foreign keys that include <code>tenant_id</code> make cross-tenant references impossible at the database level — a cheap and powerful safety net.',
        },
      ],
      gotchas: [
        'Using <code>int</code> (or <code>serial</code>) for a primary key that might pass 2.1 billion. Changing it later rewrites the table and every index under a heavy lock.',
        'Assuming Postgres indexes foreign key columns automatically. It indexes the referenced primary key, not the referencing column.',
        'Using <code>timestamp</code> without time zone for real events. Daylight-saving shifts and servers in different zones create silent, unfixable ambiguity.',
        'CamelCase or quoted identifiers (<code>"userId"</code>). Every hand-written query then needs quotes forever.',
        'Adding soft deletes and forgetting that plain <code>UNIQUE</code> constraints still count the deleted rows.',
      ],
      tryit: [
        { task: 'Create a <code>payments</code> table with a bigint identity key, a <code>numeric(12,2)</code> amount that must be positive, a 3-letter currency code check, and a <code>timestamptz</code> <code>paid_at</code> defaulting to now.', sol: `CREATE TABLE payments (
  id       bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  amount   numeric(12,2) NOT NULL CHECK (amount > 0),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  paid_at  timestamptz NOT NULL DEFAULT now()
);` },
        { task: 'Find foreign key columns in your database that have no index starting with them.', hint: 'Join <code>pg_constraint</code> (contype = \'f\') with <code>pg_index</code> and compare <code>conkey</code> with the first index column.', sol: `SELECT c.conrelid::regclass AS table_name,
       c.conname           AS fk_name
FROM pg_constraint c
WHERE c.contype = 'f'
  AND NOT EXISTS (
    SELECT 1 FROM pg_index i
    WHERE i.indrelid = c.conrelid
      AND i.indkey[0] = c.conkey[1]
  );` },
        { task: 'Show that <code>timestamptz</code> displays the same instant differently per session time zone.', sol: `SELECT '2025-03-01 12:00:00+00'::timestamptz;
SET timezone = 'Asia/Dubai';
SELECT '2025-03-01 12:00:00+00'::timestamptz;
RESET timezone;` },
      ],
      quiz: [
        { q: 'Which type should store an order total of 19.99 USD?', opts: ['numeric(12,2)', 'money', 'real', 'double precision'], a: 0, why: 'numeric is exact decimal arithmetic. Floats are binary approximations; money depends on a locale setting.' },
        { q: 'Why is random UUIDv4 a poor primary key for a huge insert-heavy table?', opts: ['Postgres has no uuid type', 'UUIDs cannot be indexed', 'Inserts land on random index pages, hurting cache and WAL volume', 'UUIDs are 64 bytes'], a: 2, why: 'Random keys spread inserts across the whole index. Time-ordered keys (bigint, UUIDv7) keep inserts at the right edge.' },
        { q: 'You add <code>tenant_id</code> to every table. What makes cross-tenant references impossible?', opts: ['A CHECK constraint on tenant_id', 'Composite foreign keys that include tenant_id', 'Naming the column tenant_id', 'A view per tenant'], a: 1, why: 'A FK on (tenant_id, project_id) forces the referenced row to belong to the same tenant.' },
        { q: 'What is the main cost of soft deletes?', opts: ['They are not supported by Postgres', 'They disable indexes', 'They use more CPU on insert', 'Every query, unique constraint and FK must account for deleted rows'], a: 3, why: 'Deleted rows are still there, so uniqueness, joins and app queries must filter them — partial indexes and views help.' },
      ],
      keywords: ['naming', 'bigint identity', 'UUIDv7', 'timestamptz', 'numeric', 'normalization', 'soft delete', 'multi-tenancy', 'audit columns'],
      docs: [
        ['Data Definition', 'https://www.postgresql.org/docs/current/ddl.html'],
        ['Don’t Do This (PostgreSQL wiki)', 'https://wiki.postgresql.org/wiki/Don%27t_Do_This'],
      ],
      related: ['data-types', 'constraints', 'identity-sequences', 'rls'],
    },

    // ------------------------------------------------------------------
    {
      id: 'migrations',
      stage: 'eco',
      level: 3,
      e: '🚧',
      title: 'Zero-downtime migrations — changing a live schema safely',
      one: 'How to change tables that production traffic is using without blocking queries: know each statement’s lock, set lock_timeout, and split risky changes into small safe steps.',
      why: 'Most Postgres outages caused by developers are not slow queries — they are an innocent-looking <code>ALTER TABLE</code> that waited for a lock and froze every request behind it. The patterns here are the difference between a boring deploy and a 3 a.m. incident.',
      analogy: { e: '🛣️', t: 'Repaving a motorway while cars drive on it: you close one lane at a time, for minutes, never the whole road for a day.' },
      sections: [
        {
          h: 'The lock queue: why one ALTER can stop everything',
          p: '<p>Most <code>ALTER TABLE</code> forms need an <b>ACCESS EXCLUSIVE</b> lock — the strongest lock, which conflicts with everything, even plain <code>SELECT</code>. Even if the change itself takes a millisecond, it must first <b>wait</b> for every running transaction that touched the table.</p><p>The killer detail: locks are granted in a queue. While your <code>ALTER</code> waits behind a 10-minute report query, every <b>new</b> query on that table queues behind the <code>ALTER</code>. Your app’s connections pile up, the pool runs dry, and the site is down — caused by a statement that would have run instantly.</p>',
          code: `-- Session A (a slow report, or a forgotten open transaction)
BEGIN;
SELECT count(*) FROM orders;   -- holds ACCESS SHARE until COMMIT

-- Session B (your migration) waits for A...
ALTER TABLE orders ADD COLUMN note text;

-- Session C, D, E... (normal app traffic) now wait for B!
SELECT * FROM orders WHERE id = 42;`,
          tip: 'Before a migration, look for long transactions: <code>SELECT pid, now() - xact_start AS age, state, query FROM pg_stat_activity WHERE xact_start IS NOT NULL ORDER BY age DESC;</code>',
        },
        {
          h: 'Always set lock_timeout (and retry)',
          p: '<p><code>lock_timeout</code> makes a statement give up if it cannot get its lock within the limit. A failed migration you can retry is far better than a queue that takes the site down. Set it at the top of every migration, plus a <code>statement_timeout</code> as a seatbelt. Wrap the migration in a retry loop with backoff in your deploy tooling.</p>',
          code: `SET lock_timeout = '3s';
SET statement_timeout = '60s';

ALTER TABLE orders ADD COLUMN note text;`,
          out: `ERROR:  canceling statement due to lock timeout`,
          tip: 'You can bake defaults into the migration role: <code>ALTER ROLE migrator SET lock_timeout = \'3s\';</code>',
        },
        {
          h: 'Know the cost of each operation',
          p: '<ul><li><b>ADD COLUMN</b> nullable, or with a <b>non-volatile default</b> (a constant, or <code>now()</code>): metadata-only and instant since PG 11. Still needs a brief ACCESS EXCLUSIVE lock.</li><li><b>ADD COLUMN with a volatile default</b> (<code>clock_timestamp()</code>, <code>gen_random_uuid()</code>, <code>random()</code>): <b>rewrites the whole table</b>. Add the column without a default, set the default, and backfill in batches instead.</li><li><b>DROP COLUMN</b>: instant (the column is just marked dropped; space is reclaimed as rows are rewritten).</li><li><b>ALTER COLUMN ... TYPE</b>: usually a full rewrite plus index rebuilds. Exceptions that don’t rewrite: widening <code>varchar(n)</code>, <code>varchar</code> → <code>text</code>.</li><li><b>SET NOT NULL</b>: scans the whole table under ACCESS EXCLUSIVE — unless a validated <code>CHECK (col IS NOT NULL)</code> already proves it (PG 12+).</li><li><b>ADD FOREIGN KEY / CHECK</b>: validates every row while holding a lock. Use <code>NOT VALID</code> first.</li><li><b>CREATE INDEX</b>: SHARE lock — blocks all writes for the whole build. Use <code>CONCURRENTLY</code>.</li><li><b>RENAME</b> column/table: instant, but breaks every client still using the old name.</li><li><b>SET DEFAULT / DROP DEFAULT</b>: instant, affects future inserts only.</li></ul>',
        },
        {
          h: 'Constraints in two steps: NOT VALID, then VALIDATE',
          p: '<p>Adding a constraint with <code>NOT VALID</code> enforces it for new and updated rows immediately but skips checking existing rows, so the lock is brief. Later, <code>VALIDATE CONSTRAINT</code> checks old rows under a weaker <b>SHARE UPDATE EXCLUSIVE</b> lock that lets normal reads and writes continue.</p><p>The same trick makes <code>SET NOT NULL</code> cheap: a validated <code>CHECK (col IS NOT NULL)</code> lets Postgres skip the scan.</p>',
          code: `-- Foreign key
ALTER TABLE orders
  ADD CONSTRAINT orders_customer_fk
  FOREIGN KEY (customer_id) REFERENCES customers (id) NOT VALID;
ALTER TABLE orders VALIDATE CONSTRAINT orders_customer_fk;

-- NOT NULL without a long exclusive scan (PG 12+)
ALTER TABLE orders
  ADD CONSTRAINT orders_status_not_null CHECK (status IS NOT NULL) NOT VALID;
ALTER TABLE orders VALIDATE CONSTRAINT orders_status_not_null;
ALTER TABLE orders ALTER COLUMN status SET NOT NULL;   -- uses the check, no scan
ALTER TABLE orders DROP CONSTRAINT orders_status_not_null;`,
          tip: 'PG 18 can add a NOT NULL constraint directly as <code>NOT VALID</code> and validate it later, which removes the need for the CHECK workaround.',
        },
        {
          h: 'Indexes and unique constraints CONCURRENTLY',
          p: '<p><code>CREATE INDEX CONCURRENTLY</code> builds the index without blocking writes. It takes longer (two table scans) and <b>cannot run inside a transaction block</b>. If it fails or is cancelled, it leaves an <b>INVALID</b> index behind that still slows writes — drop it and retry.</p><p>To add a <code>UNIQUE</code> constraint or primary key safely, build the unique index concurrently and then attach it as a constraint, which is instant.</p>',
          code: `CREATE INDEX CONCURRENTLY orders_placed_at_idx ON orders (placed_at);

-- Leftovers from failed concurrent builds
SELECT indexrelid::regclass AS index_name
FROM pg_index WHERE NOT indisvalid;

DROP INDEX CONCURRENTLY IF EXISTS orders_placed_at_idx;

-- Safe UNIQUE constraint
CREATE UNIQUE INDEX CONCURRENTLY orders_number_key_idx ON orders (order_number);
ALTER TABLE orders
  ADD CONSTRAINT orders_number_key UNIQUE USING INDEX orders_number_key_idx;

-- Rebuild a bloated index without blocking (PG 12+)
REINDEX INDEX CONCURRENTLY orders_placed_at_idx;`,
        },
        {
          h: 'Expand / contract: renames, type changes, backfills',
          p: '<p>During a rolling deploy, old and new versions of your app run at the same time. So never make a change that breaks the old version. Use <b>expand / contract</b>:</p><ol><li><b>Expand</b>: add the new column (nullable, no volatile default).</li><li>Deploy code that <b>writes both</b> old and new columns.</li><li><b>Backfill</b> old rows in small batches (thousands of rows per transaction), pausing between batches so replicas and autovacuum keep up.</li><li>Deploy code that <b>reads the new</b> column.</li><li><b>Contract</b>: stop writing the old column, then drop it in a later release.</li></ol><p>The same recipe changes an <code>int</code> key to <code>bigint</code> or renames a column without downtime.</p>',
          code: `ALTER TABLE orders ADD COLUMN total_cents bigint;

-- Run repeatedly (from a script) until it updates 0 rows
UPDATE orders
SET total_cents = round(total * 100)::bigint
WHERE id IN (
  SELECT id FROM orders
  WHERE total_cents IS NULL
  ORDER BY id
  LIMIT 5000
);`,
        },
        {
          h: 'Tools: runners and linters',
          p: '<p><b>Migration runners</b> apply versioned changes in order and record what ran: <b>Flyway</b> and <b>Liquibase</b> (JVM world, also standalone), <b>sqitch</b> (plain SQL with explicit dependencies), <b>golang-migrate</b>, <b>Atlas</b>, and ORM tools: Rails migrations, Django migrations, Alembic (SQLAlchemy), Prisma Migrate, Entity Framework migrations.</p><p>Postgres DDL is <b>transactional</b>: most runners wrap each migration in a transaction, so a failed migration rolls back cleanly. The exception is anything <code>CONCURRENTLY</code>, which must run outside a transaction — every serious tool has a per-migration switch for this.</p><p><b>Linters</b> catch dangerous statements in code review: <b>squawk</b> (lints SQL migration files) and <b>strong_migrations</b> (Rails). Tools like <b>pgroll</b> automate expand/contract.</p>',
          tip: 'Test migrations against a production-sized copy of the data. A change that takes 50 ms on a dev database can take 40 minutes on a 500 GB table.',
        },
      ],
      gotchas: [
        'Running a migration while a long transaction (or an idle-in-transaction session) is open on the table: the ALTER waits, and all traffic queues behind it.',
        '<code>CREATE INDEX CONCURRENTLY cannot run inside a transaction block</code> — your migration tool must run that step without its usual transaction.',
        'Adding a column with a volatile default like <code>gen_random_uuid()</code> or <code>clock_timestamp()</code> rewrites the entire table.',
        'Renaming or dropping a column in the same deploy that stops using it. Old app instances still running will crash; do it in a later release.',
        'Forgetting to drop the INVALID index left by a failed concurrent build. It is not used for reads but is still maintained on every write.',
      ],
      tryit: [
        { task: 'In two psql sessions, reproduce the lock queue: session 1 runs <code>BEGIN; SELECT * FROM orders LIMIT 1;</code>, session 2 runs an <code>ALTER TABLE</code> with <code>lock_timeout = \'2s\'</code>.', hint: 'Without lock_timeout, session 2 would wait forever. Remember to COMMIT session 1.', sol: `-- session 2
SET lock_timeout = '2s';
ALTER TABLE orders ADD COLUMN gift_message text;
-- ERROR:  canceling statement due to lock timeout` },
        { task: 'Add a foreign key from <code>orders.customer_id</code> to <code>customers.id</code> using the two-step safe method.', sol: `ALTER TABLE orders ADD CONSTRAINT orders_customer_fk
  FOREIGN KEY (customer_id) REFERENCES customers (id) NOT VALID;
ALTER TABLE orders VALIDATE CONSTRAINT orders_customer_fk;` },
        { task: 'Find any invalid indexes in the current database.', sol: `SELECT indexrelid::regclass AS index_name, indrelid::regclass AS table_name
FROM pg_index WHERE NOT indisvalid;` },
      ],
      quiz: [
        { q: 'Why can a 1 ms <code>ALTER TABLE ... ADD COLUMN</code> take a site down?', opts: ['It restarts the server', 'It rewrites the table', 'It waits for an ACCESS EXCLUSIVE lock and new queries queue behind it', 'It disables indexes'], a: 2, why: 'Lock requests queue in order. A waiting ACCESS EXCLUSIVE request blocks everything that arrives after it.' },
        { q: 'Which ADD COLUMN forces a full table rewrite?', opts: ['ADD COLUMN token uuid DEFAULT gen_random_uuid()', 'ADD COLUMN note text', 'ADD COLUMN active boolean DEFAULT true', 'ADD COLUMN created_at timestamptz DEFAULT now()'], a: 0, why: 'gen_random_uuid() is volatile — each row needs its own value, so every row is rewritten. Constants and now() are evaluated once.' },
        { q: 'What does <code>NOT VALID</code> on a new foreign key do?', opts: ['Makes it deferrable', 'Validates it in the background automatically', 'Disables the constraint', 'Enforces it for new writes but skips checking existing rows until VALIDATE'], a: 3, why: 'New rows are checked immediately; old rows are checked later by VALIDATE CONSTRAINT under a weaker lock.' },
        { q: 'What happens if <code>CREATE INDEX CONCURRENTLY</code> is cancelled halfway?', opts: ['Nothing is left behind', 'An INVALID index remains and must be dropped', 'The table is locked', 'The index becomes valid anyway'], a: 1, why: 'The catalog entry stays, marked invalid. Drop it (concurrently) and rebuild.' },
      ],
      keywords: ['ACCESS EXCLUSIVE', 'lock_timeout', 'NOT VALID', 'VALIDATE CONSTRAINT', 'CONCURRENTLY', 'expand/contract', 'backfill', 'table rewrite'],
      docs: [
        ['ALTER TABLE', 'https://www.postgresql.org/docs/current/sql-altertable.html'],
        ['Explicit Locking', 'https://www.postgresql.org/docs/current/explicit-locking.html'],
        ['CREATE INDEX (Building Indexes Concurrently)', 'https://www.postgresql.org/docs/current/sql-createindex.html#SQL-CREATEINDEX-CONCURRENTLY'],
      ],
      related: ['locks', 'create-table', 'index-tricks', 'constraints'],
    },

    // ------------------------------------------------------------------
    {
      id: 'app-integration',
      stage: 'eco',
      level: 2,
      e: '🔌',
      title: 'Talking to Postgres from your app — drivers, safety, timeouts',
      one: 'How application code connects to Postgres: drivers, connection strings, parameter binding, prepared statements, pools, transactions, timeouts and the ORM traps to avoid.',
      why: 'Most production problems blamed on “the database” start in application code: SQL injection, too many connections, transactions left open across an HTTP call, or an ORM firing 500 queries per page. Getting these basics right makes Postgres look fast and reliable.',
      analogy: { e: '📞', t: 'Your app phoning the database: the driver is the phone, the pool is a shared set of phone lines, and parameter binding is spelling a name letter by letter so nobody mishears it as a command.' },
      sections: [
        {
          h: 'Drivers by language',
          p: '<p>Every language has a mature driver. Most speak the Postgres wire protocol directly; some wrap <b>libpq</b>, the official C client library.</p><ul><li><b>Python</b>: <b>psycopg</b> (version 3; psycopg2 is the older one), <b>asyncpg</b> for asyncio.</li><li><b>Node.js</b>: <b>node-postgres</b> (<code>pg</code>), <b>postgres.js</b>.</li><li><b>Go</b>: <b>pgx</b> (the standard choice; can be used through <code>database/sql</code>).</li><li><b>Java/Kotlin</b>: the <b>PostgreSQL JDBC driver</b> (pgjdbc), usually with the HikariCP pool.</li><li><b>.NET</b>: <b>Npgsql</b>.</li><li><b>Ruby</b>: <b>pg</b> gem. <b>Rust</b>: <b>tokio-postgres</b>, <b>sqlx</b>. <b>PHP</b>: PDO_PGSQL. <b>Elixir</b>: Postgrex.</li></ul>',
        },
        {
          h: 'Connection strings, env vars and TLS',
          p: '<p>Connection details travel as a <b>URI</b> or as libpq environment variables. Key parameters:</p><ul><li><code>sslmode</code> — use <code>verify-full</code> in production (encrypts <b>and</b> checks the server certificate and host name). <code>require</code> encrypts but does not verify who you are talking to.</li><li><code>application_name</code> — shows up in <code>pg_stat_activity</code> and logs, so you can see which service is running a query.</li><li><code>connect_timeout</code> — seconds to wait for a connection.</li></ul><p>Keep passwords out of code: use environment variables, a secrets manager, or a <code>~/.pgpass</code> file (format <code>host:port:database:user:password</code>, must be <code>chmod 600</code>).</p>',
          code: `# URI form (special characters in the password must be percent-encoded)
postgresql://app_user:s3cret@db.internal:5432/shop?sslmode=verify-full&application_name=checkout-api

# Same thing with libpq environment variables
export PGHOST=db.internal PGPORT=5432 PGDATABASE=shop PGUSER=app_user
export PGSSLMODE=verify-full PGAPPNAME=checkout-api
psql   # picks them all up`,
          lang: 'sh',
        },
        {
          h: 'Parameter binding — the only cure for SQL injection',
          p: '<p><b>Never build SQL by gluing strings together</b> with user input. Send the SQL text with placeholders, and the values separately. The server never parses the values as SQL, so <code>\'; DROP TABLE users; --</code> is just a weird email address.</p><p>Placeholders differ by driver: <code>$1, $2</code> in node-postgres, pgx and the raw protocol; <code>%s</code> in psycopg; <code>?</code> in JDBC.</p><p>Placeholders work for <b>values only</b> — not table names, column names or <code>ASC</code>/<code>DESC</code>. For those, pick from an allow-list in code (or use <code>format(\'%I\', ...)</code> inside server-side functions).</p>',
          code: `// node-postgres
const { rows } = await pool.query(
  'SELECT id, email FROM users WHERE email = $1 AND is_active = $2',
  [email, true]
);

# psycopg 3
cur.execute(
    "SELECT id, email FROM users WHERE email = %s AND is_active = %s",
    (email, True),
)

// WRONG: string concatenation = SQL injection
pool.query("SELECT * FROM users WHERE email = '" + email + "'");`,
          lang: 'text',
        },
        {
          h: 'Prepared statements and plan caching',
          p: '<p>A <b>prepared statement</b> is parsed and analysed once, then executed many times with different parameters. Many drivers prepare automatically (pgx caches statements by default; JDBC prepares after a few executions). In SQL it looks like this:</p><p>After five executions Postgres may switch from a <b>custom plan</b> (planned for each parameter value) to a cached <b>generic plan</b> if the generic one isn’t estimated to be worse. This is usually great, but for skewed data (one tenant with 90% of the rows) a generic plan can be bad. <code>plan_cache_mode</code> lets you force one or the other.</p><p><b>PgBouncer in transaction mode</b>: prepared statements live in a server connection, but your next transaction may get a different one. PgBouncer 1.21+ can track protocol-level prepared statements (<code>max_prepared_statements</code>); with older versions, disable statement caching in the driver.</p>',
          code: `PREPARE find_user (text) AS
  SELECT id, email FROM users WHERE email = $1;

EXECUTE find_user('ana@example.com');

DEALLOCATE find_user;

-- See prepared statements in this session
SELECT name, statement, generic_plans, custom_plans FROM pg_prepared_statements;`,
        },
        {
          h: 'Pools and transactions in app code',
          p: '<p>Each Postgres connection is a separate server process using memory, so open a <b>pool</b> once at startup and borrow connections per request. Keep each app instance’s pool small (often 5–20). Total connections across all instances must stay well under <code>max_connections</code>; beyond a few hundred, put PgBouncer in front.</p><p>Transaction rules that prevent most incidents:</p><ul><li><b>Keep transactions short.</b> Never call an external API, send an email or wait for a user while a transaction is open. Open transactions hold locks and stop VACUUM from cleaning up.</li><li><b>Always release the connection</b> (use your language’s <code>finally</code>/<code>with</code>/<code>defer</code>), and always COMMIT or ROLLBACK.</li><li><b>Retry</b> on <code>40001</code> (serialization_failure) and <code>40P01</code> (deadlock_detected) — the whole transaction, from the start.</li><li>Treat <code>23505</code> (unique_violation) as a normal business outcome, or avoid it with <code>INSERT ... ON CONFLICT</code> instead of “check, then insert” (which races).</li></ul>',
          code: `BEGIN;
SET LOCAL statement_timeout = '2s';   -- only for this transaction
UPDATE accounts SET balance = balance - 50 WHERE id = 1;
UPDATE accounts SET balance = balance + 50 WHERE id = 2;
COMMIT;

-- Race-free "create if missing"
INSERT INTO users (email, full_name)
VALUES ('ana@example.com', 'Ana Silva')
ON CONFLICT (email) DO NOTHING
RETURNING id;`,
        },
        {
          h: 'Timeouts: set them before you need them',
          p: '<p>A query with no timeout can hold a connection forever. Set sensible defaults <b>per role</b>, so every connection of the app gets them:</p><ul><li><code>statement_timeout</code> — cancel any single statement running longer than this.</li><li><code>lock_timeout</code> — give up waiting for a lock.</li><li><code>idle_in_transaction_session_timeout</code> — kill sessions that opened a transaction and went quiet (the classic “forgot to commit” bug).</li><li><code>transaction_timeout</code> (PG 17+) — cap the total length of a transaction.</li><li><code>idle_session_timeout</code> (PG 14+) — close idle connections (careful with pools).</li></ul><p>Also set a client-side timeout in the driver, so the app stops waiting even if the network dies.</p>',
          code: `ALTER ROLE app_user SET statement_timeout = '5s';
ALTER ROLE app_user SET lock_timeout = '2s';
ALTER ROLE app_user SET idle_in_transaction_session_timeout = '30s';

-- A batch job role can have longer limits
ALTER ROLE reporting_user SET statement_timeout = '10min';`,
        },
        {
          h: 'ORMs, query builders and the N+1 problem',
          p: '<p>ORMs (Hibernate, ActiveRecord, Django ORM, SQLAlchemy, Prisma, Drizzle, Sequelize, TypeORM, Ecto, GORM, Entity Framework) save lots of boilerplate. Query builders and SQL-first tools (jOOQ, Kysely, sqlc, SQLx) keep you closer to SQL. All are fine — as long as you <b>look at the SQL they generate</b> (turn on query logging in development).</p><p>The most common ORM performance bug is <b>N+1</b>: load 100 customers (1 query), then lazily load each one’s orders (100 more queries). Each round trip costs network latency. Fix it with eager loading (<code>includes</code>, <code>select_related</code>/<code>prefetch_related</code>, <code>joinedload</code>), a JOIN, or one query with <code>= ANY($1)</code> and an array parameter.</p>',
          code: `-- N+1: one query per customer
SELECT * FROM orders WHERE customer_id = 1;
SELECT * FROM orders WHERE customer_id = 2;
-- ... 98 more

-- One round trip: pass an array as a single parameter
SELECT * FROM orders WHERE customer_id = ANY($1);   -- $1 = '{1,2,3,...}'

-- Or join once
SELECT c.id, c.full_name, o.id AS order_id, o.placed_at
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE c.id = ANY($1);`,
          tip: 'Use <code>= ANY($1)</code> with an array rather than building <code>IN ($1, $2, ... $500)</code>: one statement shape, one cached plan, no placeholder limits.',
        },
      ],
      gotchas: [
        'Concatenating user input into SQL “just for this admin page”. Parameter binding is never optional.',
        'Opening a transaction, then calling a slow external API before COMMIT. Locks are held and VACUUM is blocked the whole time.',
        'Each of 50 app instances opening a pool of 20 → 1,000 connections, far past a sensible <code>max_connections</code>.',
        'Using driver-side prepared statement caching behind an old PgBouncer in transaction mode: “prepared statement does not exist” errors.',
        '<code>sslmode=require</code> thinking it protects against man-in-the-middle. Only <code>verify-ca</code>/<code>verify-full</code> check the server’s identity.',
      ],
      tryit: [
        { task: 'Prepare a statement that finds orders for a customer, execute it twice, and look at it in <code>pg_prepared_statements</code>.', sol: `PREPARE orders_for (bigint) AS
  SELECT id, placed_at FROM orders WHERE customer_id = $1;
EXECUTE orders_for(1);
EXECUTE orders_for(2);
SELECT name, generic_plans, custom_plans FROM pg_prepared_statements;` },
        { task: 'Set a 5-second statement timeout for your role, reconnect, and prove it works with <code>pg_sleep</code>.', sol: `ALTER ROLE CURRENT_USER SET statement_timeout = '5s';
-- reconnect, then:
SELECT pg_sleep(10);
-- ERROR:  canceling statement due to statement timeout
ALTER ROLE CURRENT_USER RESET statement_timeout;` },
        { task: 'Connect with an <code>application_name</code> and find your own session in <code>pg_stat_activity</code>.', hint: 'psql "dbname=shop application_name=my-test"', sol: `SELECT pid, application_name, state, query
FROM pg_stat_activity
WHERE application_name = 'my-test';` },
      ],
      quiz: [
        { q: 'What actually prevents SQL injection?', opts: ['Sending values as bound parameters separate from the SQL text', 'Using an ORM', 'Using HTTPS', 'Escaping quotes by hand'], a: 0, why: 'Bound parameters are never parsed as SQL. ORMs help only because they bind parameters — raw SQL methods in ORMs can still be injected.' },
        { q: 'Which SQLSTATE should trigger an automatic retry of the whole transaction?', opts: ['22P02 invalid_text_representation', '23505 unique_violation', '40001 serialization_failure', '42P01 undefined_table'], a: 2, why: '40001 (and 40P01 deadlock) mean “try again”; the others are bugs or business errors.' },
        { q: 'What is the N+1 problem?', opts: ['A query with N+1 joins', 'One query for a list, then one more query per item', 'An off-by-one LIMIT bug', 'N+1 connections per pool'], a: 1, why: 'Lazy loading fires a query per row, multiplying round trips. Eager loading or ANY($1) fixes it.' },
        { q: 'Which setting kills sessions that started a transaction and then went silent?', opts: ['tcp_keepalives_idle', 'statement_timeout', 'lock_timeout', 'idle_in_transaction_session_timeout'], a: 3, why: 'It targets the “BEGIN, then forgot” state that holds locks and blocks vacuum.' },
      ],
      keywords: ['libpq', 'connection string', 'sslmode', 'parameter binding', 'SQL injection', 'prepared statement', 'generic plan', 'N+1', 'statement_timeout', 'ORM'],
      docs: [
        ['libpq Connection Strings', 'https://www.postgresql.org/docs/current/libpq-connect.html#LIBPQ-CONNSTRING'],
        ['PREPARE', 'https://www.postgresql.org/docs/current/sql-prepare.html'],
        ['Client Connection Defaults', 'https://www.postgresql.org/docs/current/runtime-config-client.html'],
      ],
      related: ['connection-pooling', 'transactions-isolation', 'query-tuning', 'auth-hba'],
    },

    // ------------------------------------------------------------------
    {
      id: 'queue-skip-locked',
      stage: 'eco',
      level: 2,
      e: '📬',
      title: 'Postgres as a job queue — FOR UPDATE SKIP LOCKED',
      one: 'Use a plain table plus SELECT ... FOR UPDATE SKIP LOCKED so many workers can grab different jobs at once without ever taking the same one.',
      why: 'Background jobs (send email, resize image, call a webhook) need a queue. If you already run Postgres, a table-based queue gives you <b>transactional enqueue</b> — the job exists if and only if the order was saved — with no extra system to operate. It comfortably handles the workload of most apps.',
      analogy: { e: '🍽️', t: 'A restaurant ticket rail: each cook grabs the next ticket nobody is holding. They don’t wait for the cook in front of them, and no two cooks ever cook the same ticket.' },
      sections: [
        {
          h: 'Why a queue in Postgres at all?',
          p: '<ul><li><b>Atomic with your data</b>: <code>INSERT INTO orders ...; INSERT INTO jobs ...; COMMIT;</code> — either both happen or neither. With an external broker you need extra machinery (an outbox table) to get the same guarantee.</li><li><b>One less system</b> to deploy, monitor, back up and secure.</li><li><b>SQL visibility</b>: “how many jobs failed in the last hour?” is one query.</li><li><b>Scheduling, priorities, retries</b> are just columns.</li></ul><p>The trade-off: every job is several row versions (insert, update to running, update/delete when done), so a busy queue table produces a lot of dead tuples for VACUUM to clean.</p>',
        },
        {
          h: 'The jobs table',
          p: '<p>A minimal but production-shaped design. The <b>partial index</b> covers only queued jobs, so it stays tiny even when millions of finished jobs sit in the table.</p>',
          code: `CREATE TABLE jobs (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  queue        text        NOT NULL DEFAULT 'default',
  payload      jsonb       NOT NULL,
  status       text        NOT NULL DEFAULT 'queued'
               CHECK (status IN ('queued', 'running', 'done', 'failed')),
  run_at       timestamptz NOT NULL DEFAULT now(),
  attempts     int         NOT NULL DEFAULT 0,
  max_attempts int         NOT NULL DEFAULT 5,
  locked_until timestamptz,
  last_error   text,
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX jobs_ready_idx ON jobs (queue, run_at) WHERE status = 'queued';

INSERT INTO jobs (payload) VALUES ('{"to": "ana@example.com"}');`,
        },
        {
          h: 'Why the naive versions fail',
          p: '<ol><li><b>SELECT then UPDATE</b>: two workers both <code>SELECT ... LIMIT 1</code>, both see job 1, both run it. A race.</li><li><b>SELECT ... FOR UPDATE</b>: now only one worker gets job 1 — but the others <b>wait</b> on that row lock, in a line, until the first commits. Your 20 workers process jobs one at a time.</li><li><b>SELECT ... FOR UPDATE SKIP LOCKED</b>: rows already locked by another transaction are simply <b>skipped</b>. Each worker instantly gets the next free job. No waiting, no duplicates.</li></ol><p><code>SKIP LOCKED</code> deliberately returns an inconsistent view of the table (it ignores some rows). That is exactly right for queues, and wrong for almost everything else.</p>',
        },
        {
          h: 'Claiming jobs with a lease',
          p: '<p>The robust pattern: in one short transaction, lock a batch of ready jobs, mark them <code>running</code> with a <b>lease</b> (<code>locked_until</code>), and commit. Then do the work <b>outside</b> any transaction, and finally mark the job done or failed.</p>',
          code: `WITH next AS (
  SELECT id
  FROM jobs
  WHERE queue = 'default'
    AND status = 'queued'
    AND run_at <= now()
  ORDER BY run_at, id
  LIMIT 10
  FOR UPDATE SKIP LOCKED
)
UPDATE jobs j
SET status       = 'running',
    attempts     = j.attempts + 1,
    locked_until = now() + interval '5 minutes'
FROM next
WHERE j.id = next.id
RETURNING j.id, j.payload, j.attempts;`,
          out: ` id |          payload          | attempts
----+---------------------------+----------
  1 | {"to": "ana@example.com"} |        1
(1 row)

UPDATE 1`,
          tip: 'Finished? <code>UPDATE jobs SET status = \'done\', locked_until = NULL WHERE id = $1;</code> — or simply <code>DELETE</code> the row if you don’t need history. Deleting keeps the table small.',
        },
        {
          h: 'Retries, backoff and visibility timeouts',
          p: '<p>On failure, put the job back with an <b>exponential backoff</b>, or mark it <code>failed</code> after <code>max_attempts</code>.</p><p>If a worker crashes mid-job, the job stays <code>running</code> forever — unless something reclaims it. That is the job of the lease: a periodic <b>reaper</b> puts expired leases back in the queue. This is the same idea as a “visibility timeout” in Amazon SQS.</p><p>Because a job can run, crash after doing the work, and run again, queues like this are <b>at-least-once</b>. Make job handlers <b>idempotent</b> (safe to run twice), for example by recording an idempotency key.</p>',
          code: `-- Worker reports a failure for job $1 with error text $2
UPDATE jobs
SET status       = CASE WHEN attempts >= max_attempts THEN 'failed' ELSE 'queued' END,
    run_at       = now() + interval '10 seconds' * power(2, attempts),
    locked_until = NULL,
    last_error   = $2
WHERE id = $1;

-- Reaper: run every minute (cron, pg_cron, or a worker loop)
UPDATE jobs
SET status = 'queued', locked_until = NULL
WHERE status = 'running' AND locked_until < now();`,
          tip: 'Alternative design: keep the transaction open while the job runs, so the row lock itself is the lease and a crash releases it automatically. Simpler, but each running job pins a connection and holds back VACUUM — fine for short jobs only.',
        },
        {
          h: 'Waking workers with LISTEN/NOTIFY',
          p: '<p>Polling every second wastes queries; polling every minute adds latency. Combine both: workers <code>LISTEN</code> on a channel, the producer sends <code>NOTIFY</code> in the same transaction as the insert (delivered only on commit), and workers also poll every few seconds as a fallback. Notifications are not stored — a worker that was disconnected misses them — so never rely on NOTIFY alone.</p>',
          code: `-- Worker connection
LISTEN jobs_default;

-- Producer, in the same transaction as the INSERT
BEGIN;
INSERT INTO jobs (payload) VALUES ('{"to": "li@example.com"}');
SELECT pg_notify('jobs_default', '');
COMMIT;`,
        },
        {
          h: 'Ready-made tools and the limits',
          p: '<p>Before writing your own, look at libraries that already handle leases, retries, scheduling and dashboards:</p><ul><li><b>pgmq</b> — an extension with an SQS-like API (<code>pgmq.send</code>, <code>pgmq.read</code> with visibility timeouts).</li><li><b>River</b> (Go), <b>Graphile Worker</b> and <b>pg-boss</b> (Node.js), <b>Oban</b> (Elixir), <b>Solid Queue</b> and <b>GoodJob</b> (Rails), <b>Procrastinate</b> (Python).</li></ul><p><b>Limits</b>:</p><ul><li><b>Churn and bloat</b>: tune autovacuum aggressively on the jobs table (e.g. <code>autovacuum_vacuum_scale_factor = 0.01</code>), and delete or partition away finished jobs.</li><li><b>Long transactions anywhere</b> in the database stop VACUUM from removing dead job rows; the queue index fills with dead entries and dequeues slow down.</li><li><b>Not a stream</b>: no replay, no fan-out to many consumer groups, no partitioned logs. For event streaming at very high volume, use Kafka or similar.</li><li><b>Strict FIFO</b> is not guaranteed with parallel workers — jobs are claimed roughly in order.</li></ul>',
          code: `ALTER TABLE jobs SET (
  autovacuum_vacuum_scale_factor = 0.01,
  autovacuum_vacuum_threshold    = 1000
);

-- Queue health at a glance
SELECT queue, status, count(*), min(run_at) AS oldest
FROM jobs
GROUP BY queue, status
ORDER BY queue, status;`,
        },
      ],
      widget: 'skiplocked',
      gotchas: [
        'Using <code>FOR UPDATE</code> without <code>SKIP LOCKED</code>: workers queue behind each other and throughput collapses to one job at a time.',
        'Doing slow work (HTTP calls, video encoding) inside the claiming transaction. Use a lease and commit quickly.',
        'Forgetting the reaper: a crashed worker leaves jobs stuck in <code>running</code> forever.',
        'Non-idempotent handlers. A queue like this delivers at least once, so a job can occasionally run twice.',
        'Never deleting finished jobs: the table grows forever and every scan, vacuum and backup pays for it.',
      ],
      tryit: [
        { task: 'Create the <code>jobs</code> table, insert 5 jobs, then in two psql sessions run the claim query inside <code>BEGIN</code> (with <code>LIMIT 2</code>) without committing. Check that each session got different jobs.', hint: 'Run BEGIN in both sessions, then the WITH ... UPDATE query in each.', sol: `INSERT INTO jobs (payload)
SELECT jsonb_build_object('n', g) FROM generate_series(1, 5) AS g;
-- session 1 and session 2:
BEGIN;
WITH next AS (
  SELECT id FROM jobs
  WHERE status = 'queued' AND run_at <= now()
  ORDER BY run_at, id LIMIT 2
  FOR UPDATE SKIP LOCKED
)
UPDATE jobs j SET status = 'running', attempts = j.attempts + 1,
       locked_until = now() + interval '5 minutes'
FROM next WHERE j.id = next.id
RETURNING j.id;` },
        { task: 'Repeat the experiment without <code>SKIP LOCKED</code> and watch the second session block.', sol: `-- Session 2 hangs until session 1 commits or rolls back.
SELECT id FROM jobs WHERE status = 'queued'
ORDER BY run_at, id LIMIT 2 FOR UPDATE;` },
        { task: 'Write the reaper query and test it by setting one job’s <code>locked_until</code> into the past.', sol: `UPDATE jobs SET status = 'running', locked_until = now() - interval '1 minute' WHERE id = 1;
UPDATE jobs SET status = 'queued', locked_until = NULL
WHERE status = 'running' AND locked_until < now();` },
      ],
      quiz: [
        { q: 'What does <code>SKIP LOCKED</code> do?', opts: ['Locks the whole table', 'Skips rows that fail a CHECK', 'Ignores rows currently locked by other transactions instead of waiting', 'Skips the lock entirely and reads dirty data'], a: 2, why: 'Locked rows are simply left out of the result, so each worker immediately gets unclaimed rows.' },
        { q: 'What is the main advantage of a Postgres queue over an external broker?', opts: ['Enqueueing a job commits atomically with your business data', 'Built-in fan-out to many consumers', 'No dead tuples', 'Higher raw throughput'], a: 0, why: 'The job row is part of the same transaction as the order, so you never get a job without an order, or vice versa.' },
        { q: 'A worker crashes after claiming a job with a lease. What brings the job back?', opts: ['VACUUM', 'LISTEN/NOTIFY', 'Postgres automatically', 'A reaper that requeues jobs whose locked_until has passed'], a: 3, why: 'With the lease pattern the claim was committed, so only your own reaper logic can return the job.' },
        { q: 'Why must job handlers be idempotent?', opts: ['Postgres requires it', 'Jobs can occasionally run more than once (at-least-once delivery)', 'For SKIP LOCKED to work', 'To make NOTIFY reliable'], a: 1, why: 'A worker can finish the work and crash before marking the job done; the job is then retried.' },
      ],
      keywords: ['SKIP LOCKED', 'FOR UPDATE', 'job queue', 'lease', 'visibility timeout', 'at-least-once', 'idempotent', 'pgmq', 'outbox'],
      docs: [
        ['SELECT: The Locking Clause', 'https://www.postgresql.org/docs/current/sql-select.html#SQL-FOR-UPDATE-SHARE'],
        ['Row-Level Locks', 'https://www.postgresql.org/docs/current/explicit-locking.html#LOCKING-ROWS'],
      ],
      related: ['locks', 'listen-notify', 'vacuum', 'upsert-returning'],
    },

    // ------------------------------------------------------------------
    {
      id: 'pgvector',
      stage: 'eco',
      level: 2,
      e: '🧭',
      title: 'pgvector — embeddings and similarity search',
      one: 'pgvector adds a vector column type, distance operators and approximate-nearest-neighbour indexes, so you can do semantic search and RAG right next to your relational data.',
      why: 'AI features (semantic search, recommendations, retrieval-augmented generation) need “find the rows most similar to this vector”. pgvector lets you do that in the database you already run, with joins, filters, transactions and backups for free — often removing the need for a separate vector database.',
      analogy: { e: '🗺️', t: 'Every document gets GPS coordinates in “meaning space”. Similar meanings sit close together, so search becomes “show me the nearest pins to this one”.' },
      sections: [
        {
          h: 'Embeddings in one paragraph, and installing',
          p: '<p>An <b>embedding</b> is a list of numbers (a vector, often 384–3,072 of them) produced by a machine-learning model, such that texts (or images) with similar meaning get vectors that are close together. You generate embeddings in your app with a model API or a local model, then store them in Postgres.</p><p>pgvector is an extension. Most managed providers ship it. Note the extension is named <code>vector</code>, not <code>pgvector</code>.</p>',
          code: `CREATE EXTENSION IF NOT EXISTS vector;

SELECT extversion FROM pg_extension WHERE extname = 'vector';`,
        },
        {
          h: 'The vector type and distance operators',
          p: '<p><code>vector(n)</code> stores n single-precision floats. Distances:</p><ul><li><code>&lt;-&gt;</code> — Euclidean (L2) distance.</li><li><code>&lt;=&gt;</code> — <b>cosine distance</b> (1 − cosine similarity). The usual choice for text embeddings.</li><li><code>&lt;#&gt;</code> — <b>negative</b> inner product (negated so that “smaller is closer” works with <code>ORDER BY</code>). If your vectors are normalized to length 1 (many models do this), it ranks the same as cosine and is slightly faster.</li><li><code>&lt;+&gt;</code> — L1 (taxicab) distance, in newer pgvector versions.</li></ul><p>Small 3-dimensional vectors keep the example readable; real models use hundreds of dimensions.</p>',
          code: `CREATE TABLE documents (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  content    text NOT NULL,
  embedding  vector(3) NOT NULL
);

INSERT INTO documents (content, embedding) VALUES
  ('How to brew coffee',     '[0.9, 0.1, 0.0]'),
  ('Espresso machine guide', '[0.8, 0.2, 0.1]'),
  ('Hiking in the Alps',     '[0.0, 0.2, 0.9]');

SELECT id, content,
       round((embedding <-> '[1, 0, 0]')::numeric, 4) AS distance
FROM documents
ORDER BY embedding <-> '[1, 0, 0]'
LIMIT 5;`,
          out: ` id |        content         | distance
----+------------------------+----------
  1 | How to brew coffee     |   0.1414
  2 | Espresso machine guide |   0.3000
  3 | Hiking in the Alps     |   1.3601
(3 rows)`,
        },
        {
          h: 'Indexes: HNSW vs IVFFlat',
          p: '<p>Without an index, a similarity query compares against every row — exact but slow beyond a few hundred thousand rows. pgvector’s indexes are <b>approximate</b>: much faster, but they may miss a few true neighbours. The fraction found is called <b>recall</b>.</p><ul><li><b>HNSW</b> (Hierarchical Navigable Small World graph) — the default choice. Best speed/recall trade-off, can be built on an empty table and stays good as data changes. Slower to build and uses more memory. Tuned with <code>m</code> and <code>ef_construction</code> at build time and <code>hnsw.ef_search</code> (default 40) at query time.</li><li><b>IVFFlat</b> — clusters vectors into <code>lists</code>, searches the nearest <code>ivfflat.probes</code> clusters. Faster to build and smaller, but build it <b>after</b> loading data (the clusters are learned from existing rows), and recall drifts as data changes. A common starting point is <code>lists = rows / 1000</code> up to a million rows.</li></ul><p>The operator class must match the operator you query with: <code>vector_cosine_ops</code> for <code>&lt;=&gt;</code>, <code>vector_l2_ops</code> for <code>&lt;-&gt;</code>, <code>vector_ip_ops</code> for <code>&lt;#&gt;</code>.</p>',
          code: `-- HNSW for cosine distance
CREATE INDEX documents_embedding_hnsw
  ON documents USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);

SET hnsw.ef_search = 100;      -- higher = better recall, slower

-- IVFFlat alternative
CREATE INDEX documents_embedding_ivf
  ON documents USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100);

SET ivfflat.probes = 10;       -- default 1; higher = better recall`,
          tip: 'The index is only used for <code>ORDER BY embedding &lt;op&gt; $1 LIMIT k</code>. A <code>WHERE embedding &lt;=&gt; $1 &lt; 0.3</code> condition alone will not use it.',
        },
        {
          h: 'RAG: retrieval-augmented generation',
          p: '<p>RAG = before asking an LLM a question, fetch the most relevant chunks of your own documents and include them in the prompt. With pgvector:</p><ol><li>Split documents into chunks (a few hundred tokens each).</li><li>Embed each chunk; store it with its source, tenant and permissions.</li><li>At question time, embed the question and fetch the top-k nearest chunks — with ordinary SQL filters for tenant, language, date or access rights.</li><li>Send those chunks plus the question to the LLM.</li></ol><p><b>Filtering gotcha</b>: an HNSW scan finds about <code>ef_search</code> candidates, <b>then</b> your <code>WHERE</code> filters them, so a selective filter can return fewer than k rows. Fixes: raise <code>hnsw.ef_search</code>; use <b>iterative index scans</b> (pgvector 0.8+, <code>SET hnsw.iterative_scan = relaxed_order</code>), which keep scanning until enough rows pass; or use partial indexes / partitions per tenant or category.</p>',
          code: `SET hnsw.iterative_scan = relaxed_order;   -- pgvector 0.8+

SELECT c.id, c.content, d.title
FROM chunks c
JOIN docs d ON d.id = c.doc_id
WHERE c.tenant_id = 42
  AND d.language = 'en'
ORDER BY c.embedding <=> $1      -- $1 = the question's embedding
LIMIT 8;`,
          tip: '<b>Hybrid search</b> — combining full-text search (<code>tsvector</code>) with vector similarity, then merging the two rankings (e.g. reciprocal rank fusion) — often beats either alone, especially for names, codes and exact terms.',
        },
        {
          h: 'Tuning and scale',
          p: '<ul><li><b>Build speed</b>: HNSW builds are much faster when the graph fits in <code>maintenance_work_mem</code>; raise it for the build session. Builds can run in parallel (<code>max_parallel_maintenance_workers</code>).</li><li><b>Load data first, index after</b> for big initial imports.</li><li><b>Storage</b>: a 1,536-dimension <code>vector</code> is about 6 KB per row. The <code>halfvec</code> type (16-bit floats) halves that with little recall loss; quantizing to <code>bit</code> vectors shrinks it much further.</li><li><b>Dimension limits</b>: <code>vector</code> columns can be indexed up to 2,000 dimensions (<code>halfvec</code> up to 4,000). For bigger embeddings, use <code>halfvec</code> or a model option that outputs fewer dimensions.</li><li><b>Measure recall</b>: compare indexed results against an exact scan (<code>SET enable_indexscan = off</code>) on a sample of queries.</li><li><b>Embeddings change</b> when you switch models — vectors from different models are not comparable. Store the model name next to the vector.</li></ul>',
          code: `SET maintenance_work_mem = '2GB';
SET max_parallel_maintenance_workers = 4;
CREATE INDEX CONCURRENTLY chunks_embedding_hnsw
  ON chunks USING hnsw (embedding vector_cosine_ops);`,
        },
      ],
      gotchas: [
        'Creating an index with <code>vector_l2_ops</code> and querying with <code>&lt;=&gt;</code> (cosine). The operator class must match, or the index is ignored.',
        'Forgetting <code>ORDER BY ... LIMIT</code>: the vector index only accelerates nearest-neighbour ordering.',
        'Selective <code>WHERE</code> filters on an HNSW query returning fewer rows than <code>LIMIT</code> — use iterative scans or a higher <code>ef_search</code>.',
        'Building IVFFlat on an empty table: the clusters are learned from existing rows, so recall will be poor.',
        'Mixing embeddings from different models (or model versions) in one column.',
      ],
      tryit: [
        { task: 'Create the <code>documents</code> table above, insert the three rows, and find the nearest document to <code>[0, 0.1, 1]</code> by cosine distance.', sol: `SELECT id, content, embedding <=> '[0, 0.1, 1]' AS cosine_distance
FROM documents
ORDER BY embedding <=> '[0, 0.1, 1]'
LIMIT 1;` },
        { task: 'Generate 50,000 random 3-dimensional vectors, add an HNSW index, and confirm with EXPLAIN that a top-5 query uses it.', hint: 'Build the vector text with <code>format(\'[%s,%s,%s]\', random(), random(), random())::vector</code>.', sol: `INSERT INTO documents (content, embedding)
SELECT 'doc ' || g, format('[%s,%s,%s]', random(), random(), random())::vector
FROM generate_series(1, 50000) AS g;
CREATE INDEX ON documents USING hnsw (embedding vector_l2_ops);
ANALYZE documents;
EXPLAIN SELECT id FROM documents ORDER BY embedding <-> '[0.5,0.5,0.5]' LIMIT 5;` },
        { task: 'Compare results with the index on and off for the same query to get a feel for recall.', sol: `SELECT id FROM documents ORDER BY embedding <-> '[0.5,0.5,0.5]' LIMIT 10;
SET enable_indexscan = off;
SELECT id FROM documents ORDER BY embedding <-> '[0.5,0.5,0.5]' LIMIT 10;
RESET enable_indexscan;` },
      ],
      quiz: [
        { q: 'Which operator is cosine distance in pgvector?', opts: ['&lt;=&gt;', '&lt;#&gt;', '@@', '&lt;-&gt;'], a: 0, why: '&lt;=&gt; is cosine distance, &lt;-&gt; is L2, &lt;#&gt; is negative inner product.' },
        { q: 'Why is <code>&lt;#&gt;</code> the <i>negative</i> inner product?', opts: ['To save storage', 'A bug kept for compatibility', 'So ORDER BY ascending returns the most similar first', 'Because vectors are negative'], a: 2, why: 'A larger inner product means more similar; negating it lets “smallest first” mean “most similar first”.' },
        { q: 'When should you choose HNSW over IVFFlat?', opts: ['Never', 'Usually — better speed/recall and it handles changing data', 'Only for tables under 1,000 rows', 'Only for L1 distance'], a: 1, why: 'HNSW is the common default; IVFFlat is smaller and builds faster but needs data first and degrades as data changes.' },
        { q: 'A filtered HNSW query with LIMIT 10 returns only 3 rows. Most likely cause?', opts: ['The index is corrupt', 'Cosine distance is wrong', 'The table has 3 rows', 'The filter removed most of the ef_search candidates found by the index'], a: 3, why: 'Filtering happens after the approximate search. Iterative scans or a larger ef_search fix it.' },
      ],
      keywords: ['embedding', 'vector', 'cosine distance', 'HNSW', 'IVFFlat', 'ef_search', 'recall', 'RAG', 'halfvec', 'hybrid search'],
      docs: [
        ['pgvector README', 'https://github.com/pgvector/pgvector'],
        ['CREATE EXTENSION', 'https://www.postgresql.org/docs/current/sql-createextension.html'],
      ],
      related: ['extensions', 'index-types', 'full-text-search', 'popular-extensions'],
    },

    // ------------------------------------------------------------------
    {
      id: 'postgis',
      stage: 'eco',
      level: 2,
      e: '🌐',
      title: 'PostGIS — maps, distances and “what’s near me?”',
      one: 'PostGIS turns Postgres into a full spatial database: geometry and geography types, hundreds of ST_ functions, and spatial indexes for fast radius and nearest-neighbour queries.',
      why: 'Store locators, delivery zones, ride matching, geofencing, real-estate search — anything with a location. PostGIS is the most capable open-source spatial database, and many GIS tools (QGIS, GeoServer, Mapbox and OpenStreetMap pipelines) speak to it natively.',
      analogy: { e: '📍', t: 'Geometry is a flat paper map: quick to draw on, but distances warp over long ranges. Geography is the globe: true distances in metres, a bit more work to calculate.' },
      sections: [
        {
          h: 'Installing and checking',
          p: '<p>PostGIS is an extension, available on virtually every managed Postgres. It is one of the oldest and most popular Postgres extensions.</p>',
          code: `CREATE EXTENSION IF NOT EXISTS postgis;

SELECT postgis_full_version();`,
        },
        {
          h: 'geometry vs geography, and SRIDs',
          p: '<ul><li><b><code>geometry</code></b> — shapes on a flat plane. Fast, huge function library. Distances are in the units of the coordinate system: for longitude/latitude that means <b>degrees</b>, which is useless as a distance.</li><li><b><code>geography</code></b> — points on the Earth’s spheroid. Distances and areas come back in <b>metres</b> / square metres. Fewer functions, a little slower, and simply correct for “within 5 km” questions anywhere on Earth.</li></ul><p>An <b>SRID</b> (spatial reference ID) says what the coordinates mean. <b>4326</b> is WGS 84 — plain GPS longitude/latitude, what phones and most web APIs give you. For heavy analysis in one region, people project to a local metric system (e.g. a UTM zone) and use <code>geometry</code>.</p><p><b>Rule of thumb</b>: app points from GPS → <code>geography(Point, 4326)</code>. Complex polygons and analysis → <code>geometry</code> with a suitable SRID.</p>',
          tip: '<b>Longitude comes first.</b> <code>ST_MakePoint(lon, lat)</code> and <code>POINT(lon lat)</code> are x, y order. Swapping them is the number-one PostGIS bug (your Dubai store ends up in the Indian Ocean or worse).',
        },
        {
          h: 'A store-locator table with a spatial index',
          p: '<p>Spatial indexes in PostGIS use <b>GiST</b>, which indexes the bounding box of each shape. Without it, every spatial query scans the whole table.</p>',
          code: `CREATE TABLE stores (
  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name      text NOT NULL,
  location  geography(Point, 4326) NOT NULL
);

INSERT INTO stores (name, location) VALUES
  ('Midtown',      ST_SetSRID(ST_MakePoint(-73.9857, 40.7484), 4326)::geography),
  ('Union Square', ST_SetSRID(ST_MakePoint(-73.9903, 40.7359), 4326)::geography),
  ('Brooklyn',     'SRID=4326;POINT(-73.9442 40.6782)');

CREATE INDEX stores_location_gix ON stores USING gist (location);`,
        },
        {
          h: 'Radius search: ST_DWithin, not ST_Distance',
          p: '<p>To find things within a distance, use <b><code>ST_DWithin(a, b, metres)</code></b> in the <code>WHERE</code> clause — it can use the GiST index. <code>ST_Distance(a, b) &lt; 2000</code> computes the distance for every row and cannot use the index. Use <code>ST_Distance</code> only to <b>display</b> or sort the distance of rows already filtered.</p>',
          code: `SELECT name,
       round(ST_Distance(location,
             ST_SetSRID(ST_MakePoint(-73.99, 40.75), 4326)::geography)) AS metres
FROM stores
WHERE ST_DWithin(location,
                 ST_SetSRID(ST_MakePoint(-73.99, 40.75), 4326)::geography,
                 2000)            -- 2 km
ORDER BY metres;`,
        },
        {
          h: 'Nearest neighbour: ORDER BY <-> LIMIT',
          p: '<p>“The 5 closest stores, however far away” is a <b>KNN</b> (k-nearest-neighbour) query. The <code>&lt;-&gt;</code> distance operator in <code>ORDER BY</code> with a <code>LIMIT</code> walks the GiST index outward from the point, so it stays fast on millions of rows.</p>',
          code: `SELECT name,
       round(location <-> ST_SetSRID(ST_MakePoint(-73.99, 40.75), 4326)::geography) AS metres
FROM stores
ORDER BY location <-> ST_SetSRID(ST_MakePoint(-73.99, 40.75), 4326)::geography
LIMIT 5;`,
        },
        {
          h: 'Polygons and the functions you’ll actually use',
          p: '<ul><li><code>ST_Contains(area, point)</code> / <code>ST_Within(point, area)</code> — is this point inside this zone? (geofencing, delivery areas)</li><li><code>ST_Intersects(a, b)</code> — do two shapes touch or overlap? (also works on geography)</li><li><code>ST_Area</code>, <code>ST_Length</code>, <code>ST_Buffer</code> (grow a shape by a distance), <code>ST_Transform</code> (change SRID).</li><li><code>ST_AsGeoJSON</code> / <code>ST_GeomFromGeoJSON</code> — talk to web maps; <code>ST_AsMVT</code> builds vector map tiles.</li></ul><p>Load existing data with <b>ogr2ogr</b> (GDAL) or <b>shp2pgsql</b> (shapefiles); <b>osm2pgsql</b> imports OpenStreetMap.</p>',
          code: `CREATE TABLE delivery_zones (
  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name      text NOT NULL,
  boundary  geometry(Polygon, 4326) NOT NULL
);
CREATE INDEX delivery_zones_boundary_gix ON delivery_zones USING gist (boundary);

-- Which zone is this customer in?
SELECT name
FROM delivery_zones
WHERE ST_Contains(boundary, ST_SetSRID(ST_MakePoint(-73.99, 40.75), 4326));

-- Zone as GeoJSON for the front end
SELECT name, ST_AsGeoJSON(boundary) FROM delivery_zones;`,
        },
      ],
      gotchas: [
        'Swapping latitude and longitude. PostGIS uses x/y order: <b>longitude first</b>.',
        'Measuring distance on <code>geometry</code> in SRID 4326 and getting “0.013” — that’s degrees, not kilometres. Use <code>geography</code> or project to a metric SRID.',
        'Filtering with <code>ST_Distance(...) &lt; n</code> instead of <code>ST_DWithin</code>: no index, full scan.',
        'Forgetting the GiST index — spatial queries then compare every row.',
        'Mixing SRIDs in one operation: PostGIS raises an error for geometries with different SRIDs.',
      ],
      tryit: [
        { task: 'Create the <code>stores</code> table, insert the three stores, and list stores within 3 km of Times Square (lon -73.9855, lat 40.7580) with distances.', sol: `SELECT name,
       round(ST_Distance(location, ST_SetSRID(ST_MakePoint(-73.9855, 40.7580), 4326)::geography)) AS metres
FROM stores
WHERE ST_DWithin(location, ST_SetSRID(ST_MakePoint(-73.9855, 40.7580), 4326)::geography, 3000)
ORDER BY metres;` },
        { task: 'Find the single nearest store to a point in Brooklyn (lon -73.95, lat 40.68).', sol: `SELECT name FROM stores
ORDER BY location <-> ST_SetSRID(ST_MakePoint(-73.95, 40.68), 4326)::geography
LIMIT 1;` },
        { task: 'Compare the “distance” between two points as geometry (degrees) and as geography (metres).', sol: `SELECT ST_Distance(ST_SetSRID(ST_MakePoint(-73.99, 40.75), 4326),
                   ST_SetSRID(ST_MakePoint(-73.94, 40.68), 4326)) AS degrees,
       ST_Distance(ST_SetSRID(ST_MakePoint(-73.99, 40.75), 4326)::geography,
                   ST_SetSRID(ST_MakePoint(-73.94, 40.68), 4326)::geography) AS metres;` },
      ],
      quiz: [
        { q: 'You store GPS points and need “within 5 km” queries worldwide. Which type?', opts: ['two numeric columns', 'geometry with SRID 0', 'geography(Point, 4326)', 'point (built-in)'], a: 2, why: 'geography computes on the spheroid and returns metres.' },
        { q: 'Which query can use a GiST index for a radius search?', opts: ['WHERE ST_DWithin(a, b, 5000)', 'WHERE ST_AsText(a) LIKE ...', 'ORDER BY ST_Area(a)', 'WHERE ST_Distance(a, b) &lt; 5000'], a: 0, why: 'ST_DWithin is index-aware; ST_Distance in WHERE must compute every row.' },
        { q: 'What does SRID 4326 mean?', opts: ['A local UTM zone', 'No coordinate system', 'Web Mercator metres', 'WGS 84 longitude/latitude'], a: 3, why: '4326 is the GPS standard, lon/lat in degrees.' },
        { q: 'Which pattern returns the 5 nearest stores using the index?', opts: ['WHERE ST_DWithin(..., 1e9) LIMIT 5', 'ORDER BY location &lt;-&gt; point LIMIT 5', 'ORDER BY ST_X(location) LIMIT 5', 'GROUP BY location LIMIT 5'], a: 1, why: 'The &lt;-&gt; operator in ORDER BY with LIMIT triggers an index-assisted KNN scan.' },
      ],
      keywords: ['PostGIS', 'geometry', 'geography', 'SRID 4326', 'ST_DWithin', 'ST_Distance', 'GiST', 'KNN', 'GeoJSON'],
      docs: [
        ['PostGIS Documentation', 'https://postgis.net/documentation/'],
        ['GiST Indexes', 'https://www.postgresql.org/docs/current/gist.html'],
      ],
      related: ['index-types', 'extensions', 'popular-extensions', 'ranges'],
    },

    // ------------------------------------------------------------------
    {
      id: 'timescale-citus',
      stage: 'eco',
      level: 3,
      e: '📈',
      title: 'TimescaleDB and Citus — time-series and scale-out Postgres',
      one: 'Two big extensions that stretch Postgres: TimescaleDB for time-series data (hypertables, compression, continuous aggregates) and Citus for spreading tables across many servers (sharding).',
      why: 'A single Postgres server goes very far, but metrics/IoT/event data can reach billions of rows, and some SaaS workloads outgrow one machine. These extensions let you keep SQL and the Postgres ecosystem instead of switching to a different database — if you pick them for the right reasons.',
      analogy: { e: '🗄️', t: 'TimescaleDB is a filing cabinet that opens a new drawer every day and shrink-wraps old drawers. Citus is hiring more clerks, each owning a slice of the alphabet, with a receptionist who routes your request.' },
      sections: [
        {
          h: 'First: do you need either?',
          p: '<p>Try plain Postgres first. A well-indexed table on one modern server handles hundreds of millions of rows; <b>declarative partitioning</b> (with <b>pg_partman</b> to automate it) solves most “old data” problems; <b>BRIN</b> indexes are tiny for append-only time data; <b>read replicas</b> scale reads.</p><p>Reach further when:</p><ul><li><b>TimescaleDB</b>: high-volume timestamped data where you want automatic chunking, strong compression of old data, and incrementally maintained rollups (“average per device per hour”).</li><li><b>Citus</b>: one server can’t hold the data or handle the write/CPU load, and your data has a natural <b>shard key</b> — usually <code>tenant_id</code> in SaaS, or <code>device_id</code>/<code>user_id</code> for analytics.</li></ul>',
        },
        {
          h: 'TimescaleDB: hypertables',
          p: '<p>A <b>hypertable</b> looks like one normal table, but TimescaleDB automatically splits it into <b>chunks</b> by time (e.g. one per day). Queries for recent data touch only recent chunks; dropping old data drops whole chunks instantly. It needs <code>shared_preload_libraries = \'timescaledb\'</code>.</p><p><code>time_bucket()</code> is like <code>date_trunc</code> but for any interval (5 minutes, 15 minutes...).</p>',
          code: `CREATE EXTENSION IF NOT EXISTS timescaledb;

CREATE TABLE metrics (
  time       timestamptz      NOT NULL,
  device_id  int              NOT NULL,
  cpu        double precision,
  mem_mb     double precision
);

SELECT create_hypertable('metrics', by_range('time', INTERVAL '1 day'));

SELECT time_bucket('15 minutes', time) AS bucket,
       device_id,
       avg(cpu) AS avg_cpu
FROM metrics
WHERE time > now() - INTERVAL '6 hours'
GROUP BY bucket, device_id
ORDER BY bucket;`,
        },
        {
          h: 'TimescaleDB: compression, retention, continuous aggregates',
          p: '<ul><li><b>Compression</b> converts older chunks to a columnar layout; time-series data often shrinks by 90% or more, and analytical scans get faster. Recent releases call this the <b>columnstore</b>, but the idea is the same.</li><li><b>Retention policies</b> drop chunks older than a threshold — no huge <code>DELETE</code>, no bloat.</li><li><b>Continuous aggregates</b> are materialized views that refresh <b>incrementally</b> in the background, so dashboards query a small rollup instead of billions of raw rows.</li></ul><p><b>Licensing and hosting</b>: the core is Apache-2.0, while features like compression and continuous aggregates are under the source-available Timescale License. Hyperscaler managed services generally either don’t offer TimescaleDB or offer only the Apache subset; Timescale’s own cloud or self-hosting gives you everything.</p>',
          code: `ALTER TABLE metrics SET (
  timescaledb.compress,
  timescaledb.compress_segmentby = 'device_id'
);
SELECT add_compression_policy('metrics', INTERVAL '7 days');
SELECT add_retention_policy('metrics', INTERVAL '90 days');

CREATE MATERIALIZED VIEW metrics_hourly
WITH (timescaledb.continuous) AS
SELECT time_bucket('1 hour', time) AS bucket,
       device_id,
       avg(cpu) AS avg_cpu,
       max(cpu) AS max_cpu
FROM metrics
GROUP BY bucket, device_id;

SELECT add_continuous_aggregate_policy('metrics_hourly',
  start_offset      => INTERVAL '3 hours',
  end_offset        => INTERVAL '1 hour',
  schedule_interval => INTERVAL '1 hour');`,
        },
        {
          h: 'Citus: distributed tables',
          p: '<p>Citus turns a group of Postgres servers into one logical database. A <b>coordinator</b> node receives queries; <b>worker</b> nodes store <b>shards</b> (pieces) of distributed tables.</p><ul><li><b>Distributed tables</b> are split by a <b>distribution column</b> (shard key). Choose a column present in nearly every query and with many distinct values — <code>tenant_id</code> is the classic.</li><li><b>Co-location</b>: tables distributed on the same key keep matching rows on the same worker, so joins and foreign keys on that key stay local and fast.</li><li><b>Reference tables</b> are small tables (countries, plans) copied to every worker so any shard can join them.</li></ul><p>Queries filtered by the shard key go to one worker (fast, like normal Postgres). Queries without it fan out to all workers in parallel — great for analytics, costly for high-rate OLTP.</p>',
          code: `CREATE EXTENSION citus;

-- On the coordinator: register workers
SELECT citus_add_node('worker-1', 5432);
SELECT citus_add_node('worker-2', 5432);

SELECT create_distributed_table('accounts', 'tenant_id');
SELECT create_distributed_table('invoices', 'tenant_id', colocate_with => 'accounts');
SELECT create_reference_table('plans');

-- Routed to a single worker
SELECT * FROM invoices WHERE tenant_id = 42 AND status = 'open';`,
          tip: 'Primary keys and unique constraints on a distributed table must include the distribution column. Design keys as <code>(tenant_id, id)</code> from day one if sharding is on the horizon.',
        },
        {
          h: 'Citus trade-offs and hosting',
          p: '<ul><li><b>Good fits</b>: multi-tenant SaaS with a clear tenant key; real-time analytics dashboards over large event tables (parallel fan-out).</li><li><b>Costs</b>: more servers to operate; cross-shard transactions work (two-phase commit) but are slower; some SQL patterns and constraints across shards are limited; schema changes are propagated, but need care at scale.</li><li><b>Schema-based sharding</b> (Citus 12+) shards by schema instead of by column — convenient for schema-per-tenant apps.</li><li><b>Hosting</b>: Citus is open source (you can self-host), and Microsoft offers it as a managed service on Azure.</li></ul><p>Other routes to scale: application-level sharding (you route by tenant to separate databases), or moving analytics to a columnar warehouse and keeping Postgres for OLTP.</p>',
        },
      ],
      gotchas: [
        'Adopting Citus or TimescaleDB before trying partitioning, better indexes and a bigger machine. Each adds operational complexity.',
        'Choosing a Citus distribution column that many queries don’t filter on — every such query fans out to every worker.',
        'Assuming your cloud provider’s TimescaleDB includes compression and continuous aggregates. Check which license edition they ship.',
        'Forgetting <code>shared_preload_libraries</code> (and a restart) — both extensions need to be preloaded.',
      ],
      tryit: [
        { task: 'In a Docker container with TimescaleDB, create the <code>metrics</code> hypertable, insert a day of fake data, and run a 15-minute <code>time_bucket</code> query.', hint: 'docker run -d -e POSTGRES_PASSWORD=pw -p 5432:5432 timescale/timescaledb:latest-pg17', sol: `INSERT INTO metrics
SELECT t, d, random() * 100, 512 + random() * 512
FROM generate_series(now() - INTERVAL '1 day', now(), INTERVAL '10 seconds') AS t,
     generate_series(1, 5) AS d;
SELECT time_bucket('15 minutes', time) AS bucket, avg(cpu)
FROM metrics GROUP BY bucket ORDER BY bucket DESC LIMIT 5;` },
        { task: 'List the chunks TimescaleDB created for <code>metrics</code>.', sol: `SELECT show_chunks('metrics');` },
        { task: 'Without any extension: build the plain-Postgres alternative — a range-partitioned <code>metrics</code> table with daily partitions and a BRIN index on time.', sol: `CREATE TABLE metrics_plain (
  time timestamptz NOT NULL, device_id int NOT NULL, cpu double precision
) PARTITION BY RANGE (time);
CREATE TABLE metrics_plain_2025_06_01 PARTITION OF metrics_plain
  FOR VALUES FROM ('2025-06-01') TO ('2025-06-02');
CREATE INDEX ON metrics_plain USING brin (time);` },
      ],
      quiz: [
        { q: 'What is a TimescaleDB hypertable?', opts: ['A table automatically split into time-based chunks', 'A foreign table', 'A materialized view', 'A table stored in RAM'], a: 0, why: 'It looks like one table but is chunked by time, enabling fast recent queries and cheap retention.' },
        { q: 'What makes a good Citus distribution column?', opts: ['A random UUID unrelated to queries', 'A boolean flag', 'A column in almost every query, with many distinct values, e.g. tenant_id', 'created_at'], a: 2, why: 'Queries filtered on it route to one shard; co-located joins on it stay local.' },
        { q: 'What are Citus reference tables for?', opts: ['Audit logs', 'Small tables replicated to every worker so they can be joined locally', 'Temporary tables', 'Tables with no primary key'], a: 1, why: 'Lookup tables like countries or plans are copied everywhere.' },
        { q: 'Continuous aggregates are…', opts: ['Triggers', 'Parallel queries', 'Window functions', 'Materialized views refreshed incrementally in the background'], a: 3, why: 'Only new or changed time buckets are recomputed on refresh.' },
      ],
      keywords: ['TimescaleDB', 'hypertable', 'chunk', 'time_bucket', 'continuous aggregate', 'Citus', 'distributed table', 'shard key', 'co-location', 'reference table'],
      docs: [
        ['TimescaleDB docs', 'https://docs.timescale.com/'],
        ['Citus docs', 'https://docs.citusdata.com/'],
        ['Table Partitioning', 'https://www.postgresql.org/docs/current/ddl-partitioning.html'],
      ],
      related: ['partitioning', 'index-types', 'extensions', 'high-availability'],
    },

    // ------------------------------------------------------------------
    {
      id: 'popular-extensions',
      stage: 'eco',
      level: 2,
      e: '🧰',
      title: 'Popular extensions — the toolbox every team uses',
      one: 'A tour of the extensions you will meet in real projects — pg_trgm, pgcrypto, citext, hstore, uuid-ossp, pg_cron, pg_partman, pg_repack, pg_stat_statements, postgres_fdw, pg_hint_plan and friends — and what each is for.',
      why: 'Extensions are Postgres’s superpower: many “Postgres can’t do X” claims are answered by an extension that has existed for years. Knowing the common ones saves you from reinventing them — and tells you which ones are now unnecessary because the feature moved into core.',
      analogy: { e: '🔧', t: 'Postgres is a power drill; extensions are the bits. You don’t need all of them, but knowing which bit exists stops you from drilling with a screwdriver.' },
      sections: [
        {
          h: 'Finding and enabling extensions',
          p: '<p>Some extensions ship with Postgres itself (the <b>contrib</b> modules: pg_trgm, pgcrypto, citext, hstore, pg_stat_statements, postgres_fdw...). Others are separate projects you install as OS packages (pg_cron, pg_partman, pg_repack, PostGIS, pgvector). Extensions are enabled <b>per database</b>.</p><p>Extensions that hook into the server at startup must also be listed in <code>shared_preload_libraries</code>, which needs a restart: pg_stat_statements, pg_cron, auto_explain (or load per session), TimescaleDB, Citus.</p>',
          code: `-- What can I install here?
SELECT name, default_version, installed_version
FROM pg_available_extensions
ORDER BY name;

-- What is installed in this database?
\\dx`,
        },
        {
          h: 'Search and text: pg_trgm, citext, unaccent, fuzzystrmatch',
          p: '<ul><li><b>pg_trgm</b> — splits text into <b>trigrams</b> (3-character chunks) to measure similarity. Gives typo-tolerant search (<code>%</code> operator, <code>similarity()</code>) and, with a GIN index, makes <code>LIKE \'%phone%\'</code> and <code>ILIKE</code> fast — something a B-tree can’t do.</li><li><b>citext</b> — a case-insensitive text type: <code>\'Ana@Example.com\' = \'ana@example.com\'</code> is true. Handy for emails and usernames. (An alternative is a unique index on <code>lower(email)</code>, or a nondeterministic ICU collation.)</li><li><b>unaccent</b> — strips accents (<code>café</code> → <code>cafe</code>) for search.</li><li><b>fuzzystrmatch</b> — <code>levenshtein()</code>, <code>soundex()</code>, <code>metaphone()</code> for fuzzy name matching.</li></ul>',
          code: `CREATE EXTENSION IF NOT EXISTS pg_trgm;

SELECT similarity('postgres', 'postgis');

CREATE INDEX products_name_trgm_idx ON products USING gin (name gin_trgm_ops);

-- Both can now use the trigram index
SELECT id, name FROM products WHERE name ILIKE '%phone%';
SELECT id, name FROM products WHERE name % 'iphnoe' ORDER BY similarity(name, 'iphnoe') DESC;`,
          out: ` similarity
------------
 0.41666666
(1 row)`,
        },
        {
          h: 'Security and IDs: pgcrypto, uuid-ossp (and what’s now built in)',
          p: '<ul><li><b>pgcrypto</b> — hashing (<code>digest()</code>, <code>hmac()</code>), password hashing (<code>crypt()</code> with <code>gen_salt(\'bf\')</code> for bcrypt), and PGP encryption (<code>pgp_sym_encrypt</code>). Most teams hash passwords in the app, but it’s useful for database-side jobs.</li><li><b>uuid-ossp</b> — <code>uuid_generate_v4()</code> and friends. Largely <b>unnecessary now</b>: <code>gen_random_uuid()</code> is built in since PG 13, and <code>uuidv7()</code> since PG 18.</li><li>Built in, no extension needed: <code>md5()</code>, <code>sha256()</code>/<code>sha512()</code>, <code>gen_random_uuid()</code>.</li></ul>',
          code: `CREATE EXTENSION IF NOT EXISTS pgcrypto;

SELECT encode(digest('hello', 'sha256'), 'hex');
SELECT crypt('correct horse', gen_salt('bf'));          -- bcrypt hash
SELECT gen_random_uuid();                               -- core, no extension`,
          tip: 'Encrypting data with a key you pass in SQL means the key appears in query text — and potentially in logs and <code>pg_stat_statements</code>. For most apps, encrypt in the application or rely on disk encryption.',
        },
        {
          h: 'Data types: hstore, ltree, btree_gist, cube/earthdistance',
          p: '<ul><li><b>hstore</b> — a flat key/value type. Predates <code>jsonb</code>; for new work use <code>jsonb</code>, but you’ll meet hstore in older schemas.</li><li><b>ltree</b> — hierarchical labels like <code>electronics.phones.android</code> with fast ancestor/descendant queries. Great for category trees.</li><li><b>btree_gist</b> — lets GiST indexes handle plain scalar types, which you need for exclusion constraints such as “no two bookings for the <b>same room</b> may overlap”.</li><li><b>cube</b> / <b>earthdistance</b> — simple great-circle distances without PostGIS.</li><li><b>tablefunc</b> — <code>crosstab()</code> pivot tables.</li></ul>',
          code: `CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE room_bookings (
  room_id  int       NOT NULL,
  during   tstzrange NOT NULL,
  EXCLUDE USING gist (room_id WITH =, during WITH &&)
);`,
        },
        {
          h: 'Operations: pg_stat_statements, pg_cron, pg_partman, pg_repack, pgaudit',
          p: '<ul><li><b>pg_stat_statements</b> — tracks execution statistics of every normalized query. The first extension to enable on any server; see its own lesson.</li><li><b>pg_cron</b> — cron-style job scheduler inside the database: nightly cleanups, refreshing materialized views, rolling partitions.</li><li><b>pg_partman</b> — automates creating future partitions and dropping/detaching old ones for time- or ID-based partitioning.</li><li><b>pg_repack</b> — rebuilds a bloated table or index <b>online</b>, holding a heavy lock only briefly at the start and end (unlike <code>VACUUM FULL</code>). The table needs a primary key or a unique index on NOT NULL columns. <b>pg_squeeze</b> is a similar tool.</li><li><b>pgaudit</b> — detailed audit logging of who read or changed what, for compliance.</li></ul>',
          code: `-- pg_cron (needs shared_preload_libraries = 'pg_cron')
CREATE EXTENSION IF NOT EXISTS pg_cron;

SELECT cron.schedule(
  'purge-expired-sessions',
  '0 3 * * *',                      -- every day at 03:00
  $$DELETE FROM sessions WHERE expires_at < now() - interval '7 days'$$
);

SELECT jobid, schedule, command FROM cron.job;`,
        },
        {
          h: 'Diagnostics and planner tools',
          p: '<ul><li><b>postgres_fdw</b> — query tables in another Postgres server as if they were local (see the FDW lesson).</li><li><b>pg_hint_plan</b> — planner hints in SQL comments, e.g. force an index scan or a join order. A last resort when statistics can’t be fixed; core Postgres has no hints.</li><li><b>auto_explain</b> — logs the execution plan of slow queries automatically.</li><li><b>pg_buffercache</b> — what is in <code>shared_buffers</code> right now.</li><li><b>pgstattuple</b> — exact bloat / dead-tuple measurement for a table or index.</li><li><b>amcheck</b> — verifies B-tree (and heap) integrity to detect corruption.</li><li><b>pg_prewarm</b> — loads a table into cache, e.g. after a restart.</li><li><b>hypopg</b> — “hypothetical indexes”: see whether the planner <i>would</i> use an index without building it.</li></ul>',
          code: `-- pg_hint_plan: hint lives in a comment at the start of the query
/*+ IndexScan(o orders_customer_id_idx) */
SELECT * FROM orders o WHERE o.customer_id = 42;

-- pgstattuple: real bloat numbers
CREATE EXTENSION IF NOT EXISTS pgstattuple;
SELECT tuple_percent, dead_tuple_percent, free_percent
FROM pgstattuple('orders');`,
          tip: 'On managed services, only an allow-listed set of extensions is available. Check the provider’s list before designing around an extension.',
        },
      ],
      gotchas: [
        'Installing <code>uuid-ossp</code> just for random UUIDs — <code>gen_random_uuid()</code> has been built in since PG 13.',
        'Forgetting <code>shared_preload_libraries</code> + restart for pg_stat_statements or pg_cron; <code>CREATE EXTENSION</code> alone isn’t enough.',
        'Expecting a plain B-tree to speed up <code>LIKE \'%term%\'</code>. Only a trigram (GIN/GiST) index helps with leading wildcards.',
        'Running <code>VACUUM FULL</code> on a busy table to remove bloat; it blocks all access for the whole rewrite. Use pg_repack or pg_squeeze.',
        'Extensions are per database: creating one in <code>postgres</code> doesn’t make it available in <code>shop</code>.',
      ],
      tryit: [
        { task: 'Enable pg_trgm and find the most similar product names to a misspelled search term.', sol: `CREATE EXTENSION IF NOT EXISTS pg_trgm;
SELECT name, similarity(name, 'keybaord') AS score
FROM products
ORDER BY score DESC
LIMIT 5;` },
        { task: 'Create a <code>citext</code> email column and show that a unique constraint rejects a differently-cased duplicate.', sol: `CREATE EXTENSION IF NOT EXISTS citext;
CREATE TABLE subscribers (email citext PRIMARY KEY);
INSERT INTO subscribers VALUES ('Ana@Example.com');
INSERT INTO subscribers VALUES ('ana@example.com');
-- ERROR:  duplicate key value violates unique constraint "subscribers_pkey"` },
        { task: 'List every extension available on your server that is not yet installed in the current database.', sol: `SELECT name, default_version, comment
FROM pg_available_extensions
WHERE installed_version IS NULL
ORDER BY name;` },
      ],
      quiz: [
        { q: 'Which extension makes <code>ILIKE \'%shoe%\'</code> fast with an index?', opts: ['pgcrypto', 'citext', 'pg_trgm', 'hstore'], a: 2, why: 'pg_trgm’s GIN/GiST operator classes index trigrams, which work with leading wildcards.' },
        { q: 'You need random UUIDs on PG 16. What do you need?', opts: ['Nothing — gen_random_uuid() is built in', 'pgvector', 'uuid-ossp', 'pgcrypto'], a: 0, why: 'gen_random_uuid() moved into core in PG 13.' },
        { q: 'Which tool removes table bloat without blocking reads and writes for the whole operation?', opts: ['TRUNCATE', 'VACUUM FULL', 'CLUSTER', 'pg_repack'], a: 3, why: 'pg_repack copies the table in the background and swaps it in with only brief locks.' },
        { q: 'Why is btree_gist often needed for booking systems?', opts: ['To compress ranges', 'So an exclusion constraint can mix = on a scalar (room_id) with && on a range', 'To speed up B-trees', 'For full-text search'], a: 1, why: 'GiST doesn’t natively support equality on plain integers; btree_gist adds that.' },
      ],
      keywords: ['contrib', 'pg_trgm', 'citext', 'pgcrypto', 'pg_cron', 'pg_partman', 'pg_repack', 'pg_hint_plan', 'btree_gist', 'shared_preload_libraries'],
      docs: [
        ['Additional Supplied Modules and Extensions', 'https://www.postgresql.org/docs/current/contrib.html'],
        ['pg_trgm', 'https://www.postgresql.org/docs/current/pgtrgm.html'],
      ],
      related: ['extensions', 'pg-stat-statements', 'fdw', 'full-text-search'],
    },

    // ------------------------------------------------------------------
    {
      id: 'managed-postgres',
      stage: 'eco',
      level: 1,
      e: '☁️',
      title: 'Managed Postgres — RDS, Aurora, Cloud SQL, Supabase, Neon & co.',
      one: 'What cloud providers run for you when you buy “managed Postgres”, how the main offerings differ, what you give up, and what drives the bill.',
      why: 'Most new Postgres deployments run on a managed service. Picking one is a multi-year decision: it fixes which extensions you can use, how upgrades and failover work, and a large slice of your infrastructure cost.',
      analogy: { e: '🏨', t: 'Self-hosting is owning a house: total freedom, and you fix the boiler at 2 a.m. Managed Postgres is a good hotel: someone else handles maintenance, but you can’t knock down walls, and the minibar is expensive.' },
      sections: [
        {
          h: 'What “managed” actually gives you',
          p: '<ul><li><b>Provisioning</b> in minutes, with sensible defaults.</li><li><b>Automated backups</b> and <b>point-in-time recovery</b> for a retention window.</li><li><b>Minor version patching</b> in a maintenance window, and assisted major upgrades.</li><li><b>High availability</b>: a standby in another availability zone with automatic failover.</li><li><b>Read replicas</b> at the click of a button.</li><li><b>Monitoring</b>, metrics, log access, storage autoscaling, encryption at rest.</li></ul><p>What it does <b>not</b> give you: good schema design, indexes, query tuning, or sane connection management. Those remain your job — and they cause most incidents.</p>',
        },
        {
          h: 'The hyperscalers',
          p: '<ul><li><b>Amazon RDS for PostgreSQL</b> — community Postgres on managed EC2 + EBS storage. Multi-AZ standby, read replicas, parameter groups. The safe default on AWS.</li><li><b>Amazon Aurora PostgreSQL</b> — Postgres-compatible front end on AWS’s own distributed storage layer (six copies across three AZs). Faster failover, replicas share storage (low replica lag), storage grows automatically, Serverless v2 option. Not identical to community Postgres internally, and I/O-heavy workloads can be costly (there is an I/O-Optimized pricing mode).</li><li><b>Google Cloud SQL for PostgreSQL</b> — Google’s equivalent of RDS.</li><li><b>Google AlloyDB</b> — Google’s Aurora-like offering with its own storage, plus a columnar engine for analytics.</li><li><b>Azure Database for PostgreSQL – Flexible Server</b> — Microsoft’s managed Postgres; Azure also offers Citus-based distributed Postgres.</li></ul>',
        },
        {
          h: 'Developer-focused platforms',
          p: '<ul><li><b>Supabase</b> — Postgres plus auth, an auto-generated REST/GraphQL API, realtime subscriptions, storage and edge functions. Leans heavily on Row-Level Security. Popular for fast product building.</li><li><b>Neon</b> — “serverless” Postgres with storage separated from compute: scale to zero, autoscaling, and instant copy-on-write <b>branches</b> of a database for previews and tests.</li><li><b>Crunchy Bridge</b> — managed Postgres from a long-time Postgres company, close to community Postgres, with good superuser-like access.</li><li>Others: Aiven, DigitalOcean, Render, Heroku Postgres, Timescale Cloud (TimescaleDB), Xata and more.</li></ul>',
        },
        {
          h: 'What you give up',
          p: '<ul><li><b>No real superuser.</b> You get a privileged role (<code>rds_superuser</code>, <code>cloudsqlsuperuser</code>, <code>azure_pg_admin</code>...) that can do most, but not all, things.</li><li><b>Extension allow-list.</b> Only vetted extensions; no custom C extensions.</li><li><b>No filesystem or OS access</b>: no <code>COPY ... FROM \'/path\'</code> on the server, no custom <code>archive_command</code>, limited log tooling.</li><li><b>Restricted settings</b>: some parameters are fixed or limited.</li><li><b>Upgrade timing</b>: maintenance windows and forced upgrades when a major version reaches end of life (some providers charge “extended support” fees instead).</li><li><b>New major versions arrive later</b> than community releases.</li><li><b>Lock-in</b> grows if you use proprietary features (Aurora-specific behaviour, platform APIs). Plain Postgres features stay portable.</li></ul>',
          code: `-- Am I a real superuser?
SELECT rolname, rolsuper FROM pg_roles WHERE rolname = current_user;

-- Which extensions does this provider let me install?
SELECT name, default_version FROM pg_available_extensions ORDER BY name;

-- On RDS specifically
SHOW rds.extensions;`,
        },
        {
          h: 'Where the money goes',
          p: '<ul><li><b>Instance size</b> (vCPU/RAM), billed hourly. Reserved/committed-use pricing is much cheaper for steady workloads.</li><li><b>High availability roughly doubles</b> compute (you pay for the standby).</li><li><b>Read replicas</b> each cost a full instance.</li><li><b>Storage</b> per GB-month, plus provisioned <b>IOPS</b>/throughput on some tiers, or per-I/O charges (Aurora Standard).</li><li><b>Backups</b> beyond the free allowance, and long retention.</li><li><b>Network</b>: cross-AZ and internet egress, cross-region replication.</li><li><b>Extended support</b> fees for running an end-of-life major version.</li></ul><p>Managed services typically cost noticeably more than the raw VMs — you are paying for operations work you don’t have to do. For a small team that’s usually a bargain; at large scale, some teams self-host to save money.</p>',
          tip: 'The cheapest optimisation is usually in the database itself: fixing a missing index can let you drop an instance size, which saves more than any discount program.',
        },
        {
          h: 'How to choose, and the self-hosted path',
          p: '<ol><li>Default to your existing cloud’s community-Postgres service (RDS, Cloud SQL, Azure Flexible Server).</li><li>Consider Aurora/AlloyDB for very large or read-heavy workloads where fast failover and shared-storage replicas matter.</li><li>Consider Supabase/Neon for product velocity, preview branches, or scale-to-zero dev databases.</li><li>Check the <b>extension list</b>, <b>major version support</b>, <b>connection pooling</b> options, <b>PITR window</b> and <b>egress costs</b> before committing.</li></ol><p><b>Self-hosting</b> is very viable today: on Kubernetes, operators like <b>CloudNativePG</b>, <b>Crunchy PGO</b> and the <b>Zalando operator</b> handle replication, failover and backups; on VMs, <b>Patroni</b> + <b>pgBackRest</b> is the classic stack.</p><p>Moving between providers usually means <code>pg_dump</code>/<code>pg_restore</code> for small databases, or <b>logical replication</b> for near-zero downtime on large ones.</p>',
        },
      ],
      gotchas: [
        'Assuming “managed” means “tuned”. Defaults are generic; indexes, queries and connection counts are still your job.',
        'Designing around an extension your provider doesn’t allow. Check the allow-list first.',
        'Leaving an old major version running until the provider force-upgrades it or starts charging extended-support fees.',
        'Forgetting that HA standby, replicas, IOPS and egress are separate line items — the instance price is only part of the bill.',
      ],
      tryit: [
        { task: 'Check whether your current role is a superuser and which roles it is a member of.', sol: `SELECT rolname, rolsuper, rolcreaterole, rolcreatedb
FROM pg_roles WHERE rolname = current_user;
SELECT b.rolname AS member_of
FROM pg_auth_members m
JOIN pg_roles b ON b.oid = m.roleid
JOIN pg_roles u ON u.oid = m.member
WHERE u.rolname = current_user;` },
        { task: 'List settings that you could change without a restart in this environment.', sol: `SELECT name, setting, context
FROM pg_settings
WHERE context IN ('user', 'superuser', 'sighup')
ORDER BY name
LIMIT 30;` },
      ],
      quiz: [
        { q: 'What do you typically NOT get on RDS or Cloud SQL?', opts: ['A true superuser role', 'Read replicas', 'Point-in-time recovery', 'Automated backups'], a: 0, why: 'You get a privileged provider role, but not real superuser.' },
        { q: 'What is the main architectural difference of Aurora vs RDS for PostgreSQL?', opts: ['Aurora runs on-premise', 'Aurora is MySQL only', 'Aurora uses AWS’s own distributed storage layer shared by replicas', 'Aurora has no failover'], a: 2, why: 'Aurora replaces Postgres’s storage layer with a distributed, replicated one.' },
        { q: 'Which feature is Neon known for?', opts: ['Built-in Citus', 'Copy-on-write database branches and scale to zero', 'Oracle compatibility', 'A columnar engine'], a: 1, why: 'Separating storage from compute lets Neon branch databases instantly and suspend idle compute.' },
        { q: 'Enabling high availability (a standby) on a managed service usually…', opts: ['Halves storage cost', 'Disables backups', 'Is free', 'Roughly doubles the compute cost'], a: 3, why: 'You pay for the standby instance too.' },
      ],
      keywords: ['RDS', 'Aurora', 'Cloud SQL', 'AlloyDB', 'Azure Flexible Server', 'Supabase', 'Neon', 'rds_superuser', 'Multi-AZ', 'CloudNativePG'],
      docs: [
        ['PostgreSQL hosting providers', 'https://www.postgresql.org/support/professional_hosting/'],
        ['Predefined Roles', 'https://www.postgresql.org/docs/current/predefined-roles.html'],
      ],
      related: ['high-availability', 'upgrades', 'extensions', 'connection-pooling'],
    },

    // ------------------------------------------------------------------
    {
      id: 'versions',
      stage: 'eco',
      level: 1,
      e: '🗓️',
      title: 'What’s new by version — PostgreSQL 12 → 18',
      one: 'The developer-relevant highlights of each major release from 12 to 18, and how the PostgreSQL release and support policy works.',
      why: 'Your production server, your managed provider and the blog post you are reading may all be on different versions. Knowing what arrived when tells you which features you can actually use — and when you must upgrade before support ends.',
      analogy: { e: '📱', t: 'Like phone OS releases: one big update every autumn with new features, small security patches every few months, and old versions eventually stop getting fixes.' },
      sections: [
        {
          h: 'Release and support policy',
          p: '<ul><li><b>Version numbers</b>: since PG 10, the first number is the major version and the second is the minor: <code>17.6</code> = major 17, minor 6.</li><li><b>One major release per year</b>, usually in <b>September or October</b>. Majors add features and may change the on-disk format, so upgrading needs <code>pg_upgrade</code>, dump/restore or logical replication.</li><li><b>Minor releases</b> come out at least <b>quarterly</b> (February, May, August, November), with extra releases for urgent security issues. They contain only bug and security fixes — no new features — and never change the storage format: install new binaries and restart. Always run the latest minor.</li><li><b>Each major is supported for 5 years</b> after its first release, then gets one final minor and reaches end of life (EOL). After EOL: no security fixes.</li></ul><p>Support status as of late 2026: <b>12</b> ended November 2024, <b>13</b> ended November 2025, <b>14</b> ends November 2026, then 15 (2027), 16 (2028), 17 (2029), 18 (2030). A new major arrives every autumn, so check the official versioning page for anything newer than 18.</p>',
          code: `SELECT version();
SHOW server_version;
SHOW server_version_num;      -- e.g. 170006 for 17.6, handy for comparisons`,
        },
        {
          h: 'PostgreSQL 12 (2019)',
          p: '<ul><li><b>Generated columns</b> (<code>GENERATED ALWAYS AS (...) STORED</code>).</li><li><b>SQL/JSON path language</b>: <code>jsonb_path_query()</code>, <code>@?</code> and <code>@@</code> operators.</li><li><b>CTEs are inlined by default</b> when safe; new <code>MATERIALIZED</code> / <code>NOT MATERIALIZED</code> keywords give you control.</li><li><b><code>REINDEX CONCURRENTLY</code></b> — rebuild indexes without blocking writes.</li><li><b>Partitioning got much faster</b> with many partitions, and foreign keys can now reference partitioned tables.</li><li><b>Safe SET NOT NULL</b>: skips the table scan if a validated CHECK constraint proves no NULLs.</li><li><b>recovery.conf is gone</b>: recovery/standby settings live in <code>postgresql.conf</code>, and the mode is chosen by <code>standby.signal</code> / <code>recovery.signal</code> files.</li><li><b>Nondeterministic ICU collations</b> (e.g. case-insensitive comparison) and pluggable <b>table access methods</b>.</li><li>Tables can no longer be created <code>WITH OIDS</code>.</li></ul>',
        },
        {
          h: 'PostgreSQL 13 (2020)',
          p: '<ul><li><b>B-tree deduplication</b>: indexes with many repeated values become much smaller.</li><li><b>Incremental sort</b>: if data is already sorted by a prefix of the requested keys, only the rest is sorted.</li><li><b>Parallel VACUUM</b> of indexes (<code>VACUUM (PARALLEL n)</code>).</li><li><b>Hash aggregation can spill to disk</b> instead of blowing past <code>work_mem</code>.</li><li><b><code>gen_random_uuid()</code> built in</b> — no extension needed.</li><li><b>Trusted extensions</b>: non-superusers with CREATE privilege on a database can install extensions marked trusted.</li><li><b><code>FETCH FIRST n ROWS WITH TIES</code></b>.</li><li><b>Autovacuum triggered by inserts</b>, so insert-only tables get vacuumed and frozen regularly.</li><li><b>Logical replication of partitioned tables</b>; <code>DROP DATABASE ... WITH (FORCE)</code>; pg_stat_statements can track planning time.</li></ul>',
        },
        {
          h: 'PostgreSQL 14 (2021)',
          p: '<ul><li><b>JSONB subscripting</b>: <code>data[\'address\'][\'city\']</code>, including in <code>UPDATE ... SET</code>.</li><li><b>Multirange types</b> (<code>int4multirange</code>, <code>tstzmultirange</code>...).</li><li><b><code>SEARCH</code> and <code>CYCLE</code> clauses</b> for recursive CTEs.</li><li><b><code>date_bin()</code></b> for bucketing timestamps into arbitrary intervals.</li><li><b>Predefined roles</b> <code>pg_read_all_data</code> and <code>pg_write_all_data</code>.</li><li><b><code>scram-sha-256</code> is the default</b> password encryption.</li><li><b><code>idle_session_timeout</code></b>; <b>LZ4 compression</b> for TOAST.</li><li><b>Better connection scalability</b> with many connections, and <b>bottom-up index deletion</b> that reduces index bloat from updates.</li><li><b><code>DETACH PARTITION CONCURRENTLY</code></b>; libpq <b>pipeline mode</b>; <code>query_id</code> computed in core and shown in <code>pg_stat_activity</code>.</li><li>SQL-standard function bodies (<code>BEGIN ATOMIC</code>), <code>CREATE OR REPLACE TRIGGER</code>, OUT parameters for procedures.</li></ul>',
          tip: 'PG 14 reaches end of life in November 2026. If you are still on it, plan the upgrade now.',
        },
        {
          h: 'PostgreSQL 15 (2022)',
          p: '<ul><li><b><code>MERGE</code></b> — SQL-standard conditional insert/update/delete in one statement.</li><li><b>Public schema lockdown</b>: in new databases, ordinary users can no longer create objects in <code>public</code> by default, and the schema is owned by <code>pg_database_owner</code>.</li><li><b><code>UNIQUE NULLS NOT DISTINCT</code></b> — treat NULLs as equal for uniqueness.</li><li><b>Logical replication</b>: row filters, column lists, and <code>FOR TABLES IN SCHEMA</code>.</li><li><b><code>security_invoker</code> views</b> — the view runs with the caller’s permissions (works properly with RLS).</li><li><b>New regex functions</b>: <code>regexp_count</code>, <code>regexp_instr</code>, <code>regexp_like</code>, <code>regexp_substr</code>.</li><li><b>Faster sorting</b> in memory and on disk.</li><li><b>zstd and LZ4</b> for WAL compression and server-side <code>pg_basebackup</code> compression; <b>JSON-format server logs</b> (<code>jsonlog</code>).</li><li>Statistics moved to shared memory (no more stats collector process); the old exclusive backup mode was removed.</li></ul>',
        },
        {
          h: 'PostgreSQL 16 (2023)',
          p: '<ul><li><b><code>pg_stat_io</code></b> — I/O statistics by backend type and context.</li><li><b>Logical replication from standbys</b>, and parallel apply of large transactions.</li><li><b>SQL/JSON constructors and predicates</b>: <code>JSON_OBJECT()</code>, <code>JSON_ARRAY()</code>, <code>JSON_ARRAYAGG()</code>, <code>JSON_OBJECTAGG()</code>, <code>IS JSON</code>.</li><li><b><code>any_value()</code></b> aggregate.</li><li><b>Friendlier numeric literals</b>: <code>1_000_000</code>, and hex/octal/binary integers <code>0x1F</code>, <code>0o17</code>, <code>0b1010</code>.</li><li><b>Parallel FULL and RIGHT outer hash joins</b>.</li><li><b>libpq load balancing</b> (<code>load_balance_hosts=random</code>) and <code>require_auth</code>.</li><li><b>pg_hba.conf</b> supports regular expressions and include files.</li><li><code>last_seq_scan</code> / <code>last_idx_scan</code> timestamps in table/index statistics — great for finding unused indexes.</li><li>psql <code>\\bind</code> for running parameterized queries; tighter rules for the <code>CREATEROLE</code> attribute.</li></ul>',
        },
        {
          h: 'PostgreSQL 17 (2024)',
          p: '<ul><li><b>Incremental backups</b>: <code>pg_basebackup --incremental</code> plus <code>pg_combinebackup</code>.</li><li><b><code>JSON_TABLE()</code></b> — turn JSON into rows and columns — plus <code>JSON_EXISTS</code>, <code>JSON_QUERY</code>, <code>JSON_VALUE</code>.</li><li><b><code>MERGE</code> improvements</b>: <code>RETURNING</code>, <code>WHEN NOT MATCHED BY SOURCE</code>, and MERGE on updatable views.</li><li><b>VACUUM memory overhaul</b>: a new structure uses far less memory and removes the old 1 GB cap on dead-tuple storage.</li><li><b><code>COPY ... ON_ERROR ignore</code></b> skips bad rows instead of failing the whole load.</li><li><b><code>transaction_timeout</code></b>.</li><li><b><code>MAINTAIN</code> privilege</b> and <code>pg_maintain</code> role for VACUUM/ANALYZE/REINDEX without ownership.</li><li><b>Logical replication for HA</b>: failover slots synced to standbys, <code>pg_createsubscriber</code>, and <code>pg_upgrade</code> preserving logical slots (for upgrades from 17 onward).</li><li><b>EXPLAIN</b> gains <code>SERIALIZE</code> and <code>MEMORY</code> options; streaming I/O speeds up sequential scans; faster B-tree lookups for <code>IN (...)</code> lists.</li><li>A <b>built-in collation provider</b> with an immutable <code>C.UTF-8</code> locale; identity columns and exclusion constraints on partitioned tables.</li></ul>',
        },
        {
          h: 'PostgreSQL 18 (2025)',
          p: '<ul><li><b>Asynchronous I/O</b> subsystem (<code>io_method</code>: <code>worker</code> by default, <code>io_uring</code> on Linux) speeding up sequential scans, bitmap heap scans and vacuum.</li><li><b><code>uuidv7()</code></b> — time-ordered UUIDs built in.</li><li><b>Virtual generated columns</b>, computed on read — now the default kind of generated column.</li><li><b><code>OLD</code> and <code>NEW</code> in <code>RETURNING</code></b> for INSERT, UPDATE, DELETE and MERGE.</li><li><b>B-tree skip scan</b>: multicolumn indexes can be used even without a condition on the leading column, in more cases.</li><li><b>Temporal constraints</b>: <code>PRIMARY KEY</code>/<code>UNIQUE ... WITHOUT OVERLAPS</code> and foreign keys with <code>PERIOD</code>.</li><li><b>OAuth authentication</b> support.</li><li><b><code>pg_upgrade</code> keeps planner statistics</b>, so the new cluster is fast right after upgrade; new <code>--swap</code> mode.</li><li><b>Data checksums on by default</b> in new clusters (<code>initdb</code>); <b>MD5 passwords deprecated</b>.</li><li><b>Constraints</b>: NOT NULL can be added <code>NOT VALID</code>; CHECK and foreign keys can be <code>NOT ENFORCED</code>.</li><li><b><code>EXPLAIN ANALYZE</code> shows buffer usage by default</b>; parallel GIN index builds; <code>casefold()</code>; protocol version 3.2 (the first wire-protocol update since 2003).</li></ul>',
          code: `-- A taste of PG 18
SELECT uuidv7();

UPDATE products SET price = price * 1.10
WHERE id = 7
RETURNING old.price AS before, new.price AS after;`,
        },
      ],
      gotchas: [
        'Confusing minor and major upgrades. Minor (17.5 → 17.6): swap binaries and restart. Major (16 → 17): pg_upgrade, dump/restore or logical replication.',
        'Skipping minor releases “because nothing is broken”. They contain security and data-corruption fixes and are designed to be low-risk.',
        'Using a feature from a blog post that your server’s version doesn’t have (e.g. <code>JSON_TABLE</code> before 17, <code>uuidv7()</code> before 18).',
        'Forgetting that your managed provider may lag the community release by months.',
      ],
      tryit: [
        { task: 'Find your server’s exact version and compare it against the support table on postgresql.org.', sol: `SELECT version();
SHOW server_version_num;` },
        { task: 'Write a query that returns true only if the server is at least PG 17.', sol: `SELECT current_setting('server_version_num')::int >= 170000 AS is_17_or_newer;` },
        { task: 'If you have PG 18, generate a few UUIDv7 values and notice they sort by creation time.', sol: `SELECT uuidv7() FROM generate_series(1, 5);` },
      ],
      quiz: [
        { q: 'How long is each PostgreSQL major version supported?', opts: ['2 years', '3 years', '5 years', '10 years'], a: 2, why: 'Five years from the initial release, then a final minor release.' },
        { q: 'What does a minor release (e.g. 17.5 → 17.6) contain?', opts: ['Bug and security fixes only', 'A new storage format', 'Removed features', 'New SQL features'], a: 0, why: 'Minors are fix-only and keep the on-disk format, so you just install and restart.' },
        { q: 'Which version introduced <code>MERGE</code>?', opts: ['17', '12', '14', '15'], a: 3, why: 'MERGE arrived in PG 15; PG 17 added RETURNING and WHEN NOT MATCHED BY SOURCE.' },
        { q: 'Which PG 18 feature makes UUID primary keys friendlier to B-tree indexes?', opts: ['gen_random_uuid()', 'uuidv7()', 'uuid-ossp', 'Skip scan'], a: 1, why: 'UUIDv7 is time-ordered, so new keys go to the right edge of the index.' },
        { q: 'When are new major versions usually released?', opts: ['September/October each year', 'Irregularly', 'January', 'Every quarter'], a: 0, why: 'The project ships one major release each autumn.' },
      ],
      keywords: ['major version', 'minor version', 'EOL', 'support policy', 'release cadence', 'MERGE', 'JSON_TABLE', 'uuidv7', 'async I/O', 'incremental backup'],
      docs: [
        ['Versioning Policy', 'https://www.postgresql.org/support/versioning/'],
        ['Release Notes', 'https://www.postgresql.org/docs/release/'],
        ['Feature Matrix', 'https://www.postgresql.org/about/featurematrix/'],
      ],
      related: ['upgrades', 'what-is-postgres', 'jsonb', 'identity-sequences'],
    },

    // ------------------------------------------------------------------
    {
      id: 'pg-vs-others',
      stage: 'eco',
      level: 1,
      e: '⚖️',
      title: 'Postgres vs MySQL, SQLite, MongoDB, Oracle & friends',
      one: 'An honest comparison of PostgreSQL with the databases it is most often weighed against — and the jobs where Postgres is the wrong tool.',
      why: '“Just use Postgres” is good default advice, but not universal. Knowing the real trade-offs helps you defend the choice in a design review — and recognise the rare cases where another system genuinely fits better.',
      analogy: { e: '🧑‍🍳', t: 'Postgres is a superb chef’s knife — it handles 90% of kitchen jobs well. You still want a bread knife, a peeler and an oven for the jobs a knife is bad at.' },
      sections: [
        {
          h: 'Postgres vs MySQL',
          p: '<p>Both are mature, fast, open-source relational databases that power huge companies.</p><ul><li><b>Postgres strengths</b>: richer SQL and types (arrays, ranges, jsonb with GIN indexes, custom types), more index types (GIN, GiST, BRIN, partial and expression indexes), the extension ecosystem (PostGIS, pgvector, TimescaleDB), <b>transactional DDL</b>, stricter data validation, row-level security, a permissive BSD-style licence and community governance.</li><li><b>MySQL (InnoDB) strengths</b>: simple, widely understood operations; tables are clustered by primary key (fast PK lookups and range scans); a thread-per-connection model that tolerates many connections; very proven sharding at scale with Vitess. No VACUUM — old row versions go to an undo log.</li><li>Modern MySQL (8.x) has caught up on CTEs, window functions and JSON, so the gap is smaller than old blog posts suggest.</li></ul><p><b>Verdict</b>: for new projects, Postgres is usually the better default thanks to its features and ecosystem. If your team runs MySQL well already, that is a perfectly good reason to stay.</p>',
          code: `-- Transactional DDL: schema changes roll back like data
BEGIN;
ALTER TABLE products ADD COLUMN color text;
ROLLBACK;

SELECT column_name
FROM information_schema.columns
WHERE table_name = 'products' AND column_name = 'color';`,
          out: ` column_name
-------------
(0 rows)`,
        },
        {
          h: 'Postgres vs SQLite',
          p: '<p>They are not really competitors. <b>SQLite</b> is a library: the database is a single file inside your application process — no server, no network, no configuration. It is the most deployed database in the world (every phone, every browser).</p><ul><li><b>Choose SQLite</b> for mobile and desktop apps, embedded devices, local caches, tests, small single-server web apps, and edge deployments. Tools like Litestream and libSQL/Turso add replication.</li><li><b>Choose Postgres</b> when many application servers need to write concurrently (SQLite allows one writer at a time), when you need roles and network access, or for rich types, extensions and replication.</li></ul>',
        },
        {
          h: 'Postgres vs MongoDB',
          p: '<p><b>MongoDB</b> is a document database: you store JSON-like documents without a fixed schema, with built-in sharding and replica sets.</p><ul><li><b>Postgres covers most document use cases</b> with <code>jsonb</code>: indexable (GIN), queryable with operators and SQL/JSON path, and you can mix it with real columns, foreign keys and joins in one transaction.</li><li><b>MongoDB’s strengths</b>: a developer experience built around documents, flexible schemas by default, and native horizontal sharding.</li><li><b>Watch out</b> with “schemaless”: the schema still exists — it just moves into application code, where it is harder to enforce.</li></ul>',
          code: `-- A document-style query in Postgres
CREATE TABLE catalog (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, doc jsonb NOT NULL);
CREATE INDEX catalog_doc_gin ON catalog USING gin (doc jsonb_path_ops);

SELECT doc->>'name' AS name
FROM catalog
WHERE doc @> '{"tags": ["sale"], "in_stock": true}';`,
        },
        {
          h: 'Postgres vs Oracle and SQL Server',
          p: '<ul><li><b>Cost</b>: Oracle and SQL Server licences (often per core) plus support can be a major budget line; Postgres is free, and the managed versions are cheaper. Cost is the number-one reason enterprises migrate to Postgres.</li><li><b>Features Postgres lacks or does differently</b>: Oracle RAC (shared-disk active-active clustering), built-in query hints (Postgres needs the pg_hint_plan extension), clustered indexes kept in order automatically (Postgres <code>CLUSTER</code> is a one-time reorder), built-in columnstore indexes (SQL Server), packages and some PL/SQL constructs, and mature vendor tooling.</li><li><b>Migration</b>: tools like <b>ora2pg</b> and AWS Schema Conversion Tool translate schemas and code; the hard part is usually stored procedures and app SQL that rely on vendor-specific behaviour (e.g. Oracle treating empty string as NULL).</li></ul>',
        },
        {
          h: 'When Postgres is the wrong tool',
          p: '<ul><li><b>Heavy analytics over billions of rows</b> (scans and aggregations across many columns): a columnar engine — ClickHouse, DuckDB, BigQuery, Snowflake, Redshift — can be orders of magnitude faster and cheaper. Postgres stores rows, not columns.</li><li><b>Massive write throughput beyond one machine</b> with simple key-based access: Cassandra/ScyllaDB or DynamoDB scale writes horizontally by design. (Citus can stretch Postgres here.)</li><li><b>Event streaming and replayable logs</b> with many consumers: Kafka, Redpanda, Kinesis.</li><li><b>Sub-millisecond caching, rate limiting and ephemeral data</b>: Redis/Valkey.</li><li><b>Search relevance at scale</b> (complex scoring, facets, many languages): Elasticsearch/OpenSearch — though Postgres full-text plus pg_trgm goes surprisingly far.</li><li><b>Embedded / on-device storage</b>: SQLite.</li><li><b>Very update-heavy hot rows</b> (a single counter updated thousands of times a second): MVCC creates a new row version per update; batch updates or use Redis.</li></ul>',
        },
        {
          h: 'Postgres’s honest weak spots',
          p: '<ul><li><b>Process per connection</b>: thousands of direct connections are expensive — plan for a pooler like PgBouncer.</li><li><b>VACUUM and bloat</b>: MVCC leaves dead row versions that autovacuum must clean; heavy update workloads need tuning.</li><li><b>Transaction ID wraparound</b>: a real (well-monitored) operational risk on very busy systems.</li><li><b>Major upgrades</b> need a deliberate process (pg_upgrade or logical replication), not just a package update.</li><li><b>No built-in sharding or multi-primary writes</b> in core — scale-out needs Citus, application-level sharding, or a Postgres-compatible distributed database.</li></ul><p>None of these is a deal-breaker for most teams; they are simply the things to learn — and this course covers each one.</p>',
        },
      ],
      gotchas: [
        'Choosing MongoDB “because we have JSON”. Postgres <code>jsonb</code> handles most document workloads with transactions and joins included.',
        'Running large analytical dashboards directly on the primary OLTP Postgres. Use a replica, materialized views, or a columnar warehouse.',
        'Assuming SQLite can’t be used in production. For single-server and embedded workloads, it is excellent.',
        'Comparing against decade-old versions. MySQL 8 and modern Postgres both changed a lot — check current docs, not old blog posts.',
      ],
      tryit: [
        { task: 'Prove transactional DDL: create a table and an index inside a transaction, roll back, and check that neither exists.', sol: `BEGIN;
CREATE TABLE ddl_test (id int);
CREATE INDEX ddl_test_id_idx ON ddl_test (id);
ROLLBACK;
SELECT to_regclass('ddl_test'), to_regclass('ddl_test_id_idx');` },
        { task: 'Store a few product documents in a <code>jsonb</code> column with a GIN index and query them by nested attributes, like a document database.', sol: `INSERT INTO catalog (doc) VALUES
  ('{"name": "Desk lamp", "tags": ["sale", "home"], "in_stock": true}'),
  ('{"name": "Office chair", "tags": ["office"], "in_stock": false}');
SELECT doc->>'name' FROM catalog WHERE doc @> '{"tags": ["sale"]}';` },
      ],
      quiz: [
        { q: 'Which is a genuine Postgres advantage over MySQL?', opts: ['No need for any maintenance', 'Clustered primary key storage', 'Transactional DDL and a much richer extension ecosystem', 'Thread-per-connection model'], a: 2, why: 'Postgres rolls back DDL with the transaction and offers extensions like PostGIS and pgvector.' },
        { q: 'For a mobile app’s local storage, the best fit is…', opts: ['PostgreSQL', 'SQLite', 'Cassandra', 'Oracle'], a: 1, why: 'SQLite is an embedded library with no server process — ideal on devices.' },
        { q: 'Which workload most strongly suggests a columnar database?', opts: ['A job queue', 'Checkout transactions', 'User login', 'Aggregations over billions of event rows'], a: 3, why: 'Columnar engines read only the needed columns and compress them, which wins for big scans.' },
        { q: 'What usually covers “we need to store JSON documents” in Postgres?', opts: ['Large objects', 'hstore', 'jsonb with GIN indexes', 'bytea'], a: 2, why: 'jsonb is binary, indexable JSON that coexists with relational columns.' },
      ],
      keywords: ['MySQL', 'SQLite', 'MongoDB', 'Oracle', 'SQL Server', 'columnar', 'transactional DDL', 'jsonb', 'right tool'],
      docs: [
        ['About PostgreSQL', 'https://www.postgresql.org/about/'],
        ['Feature Matrix', 'https://www.postgresql.org/about/featurematrix/'],
      ],
      related: ['what-is-postgres', 'jsonb', 'timescale-citus', 'connection-pooling'],
    },
  ]);
})(window.SD);
