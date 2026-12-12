// Postgres lessons — 🛠️ Operations & administration.
(function (SD) {
  'use strict';
  SD.pgAdd([
    // ------------------------------------------------------------------
    {
      id: 'roles-privileges',
      stage: 'ops',
      level: 2,
      e: '🔑',
      title: 'Roles & privileges — who can do what',
      one: 'Postgres has one kind of account, the <b>role</b>; roles log in, own objects, belong to other roles, and receive privileges with GRANT and REVOKE.',
      why: 'Most production apps connect as a superuser or as the table owner, which means one SQL injection bug can drop the whole database. A least-privilege setup takes 20 lines of SQL and limits the damage of every bug, leaked password and fat-fingered analyst.',
      analogy: { e: '🏢', t: 'An office building: a badge (LOGIN) gets you in the front door, the floor key (schema USAGE) lets you onto a floor, and each room (table) has its own lock. Teams (group roles) get keys; people inherit the keys of their team.' },
      sections: [
        {
          h: 'Roles are users and groups at the same time',
          p: '<p>There is no separate “user” object. A <b>role</b> with the <code>LOGIN</code> attribute can connect; a role without it is used as a <b>group</b>. <code>CREATE USER</code> is just <code>CREATE ROLE ... LOGIN</code>.</p><p>Role <b>attributes</b> are cluster-wide powers: <code>SUPERUSER</code> (skips every permission check), <code>CREATEDB</code>, <code>CREATEROLE</code>, <code>REPLICATION</code> (may stream WAL), <code>BYPASSRLS</code> (ignores row-level security), <code>CONNECTION LIMIT n</code>, <code>VALID UNTIL</code> (password expiry). Roles are shared by every database in the cluster.</p><p>Granting one role to another makes it a member. By default (<code>INHERIT</code>) the member automatically uses the group’s privileges.</p>',
          code: `CREATE ROLE readers NOLOGIN;                       -- a group
CREATE ROLE alice LOGIN PASSWORD 'S3cure-long-pass' -- a user
  CONNECTION LIMIT 5 VALID UNTIL '2027-01-01';
GRANT readers TO alice;                            -- alice joins the group

\\du`,
          out: `                              List of roles
 Role name |                         Attributes
-----------+------------------------------------------------------------
 alice     | 5 connections                                             +
           | Password valid until 2027-01-01 00:00:00+00
 postgres  | Superuser, Create role, Create DB, Replication, Bypass RLS
 readers   | Cannot login`,
          tip: 'Set passwords with psql’s <code>\\password alice</code> instead of <code>ALTER ROLE ... PASSWORD</code>: psql hashes it locally, so the plain-text password never appears in server logs or <code>pg_stat_statements</code>.',
        },
        {
          h: 'The layers of privileges',
          p: '<p>To read a table, a role must pass <b>every</b> layer:</p><ol><li><b>Database</b>: <code>CONNECT</code> (may connect), <code>CREATE</code> (may create schemas), <code>TEMP</code>.</li><li><b>Schema</b>: <code>USAGE</code> (may look up objects inside), <code>CREATE</code> (may create objects inside).</li><li><b>Table / view</b>: <code>SELECT</code>, <code>INSERT</code>, <code>UPDATE</code>, <code>DELETE</code>, <code>TRUNCATE</code>, <code>REFERENCES</code>, <code>TRIGGER</code>, and <code>MAINTAIN</code> (PG 17: VACUUM, ANALYZE, REINDEX, REFRESH MATERIALIZED VIEW, CLUSTER, LOCK).</li><li><b>Column</b>: <code>SELECT</code>/<code>INSERT</code>/<code>UPDATE</code>/<code>REFERENCES</code> on listed columns only.</li><li><b>Sequence</b>: <code>USAGE</code> (nextval), <code>SELECT</code> (currval), <code>UPDATE</code> (setval).</li><li><b>Function / procedure</b>: <code>EXECUTE</code>.</li></ol><p>The <b>owner</b> of an object (usually its creator) has all privileges on it and is the only one who can <code>ALTER</code> or <code>DROP</code> it. <code>PUBLIC</code> is a pseudo-role meaning “everyone”. By default <code>PUBLIC</code> gets <code>CONNECT</code> and <code>TEMP</code> on every database and <code>EXECUTE</code> on every new function.</p>',
          code: `GRANT CONNECT ON DATABASE shop TO readers;
GRANT USAGE ON SCHEMA app TO readers;
GRANT SELECT ON app.products TO readers;

-- Column-level: support staff may see customers but not their phone numbers
GRANT SELECT (id, name, email, created_at) ON app.customers TO support;

-- Take it back
REVOKE SELECT ON app.products FROM readers;`,
        },
        {
          h: 'PG 15 changed the public schema',
          p: '<p>Before PostgreSQL 15, every role could <code>CREATE</code> tables in the <code>public</code> schema of every database. That allowed a classic attack: create a function in <code>public</code> with the same name as a built-in and wait for a privileged user’s <code>search_path</code> to pick it up.</p><p>Since <b>PG 15</b>, new databases have <code>public</code> owned by the predefined role <code>pg_database_owner</code> (whoever owns the database), and <code>PUBLIC</code> only has <code>USAGE</code> on it. Ordinary roles get <code>ERROR: permission denied for schema public</code> when they try to create a table there.</p><p>Databases carried over from older versions with <code>pg_upgrade</code> or a dump can keep the old, permissive grant. Check with <code>\\dn+</code> and fix it yourself.</p>',
          code: `\\dn+ public

-- On PG 14 and older (or upgraded databases), close the hole manually:
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
ALTER SCHEMA public OWNER TO pg_database_owner;   -- PG 14+`,
          out: `                                       List of schemas
  Name  |       Owner       |           Access privileges            |      Description
--------+-------------------+----------------------------------------+------------------------
 public | pg_database_owner | pg_database_owner=UC/pg_database_owner+| standard public schema
        |                   | =U/pg_database_owner                   |
(1 row)`,
          tip: 'Read ACL strings like this: <code>grantee=privileges/grantor</code>. An empty grantee means PUBLIC. Letters: <code>r</code> SELECT, <code>a</code> INSERT, <code>w</code> UPDATE, <code>d</code> DELETE, <code>D</code> TRUNCATE, <code>x</code> REFERENCES, <code>t</code> TRIGGER, <code>m</code> MAINTAIN, <code>U</code> USAGE, <code>C</code> CREATE, <code>c</code> CONNECT, <code>T</code> TEMP, <code>X</code> EXECUTE.',
        },
        {
          h: 'Runbook: a least-privilege app setup',
          p: '<p>The pattern used by most teams: <b>group roles hold privileges, login roles hold passwords</b>.</p><ul><li><code>app_owner</code> owns the schema and every table. Only migrations run as it.</li><li><code>app_rw</code> can read and write rows but cannot run DDL. The application uses it.</li><li><code>app_ro</code> can only read. Analysts and BI tools use it.</li></ul><p>Run this as a superuser (or a role with <code>CREATEROLE</code> and <code>CREATEDB</code>):</p>',
          code: `-- 1. Group roles: no password, cannot log in
CREATE ROLE app_owner NOLOGIN;
CREATE ROLE app_rw    NOLOGIN;
CREATE ROLE app_ro    NOLOGIN;

-- 2. Login roles that inherit from a group
CREATE ROLE migrator LOGIN PASSWORD 'change-me-1' IN ROLE app_owner;
CREATE ROLE api      LOGIN PASSWORD 'change-me-2' IN ROLE app_rw CONNECTION LIMIT 100;
CREATE ROLE metabase LOGIN PASSWORD 'change-me-3' IN ROLE app_ro;

-- 3. Database: nobody connects unless we say so
CREATE DATABASE shop OWNER app_owner;
REVOKE ALL ON DATABASE shop FROM PUBLIC;
GRANT CONNECT ON DATABASE shop TO app_rw, app_ro;

\\c shop
-- 4. A dedicated schema owned by app_owner
CREATE SCHEMA app AUTHORIZATION app_owner;
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA app TO app_rw, app_ro;

-- 5. Privileges on objects that already exist
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA app TO app_rw;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA app TO app_rw;
GRANT SELECT ON ALL TABLES IN SCHEMA app TO app_ro;

-- 6. Privileges on objects created in the future (next section)
ALTER DEFAULT PRIVILEGES FOR ROLE app_owner IN SCHEMA app
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_rw;
ALTER DEFAULT PRIVILEGES FOR ROLE app_owner IN SCHEMA app
  GRANT USAGE, SELECT ON SEQUENCES TO app_rw;
ALTER DEFAULT PRIVILEGES FOR ROLE app_owner IN SCHEMA app
  GRANT SELECT ON TABLES TO app_ro;

-- 7. Convenience
ALTER ROLE api      SET search_path = app;
ALTER ROLE metabase SET search_path = app;
ALTER ROLE migrator SET role = 'app_owner';   -- objects it creates are owned by app_owner`,
          tip: 'Step 7’s last line matters. <code>migrator</code> inherits app_owner’s privileges, but a table it creates would be <b>owned by migrator</b>, so the default privileges “FOR ROLE app_owner” would not fire. Setting <code>role</code> (or running <code>SET ROLE app_owner;</code> at the top of each migration) makes app_owner the creator.',
        },
        {
          h: 'Default privileges: grants for tables that don’t exist yet',
          p: '<p><code>GRANT ... ON ALL TABLES IN SCHEMA</code> is a one-time action: it covers tables that exist <b>right now</b>. Next week’s migration creates a new table and the app gets <code>permission denied</code>.</p><p><code>ALTER DEFAULT PRIVILEGES</code> fixes that. It says: “whenever role X creates an object in schema Y, automatically grant Z”. It applies <b>only</b> to objects created by the role named in <code>FOR ROLE</code> (the current role if omitted). Inspect with <code>\\ddp</code>.</p>',
          code: `\\ddp`,
          out: `                 Default access privileges
   Owner   | Schema |   Type   |      Access privileges
-----------+--------+----------+------------------------------
 app_owner | app    | sequence | app_rw=rU/app_owner
 app_owner | app    | table    | app_ro=r/app_owner          +
           |        |          | app_rw=arwd/app_owner
(2 rows)`,
          tip: 'Also lock down functions: <code>ALTER DEFAULT PRIVILEGES FOR ROLE app_owner REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;</code> then grant EXECUTE only where needed. This matters most for <code>SECURITY DEFINER</code> functions.',
        },
        {
          h: 'Predefined roles: ready-made privilege bundles',
          p: '<p>Postgres ships roles you can grant instead of handing out superuser:</p><ul><li><code>pg_read_all_data</code> / <code>pg_write_all_data</code> (PG 14): read or write every table, view and sequence in every schema. Perfect for a backup user running <code>pg_dump</code>.</li><li><code>pg_monitor</code>: read all stats views and settings. Give it to monitoring agents like postgres_exporter. It includes <code>pg_read_all_settings</code>, <code>pg_read_all_stats</code> and <code>pg_stat_scan_tables</code>.</li><li><code>pg_signal_backend</code>: cancel or terminate other (non-superuser) sessions.</li><li><code>pg_checkpoint</code> (PG 15): run <code>CHECKPOINT</code>.</li><li><code>pg_create_subscription</code> and <code>pg_use_reserved_connections</code> (PG 16).</li><li><code>pg_maintain</code> (PG 17): VACUUM, ANALYZE, REINDEX, etc. on every table.</li><li><code>pg_signal_autovacuum_worker</code> (PG 18): stop autovacuum workers.</li><li><code>pg_read_server_files</code>, <code>pg_write_server_files</code>, <code>pg_execute_server_program</code>: effectively superuser. Avoid.</li></ul>',
          code: `CREATE ROLE backup LOGIN PASSWORD 'change-me';
GRANT pg_read_all_data TO backup;

CREATE ROLE dba_oncall LOGIN PASSWORD 'change-me';
GRANT pg_monitor, pg_signal_backend, pg_maintain TO dba_oncall;`,
        },
        {
          h: 'Inspecting and cleaning up',
          p: '<p>Use <code>\\dp table</code> to see table ACLs and the <code>has_*_privilege()</code> functions to ask “can role X do Y?”. To drop a role that owns objects, first move or drop what it owns. <code>REASSIGN OWNED</code> and <code>DROP OWNED</code> work <b>per database</b>, so run them in each database the role touched.</p>',
          code: `SELECT has_table_privilege('api', 'app.orders', 'DELETE')   AS api_can_delete,
       has_table_privilege('metabase', 'app.orders', 'UPDATE') AS bi_can_update,
       has_schema_privilege('api', 'app', 'CREATE')         AS api_can_ddl;

-- Remove an ex-employee's role
REASSIGN OWNED BY bob TO app_owner;   -- in every database bob used
DROP OWNED BY bob;                     -- revokes his remaining grants
DROP ROLE bob;`,
          out: ` api_can_delete | bi_can_update | api_can_ddl
----------------+---------------+-------------
 t              | f             | f
(1 row)`,
        },
      ],
      gotchas: [
        'Granting on a table is not enough: the role also needs <code>USAGE</code> on the schema and <code>CONNECT</code> on the database. Missing schema USAGE shows up as <code>permission denied for schema app</code>.',
        'Inserts into a <code>serial</code> column also need <code>USAGE</code> on its sequence. Forgetting <code>GRANT USAGE ON ALL SEQUENCES</code> gives <code>permission denied for sequence orders_id_seq</code>.',
        '<code>ALTER DEFAULT PRIVILEGES</code> only fires for objects created by the role it names. If migrations run as a different login role, the new tables get no grants.',
        'The app connecting as the table owner can <code>DROP TABLE</code>, <code>TRUNCATE</code>, and bypass row-level security. Owner should never be the runtime role.',
        '<code>DROP ROLE</code> fails with <code>role "bob" cannot be dropped because some objects depend on it</code> until you run <code>REASSIGN OWNED</code>/<code>DROP OWNED</code> in every database.',
      ],
      tryit: [
        {
          task: 'Create a group role <code>reporting</code> and a login role <code>jane</code> in it. Give the group read-only access to every current and future table in schema <code>public</code> created by your own role.',
          hint: 'You need GRANT on ALL TABLES plus ALTER DEFAULT PRIVILEGES.',
          sol: `CREATE ROLE reporting NOLOGIN;
CREATE ROLE jane LOGIN PASSWORD 'pw' IN ROLE reporting;
GRANT USAGE ON SCHEMA public TO reporting;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO reporting;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO reporting;`,
        },
        {
          task: 'Prove it works: as <code>jane</code>, try to SELECT and then DELETE from a table. Use <code>SET ROLE</code> instead of reconnecting.',
          hint: 'A superuser can SET ROLE to any role. RESET ROLE goes back.',
          sol: `CREATE TABLE IF NOT EXISTS products (id int PRIMARY KEY, name text);
INSERT INTO products VALUES (1, 'Mug') ON CONFLICT DO NOTHING;
SET ROLE jane;
SELECT * FROM products;        -- works
DELETE FROM products;          -- ERROR: permission denied for table products
RESET ROLE;`,
        },
        {
          task: 'Give <code>jane</code> access to only the <code>id</code> and <code>name</code> columns of a <code>customers</code> table, then show that <code>SELECT *</code> fails.',
          sol: `CREATE TABLE customers (id int PRIMARY KEY, name text, phone text);
REVOKE ALL ON customers FROM reporting;
GRANT SELECT (id, name) ON customers TO jane;
SET ROLE jane;
SELECT id, name FROM customers;  -- works
SELECT * FROM customers;         -- ERROR: permission denied for table customers
RESET ROLE;`,
        },
      ],
      quiz: [
        {
          q: 'What is the difference between CREATE USER and CREATE ROLE?',
          opts: ['Users are per-database, roles are cluster-wide', 'CREATE USER adds LOGIN by default; otherwise they are the same', 'Only roles can be members of groups', 'Users cannot own objects'],
          a: 1,
          why: 'There is only one kind of object, the role. CREATE USER is an alias for CREATE ROLE ... LOGIN. All roles are cluster-wide and can own objects and join groups.',
        },
        {
          q: 'You ran GRANT SELECT ON ALL TABLES IN SCHEMA app TO app_ro last month. A table created yesterday is not readable by app_ro. Why?',
          opts: ['GRANT ON ALL TABLES expires after 30 days', 'It only covered tables that existed at the time; you need ALTER DEFAULT PRIVILEGES', 'app_ro needs CREATE on the schema', 'The new table needs to be VACUUMed first'],
          a: 1,
          why: 'GRANT ... ON ALL TABLES is a one-shot loop over existing tables. Future tables need ALTER DEFAULT PRIVILEGES for the role that creates them.',
        },
        {
          q: 'On a fresh PostgreSQL 17 database, a non-owner role runs CREATE TABLE public.t (id int). What happens?',
          opts: ['It succeeds, public is open to all', 'ERROR: permission denied for schema public', 'The table is created in pg_temp instead', 'It succeeds but nobody else can see it'],
          a: 1,
          why: 'Since PG 15, PUBLIC only has USAGE on the public schema; CREATE belongs to pg_database_owner (the database owner).',
        },
        {
          q: 'Which predefined role is the best fit for a backup account that runs pg_dump of all tables?',
          opts: ['pg_monitor', 'pg_read_all_data', 'pg_read_server_files', 'pg_database_owner'],
          a: 1,
          why: 'pg_read_all_data grants SELECT on everything (and USAGE on all schemas) without superuser. pg_monitor only covers stats; pg_read_server_files reads files on the server host.',
        },
      ],
      keywords: ['CREATE ROLE', 'GRANT', 'REVOKE', 'ALTER DEFAULT PRIVILEGES', 'pg_read_all_data', 'pg_monitor', 'pg_database_owner', 'least privilege', 'REASSIGN OWNED'],
      docs: [
        ['Database Roles', 'https://www.postgresql.org/docs/current/user-manag.html'],
        ['Privileges', 'https://www.postgresql.org/docs/current/ddl-priv.html'],
        ['Predefined Roles', 'https://www.postgresql.org/docs/current/predefined-roles.html'],
      ],
      related: ['rls', 'auth-hba', 'cluster-db-schema', 'managed-postgres'],
    },

    // ------------------------------------------------------------------
    {
      id: 'rls',
      stage: 'ops',
      level: 3,
      e: '🛡️',
      title: 'Row-Level Security — per-row access rules',
      one: 'Row-Level Security (RLS) attaches policies to a table so each query automatically sees and changes only the rows the current user or tenant is allowed to.',
      why: 'In a multi-tenant SaaS app, a single forgotten <code>WHERE tenant_id = ?</code> leaks one customer’s data to another. RLS moves that filter into the database, so it is applied to every query, from every code path, every time.',
      analogy: { e: '🏨', t: 'A hotel key card: the same corridor (table) for everyone, but your card only opens your own room (rows). You don’t have to remember which doors are yours; the lock decides.' },
      sections: [
        {
          h: 'Turning RLS on',
          p: '<p>RLS is off by default. <code>ALTER TABLE ... ENABLE ROW LEVEL SECURITY</code> turns it on for one table. From then on, every normal query against that table is filtered by its <b>policies</b>.</p><p>If RLS is enabled but there are <b>no policies</b>, the default is <b>deny</b>: SELECT returns zero rows and INSERT/UPDATE/DELETE affect nothing or fail. Regular GRANTs still apply first; RLS only narrows what a permitted query can touch.</p>',
          code: `CREATE TABLE notes (
  id      bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  owner   text NOT NULL DEFAULT current_user,
  body    text NOT NULL
);
GRANT SELECT, INSERT, UPDATE, DELETE ON notes TO PUBLIC;

ALTER TABLE notes ENABLE ROW LEVEL SECURITY;

-- Each role sees and writes only its own notes
CREATE POLICY own_notes ON notes
  USING (owner = current_user);`,
        },
        {
          h: 'CREATE POLICY: USING vs WITH CHECK',
          p: '<p>A policy has up to two expressions:</p><ul><li><code>USING (...)</code> decides which <b>existing</b> rows are visible (SELECT) or can be targeted (UPDATE, DELETE). Rows that fail are silently skipped.</li><li><code>WITH CHECK (...)</code> decides which <b>new</b> row versions may be written (INSERT, and the result of UPDATE). Rows that fail raise an error.</li></ul><p>If a policy for <code>ALL</code> or <code>UPDATE</code> has only <code>USING</code>, that expression is reused as the <code>WITH CHECK</code>.</p><p>Other clauses: <code>FOR ALL | SELECT | INSERT | UPDATE | DELETE</code> picks the commands, <code>TO role</code> picks who it applies to (default <code>PUBLIC</code>), and <code>AS PERMISSIVE | RESTRICTIVE</code> picks how policies combine. Permissive policies (default) are <b>OR</b>ed together; restrictive ones are <b>AND</b>ed on top. A table needs at least one permissive policy to return anything.</p>',
          code: `-- Everyone can read published articles; authors can read their drafts too
CREATE POLICY read_published ON articles FOR SELECT
  USING (status = 'published');
CREATE POLICY read_own ON articles FOR SELECT
  USING (author = current_user);

-- Authors can only insert rows that name themselves as author
CREATE POLICY insert_own ON articles FOR INSERT
  WITH CHECK (author = current_user);

-- Extra rule that applies on top of everything: never show soft-deleted rows
CREATE POLICY hide_deleted ON articles AS RESTRICTIVE
  USING (deleted_at IS NULL);`,
          tip: 'UPDATE needs a row to pass USING (to be found) <b>and</b> the new version to pass WITH CHECK. That is how you stop a user from moving a row to another tenant by updating <code>tenant_id</code>.',
        },
        {
          h: 'Runbook: multi-tenant isolation with a session variable',
          p: '<p>Web apps usually connect with one shared role, so <code>current_user</code> does not identify the customer. Instead, the app stores the tenant id in a <b>custom setting</b> at the start of each transaction, and the policy reads it with <code>current_setting()</code>. Custom settings need a dot in the name, like <code>app.tenant_id</code>.</p>',
          code: `CREATE TABLE tenants (id bigint PRIMARY KEY, name text NOT NULL);
CREATE TABLE invoices (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id  bigint NOT NULL REFERENCES tenants (id)
             DEFAULT NULLIF(current_setting('app.tenant_id', true), '')::bigint,
  amount     numeric(12,2) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON invoices (tenant_id, created_at);   -- policies need an index!

ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices FORCE ROW LEVEL SECURITY;      -- apply to the owner too

CREATE POLICY tenant_isolation ON invoices
  USING      (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::bigint)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::bigint);

GRANT SELECT, INSERT, UPDATE, DELETE ON invoices TO app_rw;

-- What the application does for every request:
BEGIN;
SELECT set_config('app.tenant_id', '42', true);   -- true = local to this transaction
SELECT count(*) FROM invoices;                    -- only tenant 42's rows
INSERT INTO invoices (amount) VALUES (99.00);     -- tenant_id defaults to 42
INSERT INTO invoices (tenant_id, amount) VALUES (7, 1.00);
COMMIT;`,
          out: `ERROR:  new row violates row-level security policy for table "invoices"`,
          tip: 'Use <code>set_config(\'app.tenant_id\', $1, true)</code> from application code: plain <code>SET LOCAL</code> cannot take a bind parameter, which tempts people into string concatenation (SQL injection). The transaction-local form is also what keeps the value from leaking to the next client when you use PgBouncer in transaction mode.',
        },
        {
          h: 'Who bypasses RLS',
          p: '<ul><li><b>Superusers</b> and roles with <code>BYPASSRLS</code> always skip policies.</li><li>The <b>table owner</b> skips policies too, unless you run <code>ALTER TABLE ... FORCE ROW LEVEL SECURITY</code>.</li><li><b>Views</b> run with the privileges of the view <b>owner</b> by default, so if the owner bypasses RLS, everyone reading the view does too. Since PG 15, create the view <code>WITH (security_invoker = true)</code> so the caller’s policies apply.</li><li><code>SECURITY DEFINER</code> functions run as their owner, with the owner’s RLS behaviour.</li><li>RLS does not apply to <code>TRUNCATE</code>, or to the internal checks for foreign keys and unique constraints.</li></ul>',
          code: `CREATE VIEW recent_invoices WITH (security_invoker = true) AS
  SELECT * FROM invoices WHERE created_at > now() - interval '30 days';

-- Which roles bypass RLS?
SELECT rolname FROM pg_roles WHERE rolsuper OR rolbypassrls;`,
        },
        {
          h: 'Performance',
          p: '<p>A policy expression is added to every query as an extra <code>WHERE</code> condition, so it must be cheap and indexable:</p><ul><li><b>Index the column</b> the policy filters on, usually as the <b>first</b> column of composite indexes (<code>(tenant_id, created_at)</code>).</li><li>Comparing a column to <code>current_setting(...)</code> is fine: it is a stable function, so the planner can use it in an index scan.</li><li>For expensive lookups (a membership subquery, a JWT-parsing function), wrap them in a scalar subquery like <code>tenant_id = (SELECT my_tenant())</code>. The planner computes it once as an <b>InitPlan</b> instead of once per row.</li><li>Your own functions in a query’s WHERE clause that are not marked <code>LEAKPROOF</code> run <b>after</b> the policy filter (so they can’t peek at hidden rows). That can block index use for those conditions.</li><li>Always check with <code>EXPLAIN</code> while the setting is active.</li></ul>',
          code: `BEGIN;
SELECT set_config('app.tenant_id', '42', true);
EXPLAIN SELECT * FROM invoices WHERE created_at > now() - interval '7 days';
ROLLBACK;`,
          out: `                                         QUERY PLAN
--------------------------------------------------------------------------------------------
 Index Scan using invoices_tenant_id_created_at_idx on invoices  (cost=0.30..8.33 rows=1 width=34)
   Index Cond: ((tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ''::text))::bigint) AND (created_at > (now() - '7 days'::interval)))
(2 rows)`,
        },
        {
          h: 'Testing and debugging policies',
          p: '<p>Test as the real application role, never as a superuser (you would bypass everything). <code>\\d+ table</code> and the <code>pg_policies</code> view list the policies. Setting <code>row_security = off</code> makes a query <b>error</b> instead of silently filtering, which is handy to prove a role is subject to RLS. <code>pg_dump</code> uses this too: it fails rather than producing a partial backup, unless you pass <code>--enable-row-security</code>.</p>',
          code: `SELECT policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies WHERE tablename = 'invoices';

SET ROLE api;                         -- a member of app_rw
SELECT count(*) FROM invoices;        -- 0: no tenant set, NULL matches nothing
RESET ROLE;`,
          out: `    policyname    | permissive |  roles   | cmd |                                  qual                                  | with_check
------------------+------------+----------+-----+------------------------------------------------------------------------+-----------
 tenant_isolation | PERMISSIVE | {public} | ALL | (tenant_id = (NULLIF(current_setting('app.tenant_id'::text, true), ... | ...
(1 row)`,
        },
      ],
      gotchas: [
        'Testing as a superuser or as the table owner shows every row, so the policy looks “broken” or, worse, looks fine. Use <code>SET ROLE app_user</code> and <code>FORCE ROW LEVEL SECURITY</code>.',
        'After a custom setting has been set once in a session, it reverts to an <b>empty string</b>, not NULL, when the transaction ends. <code>current_setting(\'app.tenant_id\', true)::bigint</code> then fails with <code>invalid input syntax for type bigint: ""</code>. Wrap it in <code>NULLIF(..., \'\')</code>.',
        'Using session-level <code>SET app.tenant_id</code> behind a transaction-mode pooler leaks the tenant to whichever client gets the connection next. Use <code>SET LOCAL</code> / <code>set_config(..., true)</code> inside a transaction.',
        'Unique constraints and foreign keys are checked without RLS. A user can learn that a hidden row exists because their insert fails with a duplicate-key error.',
        'Views created by a superuser or owner bypass the policies of the underlying table unless they use <code>security_invoker = true</code> (PG 15+).',
      ],
      tryit: [
        {
          task: 'Create a <code>docs</code> table with a <code>tenant_id</code> column, enable RLS with a tenant policy based on <code>app.tenant_id</code>, add rows for tenants 1 and 2 (as superuser), then show that a normal role sees only tenant 1 rows after setting the variable.',
          hint: 'Create a test role with SELECT on the table and use SET ROLE.',
          sol: `CREATE TABLE docs (id int PRIMARY KEY, tenant_id int NOT NULL, title text);
INSERT INTO docs VALUES (1, 1, 'Plan A'), (2, 2, 'Plan B'), (3, 1, 'Budget');
ALTER TABLE docs ENABLE ROW LEVEL SECURITY;
CREATE POLICY t ON docs
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::int);
CREATE ROLE tester NOLOGIN;
GRANT SELECT, INSERT, UPDATE ON docs TO tester;
BEGIN;
SET LOCAL ROLE tester;
SELECT set_config('app.tenant_id', '1', true);
SELECT * FROM docs;   -- rows 1 and 3 only
ROLLBACK;`,
        },
        {
          task: 'As <code>tester</code> with tenant 1, try to move document 1 to tenant 2 with an UPDATE. What happens and why?',
          sol: `BEGIN;
SET LOCAL ROLE tester;
SELECT set_config('app.tenant_id', '1', true);
UPDATE docs SET tenant_id = 2 WHERE id = 1;
-- ERROR: new row violates row-level security policy for table "docs"
-- The policy has only USING, so it doubles as WITH CHECK for the new row.
ROLLBACK;`,
        },
        {
          task: 'Add a RESTRICTIVE policy that hides rows whose title starts with <code>Draft</code>, then check that tenant 1 can no longer see such a row.',
          sol: `INSERT INTO docs VALUES (4, 1, 'Draft roadmap');
CREATE POLICY no_drafts ON docs AS RESTRICTIVE
  USING (title NOT LIKE 'Draft%');
BEGIN;
SET LOCAL ROLE tester;
SELECT set_config('app.tenant_id', '1', true);
SELECT * FROM docs;   -- rows 1 and 3, not 4
ROLLBACK;`,
        },
      ],
      quiz: [
        {
          q: 'RLS is enabled on a table but no policies exist. What does a normal user see on SELECT?',
          opts: ['All rows', 'Zero rows', 'An error: no policy defined', 'Only rows they inserted'],
          a: 1,
          why: 'With RLS enabled and no policy, the default is deny: queries return no rows. The table owner and superusers are the exceptions.',
        },
        {
          q: 'Which clause stops a user from INSERTing a row for another tenant?',
          opts: ['USING', 'WITH CHECK', 'FOR SELECT', 'AS PERMISSIVE'],
          a: 1,
          why: 'WITH CHECK validates new row versions written by INSERT and UPDATE. USING filters existing rows that are read, updated or deleted.',
        },
        {
          q: 'Why use set_config(\'app.tenant_id\', $1, true) instead of SET app.tenant_id = ... in a pooled app?',
          opts: ['set_config is faster', 'It is transaction-local and accepts bind parameters, so it neither leaks to the next client nor invites SQL injection', 'SET does not work with custom settings', 'set_config bypasses RLS'],
          a: 1,
          why: 'The third argument true makes it local to the transaction (like SET LOCAL), and as a function it takes parameters. Session-level SET would stick to the pooled connection.',
        },
        {
          q: 'Two PERMISSIVE policies and one RESTRICTIVE policy apply to a SELECT. Which rows are visible?',
          opts: ['Rows passing all three', 'Rows passing either permissive policy AND the restrictive one', 'Rows passing any of the three', 'Only rows passing the restrictive policy'],
          a: 1,
          why: 'Permissive policies are combined with OR; restrictive policies are ANDed onto that result.',
        },
        {
          q: 'The table owner queries a table with RLS enabled and sees every row. How do you make policies apply to the owner?',
          opts: ['GRANT RLS TO owner', 'ALTER TABLE ... FORCE ROW LEVEL SECURITY', 'ALTER ROLE owner NOBYPASSRLS has no effect, so you must change owners', 'SET row_security = on'],
          a: 1,
          why: 'Owners bypass RLS by default. FORCE ROW LEVEL SECURITY makes policies apply to the owner as well (superusers and BYPASSRLS roles still bypass).',
        },
      ],
      keywords: ['ENABLE ROW LEVEL SECURITY', 'CREATE POLICY', 'USING', 'WITH CHECK', 'FORCE ROW LEVEL SECURITY', 'BYPASSRLS', 'current_setting', 'security_invoker', 'multi-tenant'],
      docs: [
        ['Row Security Policies', 'https://www.postgresql.org/docs/current/ddl-rowsecurity.html'],
        ['CREATE POLICY', 'https://www.postgresql.org/docs/current/sql-createpolicy.html'],
      ],
      related: ['roles-privileges', 'schema-design', 'connection-pooling', 'views'],
    },

    // ------------------------------------------------------------------
    {
      id: 'auth-hba',
      stage: 'ops',
      level: 2,
      e: '🚪',
      title: 'Authentication — pg_hba.conf, SCRAM, TLS and OAuth',
      one: '<code>pg_hba.conf</code> is the bouncer at the door: for each incoming connection it picks the first matching rule and uses that rule’s method to check who you are.',
      why: 'A single <code>trust</code> line or a missing <code>hostssl</code> can expose your whole database to the network. Understanding these few files is also how you fix the most common onboarding error: <code>no pg_hba.conf entry for host</code>.',
      analogy: { e: '🛂', t: 'Passport control with a list of lanes. Your lane depends on where you came from and who you say you are; the officer at the first matching lane decides which documents to check. Nobody walks over to the next lane if the first one says no.' },
      sections: [
        {
          h: 'The path of a connection',
          p: '<ol><li><b>Network</b>: the server must listen on that address. <code>listen_addresses</code> defaults to <code>localhost</code>; set it to <code>\'*\'</code> or a specific IP to accept remote connections (needs a <b>restart</b>). Default port is 5432.</li><li><b>pg_hba.conf</b> (host-based authentication): Postgres reads rules top to bottom and uses the <b>first</b> rule whose connection type, database, user and client address match. There is no fall-through: if that rule’s check fails, the connection is rejected.</li><li><b>Method</b>: the matched rule says how to authenticate (password, certificate, OS user, ...).</li><li><b>Privileges</b>: finally the role needs <code>CONNECT</code> on the database.</li></ol><p>The file lives in the data directory by default; <code>SHOW hba_file;</code> tells you where. Changes need a <b>reload</b>, not a restart.</p>',
          code: `SHOW hba_file;
SHOW listen_addresses;
SELECT pg_reload_conf();   -- after editing pg_hba.conf`,
        },
        {
          h: 'Line format',
          p: '<p>Each line is <code>TYPE  DATABASE  USER  ADDRESS  METHOD  [OPTIONS]</code>.</p><ul><li><b>TYPE</b>: <code>local</code> (Unix socket), <code>host</code> (TCP, with or without TLS), <code>hostssl</code> (TCP with TLS only), <code>hostnossl</code>, <code>hostgssenc</code>/<code>hostnogssenc</code> (GSSAPI encryption).</li><li><b>DATABASE</b>: a name, a comma list, <code>all</code>, <code>sameuser</code>, <code>samerole</code>, or <code>replication</code> (physical replication connections; it does <b>not</b> match a database called “replication”).</li><li><b>USER</b>: a role name, <code>all</code>, or <code>+group</code> meaning “any member of role group”.</li><li><b>ADDRESS</b> (not for local): CIDR like <code>10.0.1.0/24</code>, a host name, <code>samehost</code>, <code>samenet</code>.</li></ul>',
          code: `# TYPE   DATABASE     USER         ADDRESS          METHOD
local    all          postgres                      peer
local    all          all                           peer
host     all          all          127.0.0.1/32     scram-sha-256
host     all          all          ::1/128          scram-sha-256
hostssl  shop         api          10.0.1.0/24      scram-sha-256
hostssl  shop         +app_ro      10.0.2.0/24      scram-sha-256
hostssl  replication  replicator   10.0.3.11/32     scram-sha-256
host     all          all          0.0.0.0/0        reject
host     all          all          ::/0             reject`,
          lang: 'conf',
          tip: 'Put specific rules first and a catch-all <code>reject</code> last. Because only the first match counts, a broad rule near the top silently shadows everything below it.',
        },
        {
          h: 'Authentication methods',
          p: '<ul><li><code>scram-sha-256</code>: the right default for passwords. A challenge-response protocol; the server stores only a salted verifier, and the password never crosses the wire.</li><li><code>md5</code>: legacy password hashing, weak by modern standards. <b>Deprecated in PG 18</b>: setting an MD5 password now emits a warning, and support will be removed in a future release. If a rule says <code>md5</code> but the role’s stored password is SCRAM, Postgres uses SCRAM automatically, which makes migration painless.</li><li><code>password</code>: sends the password in clear text. Only acceptable over TLS, and even then avoid.</li><li><code>peer</code>: for <code>local</code> connections, trusts the operating-system user name (OS user <code>postgres</code> → role <code>postgres</code>). <code>ident</code> is the TCP equivalent and is rarely a good idea.</li><li><code>cert</code>: the client presents a TLS certificate; its CN must match the role name (or a mapping).</li><li><code>gss</code>/<code>sspi</code> (Kerberos, Active Directory), <code>ldap</code>, <code>pam</code>, <code>radius</code>: delegate to an external system.</li><li><code>oauth</code> (PG 18): bearer tokens from an OAuth 2.0 / OpenID Connect provider.</li><li><code>trust</code>: anyone who matches is let in <b>without a password</b> as any role they name. Only for throwaway local dev boxes.</li><li><code>reject</code>: always deny.</li></ul>',
          code: `-- Find roles still using MD5 hashes (superuser only)
SELECT rolname FROM pg_authid WHERE rolpassword LIKE 'md5%';

-- Migrate: make sure new hashes are SCRAM (default since PG 14), then reset each password
SHOW password_encryption;      -- scram-sha-256
\\password api`,
        },
        {
          h: 'Runbook: open Postgres safely to an app subnet',
          p: '<ol><li>Listen on the private interface only.</li><li>Turn on TLS.</li><li>Add a <code>hostssl</code> rule for exactly the database, role and subnet.</li><li>Restart (for <code>listen_addresses</code>) or reload (for the rest).</li><li>Verify with <code>pg_hba_file_rules</code> and a real connection.</li><li>Also restrict the port at the firewall or security group. pg_hba is a second line of defence, not the first.</li></ol>',
          code: `# postgresql.conf
listen_addresses = 'localhost,10.0.0.11'   # restart required
ssl = on                                   # reload is enough
ssl_cert_file = 'server.crt'
ssl_key_file  = 'server.key'
ssl_min_protocol_version = 'TLSv1.2'
password_encryption = scram-sha-256

# pg_hba.conf
hostssl  shop  api  10.0.1.0/24  scram-sha-256`,
          lang: 'conf',
        },
        {
          h: 'TLS from the client side',
          p: '<p>The libpq <code>sslmode</code> connection parameter decides how strict the client is. The default, <code>prefer</code>, quietly falls back to plain text and does not check the server’s identity, so it does not protect against a man-in-the-middle.</p><ul><li><code>require</code>: encrypt, but don’t verify the server certificate.</li><li><code>verify-ca</code>: the certificate must be signed by a CA you trust.</li><li><code>verify-full</code>: also check the host name matches. Use this in production.</li></ul><p>PG 16 added <code>sslrootcert=system</code> to trust the operating system’s CA store (it implies verify-full). PG 17 added <code>sslnegotiation=direct</code>, which starts TLS immediately and saves a round trip. For mutual TLS, add <code>clientcert=verify-full</code> to a rule, or use the <code>cert</code> method.</p>',
          code: `psql "host=db.internal.example.com dbname=shop user=api sslmode=verify-full sslrootcert=/etc/ssl/certs/db-ca.pem"

# Check what the session actually negotiated
psql "host=db.internal.example.com dbname=shop user=api sslmode=verify-full" \\
  -c "SELECT ssl, version, cipher FROM pg_stat_ssl WHERE pid = pg_backend_pid();"`,
          lang: 'sh',
          out: ` ssl | version |         cipher
-----+---------+------------------------
 t   | TLSv1.3 | TLS_AES_256_GCM_SHA384
(1 row)`,
        },
        {
          h: 'Newer features: regex & includes (PG 16), OAuth (PG 18)',
          p: '<p><b>PG 16</b> lets the DATABASE and USER fields hold <b>regular expressions</b> (start the value with <code>/</code>) and adds <code>include</code>, <code>include_if_exists</code> and <code>include_dir</code> directives to <code>pg_hba.conf</code> and <code>pg_ident.conf</code>. Handy when config management tools drop per-team files into a directory.</p><p><b>PG 18</b> adds the <code>oauth</code> method. The client gets a token from your identity provider (libpq supports the device-authorization flow with <code>oauth_issuer</code> and <code>oauth_client_id</code>). The server checks the token with a <b>validator module</b> loaded through <code>oauth_validator_libraries</code>. Core Postgres does not ship a validator; it comes from your provider or a third-party extension.</p><p><code>pg_ident.conf</code> maps external names (OS users, certificate CNs, token identities) to roles via the <code>map=</code> option.</p>',
          code: `# pg_hba.conf (PG 16+): any role ending in _ro, from the BI subnet
hostssl  analytics  /^.*_ro$  10.0.2.0/24  scram-sha-256
include_dir hba.d                # per-team rule files

# PG 18 OAuth
hostssl  all  all  0.0.0.0/0  oauth  issuer="https://login.example.com" scope="openid postgres" map=oidc

# Peer auth with a mapping: OS user "deploy" may log in as role app_owner
local    shop  app_owner      peer  map=deploymap

# pg_ident.conf
# MAPNAME    SYSTEM-USERNAME   PG-USERNAME
deploymap    deploy            app_owner`,
          lang: 'conf',
        },
        {
          h: 'Debugging connection failures',
          p: '<p>The <code>pg_hba_file_rules</code> view shows how Postgres parsed the file, with an <code>error</code> column for bad lines. Read the error message carefully: it tells you exactly which host, user, database and encryption state were tried.</p>',
          code: `SELECT rule_number, type, database, user_name, address, auth_method, error
FROM pg_hba_file_rules;`,
          out: ` rule_number |  type   |   database    |  user_name   |  address  |  auth_method  | error
-------------+---------+---------------+--------------+-----------+---------------+-------
           1 | local   | {all}         | {postgres}   |           | peer          |
           2 | local   | {all}         | {all}        |           | peer          |
           3 | host    | {all}         | {all}        | 127.0.0.1 | scram-sha-256 |
           4 | hostssl | {shop}        | {api}        | 10.0.1.0  | scram-sha-256 |
           5 | hostssl | {replication} | {replicator} | 10.0.3.11 | scram-sha-256 |
(5 rows)`,
          tip: '<code>FATAL: no pg_hba.conf entry for host "10.0.5.9", user "api", database "shop", no encryption</code> means no rule matched (here, probably because the client did not use TLS and only <code>hostssl</code> rules exist). <code>FATAL: password authentication failed for user "api"</code> means a rule matched but the password was wrong, or the role has no password.',
        },
      ],
      gotchas: [
        'Order matters and only the first match is used. A <code>host all all 0.0.0.0/0 reject</code> placed above your app rule blocks the app.',
        'Editing pg_hba.conf does nothing until you reload (<code>SELECT pg_reload_conf();</code> or <code>pg_ctl reload</code>). Changing <code>listen_addresses</code> needs a full restart.',
        '<code>trust</code> on a <code>host</code> line lets anyone on that network log in as <code>postgres</code> with no password. Docker images with <code>POSTGRES_HOST_AUTH_METHOD=trust</code> are a common way this reaches production.',
        'Default client <code>sslmode=prefer</code> does not verify the server and silently falls back to unencrypted. Use <code>verify-full</code>.',
        'Switching a rule from <code>md5</code> to <code>scram-sha-256</code> before re-setting passwords locks out every role whose stored hash is still MD5.',
      ],
      tryit: [
        {
          task: 'Find your pg_hba.conf, list its parsed rules, and identify which rule your current psql session matched.',
          hint: 'pg_hba_file_rules shows the rules; inet_client_addr() is NULL for a Unix-socket connection.',
          sol: `SHOW hba_file;
SELECT rule_number, type, database, user_name, address, auth_method
FROM pg_hba_file_rules;
SELECT inet_client_addr(), current_user, current_database();
-- NULL address => you came in through a "local" rule`,
        },
        {
          task: 'Check whether any role still has an MD5 password hash and which password_encryption is active.',
          sol: `SHOW password_encryption;
SELECT rolname, left(rolpassword, 14) AS hash_prefix
FROM pg_authid WHERE rolpassword IS NOT NULL;
-- 'SCRAM-SHA-256$...' is good; 'md5...' needs a password reset`,
        },
        {
          task: 'Check whether your current connection is encrypted.',
          sol: `SELECT ssl, version, cipher FROM pg_stat_ssl WHERE pid = pg_backend_pid();`,
        },
      ],
      quiz: [
        {
          q: 'A connection matches line 3 of pg_hba.conf, and the password is wrong. Line 7 would have used trust. What happens?',
          opts: ['Postgres tries line 7 and lets the user in', 'The connection is rejected; only the first matching line is used', 'Postgres asks again with line 7’s method', 'It depends on the client'],
          a: 1,
          why: 'pg_hba.conf has no fall-through. The first rule matching type, database, user and address decides, and if its check fails the connection fails.',
        },
        {
          q: 'Which method should you use for password logins on PostgreSQL 17/18?',
          opts: ['md5', 'password', 'scram-sha-256', 'trust'],
          a: 2,
          why: 'SCRAM-SHA-256 is the modern challenge-response method. md5 is deprecated in PG 18, password sends clear text, and trust checks nothing.',
        },
        {
          q: 'What does the DATABASE value replication match?',
          opts: ['A database named replication', 'Physical replication connections such as pg_basebackup and standbys', 'All databases that have publications', 'Logical replication subscribers only'],
          a: 1,
          why: 'The keyword matches physical replication connections. Logical replication connects to a real database name, so it uses normal rules.',
        },
        {
          q: 'You changed listen_addresses from localhost to *. Remote clients still cannot connect. What did you probably forget?',
          opts: ['SELECT pg_reload_conf()', 'Restart the server', 'VACUUM pg_hba', 'GRANT CONNECT TO PUBLIC'],
          a: 1,
          why: 'listen_addresses has context postmaster, so it only takes effect after a restart. pg_hba.conf changes need only a reload.',
        },
      ],
      keywords: ['pg_hba.conf', 'scram-sha-256', 'md5', 'peer', 'hostssl', 'sslmode', 'listen_addresses', 'pg_ident.conf', 'oauth'],
      docs: [
        ['The pg_hba.conf File', 'https://www.postgresql.org/docs/current/auth-pg-hba-conf.html'],
        ['Authentication Methods', 'https://www.postgresql.org/docs/current/auth-methods.html'],
        ['Secure TCP/IP Connections with SSL', 'https://www.postgresql.org/docs/current/ssl-tcp.html'],
      ],
      related: ['roles-privileges', 'config-files', 'install', 'managed-postgres'],
    },

    // ------------------------------------------------------------------
    {
      id: 'config-files',
      stage: 'ops',
      level: 2,
      e: '🎛️',
      title: 'Configuration — postgresql.conf, ALTER SYSTEM, reload vs restart',
      one: 'Postgres has about 350 settings; they come from config files, ALTER SYSTEM, per-database and per-role defaults, and per-session SET, and each setting declares whether a change needs a reload, a restart or just a new session.',
      why: 'Knowing <b>where</b> a value came from and <b>what it takes</b> to change it saves you from restarting production for nothing, or from editing a file that is silently overridden by another one.',
      analogy: { e: '🧥', t: 'Layers of clothing. The building’s heating (postgresql.conf) sets the base; your department can turn it up (ALTER DATABASE); you can put on a jumper (ALTER ROLE); and for one meeting you can take your jacket off (SET LOCAL). The outermost layer wins.' },
      sections: [
        {
          h: 'Where the files are',
          p: '<p>Three files control a cluster: <code>postgresql.conf</code> (server settings), <code>pg_hba.conf</code> (who may connect) and <code>pg_ident.conf</code> (user-name maps). On most installs they sit in the data directory; Debian and Ubuntu put them in <code>/etc/postgresql/&lt;version&gt;/main/</code>. Never guess, ask the server:</p>',
          code: `SHOW config_file;
SHOW hba_file;
SHOW data_directory;`,
          out: `               config_file
-----------------------------------------
 /etc/postgresql/18/main/postgresql.conf
(1 row)`,
        },
        {
          h: 'postgresql.conf syntax',
          p: '<p>One <code>name = value</code> per line, <code>#</code> for comments. Values can carry units: memory in <code>kB</code>, <code>MB</code>, <code>GB</code>, <code>TB</code> (base 1024); time in <code>us</code>, <code>ms</code>, <code>s</code>, <code>min</code>, <code>h</code>, <code>d</code>. Strings go in single quotes. If a setting appears twice, the <b>last one wins</b>. <code>include</code>, <code>include_if_exists</code> and <code>include_dir</code> pull in other files, which is a tidy way to keep your changes separate from the long default file.</p>',
          code: `# postgresql.conf
listen_addresses = 'localhost,10.0.0.11'
max_connections = 200
shared_buffers = 4GB
work_mem = 16MB
log_min_duration_statement = 500ms
timezone = 'UTC'

include_dir = 'conf.d'          # e.g. conf.d/10-memory.conf, conf.d/20-logging.conf`,
          lang: 'conf',
        },
        {
          h: 'ALTER SYSTEM and postgresql.auto.conf',
          p: '<p><code>ALTER SYSTEM SET name = value</code> writes the setting into <code>postgresql.auto.conf</code> in the data directory. That file is read <b>after</b> postgresql.conf, so it wins. It still needs a reload or restart to take effect. <code>ALTER SYSTEM RESET name</code> removes the line again. Don’t hand-edit postgresql.auto.conf while the server runs.</p><p>Some teams manage config only through files (Ansible, Puppet, Kubernetes operators) and don’t want ALTER SYSTEM to create a second source of truth. <b>PG 17</b> added <code>allow_alter_system = off</code> to disable it.</p>',
          code: `ALTER SYSTEM SET log_min_duration_statement = '250ms';
SELECT pg_reload_conf();
SHOW log_min_duration_statement;

ALTER SYSTEM RESET log_min_duration_statement;   -- back to the file's value
SELECT pg_reload_conf();`,
          out: ` log_min_duration_statement
----------------------------
 250ms
(1 row)`,
          tip: 'Classic trap: you edit postgresql.conf, reload, and nothing changes, because someone ran ALTER SYSTEM months ago. The <code>sourcefile</code> column of <code>pg_settings</code> reveals it.',
        },
        {
          h: 'Reload or restart? Ask pg_settings.context',
          p: '<p>Every setting has a <b>context</b> saying when it can change:</p><ul><li><code>postmaster</code>: only at server start. Needs a <b>restart</b> (e.g. <code>shared_buffers</code>, <code>max_connections</code>, <code>listen_addresses</code>, <code>wal_level</code>, <code>shared_preload_libraries</code>).</li><li><code>sighup</code>: can only be set in the config files or on the command line, and is re-read on <b>reload</b> (e.g. <code>log_line_prefix</code>, <code>autovacuum_naptime</code>, <code>archive_command</code>).</li><li><code>superuser-backend</code> / <code>backend</code>: fixed when a session starts.</li><li><code>superuser</code>: a superuser (or a role granted SET on it) can change it in a session.</li><li><code>user</code>: anyone can <code>SET</code> it in their session (e.g. <code>work_mem</code>, <code>statement_timeout</code>).</li><li><code>internal</code>: read-only facts like <code>block_size</code>.</li></ul><p>For every context except <code>postmaster</code> and <code>internal</code>, a <b>reload</b> is enough to change the server-wide default written in the files.</p><p>Ways to reload: <code>SELECT pg_reload_conf();</code>, <code>pg_ctl reload -D $PGDATA</code>, <code>systemctl reload postgresql</code>. A reload never drops connections.</p>',
          code: `SELECT name, setting, unit, context, source, pending_restart
FROM pg_settings
WHERE name IN ('shared_buffers', 'work_mem', 'max_connections', 'log_min_duration_statement');`,
          out: `            name            | setting | unit |  context   |       source       | pending_restart
----------------------------+---------+------+------------+--------------------+-----------------
 log_min_duration_statement | 500     | ms   | superuser  | configuration file | f
 max_connections            | 200     |      | postmaster | configuration file | f
 shared_buffers             | 524288  | 8kB  | postmaster | configuration file | t
 work_mem                   | 16384   | kB   | user       | configuration file | f
(4 rows)`,
          tip: '<code>pending_restart = t</code> means the file holds a new value that will only apply after a restart. Note the <code>unit</code>: shared_buffers 524288 × 8kB = 4GB. <code>SHOW shared_buffers</code> prints it human-readably.',
        },
        {
          h: 'Per-database, per-role and per-session settings',
          p: '<p>For user-settable parameters you can set defaults at finer levels. From weakest to strongest:</p><ol><li><code>postgresql.conf</code></li><li><code>postgresql.auto.conf</code> (ALTER SYSTEM)</li><li>server command line (<code>postgres -c name=value</code>)</li><li><code>ALTER DATABASE db SET ...</code></li><li><code>ALTER ROLE role SET ...</code></li><li><code>ALTER ROLE role IN DATABASE db SET ...</code></li><li>options sent by the client at connect time (e.g. <code>PGOPTIONS</code>)</li><li><code>SET</code> in the session</li><li><code>SET LOCAL</code> (until the end of the current transaction), or a function’s own <code>SET</code> clause</li></ol><p>Database and role settings apply when a <b>new session</b> starts; existing sessions keep their values. List them with <code>\\drds</code>.</p>',
          code: `ALTER DATABASE shop SET timezone = 'UTC';
ALTER ROLE api SET statement_timeout = '15s';
ALTER ROLE metabase IN DATABASE shop SET work_mem = '64MB';

-- For one heavy query only:
BEGIN;
SET LOCAL work_mem = '512MB';
SELECT customer_id, sum(total) FROM orders GROUP BY customer_id ORDER BY 2 DESC;
COMMIT;                          -- work_mem is back to normal

RESET statement_timeout;         -- undo a session-level SET

\\drds`,
          out: `              List of settings
   Role   | Database |         Settings
----------+----------+---------------------------
 api      |          | statement_timeout=15s
 metabase | shop     | work_mem=64MB
          | shop     | TimeZone=UTC
(3 rows)`,
        },
        {
          h: 'Inspecting values and catching typos',
          p: '<p><code>SHOW name</code> and <code>current_setting(\'name\')</code> show the effective value. <code>pg_settings</code> adds where it came from (<code>source</code>, <code>sourcefile</code>, <code>sourceline</code>), the default (<code>boot_val</code>) and the value after a reload (<code>reset_val</code>). Before reloading, <code>pg_file_settings</code> shows what the files contain and flags lines that failed to parse. A bad line is skipped on reload (the old value stays) but a bad postmaster-level setting can stop the server from starting.</p>',
          code: `-- Everything that differs from the built-in default
SELECT name, setting, unit, source, sourcefile, sourceline
FROM pg_settings
WHERE source NOT IN ('default', 'override')
ORDER BY name;

-- Problems in the config files?
SELECT sourcefile, sourceline, name, setting, applied, error
FROM pg_file_settings
WHERE error IS NOT NULL OR NOT applied;`,
          out: `               sourcefile                | sourceline |      name      | setting | applied |            error
-----------------------------------------+------------+----------------+---------+---------+------------------------------
 /etc/postgresql/18/main/postgresql.conf |         64 | shared_buffers | 8GB     | f       | setting could not be applied
(1 row)`,
        },
      ],
      gotchas: [
        'Reloading after changing a <code>postmaster</code> setting like <code>shared_buffers</code> does nothing except set <code>pending_restart</code>. The log says <code>parameter "shared_buffers" cannot be changed without restarting the server</code>.',
        'Values in postgresql.auto.conf override postgresql.conf. Edits to the main file appear ignored if ALTER SYSTEM was used for the same setting.',
        '<code>ALTER SYSTEM</code> cannot run inside a transaction block, and it needs superuser (or a role granted <code>ALTER SYSTEM</code> on that parameter, PG 15+).',
        'Session-level <code>SET</code> on a connection shared through a transaction-mode pooler leaks to other clients. Use <code>SET LOCAL</code> inside a transaction, or role/database defaults.',
        '<code>ALTER ROLE ... SET</code> does not affect sessions that are already connected. Long-lived connection pools need to recycle connections to pick it up.',
      ],
      tryit: [
        {
          task: 'List every setting on your server that is not at its default, with the file and line it came from.',
          sol: `SELECT name, setting, unit, source, sourcefile, sourceline
FROM pg_settings
WHERE source NOT IN ('default', 'override')
ORDER BY name;`,
        },
        {
          task: 'Find three settings that need a restart and three anyone can change with SET.',
          sol: `SELECT name, context FROM pg_settings WHERE context = 'postmaster' LIMIT 3;
SELECT name, context FROM pg_settings WHERE context = 'user' LIMIT 3;`,
        },
        {
          task: 'Give your own role a default <code>statement_timeout</code> of 30s, reconnect, confirm it, then remove it.',
          hint: '\\c reconnects in psql.',
          sol: `ALTER ROLE CURRENT_USER SET statement_timeout = '30s';
\\c
SHOW statement_timeout;            -- 30s
ALTER ROLE CURRENT_USER RESET statement_timeout;`,
        },
        {
          task: 'Use ALTER SYSTEM to set <code>log_min_duration_statement</code> to 1s, reload, verify the source file, then reset it.',
          sol: `ALTER SYSTEM SET log_min_duration_statement = '1s';
SELECT pg_reload_conf();
SELECT setting, sourcefile FROM pg_settings WHERE name = 'log_min_duration_statement';
ALTER SYSTEM RESET log_min_duration_statement;
SELECT pg_reload_conf();`,
        },
      ],
      quiz: [
        {
          q: 'You change shared_buffers in postgresql.conf and run SELECT pg_reload_conf(). What happens?',
          opts: ['The new size applies immediately', 'Nothing until the server is restarted; pending_restart becomes true', 'The server restarts automatically', 'Only new sessions get the new size'],
          a: 1,
          why: 'shared_buffers has context postmaster. Shared memory is allocated at startup, so only a restart applies it.',
        },
        {
          q: 'Where does ALTER SYSTEM write its changes?',
          opts: ['postgresql.conf', 'postgresql.auto.conf in the data directory', 'pg_settings table', 'pg_db_role_setting catalog'],
          a: 1,
          why: 'ALTER SYSTEM rewrites postgresql.auto.conf, which is read after postgresql.conf and therefore overrides it. pg_db_role_setting stores ALTER ROLE/DATABASE SET values.',
        },
        {
          q: 'ALTER DATABASE shop SET work_mem = \'32MB\' and ALTER ROLE api SET work_mem = \'8MB\'. What does api get when connecting to shop?',
          opts: ['32MB', '8MB', 'The postgresql.conf value', 'An error: conflicting settings'],
          a: 1,
          why: 'Role settings override database settings. Only ALTER ROLE ... IN DATABASE is more specific (and session SET beats all of them).',
        },
        {
          q: 'Which of these is the quickest way to apply a change to log_min_duration_statement made in postgresql.conf?',
          opts: ['Restart the server', 'SELECT pg_reload_conf()', 'VACUUM', 'Reconnect psql'],
          a: 1,
          why: 'Its server-wide value can be changed with a reload (SIGHUP). Reloads do not interrupt connections.',
        },
      ],
      keywords: ['postgresql.conf', 'postgresql.auto.conf', 'ALTER SYSTEM', 'pg_settings', 'pg_reload_conf', 'context', 'SET LOCAL', 'ALTER ROLE SET', 'pg_file_settings'],
      docs: [
        ['Setting Parameters', 'https://www.postgresql.org/docs/current/config-setting.html'],
        ['pg_settings', 'https://www.postgresql.org/docs/current/view-pg-settings.html'],
        ['ALTER SYSTEM', 'https://www.postgresql.org/docs/current/sql-altersystem.html'],
      ],
      related: ['config-tuning', 'auth-hba', 'memory', 'maintenance'],
    },

    // ------------------------------------------------------------------
    {
      id: 'backups',
      stage: 'ops',
      level: 2,
      e: '💾',
      title: 'Logical backups — pg_dump, pg_dumpall, pg_restore',
      one: '<code>pg_dump</code> exports one database as SQL or a compressed archive from a consistent snapshot, and <code>pg_restore</code> loads it back, optionally in parallel and selectively.',
      why: 'Logical dumps are the simplest backup, the way to move data between versions and machines, and the tool for “restore just that one table”. They are also easy to get subtly wrong: missing roles, untested archives, or relying on them as your only backup for a 2 TB database.',
      analogy: { e: '📦', t: 'Moving house by packing every item into labelled boxes with an inventory list. You can unpack in a different house (another server or version), or open just the box with the kitchen stuff. But packing and unpacking a big house takes a long time.' },
      sections: [
        {
          h: 'Logical vs physical backups',
          p: '<ul><li><b>Logical</b> (<code>pg_dump</code>): the <b>contents</b> as SQL statements and data. Portable across major versions, OS and CPU architectures. Can restore single tables. Slow to restore for large databases because every index is rebuilt. Captures one moment; no point-in-time recovery.</li><li><b>Physical</b> (<code>pg_basebackup</code>, pgBackRest): a copy of the <b>data files</b> plus WAL. Fast to restore, supports point-in-time recovery, but only to the same major version and platform. See the PITR lesson.</li></ul><p>Most production setups use physical backups as the primary safety net and logical dumps as a complement.</p>',
        },
        {
          h: 'pg_dump formats',
          p: '<ul><li><code>-Fp</code> <b>plain</b> (default): a SQL script. Human-readable; restore with <code>psql</code>; no selective or parallel restore.</li><li><code>-Fc</code> <b>custom</b>: one compressed archive file. Restore with <code>pg_restore</code>, which can pick objects, reorder and run in parallel. The usual choice.</li><li><code>-Fd</code> <b>directory</b>: one file per table plus a table of contents. The only format that supports <b>parallel dump</b> with <code>-j</code>. Best for big databases.</li><li><code>-Ft</code> <b>tar</b>: like directory, packed in a tar. Rarely needed.</li></ul><p>pg_dump runs inside a single <code>REPEATABLE READ</code> snapshot, so the dump is consistent even while the app writes. It takes only <code>ACCESS SHARE</code> locks: it does not block reads or writes, but it does block DDL like <code>ALTER TABLE</code> on dumped tables (and waits behind it).</p>',
          code: `# Custom format, compressed, one file (the everyday choice)
pg_dump -h db1 -U backup -d shop -Fc -f shop_$(date +%F).dump

# Directory format, 8 parallel workers (big databases)
pg_dump -h db1 -U backup -d shop -Fd -j 8 -f /backups/shop_dir

# zstd compression (PG 16+)
pg_dump -d shop -Fc --compress=zstd:5 -f shop.dump

# Plain SQL, without ownership/grants (handy for sharing a dev copy)
pg_dump -d shop -Fp --no-owner --no-privileges -f shop.sql

# Subsets
pg_dump -d shop -Fc -n app -f app_schema.dump                    # one schema
pg_dump -d shop -Fc -t 'app.orders*' -f orders.dump               # tables by pattern
pg_dump -d shop --schema-only -f schema.sql                       # DDL only
pg_dump -d shop -Fc --exclude-table-data='app.audit_log' -f shop.dump  # skip big log rows`,
          lang: 'sh',
          tip: 'Put the password in <code>~/.pgpass</code> (<code>hostname:port:database:username:password</code>, <code>chmod 600</code>) so cron jobs don’t need it on the command line. Give the backup role <code>pg_read_all_data</code> instead of superuser. PG 17 added <code>--filter=file</code> for long include/exclude lists.',
        },
        {
          h: 'pg_dumpall and the globals pg_dump misses',
          p: '<p><code>pg_dump</code> backs up <b>one database</b>. It does <b>not</b> include cluster-wide objects: <b>roles</b> (and their passwords), <b>tablespaces</b>, and role memberships. Restore a dump to a fresh server and you get <code>role "app_rw" does not exist</code> errors on every GRANT. Dump globals separately with <code>pg_dumpall --globals-only</code>.</p><p><code>pg_dumpall</code> without options dumps every database as one big plain SQL file. It can’t use custom format or parallel restore, so the usual pattern is <b>globals with pg_dumpall + each database with pg_dump -Fc</b>.</p>',
          code: `pg_dumpall -h db1 -U postgres --globals-only -f globals.sql

# Managed services (RDS, Cloud SQL...) don't let you read password hashes:
pg_dumpall -h mydb.rds.amazonaws.com -U admin --roles-only --no-role-passwords -f roles.sql

# Restore order on a new server
psql -U postgres -f globals.sql
createdb -U postgres -O app_owner shop
pg_restore -U postgres -d shop -j 4 shop.dump`,
          lang: 'sh',
        },
        {
          h: 'pg_restore: parallel, selective, reordered',
          p: '<p>Useful options:</p><ul><li><code>-d db</code> target database. Without <code>-d</code> (or with <code>-f -</code>), pg_restore prints SQL instead of running it.</li><li><code>-j N</code> parallel jobs (custom or directory format). Big speedup for index builds.</li><li><code>-C</code> create the database first (connect to <code>-d postgres</code>).</li><li><code>--clean --if-exists</code> drop objects before recreating them.</li><li><code>--no-owner</code>, <code>--role=r</code>, <code>--no-privileges</code> when roles differ on the target.</li><li><code>-n schema</code>, <code>-t table</code>, <code>--data-only</code>, <code>--schema-only</code>, <code>--section=pre-data|data|post-data</code>.</li><li><code>-l</code> list the archive’s table of contents; edit it (comment lines out with <code>;</code>, reorder) and feed it back with <code>-L</code>.</li><li><code>--exit-on-error</code> or <code>-1</code> (single transaction; can’t combine with <code>-j</code>).</li></ul>',
          code: `# Parallel restore into a new database
createdb shop_restore
pg_restore -d shop_restore -j 8 --no-owner --role=app_owner shop.dump

# Restore ONE table's data into the live database (e.g. after a bad DELETE)
pg_restore -d shop --data-only -t orders shop.dump

# Selective restore with a TOC list
pg_restore -l shop.dump > shop.list
#   ...edit shop.list, put ';' before lines you want to skip...
pg_restore -d shop_restore -L shop.list shop.dump

# Peek at the SQL inside a custom archive
pg_restore -f - --schema-only shop.dump | less`,
          lang: 'sh',
          tip: 'After a restore, planner statistics are empty, so the first queries may be very slow. Run <code>vacuumdb --all --analyze-in-stages</code> (or <code>ANALYZE</code>) right away. PG 18 can carry statistics in the dump with <code>--statistics</code>.',
        },
        {
          h: 'What a logical backup does and doesn’t do',
          p: '<ul><li>✅ Consistent snapshot of one database; sequences are restored to their current values with <code>setval</code>; large objects included when dumping a whole database.</li><li>✅ Restorable into a <b>newer</b> major version. Use the <b>newer</b> pg_dump binary against the old server for upgrades.</li><li>❌ No point-in-time recovery. If you dump at 02:00 and break things at 17:00, you lose 15 hours.</li><li>❌ No roles or tablespaces (use pg_dumpall --globals-only).</li><li>❌ No server config files (postgresql.conf, pg_hba.conf). Back those up separately.</li><li>❌ Slow at scale: dumping is I/O heavy, and restoring a few hundred GB can take hours because indexes and constraints are rebuilt. Rule of thumb: above roughly 100 GB, use physical backups as the primary method.</li><li>⚠️ A long pg_dump holds a snapshot open, which stops VACUUM from removing dead rows newer than it. Run big dumps against a replica when you can.</li></ul>',
        },
        {
          h: 'Runbook: nightly dump + automatic restore test',
          p: '<p>A backup you haven’t restored is a hope, not a backup. Automate both halves and alert if either fails.</p>',
          code: `#!/usr/bin/env bash
# /usr/local/bin/pg-nightly-dump.sh  (cron: 0 2 * * *)
set -euo pipefail
STAMP=$(date +%Y%m%d-%H%M)
DIR=/backups/pg
HOST=db-replica1

pg_dumpall -h "$HOST" -U backup --globals-only --no-role-passwords -f "$DIR/globals-$STAMP.sql"
pg_dump    -h "$HOST" -U backup -d shop -Fc -f "$DIR/shop-$STAMP.dump"

# 1. Is the archive readable?
pg_restore -l "$DIR/shop-$STAMP.dump" > /dev/null

# 2. Restore it into a scratch database and sanity-check the data
dropdb  --if-exists -h restore-test shop_verify
createdb -h restore-test shop_verify
pg_restore -h restore-test -d shop_verify -j 4 --no-owner "$DIR/shop-$STAMP.dump"
psql -h restore-test -d shop_verify -Atc \\
  "SELECT count(*) > 0 AND max(created_at) > now() - interval '2 days' FROM app.orders" | grep -q t

# 3. Ship off-site and prune local copies older than 14 days
aws s3 cp "$DIR/shop-$STAMP.dump" s3://acme-db-backups/shop/
find "$DIR" -name 'shop-*.dump' -mtime +14 -delete`,
          lang: 'sh',
        },
      ],
      gotchas: [
        'pg_dump does not include roles. Restoring to a new server without first running a <code>pg_dumpall --globals-only</code> file causes errors on every ownership and GRANT statement.',
        'A plain-format (<code>-Fp</code>) dump can only be restored with <code>psql</code>. You cannot use pg_restore’s parallel or selective options on it.',
        'Restoring into an existing database without <code>--clean</code> gives “already exists” errors; with <code>--clean</code> it drops objects first. Know which one you want before running against production.',
        'pg_dump blocks behind (and then blocks) DDL. A migration that runs <code>ALTER TABLE</code> during the nightly dump will wait for the whole dump to finish.',
        'Forgetting <code>ANALYZE</code> after a restore makes the planner guess, often choosing terrible plans until autovacuum catches up.',
      ],
      tryit: [
        {
          task: 'Dump a database in custom format, list its table of contents, and restore only one table into a new database.',
          hint: 'Use -l to list and -t to pick a table. The target database needs to exist.',
          sol: `pg_dump -d shop -Fc -f shop.dump
pg_restore -l shop.dump | head -20
createdb shop_copy
pg_restore -d shop_copy -t orders shop.dump
psql -d shop_copy -c '\\dt'`,
        },
        {
          task: 'Do a parallel directory-format dump with 4 jobs and time it against a custom-format dump.',
          sol: `time pg_dump -d shop -Fc -f shop.dump
time pg_dump -d shop -Fd -j 4 -f shop_dir
ls -lh shop.dump shop_dir`,
        },
        {
          task: 'Export your cluster’s roles without passwords and look at what is inside.',
          sol: `pg_dumpall --roles-only --no-role-passwords -f roles.sql
grep -E '^(CREATE|ALTER|GRANT) ROLE|^GRANT' roles.sql | head`,
        },
      ],
      quiz: [
        {
          q: 'Which pg_dump format supports parallel dumping with -j?',
          opts: ['Plain (-Fp)', 'Custom (-Fc)', 'Directory (-Fd)', 'Tar (-Ft)'],
          a: 2,
          why: 'Only the directory format can be written by several workers at once. Custom and directory formats can both be restored in parallel with pg_restore -j.',
        },
        {
          q: 'You restored shop.dump to a new server and see "role app_rw does not exist" errors. What was missing?',
          opts: ['The --roles flag on pg_dump', 'A pg_dumpall --globals-only file restored first', 'ANALYZE', 'The -C flag on pg_restore'],
          a: 1,
          why: 'Roles are cluster-wide and not included in a per-database pg_dump. Dump and restore them with pg_dumpall --globals-only (or --roles-only).',
        },
        {
          q: 'Does pg_dump block application INSERTs and UPDATEs while it runs?',
          opts: ['Yes, it locks every table exclusively', 'No; it uses a snapshot and ACCESS SHARE locks, which only conflict with DDL such as ALTER TABLE', 'Only on the table currently being dumped', 'Only if the dump is plain format'],
          a: 1,
          why: 'pg_dump reads from one MVCC snapshot. ACCESS SHARE locks conflict only with ACCESS EXCLUSIVE (most ALTER TABLE, DROP, TRUNCATE, VACUUM FULL).',
        },
        {
          q: 'Your nightly dump runs at 02:00. A bad deploy corrupts data at 16:00. What is the best you can do with only pg_dump backups?',
          opts: ['Restore to 15:59', 'Restore to 02:00 and lose 14 hours of changes', 'Replay the WAL since 02:00 from the dump', 'Use pg_restore --until'],
          a: 1,
          why: 'Logical dumps capture one moment. Point-in-time recovery needs a physical base backup plus archived WAL.',
        },
      ],
      keywords: ['pg_dump', 'pg_restore', 'pg_dumpall', 'custom format', 'directory format', 'globals', 'parallel restore', '.pgpass', 'restore test'],
      docs: [
        ['SQL Dump', 'https://www.postgresql.org/docs/current/backup-dump.html'],
        ['pg_dump', 'https://www.postgresql.org/docs/current/app-pgdump.html'],
        ['pg_restore', 'https://www.postgresql.org/docs/current/app-pgrestore.html'],
      ],
      related: ['pitr', 'upgrades', 'roles-privileges', 'managed-postgres'],
    },

    // ------------------------------------------------------------------
    {
      id: 'pitr',
      stage: 'ops',
      level: 3,
      e: '⏪',
      title: 'Physical backups & point-in-time recovery',
      one: 'A physical backup is a copy of the data directory plus every WAL file since; replaying that WAL lets you rebuild the database exactly as it was at any moment, such as one second before a bad DELETE.',
      why: 'Point-in-time recovery (PITR) turns “we lost everything since last night’s dump” into “we lost nothing before 14:31:59”. It is the backup method for any serious production database, and the base of every replica.',
      analogy: { e: '🎞️', t: 'A photo of a room taken on Sunday (base backup) plus a video of everything that happened since (WAL). To see the room on Wednesday at 3 pm, start from the photo and play the video until 3 pm, then hit stop.' },
      sections: [
        {
          h: 'How PITR works',
          p: '<p>Every change is first written to the <b>WAL</b> (write-ahead log) as 16 MB segment files in <code>pg_wal/</code>. Postgres recycles those files after checkpoints, so for PITR you <b>archive</b> each completed segment to safe storage. You also take a periodic <b>base backup</b>: a file-level copy of the data directory made while the server runs.</p><p>To recover, you restore the base backup, tell Postgres how to fetch archived WAL (<code>restore_command</code>) and where to stop (<code>recovery_target_*</code>), and start it. It replays WAL from the backup’s starting point up to your target, then opens for business on a new <b>timeline</b> (a new branch of history, so the WAL from the “bad” future does not get mixed in).</p><ul><li><b>RPO</b> (recovery point objective, how much data you can lose) ≈ how far behind your WAL archive is.</li><li><b>RTO</b> (recovery time objective, how long recovery takes) ≈ time to copy the base backup + time to replay WAL since it. More frequent base backups mean faster restores.</li></ul>',
        },
        {
          h: 'Turn on WAL archiving',
          p: '<p><code>archive_command</code> is a shell command run for each finished WAL segment; <code>%p</code> is the file’s path and <code>%f</code> its name. It must return exit code 0 <b>only</b> when the file is safely stored, and it must refuse to overwrite an existing file. Since PG 15 you can instead load an <code>archive_library</code> module (the contrib <code>basic_archive</code>, or one from your backup tool), which avoids forking a shell per file.</p><p>Changing <code>archive_mode</code> needs a restart; <code>archive_command</code> only a reload. If archiving keeps failing, WAL piles up in <code>pg_wal</code> until the disk fills, so <b>monitor pg_stat_archiver</b>.</p>',
          code: `# postgresql.conf
wal_level = replica          # the default; 'minimal' cannot be archived
archive_mode = on            # restart required
archive_command = 'test ! -f /mnt/wal_archive/%f && cp %p /mnt/wal_archive/%f'
archive_timeout = 60         # switch segments at least every 60 s on a quiet server (bounds RPO)

# PG 15+ alternative:
# archive_library = 'basic_archive'
# basic_archive.archive_directory = '/mnt/wal_archive'`,
          lang: 'conf',
          tip: 'The <code>cp</code> example is from the docs to show the contract. In production use a real tool (pgBackRest, WAL-G, Barman): they fsync, compress, encrypt, push to S3/GCS/Azure, and archive in parallel.',
        },
        {
          h: 'Take and verify a base backup',
          p: '<p><code>pg_basebackup</code> connects over the replication protocol (so it needs a role with <code>REPLICATION</code> and a <code>replication</code> line in pg_hba.conf) and copies the whole cluster. <code>-X stream</code> (the default) also streams the WAL generated during the copy, so the backup is self-contained. <code>-c fast</code> requests an immediate checkpoint instead of waiting for the next one. A <code>backup_manifest</code> file lists every file with checksums; <code>pg_verifybackup</code> checks it.</p>',
          code: `pg_basebackup -h db1 -U replicator \\
  -D /backups/base/2026-10-17 -Fp -X stream -c fast -P

pg_verifybackup /backups/base/2026-10-17`,
          lang: 'sh',
          out: `31457/31457 kB (100%), 1/1 tablespace
backup successfully verified`,
        },
        {
          h: 'Runbook: restore to a point in time',
          p: '<p>Scenario: someone ran <code>DELETE FROM orders</code> without a WHERE clause at 09:42:10 UTC. You want the database as it was at 09:42:00.</p><ol><li>Find the exact time (application logs, or <code>log_statement</code> output). Stop writes to the database.</li><li>Ideally restore onto a <b>separate server</b>, copy the lost rows back, and leave production running. If you must restore in place, keep the broken data directory.</li><li>Restore the newest base backup taken <b>before</b> the target time.</li><li>Set <code>restore_command</code> and the target, create <code>recovery.signal</code>, start the server.</li><li>Check the data while recovery is paused, then promote.</li></ol>',
          code: `sudo systemctl stop postgresql
sudo mv /var/lib/postgresql/18/main /var/lib/postgresql/18/main.broken    # keep it!
sudo cp -a /backups/base/2026-10-17 /var/lib/postgresql/18/main

# Recovery settings (PG 12+: normal config parameters, no recovery.conf)
sudo -u postgres tee -a /var/lib/postgresql/18/main/postgresql.auto.conf <<'EOF'
restore_command = 'cp /mnt/wal_archive/%f %p'
recovery_target_time = '2026-10-17 09:42:00+00'
recovery_target_action = 'pause'
EOF
sudo -u postgres touch /var/lib/postgresql/18/main/recovery.signal
sudo chown -R postgres:postgres /var/lib/postgresql/18/main
sudo systemctl start postgresql
tail -f /var/log/postgresql/postgresql-18-main.log`,
          lang: 'sh',
          out: `LOG:  starting point-in-time recovery to 2026-10-17 09:42:00+00
LOG:  restored log file "000000010000000A00000031" from archive
LOG:  redo starts at A/31000028
LOG:  consistent recovery state reached at A/310001A8
LOG:  recovery stopping before commit of transaction 884213, time 2026-10-17 09:42:10.512+00
LOG:  pausing at the end of recovery
HINT:  Execute pg_wal_replay_resume() to promote.`,
          tip: 'While paused the server is read-only, so you can inspect it: <code>SELECT count(*) FROM orders;</code>. Happy? Run <code>SELECT pg_wal_replay_resume();</code> to finish recovery and open for writes. Too early? Stop, set a <b>later</b> target, start again. Too late? Recovery cannot go backwards: start over from the base backup. Other targets: <code>recovery_target_lsn</code>, <code>recovery_target_xid</code>, <code>recovery_target_name</code> (set earlier with <code>pg_create_restore_point(\'before-migration\')</code>), or <code>recovery_target = \'immediate\'</code> (stop as soon as consistent).',
        },
        {
          h: 'Incremental backups (PG 17)',
          p: '<p>Before PG 17, every <code>pg_basebackup</code> copied the whole cluster. PG 17 adds built-in <b>incremental backups</b>: with <code>summarize_wal = on</code>, a background “WAL summarizer” records which blocks changed, and <code>pg_basebackup --incremental</code> copies only those blocks since a previous backup’s manifest. <code>pg_combinebackup</code> merges a full backup and a chain of incrementals into a normal data directory you can start (or use for PITR).</p>',
          code: `# postgresql.conf (reload is enough)
#   summarize_wal = on

pg_basebackup -h db1 -U replicator -D /backups/full     -c fast              # Sunday
pg_basebackup -h db1 -U replicator -D /backups/incr_mon -c fast \\
  --incremental=/backups/full/backup_manifest                              # Monday
pg_basebackup -h db1 -U replicator -D /backups/incr_tue -c fast \\
  --incremental=/backups/incr_mon/backup_manifest                          # Tuesday

# Restore: rebuild a full data directory from the chain (oldest first)
pg_combinebackup /backups/full /backups/incr_mon /backups/incr_tue \\
  -o /var/lib/postgresql/18/main`,
          lang: 'sh',
          tip: 'Losing any backup in the chain breaks every later incremental. Keep the chain short (for example weekly full + daily incremental) and verify each piece.',
        },
        {
          h: 'Use a backup tool: pgBackRest, Barman, WAL-G',
          p: '<p>The built-in pieces work, but dedicated tools handle retention, compression, encryption, parallelism, cloud storage, backup verification and the restore steps for you:</p><ul><li><b>pgBackRest</b>: full, differential and incremental backups, parallel and resumable, S3/GCS/Azure repositories, async archiving, delta restore. Very widely used.</li><li><b>Barman</b> (EDB): a central backup server for many Postgres instances, streaming or rsync.</li><li><b>WAL-G</b>: lightweight, cloud-first (successor of WAL-E); common in Kubernetes setups.</li></ul>',
          code: `# /etc/pgbackrest/pgbackrest.conf
[global]
repo1-path=/var/lib/pgbackrest
repo1-retention-full=2
compress-type=zst
start-fast=y

[main]
pg1-path=/var/lib/postgresql/18/main

# postgresql.conf
#   archive_mode = on
#   archive_command = 'pgbackrest --stanza=main archive-push %p'`,
          lang: 'conf',
        },
        {
          h: 'pgBackRest day-to-day commands',
          p: '<p>Run as the postgres OS user. <code>check</code> confirms archiving and the repository work end to end. A restore with <code>--type=time</code> writes the recovery settings for you.</p>',
          code: `pgbackrest --stanza=main stanza-create          # once
pgbackrest --stanza=main check
pgbackrest --stanza=main --type=full backup     # e.g. weekly
pgbackrest --stanza=main --type=diff backup     # e.g. daily
pgbackrest --stanza=main info                   # list backups + WAL range

# Point-in-time restore (server stopped)
pgbackrest --stanza=main --delta \\
  --type=time "--target=2026-10-17 09:42:00+00" --target-action=promote restore

# WAL-G equivalents, for comparison
wal-g backup-push "$PGDATA"
wal-g backup-fetch "$PGDATA" LATEST`,
          lang: 'sh',
        },
      ],
      gotchas: [
        'A base backup without the WAL archived since it can only restore to the moment the backup finished. Monitor <code>pg_stat_archiver.failed_count</code> and <code>last_archived_time</code>.',
        'A failing <code>archive_command</code> never deletes WAL: it accumulates in <code>pg_wal</code> until the disk is full and the server stops.',
        'Recovery targets only move forward. If you overshoot the bad transaction, you must start again from the base backup.',
        'Physical backups only restore on the same major version and platform. You can’t restore a PG 17 base backup into PG 18.',
        'Backups on the same disk, or the same cloud account with the same credentials, die together with the server. Keep at least one copy off-site and immutable.',
      ],
      tryit: [
        {
          task: 'Check whether WAL archiving is on and healthy on your server.',
          sol: `SHOW archive_mode;
SHOW archive_command;
SELECT archived_count, last_archived_wal, last_archived_time,
       failed_count, last_failed_wal, last_failed_time
FROM pg_stat_archiver;`,
        },
        {
          task: 'Find your current WAL position and the file name it lives in, then force a segment switch.',
          hint: 'pg_current_wal_lsn(), pg_walfile_name(), pg_switch_wal().',
          sol: `SELECT pg_current_wal_lsn(), pg_walfile_name(pg_current_wal_lsn());
SELECT pg_switch_wal();   -- closes the current segment so it gets archived`,
        },
        {
          task: 'Create a named restore point before a risky migration so you can recover to exactly this moment.',
          sol: `SELECT pg_create_restore_point('before-orders-migration');
-- later, in recovery config:
-- recovery_target_name = 'before-orders-migration'`,
        },
        {
          task: 'On a test machine, take a base backup with pg_basebackup and verify it.',
          sol: `pg_basebackup -D /tmp/base_test -Fp -X stream -c fast -P
pg_verifybackup /tmp/base_test`,
        },
      ],
      quiz: [
        {
          q: 'What two things do you need for point-in-time recovery?',
          opts: ['A pg_dump and the WAL', 'A base backup and the continuous WAL archive since it', 'Two replicas', 'A snapshot of pg_wal only'],
          a: 1,
          why: 'PITR restores a physical base backup and replays archived WAL up to the target. pg_dump output cannot have WAL applied to it.',
        },
        {
          q: 'Which file tells PostgreSQL 12+ to start in targeted recovery mode?',
          opts: ['recovery.conf', 'recovery.signal', 'standby.signal', 'backup_label.old'],
          a: 1,
          why: 'Since PG 12, recovery.conf is gone. Recovery settings are ordinary parameters; recovery.signal requests targeted recovery and standby.signal requests standby mode.',
        },
        {
          q: 'With recovery_target_action = \'pause\', what does pg_wal_replay_resume() do once the target is reached?',
          opts: ['Continues replaying past the target', 'Ends recovery and promotes the server to accept writes', 'Rewinds to the base backup', 'Shuts the server down'],
          a: 1,
          why: 'At the end-of-recovery pause, resuming finishes recovery and promotes the server onto a new timeline.',
        },
        {
          q: 'What does pg_combinebackup (PG 17) do?',
          opts: ['Merges two databases into one', 'Reconstructs a full data directory from a full backup plus incremental backups', 'Compresses WAL files', 'Combines a logical and a physical backup'],
          a: 1,
          why: 'pg_basebackup --incremental stores only changed blocks; pg_combinebackup rebuilds a complete, startable data directory from the chain.',
        },
      ],
      keywords: ['pg_basebackup', 'archive_command', 'restore_command', 'recovery_target_time', 'recovery.signal', 'timeline', 'pg_combinebackup', 'pgBackRest', 'RPO', 'RTO'],
      docs: [
        ['Continuous Archiving and PITR', 'https://www.postgresql.org/docs/current/continuous-archiving.html'],
        ['pg_basebackup', 'https://www.postgresql.org/docs/current/app-pgbasebackup.html'],
        ['pg_combinebackup', 'https://www.postgresql.org/docs/current/app-pgcombinebackup.html'],
      ],
      related: ['wal', 'backups', 'replication-streaming', 'high-availability'],
    },

    // ------------------------------------------------------------------
    {
      id: 'replication-streaming',
      stage: 'ops',
      level: 3,
      e: '🔁',
      title: 'Streaming replication — standbys, slots, lag and failover',
      one: 'Streaming replication ships the primary’s WAL to one or more standby servers in real time; each standby replays it to stay an exact, read-only copy that can be promoted if the primary dies.',
      why: 'Replicas give you a warm spare for failover, extra capacity for read-only queries and a safe place to run backups and reports. Every HA setup, managed or self-hosted, is built on this feature.',
      analogy: { e: '🎼', t: 'An orchestra with an understudy conductor who follows the score page by page as it is played. If the conductor faints, the understudy steps up already on the right page. Synchronous mode means the conductor waits for the understudy to turn the page before playing on.' },
      sections: [
        {
          h: 'How it works',
          p: '<p>On the primary, a <b>walsender</b> process streams WAL records over a normal TCP connection. On the standby, a <b>walreceiver</b> writes them to its own <code>pg_wal</code>, and the <b>startup</b> process replays them into the data files, exactly as in crash recovery but continuously. It is <b>physical</b> replication: byte-for-byte the same cluster (all databases), same major version, same architecture.</p><p>With <code>hot_standby = on</code> (the default) the standby accepts <b>read-only</b> queries. Writes fail with <code>cannot execute INSERT in a read-only transaction</code>. A standby can feed other standbys (<b>cascading</b> replication) to spread load off the primary.</p>',
          code: `-- Which side am I on?
SELECT pg_is_in_recovery();   -- f on the primary, t on a standby`,
        },
        {
          h: 'Runbook: add a standby',
          p: '<p><b>1. On the primary</b>: create a replication role and allow it in pg_hba.conf, then reload. The defaults for <code>wal_level</code> (replica), <code>max_wal_senders</code> (10) and <code>max_replication_slots</code> (10) already work.</p><p><b>2. On the new standby</b> (same major version installed, server stopped, empty data directory): <code>pg_basebackup</code> copies the primary. <code>-R</code> writes <code>primary_conninfo</code> into <code>postgresql.auto.conf</code> and creates <code>standby.signal</code>; <code>-C -S standby1</code> creates a replication slot named standby1 on the primary. Then just start it.</p>',
          code: `# ---- 1. on the PRIMARY ----
sudo -u postgres psql -c "CREATE ROLE replicator WITH REPLICATION LOGIN PASSWORD 'a-long-random-secret';"
# add to pg_hba.conf:  hostssl  replication  replicator  10.0.0.12/32  scram-sha-256
sudo -u postgres psql -c "SELECT pg_reload_conf();"

# ---- 2. on the new STANDBY ----
# ~postgres/.pgpass (chmod 600):
#   10.0.0.11:5432:replication:replicator:a-long-random-secret

sudo systemctl stop postgresql
sudo -u postgres bash -c 'rm -rf /var/lib/postgresql/18/main/*'   # the NEW standby only!
sudo -u postgres pg_basebackup -h 10.0.0.11 -U replicator \\
  -D /var/lib/postgresql/18/main -X stream -c fast -P \\
  -R -C -S standby1
echo "cluster_name = 'standby1'" | sudo tee -a /etc/postgresql/18/main/postgresql.conf
sudo systemctl start postgresql`,
          lang: 'sh',
          tip: 'The standby reports <code>cluster_name</code> (or the <code>application_name</code> in primary_conninfo) as its <code>application_name</code>. That name is what you use in <code>synchronous_standby_names</code> and what you see in monitoring, so set it on purpose.',
        },
        {
          h: 'Replication slots: no missing WAL, but watch the disk',
          p: '<p>Without a slot, the primary may recycle WAL a slow standby still needs, and the standby breaks with <code>requested WAL segment ... has already been removed</code>. A <b>replication slot</b> makes the primary keep WAL until the slot’s consumer confirms it. The flip side: a slot whose standby is gone keeps WAL <b>forever</b> and fills the disk.</p><p>Protect yourself with <code>max_slot_wal_keep_size</code> (PG 13+): beyond that, the slot is invalidated instead of the primary running out of space. PG 18 adds <code>idle_replication_slot_timeout</code> to invalidate slots that have been inactive too long. Alert on <code>active = f</code> and on retained WAL size.</p>',
          code: `SELECT slot_name, slot_type, active, wal_status,
       pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)) AS retained_wal
FROM pg_replication_slots;

-- A decommissioned standby's slot:
SELECT pg_drop_replication_slot('standby_old');`,
          out: `  slot_name  | slot_type | active | wal_status | retained_wal
-------------+-----------+--------+------------+--------------
 standby1    | physical  | t      | reserved   | 312 kB
 standby_old | physical  | f      | extended   | 48 GB
(2 rows)`,
        },
        {
          h: 'Synchronous vs asynchronous',
          p: '<p>By default replication is <b>asynchronous</b>: the primary commits and replies to the client without waiting. If the primary dies, the last few hundred milliseconds of commits may not have reached the standby (RPO &gt; 0).</p><p><b>Synchronous</b> replication makes COMMIT wait for standby confirmation. List candidates in <code>synchronous_standby_names</code> and choose how far the standby must get with <code>synchronous_commit</code>:</p><ul><li><code>remote_write</code>: standby received it and handed it to its OS (survives a primary crash, not a simultaneous standby OS crash).</li><li><code>on</code> (default): standby flushed it to disk.</li><li><code>remote_apply</code>: standby replayed it, so a read on the standby right after commit sees the change.</li><li><code>local</code> / <code>off</code>: don’t wait for standbys (can be set per transaction for unimportant writes).</li></ul>',
          code: `# postgresql.conf on the primary (reload)
synchronous_standby_names = 'ANY 1 (standby1, standby2)'   # quorum: any one of them
# synchronous_standby_names = 'FIRST 1 (standby1, standby2)' # priority order
synchronous_commit = on`,
          lang: 'conf',
          tip: 'With a single synchronous standby, if it goes down every COMMIT on the primary <b>hangs</b>. Use at least two candidates with <code>ANY 1</code>, or let an HA manager (Patroni’s synchronous_mode) adjust the setting automatically.',
        },
        {
          h: 'Monitoring replication lag',
          p: '<p>On the <b>primary</b>, <code>pg_stat_replication</code> has one row per connected standby with the LSN (log sequence number, a position in the WAL) it has reached at each stage, plus time-based lag columns. On a <b>standby</b>, compare received vs replayed positions and the timestamp of the last replayed transaction.</p>',
          code: `-- On the primary
SELECT application_name, client_addr, state, sync_state,
       pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn)) AS replay_lag_size,
       write_lag, flush_lag, replay_lag
FROM pg_stat_replication;

-- On a standby
SELECT pg_last_wal_receive_lsn()  AS received,
       pg_last_wal_replay_lsn()   AS replayed,
       now() - pg_last_xact_replay_timestamp() AS since_last_replayed_xact;`,
          out: ` application_name | client_addr |   state   | sync_state | replay_lag_size |    write_lag    |    flush_lag    |   replay_lag
------------------+-------------+-----------+------------+-----------------+-----------------+-----------------+-----------------
 standby1         | 10.0.0.12   | streaming | quorum     | 0 bytes         | 00:00:00.000391 | 00:00:00.001207 | 00:00:00.001544
 standby2         | 10.0.0.13   | streaming | quorum     | 1736 kB         | 00:00:00.000502 | 00:00:00.001412 | 00:00:01.208113
(2 rows)`,
          tip: '<code>now() - pg_last_xact_replay_timestamp()</code> grows when the primary is simply idle, which looks like lag but isn’t. Byte-based lag from the primary is more reliable for alerts.',
        },
        {
          h: 'Hot standby query conflicts',
          p: '<p>A long query on a standby may need old row versions that VACUUM on the primary has already removed. The standby then must either delay replay or cancel the query. It waits up to <code>max_standby_streaming_delay</code> (default 30s), then cancels with <code>ERROR: canceling statement due to conflict with recovery</code>.</p><ul><li>Raise <code>max_standby_streaming_delay</code> on a reporting replica (it will lag more during long queries).</li><li>Or set <code>hot_standby_feedback = on</code>: the standby tells the primary which rows it still needs. Fewer cancellations, but long standby queries now cause <b>bloat on the primary</b>.</li></ul>',
          code: `SELECT datname, confl_snapshot, confl_lock, confl_bufferpin, confl_deadlock
FROM pg_stat_database_conflicts WHERE datname = 'shop';   -- on the standby`,
        },
        {
          h: 'Runbook: failover and switchover',
          p: '<p><b>Unplanned failover</b> (primary is dead): make sure it is really down and <b>fenced</b> (powered off, network-isolated) so it cannot come back and accept writes; pick the standby with the highest replayed LSN; promote it; repoint applications; rebuild the others to follow it.</p><p><b>Planned switchover</b> (maintenance): stop application writes, stop the primary cleanly with <code>pg_ctl stop -m fast</code> (a clean shutdown sends all WAL to connected standbys), confirm the standby has replayed everything, promote it, then turn the old primary into a standby.</p><p>Promotion moves the standby to a new <b>timeline</b>. The old primary can rejoin with <code>pg_rewind</code>, which rewinds only the blocks that diverged instead of copying everything. It needs <code>wal_log_hints = on</code> or data checksums (checksums are on by default for new clusters since PG 18).</p>',
          code: `# Promote a standby (either works)
sudo -u postgres pg_ctl promote -D /var/lib/postgresql/18/main
sudo -u postgres psql -c "SELECT pg_promote();"

# Turn the old primary into a standby of the new one
sudo systemctl stop postgresql                     # on the OLD primary
sudo -u postgres pg_rewind \\
  --target-pgdata=/var/lib/postgresql/18/main \\
  --source-server="host=10.0.0.12 user=postgres dbname=postgres" \\
  --progress -R                                    # -R writes standby config
sudo systemctl start postgresql`,
          lang: 'sh',
          tip: 'Doing this by hand at 3 am is error-prone, and two primaries at once (split-brain) is the worst outcome. Production clusters use an HA manager such as Patroni to detect failure, fence, promote and reconfigure automatically. See the High availability lesson.',
        },
      ],
      widget: 'replication',
      gotchas: [
        'An abandoned replication slot retains WAL until the primary’s disk fills and it shuts down. Set <code>max_slot_wal_keep_size</code> and alert on inactive slots.',
        'A single synchronous standby makes the primary unavailable for writes whenever that standby is down. Use quorum (<code>ANY 1 (a, b)</code>) with two or more candidates.',
        'Replicas are not backups: <code>DROP TABLE</code> replicates in milliseconds. You still need PITR backups.',
        'Reading from an async replica right after writing to the primary may return stale data (read-your-writes problem). Route such reads to the primary, or use <code>synchronous_commit = remote_apply</code> for those writes.',
        'Standby and primary must run the same major version. Minor versions may differ briefly during a rolling update; upgrade standbys first.',
      ],
      tryit: [
        {
          task: 'On a primary, list connected standbys with their state and replay lag in bytes.',
          sol: `SELECT application_name, state, sync_state,
       pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn) AS lag_bytes
FROM pg_stat_replication;`,
        },
        {
          task: 'Write the query you’d put in an alert for “a replication slot is inactive or retaining more than 10 GB of WAL”.',
          sol: `SELECT slot_name, active,
       pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)) AS retained
FROM pg_replication_slots
WHERE NOT active
   OR pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn) > 10 * 1024^3;`,
        },
        {
          task: 'Build a primary and a standby on your laptop with two throwaway clusters on ports 5440 and 5441, then prove a table created on the primary appears on the standby.',
          hint: 'initdb’s default pg_hba.conf already trusts local replication connections, so no role setup is needed for this experiment.',
          sol: `initdb -D /tmp/pg_primary
echo "port = 5440" >> /tmp/pg_primary/postgresql.conf
pg_ctl -D /tmp/pg_primary -l /tmp/primary.log start

pg_basebackup -h localhost -p 5440 -D /tmp/pg_standby -R -X stream -C -S standby1
echo "port = 5441" >> /tmp/pg_standby/postgresql.conf
pg_ctl -D /tmp/pg_standby -l /tmp/standby.log start

psql -p 5441 -d postgres -c "SELECT pg_is_in_recovery();"        # t
psql -p 5440 -d postgres -c "CREATE TABLE ping AS SELECT now() AS at;"
psql -p 5441 -d postgres -c "SELECT * FROM ping;"                # the row is there
psql -p 5441 -d postgres -c "INSERT INTO ping VALUES (now());"   # ERROR: read-only transaction
psql -p 5440 -d postgres -c "SELECT application_name, state FROM pg_stat_replication;"

# clean up
pg_ctl -D /tmp/pg_standby stop; pg_ctl -D /tmp/pg_primary stop`,
        },
      ],
      quiz: [
        {
          q: 'What does pg_basebackup -R do?',
          opts: ['Restores a backup', 'Writes primary_conninfo and creates standby.signal so the copy starts as a standby', 'Enables read-only mode on the primary', 'Removes old WAL'],
          a: 1,
          why: '-R (--write-recovery-conf) writes the connection settings into postgresql.auto.conf and creates standby.signal.',
        },
        {
          q: 'A standby was shut down for good, but its replication slot was never dropped. What happens on the primary?',
          opts: ['Nothing', 'WAL accumulates in pg_wal until the disk fills (unless max_slot_wal_keep_size limits it)', 'The primary switches to synchronous mode', 'The slot is dropped automatically after 30 seconds'],
          a: 1,
          why: 'Slots pin WAL until their consumer confirms it. An abandoned slot pins it forever, unless max_slot_wal_keep_size (or PG 18’s idle_replication_slot_timeout) invalidates it.',
        },
        {
          q: 'With synchronous_commit = remote_apply, when does COMMIT return on the primary?',
          opts: ['When the WAL is written locally', 'When the standby has received the WAL', 'When the standby has replayed the change, so it is visible to queries there', 'Immediately'],
          a: 2,
          why: 'remote_apply waits for the synchronous standby to apply the WAL. on waits for flush to disk; remote_write for the OS write.',
        },
        {
          q: 'A report on the standby fails with "canceling statement due to conflict with recovery". Which setting reduces this at the cost of bloat on the primary?',
          opts: ['hot_standby = off', 'hot_standby_feedback = on', 'wal_level = logical', 'max_wal_senders = 20'],
          a: 1,
          why: 'hot_standby_feedback tells the primary not to vacuum away rows the standby’s queries still need.',
        },
        {
          q: 'Why does pg_rewind need wal_log_hints = on or data checksums?',
          opts: ['To encrypt WAL', 'So that every page change, including hint-bit updates, is WAL-logged and it can find all diverged blocks', 'To speed up replication', 'It does not need them'],
          a: 1,
          why: 'pg_rewind finds changed blocks from WAL. Hint-bit-only changes are not WAL-logged unless wal_log_hints or checksums force full-page images.',
        },
      ],
      keywords: ['streaming replication', 'standby', 'pg_basebackup -R', 'replication slot', 'synchronous_standby_names', 'pg_stat_replication', 'hot_standby_feedback', 'pg_promote', 'pg_rewind', 'timeline'],
      docs: [
        ['Log-Shipping Standby Servers', 'https://www.postgresql.org/docs/current/warm-standby.html'],
        ['Hot Standby', 'https://www.postgresql.org/docs/current/hot-standby.html'],
        ['pg_stat_replication', 'https://www.postgresql.org/docs/current/monitoring-stats.html#MONITORING-PG-STAT-REPLICATION-VIEW'],
      ],
      related: ['wal', 'high-availability', 'replication-logical', 'pitr'],
    },

    // ------------------------------------------------------------------
    {
      id: 'replication-logical',
      stage: 'ops',
      level: 3,
      e: '📡',
      title: 'Logical replication — publications, subscriptions, CDC',
      one: 'Logical replication decodes WAL into row-level changes (INSERT, UPDATE, DELETE, TRUNCATE) for chosen tables and applies them on another, writable Postgres database, even one running a different major version.',
      why: 'It is the tool for near-zero-downtime major upgrades, for copying a few tables into an analytics database, for consolidating or splitting databases, and for change data capture (CDC) into Kafka or a data warehouse.',
      analogy: { e: '📰', t: 'A newsletter. Physical replication photocopies the entire newspaper archive. Logical replication sends subscribers just the stories (row changes) from the sections they signed up for, and they can file them in their own differently-organised library.' },
      sections: [
        {
          h: 'Logical vs physical',
          p: '<ul><li><b>Unit</b>: physical copies the whole cluster byte-for-byte; logical sends row changes for the tables you choose.</li><li><b>Versions</b>: physical needs the same major version; logical works across major versions.</li><li><b>Target</b>: a physical standby is read-only; a logical subscriber is a normal, writable database that can have its own extra tables and indexes.</li><li><b>DDL and sequences</b>: physical replicates everything; logical does <b>not</b> replicate schema changes or sequence values.</li><li><b>Typical use</b>: physical for HA and read replicas; logical for upgrades, partial copies and CDC.</li></ul><p>The publisher decodes its WAL with an <b>output plugin</b> (<code>pgoutput</code> is the built-in one) through a <b>logical replication slot</b>, so changes are kept until the subscriber confirms them.</p>',
        },
        {
          h: 'Runbook: publish and subscribe',
          p: '<p><b>Publisher</b>: set <code>wal_level = logical</code> (restart), make sure pg_hba allows the subscriber to connect to the <b>database</b> (not the <code>replication</code> keyword), create a role and a publication.</p><p><b>Subscriber</b>: create the table definitions first (logical replication does not copy DDL), then the subscription. By default it copies the existing rows (<code>copy_data = true</code>) and then streams changes.</p>',
          code: `-- ===== on the publisher (database shop) =====
-- postgresql.conf: wal_level = logical   (restart)
CREATE ROLE repl_shop WITH REPLICATION LOGIN PASSWORD 'secret';
GRANT SELECT ON orders, customers TO repl_shop;
CREATE PUBLICATION shop_pub FOR TABLE orders, customers;

-- ===== on the subscriber (database analytics) =====
-- copy the schema first, e.g.:
--   pg_dump -h pub-host -d shop --schema-only -t orders -t customers | psql -d analytics
CREATE SUBSCRIPTION shop_sub
  CONNECTION 'host=pub-host port=5432 dbname=shop user=repl_shop'
  PUBLICATION shop_pub;`,
          out: `NOTICE:  created replication slot "shop_sub" on publisher
CREATE SUBSCRIPTION`,
          tip: 'Keep the password out of the connection string (it is stored in the catalog) by using a <code>.pgpass</code> file for the subscriber server’s OS user. Creating a subscription needs superuser or, since PG 16, the <code>pg_create_subscription</code> role plus CREATE on the database.',
        },
        {
          h: 'Publication options and replica identity',
          p: '<ul><li><code>FOR ALL TABLES</code>, or (PG 15+) <code>FOR TABLES IN SCHEMA app</code>, which also picks up tables created later.</li><li><b>Row filters</b> (PG 15): <code>FOR TABLE orders WHERE (region = \'eu\')</code>.</li><li><b>Column lists</b> (PG 15): <code>FOR TABLE customers (id, name, country)</code> to keep PII out.</li><li><code>WITH (publish = \'insert, update\')</code> to skip deletes, e.g. for an archive.</li><li><code>publish_via_partition_root = true</code> to publish a partitioned table as one table.</li></ul><p>To apply an UPDATE or DELETE, the subscriber must find the old row. The <b>replica identity</b> decides which columns identify it: the primary key by default, a chosen unique index, or <code>FULL</code> (whole row; slow on the subscriber unless it has a suitable index). A table without one can’t publish updates or deletes.</p>',
          code: `CREATE PUBLICATION eu_pub FOR TABLE orders WHERE (region = 'eu'),
                                   customers (id, name, country);

-- events has no primary key:
UPDATE events SET processed = true WHERE id = 10;
-- ERROR:  cannot update table "events" because it does not have a replica identity and publishes updates
ALTER TABLE events ADD PRIMARY KEY (id);          -- best
-- or: ALTER TABLE events REPLICA IDENTITY FULL;

-- After adding tables to a publication, tell the subscriber:
ALTER PUBLICATION shop_pub ADD TABLE products;     -- publisher
ALTER SUBSCRIPTION shop_sub REFRESH PUBLICATION;   -- subscriber`,
        },
        {
          h: 'Limitations and conflicts',
          p: '<ul><li><b>No DDL.</b> Apply schema changes on the subscriber first (adding a column there before the publisher is safe), then on the publisher.</li><li><b>No sequences</b> (as of PG 18). Sequence values on the subscriber stay where they were; reset them with <code>setval</code> before switching writes over.</li><li>No large objects. Materialized views and views are not replicated.</li><li><b>Conflicts stop replication.</b> If an incoming row violates a constraint on the subscriber (say, a duplicate key), the apply worker errors and retries forever. Fix the data, or skip the transaction.</li></ul>',
          code: `-- Subscriber log:
-- ERROR:  duplicate key value violates unique constraint "orders_pkey"
-- CONTEXT:  processing remote data for replication origin "pg_16389" during message type
--           "INSERT" for replication target relation "public.orders" in transaction 740,
--           finished at 0/14C0378

ALTER SUBSCRIPTION shop_sub SKIP (lsn = '0/14C0378');   -- PG 15+: skip that one transaction
ALTER SUBSCRIPTION shop_sub SET (disable_on_error = true); -- stop instead of retry-looping

-- Dropping a subscription whose publisher is gone:
ALTER SUBSCRIPTION shop_sub DISABLE;
ALTER SUBSCRIPTION shop_sub SET (slot_name = NONE);
DROP SUBSCRIPTION shop_sub;           -- then drop the slot on the publisher by hand`,
        },
        {
          h: 'Use case: major upgrade with seconds of downtime',
          p: '<ol><li>Build a new PG 18 server. Restore roles and the schema only (<code>pg_dumpall --globals-only</code>, <code>pg_dump --schema-only</code>).</li><li>Publish all tables on the old server, subscribe on the new one. Wait until every table is in state <code>r</code> (ready) in <code>pg_subscription_rel</code> and lag is near zero.</li><li>Test the application against the new server (read-only).</li><li>Cutover: stop writes on the old server, wait for lag to reach zero, run <code>setval</code> for every sequence, point the app at the new server.</li><li>Drop the subscription; keep the old server around for a rollback window.</li></ol><p>Tables without a primary key, huge initial copies and DDL during the sync window are the usual pain points.</p>',
          code: `-- Is the initial copy done? (subscriber)
SELECT srrelid::regclass AS table_name, srsubstate
FROM pg_subscription_rel;           -- i=init, d=copying, s=synced, r=ready

-- Generate setval statements on the OLD server at cutover, run them on the NEW one
SELECT format('SELECT setval(%L, %s, true);', schemaname || '.' || sequencename, last_value)
FROM pg_sequences WHERE last_value IS NOT NULL;`,
        },
        {
          h: 'Change data capture: Debezium and friends',
          p: '<p>Logical decoding is not only for Postgres subscribers. <b>Debezium</b> (Kafka Connect) creates a slot with the <code>pgoutput</code> plugin and a publication, and turns each row change into a Kafka event: the basis of the “outbox pattern”, search-index syncing and warehouse loading. Other consumers: <code>wal2json</code>, Airbyte, Fivetran, cloud DMS services. You can try decoding by hand with the <code>test_decoding</code> plugin:</p>',
          code: `SELECT pg_create_logical_replication_slot('demo', 'test_decoding');
INSERT INTO orders (customer_id, total) VALUES (7, 49.90);
SELECT lsn, xid, data FROM pg_logical_slot_get_changes('demo', NULL, NULL);
SELECT pg_drop_replication_slot('demo');   -- never leave demo slots behind!`,
          out: `    lsn    | xid |                                       data
-----------+-----+-----------------------------------------------------------------------------------
 0/1A2B3C8 | 812 | BEGIN 812
 0/1A2B3C8 | 812 | table public.orders: INSERT: id[bigint]:101 customer_id[bigint]:7 total[numeric]:49.90
 0/1A2B4F0 | 812 | COMMIT 812
(3 rows)`,
          tip: 'A CDC connector that is paused for a weekend leaves its slot retaining WAL the whole time. Alert on slot lag for every logical slot.',
        },
        {
          h: 'Monitoring and newer features (PG 16–18)',
          p: '<ul><li><b>PG 16</b>: logical decoding from a <b>standby</b>; parallel apply of large transactions (<code>streaming = parallel</code>); <code>origin = none</code> to avoid loops in bidirectional setups.</li><li><b>PG 17</b>: <b>failover slots</b>. Create the subscription with <code>failover = true</code>, set <code>sync_replication_slots = on</code> on the physical standby and <code>synchronized_standby_slots</code> on the primary, and the logical slot survives a primary failover. <code>pg_createsubscriber</code> converts a physical standby into a logical subscriber without the slow initial copy. <code>pg_upgrade</code> keeps logical slots and subscriptions (when the old cluster is PG 17+).</li><li><b>PG 18</b>: can publish <b>generated columns</b>; conflict counters per type in <code>pg_stat_subscription_stats</code>.</li></ul>',
          code: `-- Subscriber: is the apply worker alive and how far has it got?
SELECT subname, pid, received_lsn, latest_end_lsn, last_msg_receipt_time
FROM pg_stat_subscription;

-- Subscriber: errors so far
SELECT subname, apply_error_count, sync_error_count FROM pg_stat_subscription_stats;

-- Publisher: lag of each logical slot
SELECT slot_name, active,
       pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), confirmed_flush_lsn)) AS lag
FROM pg_replication_slots WHERE slot_type = 'logical';`,
        },
      ],
      gotchas: [
        'Schema changes are not replicated. Adding a column on the publisher first breaks apply on the subscriber (<code>logical replication target relation ... is missing replicated column</code>). Change the subscriber first.',
        'Sequences are not replicated. Forgetting <code>setval</code> at cutover causes duplicate-key errors on the first inserts.',
        'UPDATE/DELETE on a published table without a primary key or replica identity fails <b>on the publisher</b>, breaking your application, not just replication.',
        'A disabled subscription or dead CDC connector keeps its slot on the publisher, retaining WAL until the disk fills.',
        '<code>wal_level = logical</code> requires a restart and writes somewhat more WAL. Plan it into a maintenance window ahead of the project.',
      ],
      tryit: [
        {
          task: 'In two databases on the same server (<code>pub_db</code> and <code>sub_db</code>), replicate a <code>products</code> table with a publication and subscription.',
          hint: 'Needs wal_level = logical. For a subscription to the same cluster, create the slot separately: CREATE SUBSCRIPTION ... WITH (create_slot = false) after pg_create_logical_replication_slot(..., \'pgoutput\') on the publisher.',
          sol: `-- in pub_db
CREATE TABLE products (id int PRIMARY KEY, name text, price numeric);
INSERT INTO products VALUES (1, 'Mug', 9.5), (2, 'Tee', 19);
CREATE PUBLICATION prod_pub FOR TABLE products;
SELECT pg_create_logical_replication_slot('prod_sub', 'pgoutput');

-- in sub_db
CREATE TABLE products (id int PRIMARY KEY, name text, price numeric);
CREATE SUBSCRIPTION prod_sub
  CONNECTION 'dbname=pub_db host=localhost user=postgres'
  PUBLICATION prod_pub WITH (create_slot = false);
SELECT * FROM products;     -- 2 rows

-- in pub_db
INSERT INTO products VALUES (3, 'Cap', 12);
-- in sub_db: row 3 appears within a second`,
        },
        {
          task: 'Use the test_decoding plugin to watch an UPDATE and a DELETE come out of the WAL.',
          sol: `SELECT pg_create_logical_replication_slot('peek', 'test_decoding');
UPDATE products SET price = 10 WHERE id = 1;
DELETE FROM products WHERE id = 2;
SELECT data FROM pg_logical_slot_get_changes('peek', NULL, NULL);
SELECT pg_drop_replication_slot('peek');`,
        },
        {
          task: 'Create a publication that only sends EU orders and only the id, total and region columns.',
          sol: `CREATE TABLE orders (id bigint PRIMARY KEY, region text, total numeric, email text);
CREATE PUBLICATION eu_orders FOR TABLE orders (id, region, total) WHERE (region = 'eu');
SELECT * FROM pg_publication_tables WHERE pubname = 'eu_orders';`,
        },
      ],
      quiz: [
        {
          q: 'Which of these does logical replication NOT replicate?',
          opts: ['INSERTs', 'TRUNCATE', 'ALTER TABLE ... ADD COLUMN', 'DELETEs'],
          a: 2,
          why: 'DDL is not replicated. INSERT, UPDATE, DELETE and (since PG 11) TRUNCATE are.',
        },
        {
          q: 'Why is logical replication a good way to do a major version upgrade?',
          opts: ['It upgrades the binaries automatically', 'It can replicate from an older major version to a newer one, so you switch over with only seconds of downtime', 'It is faster than pg_upgrade --link', 'It copies the data files byte-for-byte'],
          a: 1,
          why: 'Logical replication works across major versions. You sync the new server while the old one runs, then cut over.',
        },
        {
          q: 'An UPDATE fails on the publisher: "does not have a replica identity and publishes updates". Best fix?',
          opts: ['Drop the publication', 'Add a primary key to the table (or set REPLICA IDENTITY)', 'Set wal_level = replica', 'Restart the subscriber'],
          a: 1,
          why: 'Updates and deletes need a way to identify rows. A primary key is the best replica identity; FULL works but is slower.',
        },
        {
          q: 'What PG 17 feature keeps a logical subscription working after the publisher fails over to its physical standby?',
          opts: ['pg_rewind', 'Failover slots (sync_replication_slots)', 'publish_via_partition_root', 'origin = none'],
          a: 1,
          why: 'With failover = true and slot synchronization, the logical slot exists on the standby, so the subscriber can continue from the new primary.',
        },
      ],
      keywords: ['CREATE PUBLICATION', 'CREATE SUBSCRIPTION', 'pgoutput', 'logical slot', 'replica identity', 'row filter', 'CDC', 'Debezium', 'pg_createsubscriber', 'failover slots'],
      docs: [
        ['Logical Replication', 'https://www.postgresql.org/docs/current/logical-replication.html'],
        ['CREATE PUBLICATION', 'https://www.postgresql.org/docs/current/sql-createpublication.html'],
        ['CREATE SUBSCRIPTION', 'https://www.postgresql.org/docs/current/sql-createsubscription.html'],
      ],
      related: ['replication-streaming', 'upgrades', 'wal', 'migrations'],
    },

    // ------------------------------------------------------------------
    {
      id: 'high-availability',
      stage: 'ops',
      level: 3,
      e: '🏗️',
      title: 'High availability — Patroni, failover and split-brain',
      one: 'High availability means automatically detecting a dead primary, promoting the best standby and redirecting clients, without ever ending up with two primaries.',
      why: 'Postgres gives you replication but no built-in automatic failover. Without an HA manager, a primary failure at night means downtime until a human wakes up; with a badly built one, it can mean two primaries and corrupted, diverged data.',
      analogy: { e: '👑', t: 'A kingdom with an heir. When the king dies, a council (etcd) must agree on exactly one successor and announce it. If two princes each think they are king, you get civil war (split-brain).' },
      sections: [
        {
          h: 'RPO, RTO and what HA is not',
          p: '<ul><li><b>RPO</b> (recovery point objective): how much committed data you can afford to lose in a failure. Async replication: usually under a second, but not zero. Synchronous replication: zero.</li><li><b>RTO</b> (recovery time objective): how long you can be down. Manual failover: minutes to hours. Automatic HA: typically 10–60 seconds.</li></ul><p>HA protects against <b>server and zone failures</b>. It does not protect against <b>bad data</b>: a <code>DELETE</code> without WHERE reaches every replica instantly. You still need PITR backups, ideally in another region (disaster recovery).</p>',
        },
        {
          h: 'The building blocks',
          p: '<ol><li><b>Replicas</b> kept up to date by streaming replication.</li><li><b>Failure detection</b>: health checks that don’t panic over one dropped packet.</li><li><b>Consensus</b>: a quorum-based store (etcd, Consul, ZooKeeper, or the Kubernetes API) that holds a <b>leader lock</b> with a time-to-live. Only the holder may be primary. With 3 or 5 voting members, a network partition leaves at most one side with a majority.</li><li><b>Fencing</b>: making sure an old primary cannot accept writes (it demotes itself if it can’t renew the lock; a watchdog reboots a hung node).</li><li><b>Client routing</b>: a virtual IP, a proxy (HAProxy, PgBouncer) or DNS that always points at the current primary.</li></ol>',
        },
        {
          h: 'Patroni + etcd: the common self-hosted stack',
          p: '<p><b>Patroni</b> is a Python daemon that runs next to each Postgres node and manages it: it bootstraps the cluster, configures replication, holds or watches the leader key in the DCS (distributed configuration store, e.g. etcd), promotes a replica when the leader key expires, and rewinds the old primary when it comes back. Each node exposes a REST API (port 8008) that answers health checks.</p>',
          code: `# /etc/patroni/patroni.yml (node pg1)
scope: shop-cluster
name: pg1
restapi:
  listen: 0.0.0.0:8008
  connect_address: 10.0.0.11:8008
etcd3:
  hosts: 10.0.0.21:2379,10.0.0.22:2379,10.0.0.23:2379
bootstrap:
  dcs:
    ttl: 30                          # leader key lifetime (seconds)
    loop_wait: 10
    retry_timeout: 10
    maximum_lag_on_failover: 1048576 # don't promote a replica >1 MB behind
    synchronous_mode: false          # true = RPO 0 via sync replication
    postgresql:
      use_pg_rewind: true
      parameters:
        max_wal_senders: 10
        max_replication_slots: 10
        wal_log_hints: "on"
postgresql:
  listen: 0.0.0.0:5432
  connect_address: 10.0.0.11:5432
  data_dir: /var/lib/postgresql/18/main
  bin_dir: /usr/lib/postgresql/18/bin
  authentication:
    superuser:   { username: postgres,   password: change-me }
    replication: { username: replicator, password: change-me }
watchdog:
  mode: automatic`,
          lang: 'text',
        },
        {
          h: 'Operating Patroni with patronictl',
          p: '<p>With Patroni, you no longer run <code>pg_ctl promote</code> or edit postgresql.conf by hand: Patroni would fight you. Use <code>patronictl</code>, which coordinates through the DCS.</p>',
          code: `patronictl -c /etc/patroni/patroni.yml list
patronictl -c /etc/patroni/patroni.yml switchover --leader pg1 --candidate pg2 --force  # planned
patronictl -c /etc/patroni/patroni.yml failover --candidate pg2                         # leader unhealthy
patronictl -c /etc/patroni/patroni.yml edit-config      # cluster-wide Postgres settings
patronictl -c /etc/patroni/patroni.yml restart shop-cluster pg2
patronictl -c /etc/patroni/patroni.yml pause            # maintenance mode: no automatic failover`,
          lang: 'sh',
          out: `+ Cluster: shop-cluster (7431209876543210987) --+----+-----------+
| Member | Host      | Role    | State     | TL | Lag in MB |
+--------+-----------+---------+-----------+----+-----------+
| pg1    | 10.0.0.11 | Leader  | running   |  4 |           |
| pg2    | 10.0.0.12 | Replica | streaming |  4 |         0 |
| pg3    | 10.0.0.13 | Replica | streaming |  4 |         0 |
+--------+-----------+---------+-----------+----+-----------+`,
        },
        {
          h: 'Routing clients to the primary',
          p: '<ul><li><b>HAProxy</b> checks each node’s Patroni REST API: <code>GET /primary</code> returns 200 only on the leader, <code>GET /replica</code> only on healthy replicas. One port for writes, one for reads.</li><li><b>Virtual IP</b> moved by vip-manager or keepalived: simplest for clients, needs a shared L2 network or cloud API support.</li><li><b>libpq multi-host</b>: list every node in the connection string and set <code>target_session_attrs=read-write</code> (or <code>primary</code>, <code>standby</code>, <code>prefer-standby</code> since PG 14). The driver tries hosts until one matches. PG 16 adds <code>load_balance_hosts=random</code>. Works with any libpq-based driver; JDBC has its own equivalent.</li></ul>',
          code: `# haproxy.cfg
listen postgres_primary
    bind *:5000
    mode tcp
    option httpchk GET /primary
    http-check expect status 200
    default-server inter 3s fall 3 rise 2 on-marked-down shutdown-sessions
    server pg1 10.0.0.11:5432 check port 8008
    server pg2 10.0.0.12:5432 check port 8008
    server pg3 10.0.0.13:5432 check port 8008

listen postgres_replicas
    bind *:5001
    mode tcp
    balance roundrobin
    option httpchk GET /replica
    http-check expect status 200
    default-server inter 3s fall 3 rise 2
    server pg1 10.0.0.11:5432 check port 8008
    server pg2 10.0.0.12:5432 check port 8008
    server pg3 10.0.0.13:5432 check port 8008

# libpq alternative, no proxy at all:
# postgresql://api@10.0.0.11,10.0.0.12,10.0.0.13/shop?target_session_attrs=read-write&connect_timeout=3`,
          lang: 'conf',
        },
        {
          h: 'Split-brain, sync mode and other trade-offs',
          p: '<p><b>Split-brain</b> is two nodes accepting writes at once, after a network partition for example. Data diverges and can’t be merged automatically. Defences: a DCS with a real quorum (3 or 5 members, in separate zones; never 2), the leader demoting itself when it can’t renew its key, a hardware or software watchdog, and <code>on-marked-down shutdown-sessions</code> in HAProxy so clients drop old connections.</p><p><b>Async vs sync</b>: with async replication, failover can lose the last moments of commits; <code>maximum_lag_on_failover</code> limits how much. Patroni’s <code>synchronous_mode: true</code> gives RPO 0 by managing <code>synchronous_standby_names</code> itself, at the cost of commit latency and of writes pausing if no sync standby is available (in <code>synchronous_mode_strict</code>).</p><p><b>Applications</b> must expect failover: reconnect on connection errors, retry idempotent transactions, keep DNS TTLs low, and use short <code>connect_timeout</code>s.</p>',
        },
        {
          h: 'Alternatives and managed HA',
          p: '<ul><li><b>pg_auto_failover</b> (Citus/Microsoft): a separate monitor node plus <code>pg_autoctl</code> on each node. Simpler than Patroni, less flexible.</li><li><b>repmgr</b>: replication management and failover daemon; older, needs more care with fencing.</li><li><b>CloudNativePG</b>: a Kubernetes operator that uses the Kubernetes API as its consensus store. Also Crunchy PGO and Zalando’s operator (Patroni-based).</li><li><b>Managed</b>: AWS RDS Multi-AZ (synchronous standby, ~60–120 s failover; Multi-AZ DB clusters are faster), Aurora (shared storage, failover usually under 30 s), Google Cloud SQL HA and AlloyDB, Azure Flexible Server zone-redundant HA. You trade control for not having to run any of the above.</li></ul><p><b>Runbook: failover drill.</b> Quarterly, in staging and then production: (1) run a load generator; (2) trigger a switchover and then a hard failure (kill -9 Postgres, or block the node with a firewall rule); (3) measure write downtime and lost transactions; (4) confirm alerts fired, apps reconnected, and the old primary rejoined as a replica; (5) write down what surprised you.</p>',
        },
      ],
      gotchas: [
        'A two-node etcd (or two-node anything) cannot form a majority after losing one member. Use 3 or 5 DCS members across failure zones.',
        'HA is not a backup. Replicas faithfully replicate mistakes, ransomware and dropped tables.',
        'Editing postgresql.conf or running <code>pg_ctl</code> directly on a Patroni node fights with Patroni. Use <code>patronictl edit-config</code> and <code>patronictl restart</code>.',
        'Async failover can lose recently committed transactions. If that is unacceptable for some data, use synchronous mode or design the app to tolerate it.',
        'Long-lived connections and DNS caching can keep apps talking to the old primary. Test that your driver and pooler actually reconnect.',
      ],
      tryit: [
        {
          task: 'Write a libpq connection string that lists three hosts and only connects to the one that accepts writes. Test it with psql against a single local server.',
          sol: `psql "postgresql://postgres@localhost:5432,localhost:5433,localhost:5434/postgres?target_session_attrs=read-write&connect_timeout=2" \\
  -c "SELECT inet_server_port(), pg_is_in_recovery();"`,
        },
        {
          task: 'Write the SQL a health check would run to decide whether a node is a writable primary and whether a replica is fresh enough (under 5 seconds behind) to receive reads.',
          sol: `-- primary check
SELECT NOT pg_is_in_recovery() AS is_primary;
-- replica freshness check
SELECT pg_is_in_recovery()
   AND coalesce(now() - pg_last_xact_replay_timestamp(), interval '0') < interval '5 seconds'
   AS replica_ok;`,
        },
        {
          task: 'Calculate: with Patroni ttl=30 and loop_wait=10, roughly how long until a replica is promoted after the primary’s machine loses power? What would you change to make it faster, and what is the risk?',
          sol: `-- The leader key must expire: up to ttl (30 s), plus up to one loop_wait (10 s) for a
-- replica to notice and promote: roughly 30-40 s of write downtime.
-- Lower ttl/loop_wait (e.g. 15/5) => faster failover, but more false failovers
-- during short network blips or etcd hiccups.`,
        },
      ],
      quiz: [
        {
          q: 'What is split-brain?',
          opts: ['A replica that lags far behind', 'Two nodes both acting as primary and accepting writes', 'A corrupted index', 'A query that uses two CPU cores'],
          a: 1,
          why: 'Split-brain means two primaries. Their data diverges and cannot be automatically reconciled.',
        },
        {
          q: 'Why does Patroni use etcd (or Consul, ZooKeeper, Kubernetes)?',
          opts: ['To store table data', 'To get a consensus-backed leader lock so exactly one node is primary', 'To compress WAL', 'To run SQL queries in parallel'],
          a: 1,
          why: 'The DCS provides a quorum-based, TTL-protected leader key. Only the holder may run as primary.',
        },
        {
          q: 'An HAProxy backend checks GET /primary on port 8008. What answers that request?',
          opts: ['PostgreSQL itself', 'The Patroni REST API on each node', 'etcd', 'PgBouncer'],
          a: 1,
          why: 'Patroni exposes health endpoints; /primary returns 200 only on the current leader.',
        },
        {
          q: 'Which setup gives RPO = 0 (no committed transaction lost on failover)?',
          opts: ['Async streaming replication', 'Synchronous replication (e.g. Patroni synchronous_mode)', 'Nightly pg_dump', 'Logical replication with copy_data'],
          a: 1,
          why: 'Only synchronous replication guarantees that every acknowledged commit exists on a standby that can be promoted.',
        },
      ],
      keywords: ['high availability', 'Patroni', 'etcd', 'failover', 'switchover', 'split-brain', 'fencing', 'HAProxy', 'target_session_attrs', 'RPO/RTO'],
      docs: [
        ['High Availability, Load Balancing, and Replication', 'https://www.postgresql.org/docs/current/high-availability.html'],
        ['libpq connection parameters', 'https://www.postgresql.org/docs/current/libpq-connect.html#LIBPQ-CONNECT-TARGET-SESSION-ATTRS'],
        ['Patroni documentation', 'https://patroni.readthedocs.io/'],
      ],
      related: ['replication-streaming', 'pitr', 'connection-pooling', 'managed-postgres'],
    },

    // ------------------------------------------------------------------
    {
      id: 'upgrades',
      stage: 'ops',
      level: 2,
      e: '⬆️',
      title: 'Upgrades — minor releases, pg_upgrade and zero-downtime majors',
      one: 'Minor upgrades (18.0 → 18.1) are a binary swap and a restart; major upgrades (17 → 18) change the on-disk catalog format and need pg_dump/restore, pg_upgrade, or logical replication.',
      why: 'Every major version is supported for five years, then gets no more security fixes. Teams that never practise upgrades end up stuck on an end-of-life version, facing one big scary jump instead of a routine yearly chore.',
      analogy: { e: '🚗', t: 'A minor release is an oil change: quick, routine, do it every time. A major release is moving to a new car: you can carry your stuff over (pg_upgrade), rebuild it from scratch (dump/restore), or drive both side by side and hop across at a red light (logical replication).' },
      sections: [
        {
          h: 'Version numbers and support policy',
          p: '<p>Since PostgreSQL 10, the version is <b>major.minor</b>: 17.6 is major 17, minor release 6.</p><ul><li><b>Major</b> versions arrive once a year, around September (PG 18: September 2025). They add features and may change behaviour; read the “Migration to Version X” section of the release notes.</li><li><b>Minor</b> releases come out at least quarterly (second Thursday of February, May, August and November), plus emergency releases for serious security bugs. They contain only bug and security fixes and never change the data format.</li><li>Each major version is supported for <b>5 years</b>. As of late 2026: 14 (end of life November 2026), 15, 16, 17 and 18 are supported; 13 and older are not.</li></ul>',
          code: `SELECT version();
SHOW server_version;
SHOW server_version_num;   -- 180001 = 18.1, handy for scripts`,
          out: `                                         version
-----------------------------------------------------------------------------------------
 PostgreSQL 18.1 on x86_64-pc-linux-gnu, compiled by gcc (Debian 12.2.0-14) 12.2.0, 64-bit
(1 row)`,
        },
        {
          h: 'Minor upgrades: just do them',
          p: '<p>Install the new packages and restart. No dump, no pg_upgrade. With replicas, upgrade the standbys first, then switch over and upgrade the old primary, for only a few seconds of downtime. Occasionally the release notes ask for an extra step (for example reindexing a certain kind of index after a bug fix), so skim them each time. The PostgreSQL community recommends always running the latest minor release.</p>',
          code: `# Debian/Ubuntu (PGDG repository)
sudo apt-get update
sudo apt-get install --only-upgrade postgresql-18
sudo systemctl restart postgresql@18-main

# RHEL/Rocky
sudo dnf upgrade postgresql18-server
sudo systemctl restart postgresql-18

# Docker: bump the tag (postgres:18.0 -> postgres:18.1) and recreate the container`,
          lang: 'sh',
        },
        {
          h: 'Three ways to do a major upgrade',
          p: '<ul><li><b>pg_dump + pg_restore</b>: simplest and cleanest (also removes bloat), but downtime = dump + restore time. Fine for databases up to a few tens of GB. Use the <b>new</b> version’s pg_dump.</li><li><b>pg_upgrade</b>: rewrites only the system catalogs and reuses the data files. With <code>--link</code>, <code>--clone</code> or <code>--swap</code> it takes minutes regardless of database size. The standard choice for self-hosted servers. Managed services run it behind their “upgrade” button.</li><li><b>Logical replication</b>: build a new-version server, replicate into it, cut over. Seconds of downtime and an easy rollback, but more moving parts (no DDL, sequences, tables need replica identity). See the logical replication lesson.</li></ul>',
        },
        {
          h: 'Runbook: pg_upgrade 17 → 18',
          p: '<p>pg_upgrade transfer modes: <code>--copy</code> (default; old cluster stays usable, needs 2× disk, slow), <code>--link</code> (hard links; minutes; the old cluster is unusable once the new one starts), <code>--clone</code> (copy-on-write reflinks on XFS, Btrfs or APFS), <code>--copy-file-range</code> (PG 17), and <code>--swap</code> (PG 18; moves directories, the fastest).</p>',
          code: `# 0. Full backup first. Install PG 18 binaries AND every extension's PG 18 package
#    (e.g. postgresql-18-pgvector, postgresql-18-postgis-3).
OLD=/usr/lib/postgresql/17/bin
NEW=/usr/lib/postgresql/18/bin
OLDDATA=/var/lib/postgresql/17/main
NEWDATA=/var/lib/postgresql/18/main

# 1. Init the new cluster with the SAME encoding, locale and checksum setting.
#    PG 18 initdb enables data checksums by default; if the old cluster has none
#    (psql -c 'SHOW data_checksums'), add --no-data-checksums.
$NEW/initdb -D $NEWDATA --encoding=UTF8 --locale=en_US.UTF-8 --no-data-checksums

# 2. Dry run: safe to run while the old server is up
$NEW/pg_upgrade -b $OLD -B $NEW -d $OLDDATA -D $NEWDATA --check

# 3. Downtime starts: stop the old server, upgrade for real
$OLD/pg_ctl -D $OLDDATA stop -m fast
$NEW/pg_upgrade -b $OLD -B $NEW -d $OLDDATA -D $NEWDATA --link --jobs=8

# 4. Copy over your postgresql.conf / pg_hba.conf changes, then start PG 18
$NEW/pg_ctl -D $NEWDATA -l /var/log/postgresql/pg18.log start

# 5. Fill in any statistics pg_upgrade could not carry (PG 18)
$NEW/vacuumdb --all --analyze-in-stages --missing-stats-only`,
          lang: 'sh',
          out: `Performing Consistency Checks
-----------------------------
Checking cluster versions                                     ok
Checking database connection settings                         ok
Checking database user is the install user                    ok
Checking for prepared transactions                            ok
...
*Clusters are compatible*`,
          tip: 'On Debian/Ubuntu, <code>pg_upgradecluster 17 main</code> wraps all of this (including the config files in /etc). Run pg_upgrade as the <code>postgres</code> OS user from a directory it can write to: it leaves logs in <code>pg_upgrade_output.d</code>.',
        },
        {
          h: 'After the upgrade',
          p: '<ul><li><b>Planner statistics</b>: before PG 18, pg_upgrade did not carry optimizer statistics, so every query ran on guesses until you finished <code>vacuumdb --all --analyze-in-stages</code>, which could take hours on big databases. <b>PG 18 keeps them</b>; only things it cannot transfer (like extended statistics from CREATE STATISTICS) need the <code>--missing-stats-only</code> pass.</li><li><b>Extensions</b>: pg_upgrade keeps the old extension version. Run <code>ALTER EXTENSION name UPDATE;</code> in each database to get the new one.</li><li><b>Standbys</b>: they can’t be pg_upgraded independently. Rebuild them with pg_basebackup, or use the rsync <code>--hard-links</code> procedure in the pg_upgrade docs.</li><li><b>Logical replication</b>: from a PG 17+ old cluster, logical slots and subscriptions are preserved.</li><li>Keep the old data directory until you are confident, then run the <code>delete_old_cluster.sh</code> script pg_upgrade generated.</li></ul>',
          code: `-- Which extensions have newer versions available?
SELECT name, installed_version, default_version
FROM pg_available_extensions
WHERE installed_version IS NOT NULL AND installed_version <> default_version;

ALTER EXTENSION pg_stat_statements UPDATE;`,
        },
        {
          h: 'Testing checklist before a major upgrade',
          p: '<ol><li>Read the release notes’ <b>incompatibilities</b> for every version you skip (e.g. PG 15’s public schema change, PG 18’s md5 deprecation and checksums default).</li><li>Confirm every extension (and version) exists for the target, especially on managed services.</li><li>Restore a recent production backup on a test server and run pg_upgrade on it. Time it.</li><li>Run the application test suite and a replay of real queries; compare <code>EXPLAIN</code> plans and latency for the top queries from pg_stat_statements.</li><li>Check drivers, ORMs, poolers (PgBouncer) and tooling support the new version.</li><li>Write the rollback plan: with <code>--link</code> there is no going back except restoring a backup or reverse logical replication.</li><li>Schedule it, announce it, do it, then monitor errors and slow queries closely for a week.</li></ol>',
        },
      ],
      gotchas: [
        'A data-checksum mismatch makes pg_upgrade refuse to run. PG 18’s initdb turns checksums on by default, so upgrading from an older cluster without them needs <code>initdb --no-data-checksums</code> (or enable checksums on the old cluster first with <code>pg_checksums --enable</code> while it is stopped).',
        'After <code>pg_upgrade --link</code>, once you start the new server, the old cluster must never be started again: they share data files.',
        'Missing extension binaries for the new version make <code>pg_upgrade --check</code> fail with “could not load library”. Install the matching packages first.',
        'Before PG 18, forgetting to ANALYZE after pg_upgrade made the first hours after the upgrade painfully slow. Still check the --missing-stats-only step on PG 18.',
        'Skipping minor releases leaves known security holes open. Minor upgrades are low-risk; automate them.',
      ],
      tryit: [
        {
          task: 'Find your server’s version, and check whether any installed extension is behind the version shipped with your binaries.',
          sol: `SELECT version();
SELECT name, installed_version, default_version
FROM pg_available_extensions
WHERE installed_version IS NOT NULL AND installed_version <> default_version;`,
        },
        {
          task: 'Check the settings that must match between old and new clusters for pg_upgrade.',
          sol: `SHOW data_checksums;
SHOW server_encoding;
SELECT datname, datcollate, datctype, datlocprovider FROM pg_database;`,
        },
        {
          task: 'On a test machine with two versions installed, run <code>pg_upgrade --check</code> between two throwaway clusters.',
          sol: `OLD=/usr/lib/postgresql/17/bin; NEW=/usr/lib/postgresql/18/bin
$OLD/initdb -D /tmp/old17
$NEW/initdb -D /tmp/new18 --no-data-checksums
cd /tmp && $NEW/pg_upgrade -b $OLD -B $NEW -d /tmp/old17 -D /tmp/new18 --check`,
        },
      ],
      quiz: [
        {
          q: 'What does upgrading from 18.0 to 18.2 require?',
          opts: ['pg_upgrade', 'pg_dump and restore', 'Installing the new binaries and restarting', 'Logical replication'],
          a: 2,
          why: 'Minor releases never change the on-disk format. Swap binaries, restart (standbys first if you have them).',
        },
        {
          q: 'How long is each PostgreSQL major version supported?',
          opts: ['1 year', '3 years', '5 years', '10 years'],
          a: 2,
          why: 'The community supports each major version for five years after its initial release.',
        },
        {
          q: 'What is the main trade-off of pg_upgrade --link?',
          opts: ['It copies all data so needs double disk space', 'It is fast, but the old cluster cannot be used once the new one has started', 'It only works across one major version', 'It requires logical replication'],
          a: 1,
          why: 'Hard links share the data files. Starting the new cluster modifies them, so falling back means restoring a backup.',
        },
        {
          q: 'What changed about planner statistics in PG 18’s pg_upgrade?',
          opts: ['Statistics are now deleted', 'Statistics are preserved, so you no longer need a full ANALYZE before queries plan well', 'Statistics are converted to extended statistics', 'Nothing'],
          a: 1,
          why: 'PG 18 transfers most optimizer statistics. vacuumdb --analyze-in-stages --missing-stats-only covers what is left.',
        },
      ],
      keywords: ['major version', 'minor release', 'pg_upgrade', '--link', '--check', 'vacuumdb --analyze-in-stages', 'ALTER EXTENSION UPDATE', 'end of life', 'data checksums'],
      docs: [
        ['Upgrading a PostgreSQL Cluster', 'https://www.postgresql.org/docs/current/upgrading.html'],
        ['pg_upgrade', 'https://www.postgresql.org/docs/current/pgupgrade.html'],
        ['Versioning Policy', 'https://www.postgresql.org/support/versioning/'],
      ],
      related: ['replication-logical', 'backups', 'versions', 'extensions'],
    },

    // ------------------------------------------------------------------
    {
      id: 'monitoring',
      stage: 'ops',
      level: 2,
      e: '📈',
      title: 'Monitoring — the queries every DBA keeps handy',
      one: 'Postgres exposes its live state through pg_stat_* views: who is connected and what they are running, how tables and indexes are used, I/O, checkpoints and replication; plus a server log you tune to catch slow queries and lock waits.',
      why: 'When the site is slow at 2 am, the answer is almost always in <code>pg_stat_activity</code>: a long transaction, a lock pile-up, a runaway query. Knowing these few queries, and graphing them before you need them, is the difference between a 5-minute and a 5-hour incident.',
      analogy: { e: '🩺', t: 'A patient monitor in a hospital: heart rate (transactions per second), blood pressure (connections), temperature (cache hit ratio). You watch trends all day so you notice when something drifts, not only when the alarm goes off.' },
      sections: [
        {
          h: 'pg_stat_activity: what is happening right now',
          p: '<p>One row per server process. Key columns: <code>pid</code>, <code>usename</code>, <code>datname</code>, <code>application_name</code>, <code>client_addr</code>, <code>state</code> (<code>active</code>, <code>idle</code>, <code>idle in transaction</code>, <code>idle in transaction (aborted)</code>), <code>wait_event_type</code>/<code>wait_event</code> (what it is waiting for: <code>Lock</code>, <code>IO</code>, <code>LWLock</code>, <code>Client</code>...), <code>query_start</code>, <code>xact_start</code>, <code>backend_type</code> and <code>query</code> (the current or last statement).</p>',
          code: `-- Longest-running active queries
SELECT pid, usename, application_name AS app,
       now() - query_start AS runtime,
       wait_event_type, wait_event,
       left(query, 60) AS query
FROM pg_stat_activity
WHERE state = 'active'
  AND backend_type = 'client backend'
  AND pid <> pg_backend_pid()
ORDER BY runtime DESC
LIMIT 10;`,
          out: `  pid  | usename  |   app    |    runtime     | wait_event_type |  wait_event   |                            query
-------+----------+----------+----------------+-----------------+---------------+--------------------------------------------------------------
 48211 | api      | checkout | 00:04:12.30871 | Lock            | transactionid | UPDATE inventory SET stock = stock - 1 WHERE product_id = $1
 48190 | metabase | metabase | 00:02:55.10233 | IO              | DataFileRead  | SELECT date_trunc('day', created_at), count(*) FROM orders G
 48302 | api      | checkout | 00:00:01.0042  |                 |               | SELECT * FROM carts WHERE user_id = $1
(3 rows)`,
          tip: 'Set <code>application_name</code> in every service’s connection string (<code>?application_name=checkout</code>). It makes pg_stat_activity, logs and pg_stat_statements far easier to read during an incident. PG 17 added the <code>pg_wait_events</code> view that describes every wait event.',
        },
        {
          h: 'Idle-in-transaction sessions and blocked queries',
          p: '<p><b>Idle in transaction</b> means a client ran <code>BEGIN</code>, did something, and is now doing nothing without committing. It may hold locks and it holds back VACUUM for the whole cluster. Usually an app bug (missing commit, an HTTP call inside a transaction).</p><p><code>pg_blocking_pids(pid)</code> returns the pids blocking a given session, which makes lock chains easy to untangle.</p>',
          code: `-- Open transactions doing nothing
SELECT pid, usename, application_name AS app,
       now() - xact_start   AS xact_age,
       now() - state_change AS idle_for,
       left(query, 50)      AS last_query
FROM pg_stat_activity
WHERE state LIKE 'idle in transaction%'
ORDER BY xact_age DESC;

-- Who blocks whom
SELECT blocked.pid               AS blocked_pid,
       left(blocked.query, 40)   AS blocked_query,
       blocker.pid               AS blocker_pid,
       blocker.state             AS blocker_state,
       left(blocker.query, 40)   AS blocker_query
FROM pg_stat_activity AS blocked
CROSS JOIN LATERAL unnest(pg_blocking_pids(blocked.pid)) AS b(pid)
JOIN pg_stat_activity AS blocker ON blocker.pid = b.pid;`,
          out: ` blocked_pid |              blocked_query               | blocker_pid |    blocker_state    |              blocker_query
-------------+------------------------------------------+-------------+---------------------+------------------------------------------
       48211 | UPDATE inventory SET stock = stock - 1 W |       47950 | idle in transaction | UPDATE inventory SET stock = stock - 1 W
(1 row)`,
        },
        {
          h: 'Stopping a query: cancel vs terminate',
          p: '<ul><li><code>pg_cancel_backend(pid)</code> cancels the <b>current query</b>, like Ctrl+C. The session survives; its transaction is aborted. Try this first.</li><li><code>pg_terminate_backend(pid)</code> ends the whole <b>session</b>, rolling back its transaction and releasing its locks. Needed for idle-in-transaction blockers, which have no running query to cancel.</li></ul><p>You need superuser, the same role, or membership in <code>pg_signal_backend</code>. Rolling back a huge transaction can take a while; don’t <code>kill -9</code> a backend from the shell: that crashes and restarts the whole server.</p>',
          code: `SELECT pg_cancel_backend(48190);       -- stop the runaway report
SELECT pg_terminate_backend(47950);    -- kill the idle-in-transaction blocker

-- Bulk: end sessions idle in transaction for more than 30 minutes
SELECT pid, pg_terminate_backend(pid)
FROM pg_stat_activity
WHERE state = 'idle in transaction'
  AND now() - state_change > interval '30 minutes';`,
        },
        {
          h: 'Database-level health: connections, cache, commits',
          p: '<p><code>pg_stat_database</code> holds cumulative counters per database since the last stats reset. Graph their <b>rate of change</b>: commits and rollbacks per second, blocks read from disk vs found in shared buffers (the <b>cache hit ratio</b>, normally above 99% for OLTP), temp files written (queries spilling to disk because <code>work_mem</code> is too small), and deadlocks.</p>',
          code: `SELECT datname,
       numbackends AS conns,
       round(100.0 * blks_hit / nullif(blks_hit + blks_read, 0), 2) AS cache_hit_pct,
       xact_commit, xact_rollback, deadlocks,
       temp_files, pg_size_pretty(temp_bytes) AS temp_written
FROM pg_stat_database
WHERE datname IS NOT NULL
ORDER BY numbackends DESC;

-- Connection headroom
SELECT count(*) AS total,
       count(*) FILTER (WHERE state = 'active') AS active,
       count(*) FILTER (WHERE state LIKE 'idle in transaction%') AS idle_in_tx,
       current_setting('max_connections')::int AS max_conns
FROM pg_stat_activity WHERE backend_type = 'client backend';`,
          out: ` datname  | conns | cache_hit_pct | xact_commit | xact_rollback | deadlocks | temp_files | temp_written
----------+-------+---------------+-------------+---------------+-----------+------------+--------------
 shop     |    87 |         99.62 |   918273645 |        120344 |         3 |       4120 | 38 GB
 postgres |     2 |         99.99 |      581204 |            12 |         0 |          0 | 0 bytes
(2 rows)`,
          tip: 'The cache hit ratio only counts Postgres’s shared buffers. A “miss” may still be served from the OS page cache, so a 95% ratio isn’t necessarily slow. Trends and sudden drops matter more than the absolute number.',
        },
        {
          h: 'Tables, indexes, I/O and checkpoints',
          p: '<ul><li><code>pg_stat_user_tables</code>: sequential vs index scans, live and dead rows, last (auto)vacuum and (auto)analyze. A big table with many <code>seq_scan</code>s may be missing an index; a high <code>n_dead_tup</code> means autovacuum is behind. PG 16 added <code>last_seq_scan</code> and <code>last_idx_scan</code>.</li><li><code>pg_stat_io</code> (PG 16): I/O broken down by backend type, object and context: reads, writes, extends, hits, evictions, fsyncs. Shows whether client backends are doing their own writes (bad: shared_buffers or bgwriter undersized) and how much I/O autovacuum or bulk loads cause. PG 18 adds byte counters and WAL I/O.</li><li><code>pg_stat_checkpointer</code> (PG 17; before that, in <code>pg_stat_bgwriter</code>): many requested (not timed) checkpoints mean <code>max_wal_size</code> is too small.</li></ul>',
          code: `-- Tables with the most dead rows, and when autovacuum last visited
SELECT relname, n_live_tup, n_dead_tup,
       round(100.0 * n_dead_tup / nullif(n_live_tup + n_dead_tup, 0), 1) AS dead_pct,
       seq_scan, idx_scan, last_autovacuum, last_autoanalyze
FROM pg_stat_user_tables
ORDER BY n_dead_tup DESC LIMIT 10;

-- Who does the I/O? (PG 16+)
SELECT backend_type, object, context, reads, hits, writes, evictions, fsyncs
FROM pg_stat_io
WHERE coalesce(reads, 0) + coalesce(writes, 0) > 0
ORDER BY reads DESC NULLS LAST LIMIT 8;

-- Checkpoint health (PG 17+)
SELECT num_timed, num_requested, buffers_written, write_time, sync_time
FROM pg_stat_checkpointer;`,
        },
        {
          h: 'Logging settings worth turning on',
          p: '<p>The server log catches things stats views can’t: individual slow statements, lock waits, temp-file spills, autovacuum runs, connection storms. Analyse it with <b>pgBadger</b>, which turns logs into an HTML report.</p>',
          code: `# postgresql.conf (all reloadable)
log_line_prefix = '%m [%p] %q%u@%d app=%a '   # time, pid, user@db, application
log_min_duration_statement = 500ms            # log statements slower than this
log_lock_waits = on                           # log waits longer than deadlock_timeout
deadlock_timeout = 1s
log_temp_files = 0                            # log every temp file (size)
log_autovacuum_min_duration = 10s             # default 10min since PG 15
log_checkpoints = on                          # default on since PG 15
log_connections = on                          # PG 18 also accepts a list of aspects
log_disconnections = on
log_statement = 'ddl'                         # record every schema change`,
          lang: 'conf',
          tip: 'Avoid <code>log_statement = \'all\'</code> on busy servers: the log volume itself becomes a performance problem, and it records sensitive data. Use pg_stat_statements for aggregate query stats.',
        },
        {
          h: 'Dashboards and alerts: postgres_exporter and friends',
          p: '<p>Run a metrics agent with a dedicated role in <code>pg_monitor</code>. The Prometheus <b>postgres_exporter</b> is the common open-source choice (with Grafana dashboards); alternatives include pgwatch, Percona PMM, pganalyze, Datadog and cloud-provider monitoring.</p><p><b>Alerts worth having</b>: instance down; connections &gt; 80% of max; replication lag or an inactive slot; transaction ID age (<code>age(datfrozenxid)</code>) &gt; ~1 billion; WAL archiving failures; transactions open longer than N minutes; disk &gt; 80%; deadlocks; rising rollback rate.</p>',
          code: `CREATE ROLE postgres_exporter LOGIN PASSWORD 'change-me';
GRANT pg_monitor TO postgres_exporter;

-- Then, on the host:
--   DATA_SOURCE_NAME="postgresql://postgres_exporter:change-me@localhost:5432/postgres?sslmode=disable" \\
--     ./postgres_exporter --web.listen-address=:9187`,
        },
      ],
      gotchas: [
        '<code>pg_stat_*</code> counters are cumulative since the last reset (or crash). Look at rates over time, and check <code>stats_reset</code> before drawing conclusions.',
        'Non-superusers see <code>&lt;insufficient privilege&gt;</code> in the <code>query</code> column of other roles’ sessions. Grant <code>pg_read_all_stats</code> (or <code>pg_monitor</code>) to monitoring users.',
        '<code>pg_cancel_backend</code> does nothing to an idle-in-transaction session: there is no running query. Use <code>pg_terminate_backend</code>.',
        'Never <code>kill -9</code> a Postgres backend. The postmaster treats it as a crash, terminates every session and runs crash recovery.',
        'Table statistics are per server: a replica has its own pg_stat_user_tables. An index unused on the primary might be busy serving reports on a replica.',
      ],
      tryit: [
        {
          task: 'In one psql session run <code>BEGIN; SELECT * FROM pg_class LIMIT 1;</code> and leave it open. From a second session, find it using pg_stat_activity, then terminate it.',
          sol: `SELECT pid, state, now() - xact_start AS age, left(query, 40)
FROM pg_stat_activity WHERE state = 'idle in transaction';
SELECT pg_terminate_backend(12345);   -- use the pid returned above`,
        },
        {
          task: 'Create a lock chain: session A runs <code>BEGIN; UPDATE products SET price = price WHERE id = 1;</code>, session B runs the same UPDATE. From session C, show who blocks whom.',
          sol: `SELECT pid, pg_blocking_pids(pid) AS blocked_by, state, wait_event_type, left(query, 50)
FROM pg_stat_activity
WHERE cardinality(pg_blocking_pids(pid)) > 0;`,
        },
        {
          task: 'Compute the cache hit ratio and temp-file usage for your current database.',
          sol: `SELECT round(100.0 * blks_hit / nullif(blks_hit + blks_read, 0), 2) AS cache_hit_pct,
       temp_files, pg_size_pretty(temp_bytes)
FROM pg_stat_database WHERE datname = current_database();`,
        },
        {
          task: 'Find which backend types have done the most reads since the last stats reset (PG 16+).',
          sol: `SELECT backend_type, sum(reads) AS reads, sum(hits) AS hits
FROM pg_stat_io GROUP BY backend_type ORDER BY reads DESC NULLS LAST;`,
        },
      ],
      quiz: [
        {
          q: 'A session shows state = idle in transaction for 2 hours. Why is that a problem even if it holds no locks?',
          opts: ['It uses a lot of CPU', 'It holds back VACUUM from removing dead rows across the cluster, causing bloat', 'It fills pg_wal', 'It blocks new connections'],
          a: 1,
          why: 'An open transaction keeps its snapshot horizon alive; VACUUM can’t remove row versions that it might still see.',
        },
        {
          q: 'What is the difference between pg_cancel_backend and pg_terminate_backend?',
          opts: ['None', 'Cancel stops the current query; terminate ends the whole session', 'Cancel works only for superusers', 'Terminate only works on idle sessions'],
          a: 1,
          why: 'Cancel is like Ctrl+C on the running statement; terminate closes the connection, rolling back its transaction and releasing locks.',
        },
        {
          q: 'Which view (PG 16+) breaks down reads, writes, hits and evictions by backend type and context?',
          opts: ['pg_stat_database', 'pg_stat_io', 'pg_statio_user_tables', 'pg_stat_wal'],
          a: 1,
          why: 'pg_stat_io was added in PG 16 for exactly this. pg_statio_user_tables is per table and only counts reads vs hits.',
        },
        {
          q: 'Which role should a monitoring agent like postgres_exporter be granted?',
          opts: ['SUPERUSER', 'pg_monitor', 'pg_write_all_data', 'pg_database_owner'],
          a: 1,
          why: 'pg_monitor gives read access to statistics and settings without superuser powers.',
        },
      ],
      keywords: ['pg_stat_activity', 'pg_blocking_pids', 'pg_terminate_backend', 'pg_stat_database', 'pg_stat_user_tables', 'pg_stat_io', 'cache hit ratio', 'log_min_duration_statement', 'postgres_exporter', 'pg_monitor'],
      docs: [
        ['The Cumulative Statistics System', 'https://www.postgresql.org/docs/current/monitoring-stats.html'],
        ['Error Reporting and Logging', 'https://www.postgresql.org/docs/current/runtime-config-logging.html'],
        ['Server Signaling Functions', 'https://www.postgresql.org/docs/current/functions-admin.html#FUNCTIONS-ADMIN-SIGNAL'],
      ],
      related: ['pg-stat-statements', 'locks', 'maintenance', 'replication-streaming'],
    },

    // ------------------------------------------------------------------
    {
      id: 'maintenance',
      stage: 'ops',
      level: 2,
      e: '🧹',
      title: 'Routine maintenance — the DBA’s checklist',
      one: 'A healthy Postgres needs a little regular care: autovacuum keeping up, bloat and wraparound under control, unused indexes removed, sizes and disk tracked, and timeouts that stop runaway sessions.',
      why: 'Most Postgres outages are slow-motion: a table bloats for months, transaction IDs creep toward wraparound, a forgotten transaction holds back vacuum, the disk fills. A 15-minute weekly checklist catches all of them early.',
      analogy: { e: '🚲', t: 'Bike maintenance: oil the chain (autovacuum), pump the tyres (ANALYZE), throw out parts you never use (unused indexes), and check the brakes (timeouts) before you need them.' },
      sections: [
        {
          h: 'The checklist',
          p: '<p><b>Daily</b> (automate and alert):</p><ul><li>Backups succeeded; WAL archiving has no failures.</li><li>Replication lag and replication slots are healthy.</li><li>No transactions open for hours; no idle-in-transaction pile-ups.</li><li>Disk usage and growth rate.</li></ul><p><b>Weekly</b>:</p><ul><li>Autovacuum is keeping up: dead-row counts, last autovacuum times.</li><li>Transaction ID age is far from the limits.</li><li>Top queries in pg_stat_statements; new slow queries in the log.</li><li>Largest and fastest-growing tables and indexes.</li></ul><p><b>Monthly / quarterly</b>:</p><ul><li>Unused and duplicate indexes; index and table bloat.</li><li>Run a restore test and a failover drill.</li><li>Apply the latest minor release.</li><li>Run <code>pg_amcheck</code> to verify index and heap consistency.</li></ul>',
        },
        {
          h: 'Autovacuum health and wraparound',
          p: '<p>Autovacuum removes dead row versions, refreshes planner statistics and <b>freezes</b> old rows so 32-bit transaction IDs can be reused. By default a table is vacuumed when dead rows exceed 50 + 20% of its rows, which is far too lazy for a 500-million-row table: tune big, busy tables individually. Freezing must keep <code>age(datfrozenxid)</code> well below about 2 billion; autovacuum forces an aggressive freeze at <code>autovacuum_freeze_max_age</code> (200 million by default).</p>',
          code: `-- How close is each database to transaction ID wraparound?
SELECT datname, age(datfrozenxid) AS xid_age,
       round(100.0 * age(datfrozenxid) / 2147483647, 1) AS pct_of_limit
FROM pg_database ORDER BY xid_age DESC;

-- Is autovacuum running right now, and on what?
SELECT pid, now() - xact_start AS running_for, left(query, 70) AS what
FROM pg_stat_activity WHERE backend_type = 'autovacuum worker';

-- Vacuum a busy table when 1% (not 20%) of its rows are dead
ALTER TABLE events SET (
  autovacuum_vacuum_scale_factor  = 0.01,
  autovacuum_vacuum_threshold     = 1000,
  autovacuum_analyze_scale_factor = 0.02
);`,
          out: `  datname  |  xid_age  | pct_of_limit
-----------+-----------+--------------
 shop      | 187654321 |          8.7
 postgres  |  45123987 |          2.1
 template1 |  45123987 |          2.1
(3 rows)`,
          tip: 'If autovacuum can’t keep up globally, raise <code>autovacuum_vacuum_cost_limit</code> (it is throttled by default) and <code>autovacuum_max_workers</code>. PG 18 can change the worker count with a reload (up to <code>autovacuum_worker_slots</code>) and adds <code>autovacuum_vacuum_max_threshold</code> so huge tables are not left too long.',
        },
        {
          h: 'Sizes: databases, tables, indexes',
          p: '<p>The size functions: <code>pg_database_size()</code>, <code>pg_relation_size()</code> (just the main data file), <code>pg_table_size()</code> (table + TOAST + maps, no indexes), <code>pg_indexes_size()</code>, and <code>pg_total_relation_size()</code> (everything). Wrap them in <code>pg_size_pretty()</code> for humans. In psql, <code>\\l+</code>, <code>\\dt+</code> and <code>\\di+</code> show sizes too.</p>',
          code: `SELECT datname, pg_size_pretty(pg_database_size(datname)) AS size
FROM pg_database ORDER BY pg_database_size(datname) DESC;

SELECT schemaname || '.' || relname                     AS table_name,
       pg_size_pretty(pg_total_relation_size(relid))   AS total,
       pg_size_pretty(pg_table_size(relid))            AS table_and_toast,
       pg_size_pretty(pg_indexes_size(relid))          AS indexes
FROM pg_stat_user_tables
ORDER BY pg_total_relation_size(relid) DESC
LIMIT 10;`,
          out: `     table_name     |  total  | table_and_toast | indexes
--------------------+---------+-----------------+---------
 app.events         | 412 GB  | 288 GB          | 124 GB
 app.orders         | 96 GB   | 61 GB           | 35 GB
 app.order_items    | 71 GB   | 44 GB           | 27 GB
(3 rows)`,
          tip: 'Indexes larger than their table are a hint to check for unused or bloated indexes.',
        },
        {
          h: 'Bloat: measure, then fix without downtime',
          p: '<p><b>Bloat</b> is space inside tables and indexes left behind by dead rows. Plain VACUUM makes it reusable but rarely returns it to the OS. Measure with the <code>pgstattuple</code> extension (exact or approximate), then pick a fix:</p><ul><li><code>REINDEX INDEX CONCURRENTLY</code> (PG 12+): rebuilds a bloated index without blocking writes.</li><li><b>pg_repack</b> (extension + CLI): rebuilds a table online, holding an exclusive lock only briefly at the start and end. Needs a primary key or unique index, and free disk for a full copy.</li><li><code>VACUUM FULL</code> and <code>CLUSTER</code>: rewrite the table compactly (CLUSTER also orders it by an index) but hold an <b>ACCESS EXCLUSIVE</b> lock the whole time: no reads, no writes. Only in a maintenance window.</li></ul>',
          code: `CREATE EXTENSION IF NOT EXISTS pgstattuple;

SELECT pg_size_pretty(table_len) AS size,
       round(dead_tuple_percent::numeric, 1)  AS dead_pct,
       round(approx_free_percent::numeric, 1) AS free_pct
FROM pgstattuple_approx('app.orders');

SELECT avg_leaf_density, leaf_fragmentation
FROM pgstatindex('app.orders_created_at_idx');   -- density well below ~70% => bloated

REINDEX INDEX CONCURRENTLY app.orders_created_at_idx;

-- A failed concurrent reindex leaves an INVALID index (suffix _ccnew); find and drop them
SELECT indexrelid::regclass FROM pg_index WHERE NOT indisvalid;`,
        },
        {
          h: 'Unused and duplicate indexes',
          p: '<p>Every index slows down every INSERT and most UPDATEs, uses disk and memory, and makes vacuum slower. Find indexes with no scans since stats were last reset, skipping ones that enforce uniqueness. Check the <b>replicas</b> as well, and make sure stats have been collecting for a full business cycle (a month-end report may use an index once a month).</p>',
          code: `SELECT s.schemaname, s.relname AS table_name, s.indexrelname AS index_name,
       pg_size_pretty(pg_relation_size(s.indexrelid)) AS size, s.idx_scan
FROM pg_stat_user_indexes s
JOIN pg_index i ON i.indexrelid = s.indexrelid
WHERE s.idx_scan = 0
  AND NOT i.indisunique
  AND NOT i.indisprimary
ORDER BY pg_relation_size(s.indexrelid) DESC;

-- Since when have stats been collecting?
SELECT stats_reset FROM pg_stat_database WHERE datname = current_database();

DROP INDEX CONCURRENTLY app.orders_status_idx;   -- doesn't block writes`,
        },
        {
          h: 'Guard rails: timeouts',
          p: '<p>Timeouts stop one bad session from hurting everyone. Set them <b>per role</b> so the app, analysts and migrations get different limits:</p><ul><li><code>statement_timeout</code>: cancel any statement running longer than this.</li><li><code>lock_timeout</code>: give up waiting for a lock. Essential for migrations, so an <code>ALTER TABLE</code> stuck behind a long query doesn’t queue every other query behind itself.</li><li><code>idle_in_transaction_session_timeout</code>: end sessions that sit idle inside a transaction.</li><li><code>idle_session_timeout</code> (PG 14): end idle sessions (careful with poolers).</li><li><code>transaction_timeout</code> (PG 17): cap the total length of a transaction.</li></ul>',
          code: `ALTER ROLE api SET statement_timeout = '15s';
ALTER ROLE api SET idle_in_transaction_session_timeout = '60s';
ALTER ROLE api SET transaction_timeout = '2min';          -- PG 17+
ALTER ROLE metabase SET statement_timeout = '10min';
ALTER ROLE migrator SET lock_timeout = '5s';

-- In a migration script:
SET lock_timeout = '3s';
ALTER TABLE orders ADD COLUMN gift_note text;   -- fails fast instead of blocking traffic`,
          tip: 'Avoid a global <code>statement_timeout</code> in postgresql.conf: it also hits manual maintenance such as index builds and VACUUM. Role-level settings are more precise.',
        },
        {
          h: 'Automate it: pg_cron and pg_amcheck',
          p: '<p><b>pg_cron</b> runs SQL on a cron schedule inside the database (available on most managed services). <b>pg_amcheck</b> (PG 14) checks B-tree indexes and heap tables for corruption, so you find problems before a query does.</p>',
          code: `-- postgresql.conf: shared_preload_libraries = 'pg_cron'   (restart)
CREATE EXTENSION pg_cron;

SELECT cron.schedule('purge-sessions', '*/15 * * * *',
  $$DELETE FROM app.sessions WHERE expires_at < now()$$);
SELECT cron.schedule('analyze-events', '30 3 * * *', 'ANALYZE app.events');

SELECT jobid, jobname, schedule, command FROM cron.job;
SELECT jobid, status, start_time, return_message
FROM cron.job_run_details ORDER BY start_time DESC LIMIT 5;

-- From the shell (monthly, against a replica or restored copy):
--   pg_amcheck -d shop --heapallindexed -j 4`,
        },
      ],
      gotchas: [
        '<code>VACUUM FULL</code> and <code>CLUSTER</code> lock the table against reads and writes for the whole rewrite, and need free disk equal to the table’s size. Use pg_repack or REINDEX CONCURRENTLY in production.',
        'Disabling autovacuum on a table (<code>autovacuum_enabled = false</code>) to “save I/O” leads to bloat and, eventually, forced anti-wraparound vacuums at the worst moment.',
        'An index with <code>idx_scan = 0</code> on the primary might be used heavily on a replica, or by a monthly job. Check everywhere before dropping.',
        'A long-running transaction or an abandoned replication slot makes autovacuum useless: it runs but cannot remove anything newer than the oldest snapshot. Check <code>backend_xmin</code> in pg_stat_activity and <code>xmin</code> in pg_replication_slots.',
        '<code>REINDEX CONCURRENTLY</code> that fails leaves an invalid <code>_ccnew</code> index behind, which still slows writes. Find it in <code>pg_index WHERE NOT indisvalid</code> and drop it.',
      ],
      tryit: [
        {
          task: 'List your 5 largest tables with total, table and index sizes.',
          sol: `SELECT relname,
       pg_size_pretty(pg_total_relation_size(relid)) AS total,
       pg_size_pretty(pg_table_size(relid))          AS tbl,
       pg_size_pretty(pg_indexes_size(relid))        AS idx
FROM pg_stat_user_tables
ORDER BY pg_total_relation_size(relid) DESC LIMIT 5;`,
        },
        {
          task: 'Create a table, insert 100,000 rows, delete half, and look at dead rows before and after VACUUM. Then compare the file size after VACUUM and after VACUUM FULL.',
          sol: `CREATE TABLE bloat_demo AS SELECT g AS id, md5(g::text) AS payload FROM generate_series(1, 100000) g;
DELETE FROM bloat_demo WHERE id % 2 = 0;
SELECT n_live_tup, n_dead_tup FROM pg_stat_user_tables WHERE relname = 'bloat_demo';
SELECT pg_size_pretty(pg_relation_size('bloat_demo'));
VACUUM bloat_demo;
SELECT pg_size_pretty(pg_relation_size('bloat_demo'));   -- about the same: space is reusable, not returned
VACUUM FULL bloat_demo;
SELECT pg_size_pretty(pg_relation_size('bloat_demo'));   -- about half`,
        },
        {
          task: 'Find indexes never scanned in your database that are not unique or primary keys.',
          sol: `SELECT s.relname, s.indexrelname, pg_size_pretty(pg_relation_size(s.indexrelid))
FROM pg_stat_user_indexes s JOIN pg_index i USING (indexrelid)
WHERE s.idx_scan = 0 AND NOT i.indisunique AND NOT i.indisprimary;`,
        },
        {
          task: 'Give your own role a 5-second statement timeout for this session and prove it works.',
          sol: `SET statement_timeout = '5s';
SELECT pg_sleep(10);
-- ERROR:  canceling statement due to statement timeout
RESET statement_timeout;`,
        },
      ],
      quiz: [
        {
          q: 'Which command rebuilds a bloated index without blocking writes?',
          opts: ['REINDEX INDEX idx', 'REINDEX INDEX CONCURRENTLY idx', 'VACUUM FULL', 'CLUSTER'],
          a: 1,
          why: 'REINDEX CONCURRENTLY (PG 12+) builds a new index alongside the old and swaps them. Plain REINDEX blocks writes; VACUUM FULL and CLUSTER block everything.',
        },
        {
          q: 'What does pg_total_relation_size() include that pg_relation_size() does not?',
          opts: ['Only TOAST', 'Indexes, TOAST, and the free space and visibility maps', 'Dead tuples', 'WAL files'],
          a: 1,
          why: 'pg_relation_size() is just the main fork of the relation. The total adds TOAST, all indexes and the auxiliary maps.',
        },
        {
          q: 'Your migration runs ALTER TABLE orders ... and the whole app freezes. Which setting would have limited the damage?',
          opts: ['work_mem', 'lock_timeout', 'shared_buffers', 'max_wal_size'],
          a: 1,
          why: 'The ALTER waited for a lock behind a long query, and every new query queued behind the ALTER. lock_timeout makes it give up quickly instead.',
        },
        {
          q: 'By default, when does autovacuum vacuum a table?',
          opts: ['Every hour', 'When dead rows exceed 50 + 20% of the table’s rows', 'Only after a manual ANALYZE', 'When the table reaches 1 GB'],
          a: 1,
          why: 'autovacuum_vacuum_threshold (50) + autovacuum_vacuum_scale_factor (0.2) × reltuples. For very large tables, lower the scale factor per table.',
        },
      ],
      keywords: ['autovacuum', 'datfrozenxid', 'pg_total_relation_size', 'pg_size_pretty', 'bloat', 'pgstattuple', 'REINDEX CONCURRENTLY', 'pg_repack', 'statement_timeout', 'idle_in_transaction_session_timeout'],
      docs: [
        ['Routine Database Maintenance Tasks', 'https://www.postgresql.org/docs/current/maintenance.html'],
        ['Database Object Size Functions', 'https://www.postgresql.org/docs/current/functions-admin.html#FUNCTIONS-ADMIN-DBSIZE'],
        ['pgstattuple', 'https://www.postgresql.org/docs/current/pgstattuple.html'],
      ],
      related: ['vacuum', 'xid-wraparound', 'monitoring', 'index-tricks'],
    },
  ]);
})(window.SD);
