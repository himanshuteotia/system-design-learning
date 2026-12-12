// Postgres lessons — 🔬 How Postgres works inside, ⚡ Performance & indexing.
(function (SD) {
  'use strict';
  SD.pgAdd([

    // ───────────────────────────── internals ─────────────────────────────

    {
      id: 'architecture',
      stage: 'internals',
      level: 2,
      e: '🏗️',
      title: 'Architecture — processes, memory and the life of a query',
      one: 'PostgreSQL runs as a family of cooperating operating-system processes that share one big block of memory: one process per client connection, plus a handful of background helpers.',
      why: 'Almost every production question — “why are connections expensive?”, “what is that process eating CPU?”, “why does a checkpoint cause a latency spike?” — has its answer in this picture. Once you know who does what, logs and monitoring views start to make sense.',
      analogy: { e: '🍽️', t: 'A restaurant: the host at the door (postmaster) seats each guest with their own personal waiter (backend). In the back, a dishwasher (background writer), a bookkeeper (checkpointer) and a cleaner (autovacuum) keep things running. Everyone shares one kitchen (shared memory).' },
      sections: [
        {
          h: 'The process model: one backend per connection',
          p: '<p>PostgreSQL does not use threads for connections. When you start the server, one main process starts — historically called the <b>postmaster</b> (in <code>ps</code> it just shows as <code>postgres</code>). It listens on port 5432 and does very little real work itself.</p><p>Every time a client connects, the postmaster <b>forks</b> a new child process called a <b>backend</b>. That backend belongs to that one connection for its whole life: it parses your SQL, plans it, runs it and sends the results back. When you disconnect, the process exits.</p><ul><li><b>Good:</b> a crash in one backend cannot scribble over another’s private memory, and the design is simple and robust.</li><li><b>Cost:</b> a process is heavier than a thread. Each connection costs a fork, some milliseconds of startup, and several MB of private memory. Thousands of connections means thousands of processes — which is why we use <b>connection poolers</b>.</li></ul>',
          code: `-- Which process am I talking to right now?
SELECT pg_backend_pid();`,
          out: ` pg_backend_pid
----------------
          81240
(1 row)`,
          tip: 'If one backend crashes hard (segfault), the postmaster assumes shared memory might be corrupt, kills every other backend, and runs crash recovery. Connections drop for a few seconds, but no committed data is lost.',
        },
        {
          h: 'The background helpers',
          p: '<p>Besides client backends, the postmaster starts a set of <b>auxiliary processes</b>. Each has one job:</p><ul><li><b>checkpointer</b> — periodically writes all dirty (changed) pages from memory to the data files and records a <i>checkpoint</i> in the WAL, so crash recovery has a starting point.</li><li><b>background writer</b> — trickles dirty pages to disk ahead of time so backends rarely have to write pages themselves.</li><li><b>walwriter</b> — flushes the write-ahead log buffer to disk in the background (important when <code>synchronous_commit = off</code>).</li><li><b>autovacuum launcher</b> — wakes up regularly and starts <b>autovacuum workers</b> to clean dead rows and refresh statistics.</li><li><b>logical replication launcher</b> — starts workers for logical replication subscriptions.</li><li><b>archiver</b> — copies finished WAL files to your backup storage (only when <code>archive_mode = on</code>).</li><li><b>walsender / walreceiver</b> — stream WAL to and from replicas.</li><li><b>startup</b> — replays WAL during crash recovery or on a standby.</li><li><b>io worker</b> (PG 18) — performs asynchronous reads on behalf of backends.</li></ul><p>There is no separate “stats collector” process any more: since PG 15, activity statistics live directly in shared memory.</p>',
          code: `SELECT pid, backend_type, state
FROM pg_stat_activity
ORDER BY backend_type;`,
          out: `  pid  |         backend_type         | state
-------+------------------------------+--------
 81233 | autovacuum launcher          |
 81229 | background writer            |
 81228 | checkpointer                 |
 81240 | client backend               | active
 81225 | io worker                    |
 81226 | io worker                    |
 81227 | io worker                    |
 81235 | logical replication launcher |
 81231 | walwriter                    |
(9 rows)`,
        },
        {
          h: 'Seeing it from the operating system',
          p: '<p>Postgres sets a descriptive process title, so plain <code>ps</code> tells you a lot: which database and user a backend serves, the client address, and whether it is idle, running a query, or <b>idle in transaction</b> (a red flag if it stays that way).</p>',
          code: `ps -ef | grep '[p]ostgres'`,
          lang: 'sh',
          out: `  501 81224     1 /opt/homebrew/opt/postgresql@18/bin/postgres -D /opt/homebrew/var/postgresql@18
  501 81225 81224 postgres: io worker 0
  501 81228 81224 postgres: checkpointer
  501 81229 81224 postgres: background writer
  501 81231 81224 postgres: walwriter
  501 81233 81224 postgres: autovacuum launcher
  501 81235 81224 postgres: logical replication launcher
  501 81240 81224 postgres: app shop 127.0.0.1(52814) idle
  501 81302 81224 postgres: app shop 127.0.0.1(52830) idle in transaction`,
          tip: 'Every row in <code>pg_stat_activity</code> has the same <code>pid</code> as the OS process, so you can jump from a CPU-hungry process in <code>top</code> straight to the SQL it is running.',
        },
        {
          h: 'Shared memory vs. private memory',
          p: '<p>All processes attach to one <b>shared memory</b> segment that holds:</p><ul><li><b>shared_buffers</b> — the page cache: copies of 8 KB table and index pages. By far the biggest part.</li><li><b>WAL buffers</b> — WAL records waiting to be flushed.</li><li><b>Lock table</b> and the <b>proc array</b> (who is running which transaction — used to build snapshots).</li><li><b>SLRU caches</b> such as the commit log (<code>pg_xact</code>), which records whether each transaction committed or aborted.</li></ul><p>Each backend also has <b>private memory</b> for its own work: <code>work_mem</code> for sorts and hashes, <code>temp_buffers</code> for temporary tables, the plan cache, catalog caches, and so on. Private memory is why total RAM use grows with connection count.</p>',
          code: `SHOW shared_buffers;
SHOW shared_memory_size;      -- PG 15+: total shared memory actually allocated

-- Biggest consumers inside shared memory
SELECT name, pg_size_pretty(allocated_size) AS size
FROM pg_shmem_allocations
WHERE name <> '<anonymous>'
ORDER BY allocated_size DESC
LIMIT 3;`,
          out: ` shared_buffers
----------------
 128MB
(1 row)

 shared_memory_size
--------------------
 143MB
(1 row)

        name        |  size
--------------------+---------
 Buffer Blocks      | 128 MB
 XLOG Ctl           | 4161 kB
 Buffer Descriptors | 1024 kB
(3 rows)`,
        },
        {
          h: 'The life of a query',
          p: '<p>When your backend receives <code>SELECT * FROM orders WHERE id = 7</code>, it goes through four stages:</p><ol><li><b>Parser</b> — checks the syntax and builds a parse tree.</li><li><b>Analyzer / rewriter</b> — looks up tables and columns in the system catalogs, resolves types, and expands views and rules into their underlying queries.</li><li><b>Planner (optimizer)</b> — considers many ways to run the query (sequential scan vs. index scan, join orders, join methods), estimates the cost of each using table statistics, and picks the cheapest. This is what <code>EXPLAIN</code> shows you.</li><li><b>Executor</b> — runs the plan as a tree of nodes, pulling rows up from the leaves, reading pages through shared_buffers, and streaming rows back to the client.</li></ol><p>Prepared statements let a backend skip parsing (and sometimes planning) on repeated calls.</p>',
          code: `EXPLAIN SELECT * FROM orders WHERE id = 7;`,
          out: `                                QUERY PLAN
--------------------------------------------------------------------------
 Index Scan using orders_pkey on orders  (cost=0.29..8.31 rows=1 width=48)
   Index Cond: (id = 7)
(2 rows)`,
        },
        {
          h: 'PG 18: asynchronous I/O',
          p: '<p>Until PG 17, a backend that needed a page from disk asked the kernel for it and <b>waited</b>. PG 17 added <i>streaming reads</i> that combine neighbouring reads into bigger requests. PG 18 goes further with a real <b>asynchronous I/O subsystem</b>: a backend can issue many reads ahead of time and keep working while they complete.</p><ul><li><code>io_method = worker</code> (default) — a pool of <code>io_workers</code> processes (default 3) does the reads for backends. Works on every OS.</li><li><code>io_method = io_uring</code> — uses Linux’s io_uring directly (Linux only, build-time option).</li><li><code>io_method = sync</code> — the old behaviour.</li></ul><p>In PG 18 async I/O is used for sequential scans, bitmap heap scans and VACUUM. It mostly helps when data is <b>not</b> already cached — think large scans on cloud disks with high latency. Changing <code>io_method</code> requires a restart. The new <code>pg_aios</code> view shows in-flight async I/O.</p>',
          code: `SHOW io_method;
SHOW io_workers;`,
          out: ` io_method
-----------
 worker
(1 row)

 io_workers
------------
 3
(1 row)`,
          tip: 'PG 18 also raised the default <code>effective_io_concurrency</code> from 1 to 16, so more reads are issued ahead by default.',
        },
      ],
      gotchas: [
        'Opening thousands of direct connections “because the app has thousands of threads” wastes memory and hurts throughput through contention. Use a pooler and keep active backends near a small multiple of CPU cores.',
        'A backend stuck in <b>idle in transaction</b> keeps its snapshot open. That blocks VACUUM from cleaning dead rows everywhere and can hold locks. Set <code>idle_in_transaction_session_timeout</code>.',
        'Killing a backend with <code>kill -9</code> from the shell makes the postmaster restart all connections and run crash recovery. Use <code>SELECT pg_terminate_backend(pid)</code> instead.',
        'Memory use is not just <code>shared_buffers</code>: every backend adds private memory, and one query can use <code>work_mem</code> several times over.',
      ],
      tryit: [
        {
          task: 'Open two psql sessions. In each, print your backend PID. Then, from the first session, list all client backends and find the second one.',
          hint: 'Filter <code>pg_stat_activity</code> on <code>backend_type</code>.',
          sol: `SELECT pg_backend_pid();

SELECT pid, usename, datname, client_addr, state, query
FROM pg_stat_activity
WHERE backend_type = 'client backend';`,
        },
        {
          task: 'In session 2, run <code>BEGIN; SELECT 1;</code> and leave it open. From session 1, find sessions that have been idle in a transaction for more than 10 seconds.',
          sol: `SELECT pid, usename, now() - state_change AS idle_for, query
FROM pg_stat_activity
WHERE state = 'idle in transaction'
  AND now() - state_change > interval '10 seconds';`,
        },
        {
          task: 'Count how many processes of each type are running.',
          sol: `SELECT backend_type, count(*)
FROM pg_stat_activity
GROUP BY backend_type
ORDER BY count(*) DESC;`,
        },
      ],
      quiz: [
        {
          q: 'What happens when a new client connects to PostgreSQL?',
          opts: ['A new thread is created in the main process', 'The postmaster forks a new backend process for that connection', 'The connection is queued until a worker thread is free', 'The checkpointer handles the query'],
          a: 1,
          why: 'PostgreSQL uses a process-per-connection model: the postmaster forks a dedicated backend for each connection.',
        },
        {
          q: 'Which process writes all dirty pages to disk and marks a recovery starting point in the WAL?',
          opts: ['background writer', 'walwriter', 'checkpointer', 'autovacuum launcher'],
          a: 2,
          why: 'The checkpointer performs checkpoints. The background writer also writes dirty pages, but only a trickle, to keep clean buffers available — it does not create checkpoints.',
        },
        {
          q: 'What is the default io_method in PostgreSQL 18?',
          opts: ['sync', 'worker', 'io_uring', 'direct'],
          a: 1,
          why: '<code>worker</code> is the portable default: a small pool of io worker processes performs reads asynchronously. <code>io_uring</code> is Linux-only and opt-in.',
        },
        {
          q: 'Where does the planner get the information to choose between a sequential scan and an index scan?',
          opts: ['From the WAL', 'From table statistics gathered by ANALYZE', 'From the pg_hba.conf file', 'It always tries both and keeps the faster one'],
          a: 1,
          why: 'The planner estimates costs from statistics in <code>pg_class</code> and <code>pg_statistic</code>, which ANALYZE (often run by autovacuum) keeps up to date. It never runs alternatives to compare them.',
        },
      ],
      keywords: ['postmaster', 'backend', 'checkpointer', 'background writer', 'walwriter', 'autovacuum', 'shared memory', 'io_method', 'pg_stat_activity'],
      docs: [
        ['Architectural Fundamentals', 'https://www.postgresql.org/docs/current/tutorial-arch.html'],
        ['Resource Consumption (incl. io_method)', 'https://www.postgresql.org/docs/current/runtime-config-resource.html'],
        ['The Cumulative Statistics System', 'https://www.postgresql.org/docs/current/monitoring-stats.html'],
      ],
      related: ['storage', 'memory', 'connection-pooling', 'wal'],
    },

    {
      id: 'storage',
      stage: 'internals',
      level: 2,
      e: '🗄️',
      title: 'Storage — files, 8 KB pages, tuples, TOAST and HOT',
      one: 'Every table and index is a set of files made of 8 KB pages; each page holds row versions (tuples) with a small header that MVCC uses to decide who can see them.',
      why: 'Page layout explains bloat, why column order changes table size, why big text values are cheap to skip, why some UPDATEs are much cheaper than others (HOT), and how index-only scans work. It is the foundation for every performance lesson after this one.',
      analogy: { e: '📒', t: 'A table is a ring binder of identical 8 KB sheets. Each sheet has a table of contents at the top (line pointers) and entries written from the bottom up. Huge attachments go in a separate folder (TOAST) with a note pointing to them.' },
      sections: [
        {
          h: 'The data directory',
          p: '<p>All data for one cluster lives under the <b>data directory</b> (<code>PGDATA</code>). The important parts:</p><ul><li><code>base/</code> — one subdirectory per database, named by the database OID.</li><li><code>global/</code> — cluster-wide catalogs such as <code>pg_database</code> and roles.</li><li><code>pg_wal/</code> — write-ahead log segments (16 MB each by default).</li><li><code>pg_xact/</code> — commit status of every transaction (committed / aborted / in progress).</li><li><code>pg_multixact/</code> — data for rows locked by several transactions at once.</li><li><code>postgresql.conf</code>, <code>pg_hba.conf</code>, <code>postgresql.auto.conf</code>, <code>PG_VERSION</code>, <code>postmaster.pid</code>.</li></ul><p>A table’s file is named by its <b>relfilenode</b> — a number that usually starts equal to the table’s OID but changes when the table is rewritten (<code>TRUNCATE</code>, <code>VACUUM FULL</code>, <code>CLUSTER</code>, some <code>ALTER TABLE</code>s).</p>',
          code: `SHOW data_directory;

CREATE TABLE users (id bigint PRIMARY KEY, email text, name text);
SELECT pg_relation_filepath('users');`,
          out: `        data_directory
-------------------------------
 /opt/homebrew/var/postgresql@18
(1 row)

 pg_relation_filepath
----------------------
 base/16384/16521
(1 row)`,
          tip: 'Never edit, copy or delete files under the data directory by hand while the server runs. Use SQL and the proper backup tools.',
        },
        {
          h: 'Forks and segments',
          p: '<p>One table is actually several files:</p><ul><li><b>Main fork</b> (<code>16521</code>) — the rows themselves. When it passes 1 GB it continues in <code>16521.1</code>, <code>16521.2</code>, … (segments).</li><li><b>Free space map</b> (<code>16521_fsm</code>) — how much free space each page has, so INSERTs can find room quickly.</li><li><b>Visibility map</b> (<code>16521_vm</code>) — two bits per page: <i>all-visible</i> (every row on the page is visible to everyone) and <i>all-frozen</i>. Index-only scans and VACUUM use it to skip pages.</li></ul><p>Indexes are separate relations with their own files. A table with five indexes has at least six main-fork files.</p>',
          code: `SELECT pg_size_pretty(pg_relation_size('users'))        AS heap,
       pg_size_pretty(pg_relation_size('users', 'fsm')) AS fsm,
       pg_size_pretty(pg_relation_size('users', 'vm'))  AS vm,
       pg_size_pretty(pg_indexes_size('users'))         AS indexes,
       pg_size_pretty(pg_total_relation_size('users'))  AS total;`,
          out: `  heap  |  fsm  |  vm  | indexes | total
--------+-------+------+---------+-------
 651 MB | 184 kB| 24 kB| 214 MB  | 866 MB
(1 row)`,
        },
        {
          h: 'Inside an 8 KB page',
          p: '<p>Every table page has the same layout:</p><ol><li><b>Page header</b> (24 bytes) — includes the LSN of the last WAL record that changed this page, and pointers to where free space starts and ends.</li><li><b>Line pointers</b> (4 bytes each) — a small array growing from the top. Each points to one tuple on the page.</li><li><b>Free space</b> in the middle.</li><li><b>Tuples</b> — stored from the bottom of the page upward.</li></ol><p>A row’s physical address is its <b>ctid</b>: <code>(page number, line pointer number)</code>. Indexes store ctids to find rows. Line pointers add a level of indirection, so a tuple can move within its page (during cleanup) without changing its ctid.</p><p>The <code>pageinspect</code> extension (superuser) lets you look at the raw page.</p>',
          code: `CREATE EXTENSION IF NOT EXISTS pageinspect;

TRUNCATE users;
INSERT INTO users VALUES (1, 'ada@example.com', 'Ada'), (2, 'linus@example.com', 'Linus');

SELECT lower, upper, special, pagesize
FROM page_header(get_raw_page('users', 0));

SELECT lp, lp_off, lp_len, t_xmin, t_xmax, t_ctid
FROM heap_page_items(get_raw_page('users', 0));`,
          out: ` lower | upper | special | pagesize
-------+-------+---------+----------
    32 |  8080 |    8192 |     8192
(1 row)

 lp | lp_off | lp_len | t_xmin | t_xmax | t_ctid
----+--------+--------+--------+--------+--------
  1 |   8136 |     52 |    861 |      0 | (0,1)
  2 |   8080 |     56 |    861 |      0 | (0,2)
(2 rows)`,
          tip: '<code>lower</code> = end of the line pointer array, <code>upper</code> = start of the tuple area. Free space on the page is <code>upper - lower</code>.',
        },
        {
          h: 'The tuple header and alignment',
          p: '<p>Each tuple starts with a <b>23-byte header</b> (padded to 24): <code>t_xmin</code> (the transaction that created it), <code>t_xmax</code> (the transaction that deleted or locked it), a command id, <code>t_ctid</code> (points to the newer version after an UPDATE), and flag bits (<i>infomask</i>) such as “has nulls” and hint bits that cache commit status. A <b>null bitmap</b> follows if any column is NULL — NULL values themselves take no space.</p><p>Columns are stored with <b>alignment padding</b>: an <code>int8</code> or <code>timestamptz</code> must start on an 8-byte boundary. Interleaving small and large types wastes bytes on every row.</p>',
          code: `SELECT pg_column_size(ROW(true, 1::bigint, true, 1::bigint)) AS mixed,
       pg_column_size(ROW(1::bigint, 1::bigint, true, true)) AS ordered;`,
          out: ` mixed | ordered
-------+---------
    56 |      42
(1 row)`,
          tip: 'For very large tables, put fixed-width 8-byte columns first, then 4-byte, then 2/1-byte, then variable-length (<code>text</code>, <code>numeric</code>, <code>jsonb</code>). On small tables, don’t bother.',
        },
        {
          h: 'TOAST — where big values go',
          p: '<p>A row must fit in one page, so how can a <code>text</code> column hold 1 GB? <b>TOAST</b> (The Oversized-Attribute Storage Technique). When a row is bigger than about <b>2 KB</b>, Postgres first tries to <b>compress</b> large values (<code>pglz</code>, or <code>lz4</code> if <code>default_toast_compression = lz4</code>, PG 14+). If it is still too big, values are moved <b>out of line</b> into a hidden TOAST table (<code>pg_toast.pg_toast_&lt;oid&gt;</code>) in ~2 KB chunks, leaving an 18-byte pointer in the row.</p><p>Per-column storage strategies: <code>PLAIN</code> (never), <code>EXTENDED</code> (compress then move — default for text/jsonb), <code>EXTERNAL</code> (move but don’t compress — good for fast substring on large text), <code>MAIN</code> (compress, move only as last resort).</p><p>Nice side effect: a query that does not select the big column never reads the TOAST table at all.</p>',
          code: `ALTER TABLE users ADD COLUMN bio text;
UPDATE users SET bio = repeat('PostgreSQL is great. ', 5000) WHERE id = 1;

SELECT reltoastrelid::regclass AS toast_table
FROM pg_class WHERE relname = 'users';

SELECT pg_column_size(bio) AS stored_bytes, octet_length(bio) AS raw_bytes
FROM users WHERE id = 1;

ALTER TABLE users ALTER COLUMN bio SET COMPRESSION lz4;  -- PG 14+, applies to new values`,
          out: `       toast_table
-------------------------
 pg_toast.pg_toast_16521
(1 row)

 stored_bytes | raw_bytes
--------------+-----------
         1229 |    105000
(1 row)`,
        },
        {
          h: 'Fillfactor and HOT updates',
          p: '<p>Because of MVCC, an UPDATE writes a <b>new tuple version</b>. Normally every index on the table must then get a new entry pointing to it — expensive with many indexes.</p><p><b>HOT (Heap-Only Tuple)</b> updates avoid that. If (1) <b>no indexed column changes</b> and (2) the new version <b>fits on the same page</b>, Postgres chains the new version from the old one inside the page and leaves the indexes alone. Old versions in the chain are later removed by quick <b>page pruning</b>, even without VACUUM.</p><p><b>fillfactor</b> controls how full INSERTs pack table pages (default 100%). Lowering it to 80–90 on a heavily updated table leaves room for HOT updates on the same page.</p>',
          code: `ALTER TABLE users SET (fillfactor = 85);   -- affects new pages; VACUUM FULL / pg_repack to apply to all

-- How many updates were HOT?
SELECT relname, n_tup_upd, n_tup_hot_upd,
       round(100.0 * n_tup_hot_upd / nullif(n_tup_upd, 0), 1) AS hot_pct
FROM pg_stat_user_tables
ORDER BY n_tup_upd DESC
LIMIT 5;`,
          out: ` relname  | n_tup_upd | n_tup_hot_upd | hot_pct
----------+-----------+---------------+---------
 sessions |   9123401 |       8890112 |    97.4
 orders   |    812004 |        201893 |    24.9
 users    |     40211 |         39877 |    99.2
(3 rows)`,
          tip: 'A low HOT percentage on an update-heavy table usually means an index covers a column you update often (e.g. <code>updated_at</code>). Ask whether that index is really needed.',
        },
      ],
      gotchas: [
        'Deleting rows does not shrink the file. Space is reused for new rows after VACUUM, but the file only shrinks with <code>VACUUM FULL</code>, <code>pg_repack</code>, or when empty pages are at the very end.',
        'Indexing <code>updated_at</code> (or any frequently changed column) disables HOT updates for every UPDATE that touches it, multiplying write I/O.',
        '<code>SELECT *</code> on a table with large TOASTed columns forces reading and decompressing them; select only the columns you need.',
        'The ctid of a row changes on every UPDATE and after VACUUM FULL. Never store ctids as row identifiers.',
      ],
      tryit: [
        {
          task: 'Create a table with 100,000 rows and find which file holds it, how many 8 KB pages it uses, and its size.',
          sol: `CREATE TABLE clicks_copy AS
SELECT g AS id, now() - g * interval '1 minute' AS at, md5(g::text) AS payload
FROM generate_series(1, 100000) g;

SELECT pg_relation_filepath('clicks_copy'),
       pg_relation_size('clicks_copy') / 8192 AS pages,
       pg_size_pretty(pg_relation_size('clicks_copy'));`,
        },
        {
          task: 'Update one row in <code>users</code> and use <code>pageinspect</code> to see both the old and the new tuple versions on page 0.',
          hint: 'Look at <code>t_xmax</code> of the old one and <code>t_ctid</code> pointing to the new one.',
          sol: `UPDATE users SET name = 'Ada Lovelace' WHERE id = 1;

SELECT lp, t_xmin, t_xmax, t_ctid
FROM heap_page_items(get_raw_page('users', 0));`,
        },
        {
          task: 'Compare the per-row size of two column orderings with <code>pg_column_size</code>: <code>(smallint, bigint, smallint, bigint)</code> vs <code>(bigint, bigint, smallint, smallint)</code>.',
          sol: `SELECT pg_column_size(ROW(1::smallint, 1::bigint, 1::smallint, 1::bigint)) AS mixed,
       pg_column_size(ROW(1::bigint, 1::bigint, 1::smallint, 1::smallint)) AS ordered;`,
        },
      ],
      quiz: [
        {
          q: 'What is the default page (block) size in PostgreSQL?',
          opts: ['4 KB', '8 KB', '16 KB', '1 MB'],
          a: 1,
          why: 'Pages are 8 KB unless PostgreSQL was compiled with a different block size, which is very rare.',
        },
        {
          q: 'Which two conditions make an UPDATE a HOT update?',
          opts: ['The table has no indexes and fillfactor is 100', 'No indexed column changes and the new version fits on the same page', 'The row is smaller than 2 KB and autocommit is on', 'The update runs inside a SERIALIZABLE transaction'],
          a: 1,
          why: 'HOT needs both: indexes don’t need new entries (no indexed column changed) and the new tuple can be chained inside the same page.',
        },
        {
          q: 'What does a ctid like (12,3) mean?',
          opts: ['Transaction 12, command 3', 'Page 12, line pointer 3', 'Database 12, table 3', 'Version 3 of row 12'],
          a: 1,
          why: 'ctid is the physical location: block number and item (line pointer) number within that block.',
        },
        {
          q: 'Roughly when does TOAST kick in for a row?',
          opts: ['When any column is text', 'When the row exceeds about 2 KB', 'Only when a value exceeds 1 GB', 'When the table exceeds 1 GB'],
          a: 1,
          why: 'TOAST_TUPLE_THRESHOLD is about 2 KB (a quarter of a page). Above that, large values are compressed and/or moved out of line.',
        },
      ],
      keywords: ['relfilenode', 'page', 'tuple', 'ctid', 'TOAST', 'fillfactor', 'HOT update', 'visibility map', 'free space map', 'pageinspect'],
      docs: [
        ['Database Physical Storage', 'https://www.postgresql.org/docs/current/storage.html'],
        ['TOAST', 'https://www.postgresql.org/docs/current/storage-toast.html'],
        ['Heap-Only Tuples (HOT)', 'https://www.postgresql.org/docs/current/storage-hot.html'],
      ],
      related: ['mvcc', 'vacuum', 'indexes-btree', 'data-types'],
    },

    {
      id: 'wal',
      stage: 'internals',
      level: 2,
      e: '📜',
      title: 'WAL — the write-ahead log, checkpoints and crash safety',
      one: 'Before Postgres changes a data page, it first writes a description of the change to an append-only log (the WAL) and flushes that log at commit — so a crash can always be repaired by replaying it.',
      why: 'WAL is how Postgres keeps your committed data safe after a power cut, and it is also the foundation of replication, point-in-time recovery and change data capture. Checkpoint and WAL settings are behind many mysterious I/O spikes.',
      analogy: { e: '🧾', t: 'A shop clerk writes every sale in a ledger the moment it happens, but only restocks the shelves later. If the lights go out, the ledger tells exactly which shelves still need fixing.' },
      sections: [
        {
          h: 'Why write twice?',
          p: '<p>Writing changed 8 KB data pages straight to disk at every commit would be slow: the pages are scattered all over the files (random I/O), and one transaction might touch dozens of them.</p><p>Instead Postgres follows one rule: <b>a change must be in the WAL on disk before the data page containing it is written</b>. At COMMIT, only the WAL — small, sequential records — must be flushed (<code>fsync</code>). The changed data pages stay in shared_buffers as “dirty” pages and are written to the data files later, in the background.</p><p>If the server crashes, the data files may be missing recent changes, but the WAL has them all. On restart, the <b>startup process</b> replays WAL from the last checkpoint and the database is consistent again. That is <b>crash recovery</b>.</p>',
          tip: 'Durability is only as good as your storage. Disks or virtual volumes that lie about <code>fsync</code> (write caches without battery/power-loss protection) can lose committed data. Never set <code>fsync = off</code> on data you care about.',
        },
        {
          h: 'LSNs and WAL files',
          p: '<p>The WAL is one endless stream of bytes. Every position in it has a <b>Log Sequence Number (LSN)</b>, written like <code>0/1A2B3C8</code> — a 64-bit byte offset. Every data page header stores the LSN of the last change applied to it, so recovery knows whether a record still needs replaying.</p><p>On disk the stream is cut into <b>segment files</b> in <code>pg_wal/</code>, 16 MB each by default, with 24-hex-digit names. Old segments are recycled or removed after a checkpoint once nothing (archiving, replication slots) needs them.</p>',
          code: `SELECT pg_current_wal_lsn()                   AS lsn,
       pg_walfile_name(pg_current_wal_lsn())  AS wal_file;

-- How much WAL does a statement generate?
CREATE TABLE IF NOT EXISTS clicks (id bigint, at timestamptz, payload text);
SELECT pg_current_wal_insert_lsn() AS before \\gset
INSERT INTO clicks SELECT g, now(), md5(g::text) FROM generate_series(1, 10000) g;
SELECT pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_insert_lsn(), :'before')) AS wal_written;`,
          out: `    lsn     |         wal_file
------------+--------------------------
 0/3E1A2F80 | 00000001000000000000003E
(1 row)

 wal_written
-------------
 1181 kB
(1 row)`,
        },
        {
          h: 'Looking inside the WAL',
          p: '<p>The <code>pg_walinspect</code> extension (PG 15+) shows WAL records from SQL. Each record has a <b>resource manager</b> (Heap, Btree, Transaction, XLOG…) and a type (INSERT, COMMIT, FPI…). The command-line tool <code>pg_waldump</code> does the same on WAL files.</p>',
          code: `CREATE EXTENSION IF NOT EXISTS pg_walinspect;

SELECT pg_current_wal_insert_lsn() AS before \\gset
INSERT INTO users (id, email, name) VALUES (10, 'grace@example.com', 'Grace');
SELECT start_lsn, resource_manager, record_type, record_length
FROM pg_get_wal_records_info(:'before', pg_current_wal_insert_lsn());`,
          out: ` start_lsn  | resource_manager | record_type | record_length
------------+------------------+-------------+---------------
 0/3E2B9A10 | Heap             | INSERT      |            85
 0/3E2B9A68 | Btree            | INSERT_LEAF |            64
 0/3E2B9AA8 | Transaction      | COMMIT      |            34
(3 rows)`,
          tip: 'Notice the B-tree record: every index on a table adds WAL for every insert. More indexes = more WAL = more replication traffic and backup size.',
        },
        {
          h: 'Checkpoints and full-page writes',
          p: '<p>If WAL kept growing forever, crash recovery would take forever too. A <b>checkpoint</b> writes <i>all</i> dirty pages to the data files and records a checkpoint in the WAL. Recovery only needs to start from the last checkpoint’s <b>redo point</b>, and older WAL can be recycled.</p><p>Checkpoints happen when <code>checkpoint_timeout</code> passes (default 5 min) or when <code>max_wal_size</code> of WAL (default 1 GB) has been written since the last one. <code>checkpoint_completion_target = 0.9</code> spreads the writes over 90% of the interval to avoid I/O spikes.</p><p><b>Full-page writes:</b> an 8 KB page write can be torn by a crash (only half reaches disk). So the <b>first time a page is modified after a checkpoint</b>, Postgres puts the whole page image (an <b>FPI</b>) in the WAL. Recovery restores that image, then applies later changes. This is why WAL volume jumps right after each checkpoint — and why very frequent checkpoints inflate WAL. <code>wal_compression</code> (<code>lz4</code>/<code>zstd</code> in PG 15+) shrinks FPIs.</p>',
          code: `-- PG 17+: checkpoint statistics moved to their own view
SELECT num_timed, num_requested, buffers_written
FROM pg_stat_checkpointer;

-- WAL volume and full-page images since the last stats reset
SELECT wal_records, wal_fpi, pg_size_pretty(wal_bytes) AS wal_bytes, wal_buffers_full
FROM pg_stat_wal;`,
          out: ` num_timed | num_requested | buffers_written
-----------+---------------+-----------------
      1412 |           388 |         9182331
(1 row)

 wal_records | wal_fpi | wal_bytes | wal_buffers_full
-------------+---------+-----------+------------------
    48120933 | 2210945 | 31 GB     |              120
(1 row)`,
          tip: 'Many <b>requested</b> checkpoints (vs timed) means <code>max_wal_size</code> is too small for your write load. Raise it (e.g. 4–16 GB) so checkpoints are driven by time. Since PG 15 <code>log_checkpoints</code> is on by default — read those log lines.',
        },
        {
          h: 'synchronous_commit: trading safety for speed',
          p: '<p><code>synchronous_commit</code> controls what COMMIT waits for:</p><ul><li><code>on</code> (default) — waits until the commit record is flushed to local disk (and to synchronous standbys, if configured).</li><li><code>off</code> — returns immediately; the walwriter flushes shortly after. A crash can lose the last few hundred milliseconds of commits (up to 3 × <code>wal_writer_delay</code>), but <b>never corrupts</b> the database. Great for bulk loads or low-value data.</li><li><code>local</code>, <code>remote_write</code>, <code>remote_apply</code> — variations for synchronous replication.</li></ul><p>It can be set per session or per transaction, so you can relax it only where it is acceptable.</p>',
          code: `BEGIN;
SET LOCAL synchronous_commit = off;   -- only this transaction
INSERT INTO page_views (user_id, url) VALUES (42, '/pricing');
COMMIT;`,
        },
        {
          h: 'wal_level and what WAL is used for',
          p: '<p><code>wal_level</code> decides how much detail goes into the WAL (restart required):</p><ul><li><code>minimal</code> — just enough for crash recovery. Allows some WAL-skipping optimizations for bulk loads, but no replication or archiving.</li><li><code>replica</code> (default) — enough for physical streaming replicas and WAL archiving / PITR.</li><li><code>logical</code> — adds information needed to decode row changes for logical replication and CDC tools like Debezium.</li></ul><p>The same WAL stream feeds: crash recovery, streaming replicas, point-in-time recovery from archived WAL, and logical decoding. It is the beating heart of Postgres.</p>',
          code: `SHOW wal_level;
SELECT name, setting, unit FROM pg_settings
WHERE name IN ('max_wal_size', 'checkpoint_timeout', 'checkpoint_completion_target', 'wal_compression');`,
          out: ` wal_level
-----------
 replica
(1 row)

             name             | setting | unit
------------------------------+---------+------
 checkpoint_completion_target | 0.9     |
 checkpoint_timeout           | 300     | s
 max_wal_size                 | 1024    | MB
 wal_compression              | off     |
(4 rows)`,
        },
      ],
      widget: 'wal',
      gotchas: [
        '<code>pg_wal/</code> filling the disk is an outage. Common causes: a broken <code>archive_command</code>, or an abandoned <b>replication slot</b> that pins old WAL. Check <code>pg_replication_slots</code>. Never delete WAL files by hand.',
        '<code>synchronous_commit = off</code> can lose recent commits on crash but does not corrupt data; <code>fsync = off</code> can corrupt the whole cluster. They are very different.',
        'A small <code>max_wal_size</code> causes frequent checkpoints, which cause more full-page writes, which cause more WAL — a vicious circle.',
        'UNLOGGED tables skip WAL (fast) but are emptied after a crash and are not replicated.',
      ],
      tryit: [
        {
          task: 'Measure how much WAL a 100,000-row INSERT generates, then measure an UPDATE of all those rows. Which is bigger and why?',
          hint: 'Use <code>pg_current_wal_insert_lsn()</code> with <code>\\gset</code> and <code>pg_wal_lsn_diff</code>.',
          sol: `CREATE TABLE wal_test (id int PRIMARY KEY, v text);
SELECT pg_current_wal_insert_lsn() AS a \\gset
INSERT INTO wal_test SELECT g, 'x' FROM generate_series(1, 100000) g;
SELECT pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_insert_lsn(), :'a')) AS insert_wal;

SELECT pg_current_wal_insert_lsn() AS b \\gset
UPDATE wal_test SET v = 'y';
SELECT pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_insert_lsn(), :'b')) AS update_wal;
-- The UPDATE writes new tuple versions plus full-page images if a checkpoint happened since.`,
        },
        {
          task: 'Force a checkpoint and confirm it shows up in <code>pg_stat_checkpointer</code> as a requested checkpoint.',
          sol: `SELECT num_requested FROM pg_stat_checkpointer;
CHECKPOINT;   -- superuser or pg_checkpoint role
SELECT num_requested FROM pg_stat_checkpointer;`,
        },
        {
          task: 'From the shell, compare commit throughput with <code>synchronous_commit</code> on and off using <code>pgbench</code> (it ships with Postgres).',
          sol: `pgbench -i -s 10 shop
pgbench -c 4 -T 20 shop
PGOPTIONS='-c synchronous_commit=off' pgbench -c 4 -T 20 shop
# Compare the tps numbers.`,
        },
      ],
      quiz: [
        {
          q: 'At COMMIT with default settings, what must be flushed to disk?',
          opts: ['All changed data pages', 'The WAL records up to and including the commit record', 'Both WAL and data pages', 'Nothing — it is flushed at the next checkpoint'],
          a: 1,
          why: 'Only WAL must be durable at commit. Dirty data pages are written later by the background writer and checkpointer.',
        },
        {
          q: 'Why does WAL volume spike right after a checkpoint?',
          opts: ['Checkpoints write their own huge records', 'Full-page images are written on the first change to each page after a checkpoint', 'Autovacuum always runs after a checkpoint', 'WAL files are copied to the archive'],
          a: 1,
          why: 'With full_page_writes on, the first modification of each page after a checkpoint logs the entire 8 KB page to protect against torn writes.',
        },
        {
          q: 'What can happen if the server crashes with synchronous_commit = off?',
          opts: ['The database is corrupted', 'The last fraction of a second of reported-committed transactions may be lost', 'All transactions since the last checkpoint are lost', 'Nothing — it is equally safe'],
          a: 1,
          why: 'Recently committed transactions whose WAL was not yet flushed are lost, but the database stays consistent.',
        },
        {
          q: 'Which wal_level do you need for logical replication?',
          opts: ['minimal', 'replica', 'logical', 'archive'],
          a: 2,
          why: '<code>logical</code> adds the extra information needed to decode row-level changes. <code>replica</code> is enough for physical streaming replication.',
        },
      ],
      keywords: ['WAL', 'LSN', 'checkpoint', 'full_page_writes', 'synchronous_commit', 'wal_level', 'max_wal_size', 'crash recovery', 'pg_walinspect'],
      docs: [
        ['Reliability and the Write-Ahead Log', 'https://www.postgresql.org/docs/current/wal.html'],
        ['WAL Configuration', 'https://www.postgresql.org/docs/current/wal-configuration.html'],
        ['pg_walinspect', 'https://www.postgresql.org/docs/current/pgwalinspect.html'],
      ],
      related: ['architecture', 'pitr', 'replication-streaming', 'config-tuning'],
    },

    {
      id: 'mvcc',
      stage: 'internals',
      level: 2,
      e: '🕰️',
      title: 'MVCC — how readers never block writers',
      one: 'Multi-Version Concurrency Control: instead of overwriting rows, Postgres keeps several versions of each row and shows every transaction the versions that match its own snapshot of time.',
      why: 'MVCC is why a long report doesn’t freeze your checkout page, and also why Postgres needs VACUUM, why tables bloat, and why a forgotten open transaction can hurt the whole database. You cannot reason about Postgres performance without it.',
      analogy: { e: '📸', t: 'Each transaction takes a photo of the database when it starts looking. Writers keep painting new versions of the scene, but your photo never changes — and old paint is scraped off only when nobody is holding a photo that shows it.' },
      sections: [
        {
          h: 'The idea: versions, not overwrites',
          p: '<p>In a naive database, a reader would need to lock a row so nobody changes it mid-read, and a writer would need to lock it so nobody reads a half-written value. Readers and writers would constantly wait for each other.</p><p>Postgres avoids that. <b>An UPDATE never changes a row in place.</b> It writes a brand-new version of the row and marks the old version as expired. A DELETE just marks the version as expired. Readers keep seeing whatever version was current for them. Result:</p><ul><li><b>Readers never block writers, and writers never block readers.</b></li><li>Writers still block other writers on the <i>same row</i> (two UPDATEs of one row must take turns).</li></ul><p>The cost: old versions (<b>dead tuples</b>) pile up and must be cleaned by VACUUM.</p>',
        },
        {
          h: 'xmin, xmax and ctid — the hidden columns',
          p: '<p>Every row version has hidden system columns you can select explicitly:</p><ul><li><code>xmin</code> — ID of the transaction that <b>created</b> this version.</li><li><code>xmax</code> — ID of the transaction that <b>deleted / replaced</b> it (or locked it). 0 means “not deleted”.</li><li><code>ctid</code> — physical location (page, slot).</li></ul><p>Transaction IDs (<b>XIDs</b>) are handed out in increasing order, but only to transactions that write. <code>pg_current_xact_id()</code> shows yours (it assigns one if needed).</p>',
          code: `CREATE TABLE accounts (id int PRIMARY KEY, owner text, balance numeric);
INSERT INTO accounts VALUES (1, 'alice', 100), (2, 'bob', 50);

SELECT xmin, xmax, ctid, * FROM accounts;`,
          out: ` xmin | xmax | ctid  | id | owner | balance
------+------+-------+----+-------+---------
  901 |    0 | (0,1) |  1 | alice |     100
  901 |    0 | (0,2) |  2 | bob   |      50
(2 rows)`,
        },
        {
          h: 'UPDATE = INSERT a new version + expire the old one',
          p: '<p>Watch what an UPDATE really does. The row gets a new <code>xmin</code> (the updating transaction) and a new <code>ctid</code>. The old version is still physically on the page, now with <code>xmax</code> set — invisible to new queries, but still taking space.</p>',
          code: `UPDATE accounts SET balance = 90 WHERE id = 1;

SELECT xmin, xmax, ctid, * FROM accounts;

-- The old version is still on the page (needs pageinspect):
SELECT lp, t_xmin, t_xmax, t_ctid
FROM heap_page_items(get_raw_page('accounts', 0));`,
          out: ` xmin | xmax | ctid  | id | owner | balance
------+------+-------+----+-------+---------
  901 |    0 | (0,2) |  2 | bob   |      50
  902 |    0 | (0,3) |  1 | alice |      90
(2 rows)

 lp | t_xmin | t_xmax | t_ctid
----+--------+--------+--------
  1 |    901 |    902 | (0,3)
  2 |    901 |      0 | (0,2)
  3 |    902 |      0 | (0,3)
(3 rows)`,
          tip: 'Line pointer 1 is now a <b>dead tuple</b>: created by 901, expired by 902, and its <code>t_ctid</code> points to the newer version (0,3). A ROLLBACK of an INSERT also leaves a dead tuple — the space is wasted until vacuumed.',
        },
        {
          h: 'Snapshots: which versions can I see?',
          p: '<p>A <b>snapshot</b> records which transactions had finished at a certain moment. It has three parts, shown by <code>pg_current_snapshot()</code> as <code>xmin:xmax:xip_list</code>:</p><ul><li><b>xmin</b> — every XID below this had finished (committed or aborted).</li><li><b>xmax</b> — every XID at or above this had not started yet: invisible.</li><li><b>xip list</b> — XIDs in between that were still running: invisible.</li></ul><p>A row version is visible to you if, roughly: <b>its xmin committed and is “in the past” of your snapshot</b>, AND <b>its xmax is empty, aborted, or not yet in the past of your snapshot</b>. Your own transaction’s changes are always visible to you.</p><p>Commit status comes from the <b>commit log</b> (<code>pg_xact</code>). After the first check, Postgres caches the answer in <b>hint bits</b> on the tuple — which is why the first SELECT after a big load can cause writes.</p><p>In <b>Read Committed</b> (the default) you get a new snapshot for every statement. In <b>Repeatable Read</b> and <b>Serializable</b> you keep the first statement’s snapshot for the whole transaction.</p>',
          code: `SELECT pg_current_snapshot();`,
          out: ` pg_current_snapshot
---------------------
 905:909:905,907
(1 row)`,
          tip: 'Read it as: transactions &lt; 905 are done; 905 and 907 are still running; 906 and 908 finished; 909+ have not started. This snapshot sees 906 and 908’s changes but not 905’s or 907’s.',
        },
        {
          h: 'See it with two sessions',
          p: '<p>Open two psql windows and run this step by step. Session A is a Repeatable Read reader; session B updates the row and commits. A keeps seeing the old balance until it ends its transaction — no locks, no waiting.</p>',
          code: `-- Session A
BEGIN ISOLATION LEVEL REPEATABLE READ;
SELECT balance FROM accounts WHERE id = 1;     -- 90

-- Session B (autocommit)
UPDATE accounts SET balance = 0 WHERE id = 1;  -- returns immediately: not blocked by A

-- Session A
SELECT balance FROM accounts WHERE id = 1;     -- still 90: B's xmin is not in A's snapshot
COMMIT;
SELECT balance FROM accounts WHERE id = 1;     -- 0`,
        },
        {
          h: 'The price: long transactions and the xmin horizon',
          p: '<p>A dead tuple can only be removed when <b>no snapshot anywhere could still see it</b>. The oldest snapshot in the cluster sets the <b>xmin horizon</b>. One transaction left open for hours — a forgotten psql session, a stuck app worker, an analytics query — holds the horizon back, and VACUUM cannot clean <i>anything</i> newer than that in <i>any</i> table of the database. Tables bloat and queries slow down.</p><p>Other things that hold back the horizon: replication slots (<code>xmin</code>/<code>catalog_xmin</code>), standbys with <code>hot_standby_feedback = on</code>, and prepared transactions.</p>',
          code: `-- Who holds the oldest snapshot?
SELECT pid, usename, state, backend_xmin,
       age(backend_xmin) AS xmin_age,
       now() - xact_start AS xact_duration,
       left(query, 50) AS query
FROM pg_stat_activity
WHERE backend_xmin IS NOT NULL
ORDER BY age(backend_xmin) DESC
LIMIT 5;`,
          out: `  pid  | usename |        state        | backend_xmin | xmin_age | xact_duration   |        query
-------+---------+---------------------+--------------+----------+-----------------+---------------------
 77120 | report  | idle in transaction |      4410921 |   912334 | 03:12:44.10812  | SELECT * FROM orders
 81240 | app     | active              |      5323250 |        5 | 00:00:00.002131 | SELECT backend_xmin
(2 rows)`,
        },
      ],
      widget: 'mvcc',
      gotchas: [
        '<code>xmax</code> is not always 0 on a live row: a <code>SELECT ... FOR UPDATE</code> or an aborted UPDATE also sets it. Visibility depends on flags and commit status, not just “xmax = 0”.',
        'Every UPDATE creates a whole new row version, even if you change one boolean. Updating a wide row frequently is expensive — consider splitting hot columns into a separate table.',
        'Rolled-back INSERTs and UPDATEs leave dead tuples too. A job that retries and rolls back constantly produces bloat.',
        '<code>count(*)</code> must check visibility of every row for your snapshot, which is why Postgres cannot just store a row count like some other engines.',
      ],
      tryit: [
        {
          task: 'Insert a row, update it three times, and use <code>xmin</code>, <code>xmax</code>, <code>ctid</code> plus <code>heap_page_items</code> to see all four versions.',
          sol: `CREATE TABLE counters (id int PRIMARY KEY, n int);
INSERT INTO counters VALUES (1, 0);
UPDATE counters SET n = n + 1 WHERE id = 1;
UPDATE counters SET n = n + 1 WHERE id = 1;
UPDATE counters SET n = n + 1 WHERE id = 1;

SELECT xmin, xmax, ctid, * FROM counters;
SELECT lp, t_xmin, t_xmax, t_ctid FROM heap_page_items(get_raw_page('counters', 0));`,
        },
        {
          task: 'In session A run <code>BEGIN; DELETE FROM accounts WHERE id = 2;</code> (don’t commit). In session B select <code>xmin, xmax, *</code> for that row. What do you see? Then roll back A.',
          hint: 'B still sees the row, but its <code>xmax</code> is now A’s XID.',
          sol: `-- A
BEGIN;
DELETE FROM accounts WHERE id = 2;
SELECT pg_current_xact_id();

-- B
SELECT xmin, xmax, * FROM accounts WHERE id = 2;   -- visible, xmax = A's xid

-- A
ROLLBACK;`,
        },
        {
          task: 'Show the difference between Read Committed and Repeatable Read: in session A read a balance twice inside one transaction while session B updates it in between. Try both levels.',
          sol: `-- A (Read Committed)
BEGIN;
SELECT balance FROM accounts WHERE id = 1;
-- B: UPDATE accounts SET balance = balance + 10 WHERE id = 1;
SELECT balance FROM accounts WHERE id = 1;  -- changed
COMMIT;

-- A (Repeatable Read)
BEGIN ISOLATION LEVEL REPEATABLE READ;
SELECT balance FROM accounts WHERE id = 1;
-- B: UPDATE accounts SET balance = balance + 10 WHERE id = 1;
SELECT balance FROM accounts WHERE id = 1;  -- same as before
COMMIT;`,
        },
      ],
      quiz: [
        {
          q: 'What does an UPDATE physically do in PostgreSQL?',
          opts: ['Overwrites the row in place', 'Writes a new row version and sets xmax on the old one', 'Deletes the row and re-inserts it at the end of the table only', 'Writes the change only to the WAL'],
          a: 1,
          why: 'MVCC means an UPDATE creates a new tuple version (often on the same page) and marks the old version as expired by setting its xmax.',
        },
        {
          q: 'A SELECT is running while another session UPDATEs the same rows. What happens?',
          opts: ['The UPDATE waits for the SELECT', 'The SELECT waits for the UPDATE', 'Neither waits; the SELECT sees the versions in its snapshot', 'One of them gets a deadlock error'],
          a: 2,
          why: 'Readers and writers don’t block each other under MVCC. The reader simply sees the versions visible to its snapshot.',
        },
        {
          q: 'Why can a single idle-in-transaction session cause bloat in many tables?',
          opts: ['It holds an ACCESS EXCLUSIVE lock on every table', 'Its old snapshot holds back the xmin horizon, so VACUUM cannot remove newer dead tuples', 'It disables autovacuum globally', 'It fills the WAL'],
          a: 1,
          why: 'Dead tuples may only be removed once no snapshot can see them. The oldest open snapshot limits cleanup database-wide.',
        },
        {
          q: 'In Read Committed, when is a new snapshot taken?',
          opts: ['Once per session', 'At BEGIN', 'At the start of every statement', 'Only after COMMIT'],
          a: 2,
          why: 'Read Committed takes a fresh snapshot per statement, so each statement sees all data committed before it began.',
        },
      ],
      keywords: ['MVCC', 'xmin', 'xmax', 'ctid', 'snapshot', 'dead tuple', 'pg_current_snapshot', 'xmin horizon', 'hint bits', 'pg_xact'],
      docs: [
        ['Concurrency Control', 'https://www.postgresql.org/docs/current/mvcc.html'],
        ['System Columns', 'https://www.postgresql.org/docs/current/ddl-system-columns.html'],
      ],
      related: ['vacuum', 'transactions-isolation', 'storage', 'xid-wraparound'],
    },

    {
      id: 'vacuum',
      stage: 'internals',
      level: 2,
      e: '🧹',
      title: 'VACUUM, autovacuum and bloat',
      one: 'VACUUM removes dead row versions left behind by MVCC so their space can be reused, keeps the visibility map up to date, and freezes old rows; autovacuum runs it for you automatically.',
      why: 'When vacuum falls behind, tables and indexes bloat, queries read more pages for the same data, index-only scans stop working, and in the worst case the database stops accepting writes to prevent transaction ID wraparound. Healthy autovacuum is the number-one habit of a healthy Postgres.',
      analogy: { e: '🧽', t: 'MVCC leaves old drafts on every desk. VACUUM is the night cleaner: it throws away drafts nobody can read any more so the desk space can be reused — but it doesn’t make the desks smaller.' },
      sections: [
        {
          h: 'What plain VACUUM does (and doesn’t do)',
          p: '<p>For each table it processes, <code>VACUUM</code>:</p><ol><li>Scans pages that may contain dead tuples (it skips pages marked all-visible in the visibility map).</li><li>Collects the IDs of dead tuples that no snapshot can still see.</li><li>Removes the matching entries from <b>every index</b>.</li><li>Marks the dead tuples’ space as free and records it in the <b>free space map</b>, so future INSERTs/UPDATEs reuse it.</li><li>Sets <b>all-visible / all-frozen</b> bits in the visibility map (which makes index-only scans cheap).</li><li><b>Freezes</b> old tuples to protect against transaction ID wraparound.</li><li>If whole pages at the <i>end</i> of the table are empty, it truncates them and returns that space to the OS (briefly taking a strong lock).</li></ol><p>Plain VACUUM takes only a <code>SHARE UPDATE EXCLUSIVE</code> lock: reads and writes continue normally. It does <b>not</b> compact the table — free space in the middle stays inside the file for reuse.</p>',
          code: `VACUUM orders;                       -- vacuum one table
VACUUM (VERBOSE, ANALYZE) orders;    -- also refresh planner statistics, print details
VACUUM;                              -- every table in the current database`,
        },
        {
          h: 'Reading VACUUM VERBOSE',
          p: '<p>The verbose output tells you exactly what happened. The most important line is <b>“dead but not yet removable”</b>: dead tuples that VACUUM was not allowed to remove because some snapshot (an old transaction, a replication slot, a standby with feedback) might still see them.</p>',
          code: `VACUUM (VERBOSE) orders;`,
          out: `INFO:  vacuuming "shop.public.orders"
INFO:  finished vacuuming "shop.public.orders": index scans: 1
pages: 0 removed, 8334 remain, 8334 scanned (100.00% of total)
tuples: 250000 removed, 1000000 remain, 0 are dead but not yet removable
removable cutoff: 1205, which was 0 XIDs old when operation ended
frozen: 0 pages from table (0.00% of total) had 0 tuples frozen
index scan needed: 2084 pages from table (25.01% of total) had 250000 dead item identifiers removed
index "orders_pkey": pages: 2745 in total, 0 newly deleted, 0 currently deleted, 0 reusable
buffer usage: 25183 hits, 0 misses, 0 dirtied
system usage: CPU: user: 0.21 s, system: 0.00 s, elapsed: 0.25 s
VACUUM`,
          tip: 'If “dead but not yet removable” is large and “removable cutoff … was N XIDs old” has a big N, something is holding back the xmin horizon. Look for long transactions, idle-in-transaction sessions, stale replication slots and prepared transactions.',
        },
        {
          h: 'How autovacuum decides when to run',
          p: '<p>The <b>autovacuum launcher</b> checks each database regularly (<code>autovacuum_naptime</code>, default 1 min) and starts up to <code>autovacuum_max_workers</code> (default 3) workers. A table is vacuumed when:</p><ul><li><b>dead tuples</b> &gt; <code>autovacuum_vacuum_threshold</code> (50) + <code>autovacuum_vacuum_scale_factor</code> (0.2) × rows</li><li><b>inserted tuples</b> since last vacuum &gt; <code>autovacuum_vacuum_insert_threshold</code> (1000) + <code>autovacuum_vacuum_insert_scale_factor</code> (0.2) × rows (PG 13+, so insert-only tables get their visibility map set and get frozen)</li><li>its <code>relfrozenxid</code> age passes <code>autovacuum_freeze_max_age</code> (anti-wraparound — runs even if autovacuum is off)</li></ul><p>It is <b>analyzed</b> when changed rows &gt; 50 + 0.1 × rows.</p><p>The 20% default is far too lazy for big tables: a 100-million-row table waits for 20 million dead rows. <b>PG 18</b> adds <code>autovacuum_vacuum_max_threshold</code> (default 100,000,000) to cap that. For your biggest, busiest tables, set per-table values.</p>',
          code: `-- Make autovacuum much more eager on one big, busy table
ALTER TABLE orders SET (
  autovacuum_vacuum_scale_factor  = 0.01,   -- 1% dead rows
  autovacuum_analyze_scale_factor = 0.02,
  autovacuum_vacuum_cost_delay    = 0       -- don't throttle this table
);

SELECT relname, reloptions FROM pg_class WHERE relname = 'orders';`,
          out: ` relname |                                          reloptions
---------+------------------------------------------------------------------------------------------------
 orders  | {autovacuum_vacuum_scale_factor=0.01,autovacuum_analyze_scale_factor=0.02,autovacuum_vacuum_cost_delay=0}
(1 row)`,
        },
        {
          h: 'Throttling, memory and workers',
          p: '<p>Autovacuum is deliberately gentle. It counts “cost” for each page it touches and sleeps <code>autovacuum_vacuum_cost_delay</code> (2 ms) whenever it has used <code>autovacuum_vacuum_cost_limit</code> (defaults to <code>vacuum_cost_limit</code>, 200) — shared across all workers. On modern SSDs this is often too slow; raising the limit (e.g. 1000–2000) is a common, safe change.</p><p><b>Memory:</b> VACUUM stores dead tuple IDs in <code>autovacuum_work_mem</code> (falls back to <code>maintenance_work_mem</code>). If they don’t fit, it must scan all indexes multiple times. <b>PG 17</b> replaced the old array with a compact radix-tree structure (<b>TidStore</b>): it uses far less memory per dead tuple and is no longer capped at 1 GB, so most vacuums now do just one index pass.</p><p><b>PG 18</b> lets you change <code>autovacuum_max_workers</code> with a reload (up to <code>autovacuum_worker_slots</code>, which needs a restart) and makes VACUUM <b>eagerly freeze</b> all-visible pages during normal runs, so big anti-wraparound vacuums hit fewer pages later.</p>',
          code: `ALTER SYSTEM SET autovacuum_vacuum_cost_limit = 2000;
ALTER SYSTEM SET autovacuum_work_mem = '1GB';
SELECT pg_reload_conf();

-- What is vacuum doing right now?
SELECT pid, relid::regclass AS table_name, phase,
       heap_blks_scanned, heap_blks_total, index_vacuum_count
FROM pg_stat_progress_vacuum;`,
          out: `  pid  | table_name |     phase      | heap_blks_scanned | heap_blks_total | index_vacuum_count
-------+------------+----------------+-------------------+-----------------+--------------------
 90112 | orders     | scanning heap  |            412883 |         1280014 |                  0
(1 row)`,
          tip: 'Since PG 15, <code>log_autovacuum_min_duration</code> defaults to 10 minutes, so long autovacuum runs are logged with the same detail as VACUUM VERBOSE. Lower it (e.g. <code>1s</code>) to see more.',
        },
        {
          h: 'Is autovacuum keeping up? Detecting bloat',
          p: '<p>Start with <code>pg_stat_user_tables</code>: dead tuple counts and when each table was last vacuumed and analyzed.</p>',
          code: `SELECT relname,
       n_live_tup, n_dead_tup,
       round(100.0 * n_dead_tup / nullif(n_live_tup + n_dead_tup, 0), 1) AS dead_pct,
       last_autovacuum, last_autoanalyze, autovacuum_count
FROM pg_stat_user_tables
ORDER BY n_dead_tup DESC
LIMIT 5;`,
          out: ` relname  | n_live_tup | n_dead_tup | dead_pct |        last_autovacuum        |       last_autoanalyze        | autovacuum_count
----------+------------+------------+----------+-------------------------------+-------------------------------+------------------
 sessions |    2104332 |    1893021 |     47.4 | 2026-10-16 03:12:09.112+00    | 2026-10-16 03:12:11.441+00    |               12
 orders   |    1000000 |      18233 |      1.8 | 2026-10-17 09:41:55.201+00    | 2026-10-17 09:41:56.004+00    |              311
(2 rows)`,
          tip: '<code>sessions</code> is 47% dead and last vacuumed yesterday: autovacuum is either throttled, blocked by an old snapshot, or the thresholds are too lazy for it.',
        },
        {
          h: 'Measuring real bloat with pgstattuple',
          p: '<p>The <code>pgstattuple</code> contrib extension measures it exactly. <code>pgstattuple()</code> reads the whole table (slow on huge tables); <code>pgstattuple_approx()</code> skips all-visible pages using the visibility map and is much faster. For indexes, <code>pgstatindex()</code> reports <code>avg_leaf_density</code> — a fresh B-tree is ~90%; much lower means index bloat.</p>',
          code: `CREATE EXTENSION IF NOT EXISTS pgstattuple;

SELECT pg_size_pretty(table_len) AS size,
       tuple_percent, dead_tuple_percent, free_percent
FROM pgstattuple('sessions');

SELECT avg_leaf_density, leaf_fragmentation
FROM pgstatindex('sessions_pkey');`,
          out: `  size  | tuple_percent | dead_tuple_percent | free_percent
--------+---------------+--------------------+--------------
 912 MB |          38.1 |               44.9 |         12.6
(1 row)

 avg_leaf_density | leaf_fragmentation
------------------+--------------------
            41.27 |              23.88
(1 row)`,
        },
        {
          h: 'VACUUM FULL vs pg_repack — actually shrinking a table',
          p: '<p>When a table is already badly bloated, normal VACUUM won’t give space back. Options:</p><ul><li><code>VACUUM FULL</code> — rewrites the table and its indexes into new, compact files. Needs an <b>ACCESS EXCLUSIVE</b> lock for the whole run (no reads, no writes) and temporary disk space for a full copy. Fine for small tables or maintenance windows.</li><li><code>CLUSTER</code> — same, but also reorders rows by an index. Same heavy lock.</li><li><b>pg_repack</b> (extension + command-line tool) — builds a compact copy in the background while capturing concurrent changes with a trigger, then swaps files with only brief locks. Needs a primary key or a unique NOT NULL index and enough free disk for a copy. The usual choice in production.</li><li><code>REINDEX CONCURRENTLY</code> — rebuilds only bloated indexes without blocking writes.</li></ul><p>Then fix the root cause (autovacuum tuning, long transactions), or the table will bloat again.</p>',
          code: `VACUUM (FULL, VERBOSE) sessions;          -- blocks everything on this table until done

-- pg_repack instead (needs CREATE EXTENSION pg_repack; then from the shell):
--   pg_repack --dbname=shop --table=public.sessions --jobs=2
REINDEX INDEX CONCURRENTLY sessions_pkey; -- rebuild just a bloated index, online`,
          tip: 'Run <code>ANALYZE</code> after big data loads or deletes. Autovacuum will get there eventually, but the planner makes bad choices with stale statistics in the meantime.',
        },
      ],
      widget: 'vacuum',
      gotchas: [
        'Turning autovacuum off “because it uses I/O” is the classic way to wreck a database. Tune it to run <b>more</b> often in smaller doses instead.',
        'VACUUM cannot remove dead tuples newer than the oldest open snapshot. A single idle-in-transaction session or stale replication slot makes all vacuuming useless.',
        '<code>VACUUM FULL</code> takes an ACCESS EXCLUSIVE lock and needs disk space for a full copy — running it on a big production table during business hours is an outage.',
        'Autovacuum workers on a table cancel themselves when someone needs a conflicting lock (except anti-wraparound runs). Frequent DDL or <code>LOCK TABLE</code> can keep a table from ever being vacuumed.',
        'Temporary tables are never processed by autovacuum. Run <code>ANALYZE</code> (and VACUUM if needed) on them yourself.',
      ],
      tryit: [
        {
          task: 'Create a 1-million-row table, delete half of it, and compare <code>n_dead_tup</code> and the table size before and after a manual VACUUM.',
          hint: 'Stats may lag a moment; <code>pg_stat_user_tables</code> is updated when the transaction ends.',
          sol: `CREATE TABLE bloat_demo AS SELECT g AS id, md5(g::text) AS v FROM generate_series(1, 1000000) g;
DELETE FROM bloat_demo WHERE id % 2 = 0;

SELECT n_live_tup, n_dead_tup, pg_size_pretty(pg_relation_size('bloat_demo'))
FROM pg_stat_user_tables WHERE relname = 'bloat_demo';

VACUUM (VERBOSE) bloat_demo;

SELECT n_live_tup, n_dead_tup, pg_size_pretty(pg_relation_size('bloat_demo'))
FROM pg_stat_user_tables WHERE relname = 'bloat_demo';
-- Same size: space is reusable, not returned to the OS.`,
        },
        {
          task: 'Now shrink <code>bloat_demo</code> with VACUUM FULL and check that the size halved and the relfilenode changed.',
          sol: `SELECT pg_relation_filepath('bloat_demo');
VACUUM FULL bloat_demo;
SELECT pg_relation_filepath('bloat_demo'), pg_size_pretty(pg_relation_size('bloat_demo'));`,
        },
        {
          task: 'Prove that an open transaction blocks cleanup: in session A run <code>BEGIN ISOLATION LEVEL REPEATABLE READ; SELECT 1;</code>. In session B delete rows and VACUUM VERBOSE. Read the “dead but not yet removable” line, then COMMIT in A and vacuum again.',
          sol: `-- A
BEGIN ISOLATION LEVEL REPEATABLE READ;
SELECT count(*) FROM bloat_demo;

-- B
DELETE FROM bloat_demo WHERE id < 100000;
VACUUM (VERBOSE) bloat_demo;    -- ... N are dead but not yet removable

-- A
COMMIT;

-- B
VACUUM (VERBOSE) bloat_demo;    -- now removed`,
        },
      ],
      quiz: [
        {
          q: 'After a plain VACUUM removes many dead rows, what usually happens to the table file size?',
          opts: ['It shrinks to fit the live rows', 'It stays about the same; freed space is reused for new rows', 'It doubles temporarily', 'It is deleted and recreated'],
          a: 1,
          why: 'Plain VACUUM records free space for reuse. Only empty pages at the very end are truncated. VACUUM FULL or pg_repack actually compacts.',
        },
        {
          q: 'With default settings, a table has 10 million rows. Roughly how many dead tuples trigger autovacuum?',
          opts: ['50', '1,000', 'About 2 million', 'About 10 million'],
          a: 2,
          why: '50 + 0.2 × 10,000,000 ≈ 2,000,050. That is why big tables usually need a smaller per-table scale factor.',
        },
        {
          q: 'What changed about VACUUM memory in PostgreSQL 17?',
          opts: ['VACUUM no longer needs memory', 'Dead tuple IDs are stored in a compact TidStore, using far less memory and no longer capped at 1 GB', 'maintenance_work_mem was removed', 'VACUUM now always runs in parallel'],
          a: 1,
          why: 'PG 17’s TidStore (a radix tree) stores dead TIDs much more compactly and removes the 1 GB limit, so index passes are rarely repeated.',
        },
        {
          q: 'Which is the usual way to remove heavy bloat from a large production table without a long outage?',
          opts: ['VACUUM FULL', 'CLUSTER', 'pg_repack', 'TRUNCATE'],
          a: 2,
          why: 'pg_repack rebuilds the table online and only takes short locks. VACUUM FULL and CLUSTER hold ACCESS EXCLUSIVE for the whole rewrite; TRUNCATE deletes data.',
        },
      ],
      keywords: ['VACUUM', 'autovacuum', 'dead tuples', 'bloat', 'VACUUM FULL', 'pg_repack', 'pgstattuple', 'scale_factor', 'TidStore', 'ANALYZE'],
      docs: [
        ['Routine Vacuuming', 'https://www.postgresql.org/docs/current/routine-vacuuming.html'],
        ['VACUUM', 'https://www.postgresql.org/docs/current/sql-vacuum.html'],
        ['Automatic Vacuuming settings', 'https://www.postgresql.org/docs/current/runtime-config-autovacuum.html'],
      ],
      related: ['mvcc', 'xid-wraparound', 'maintenance', 'monitoring'],
    },

    {
      id: 'xid-wraparound',
      stage: 'internals',
      level: 3,
      e: '🔄',
      title: 'Transaction ID wraparound and freezing',
      one: 'Postgres stamps rows with 32-bit transaction IDs that eventually wrap around; VACUUM must “freeze” old rows before that happens, or the database shuts off writes to protect your data.',
      why: 'Wraparound is the scariest Postgres incident: a busy database suddenly refuses every write until a long VACUUM finishes. It is completely preventable if you understand freezing and monitor one number: <code>age(datfrozenxid)</code>.',
      analogy: { e: '🕛', t: 'Transaction IDs are like a clock face with 4 billion marks. “Before” and “after” only make sense within half a turn. Freezing writes “this happened long ago” on old rows so they never get confused when the hand comes round again.' },
      sections: [
        {
          h: 'Why 32-bit IDs are a problem',
          p: '<p>Each tuple stores <code>xmin</code>/<code>xmax</code> as <b>32-bit</b> transaction IDs — about 4.29 billion values. A busy system can burn through hundreds of millions of XIDs a day, so the counter <b>wraps around</b>.</p><p>To cope, XIDs are compared in a circle: for any transaction, the ~2.1 billion (2<sup>31</sup>) IDs “behind” it are the past and the 2.1 billion “ahead” are the future. If a row’s <code>xmin</code> fell more than 2.1 billion transactions behind, it would suddenly look like it was created in the <i>future</i> — and the row would <b>vanish</b> from every query. That is the data loss wraparound protection prevents.</p><p>Only transactions that <b>write</b> consume an XID. Read-only transactions use cheap virtual IDs. Internally Postgres also tracks an <i>epoch</i>, so <code>pg_current_xact_id()</code> returns a 64-bit <code>xid8</code> — but tuples on disk still hold 32 bits.</p>',
          code: `SELECT pg_current_xact_id();     -- 64-bit, includes epoch
SELECT txid_current();           -- older name, same idea`,
          out: ` pg_current_xact_id
--------------------
          948215531
(1 row)`,
        },
        {
          h: 'Freezing: the fix',
          p: '<p>When VACUUM finds a tuple whose <code>xmin</code> is old enough (and committed), it sets a <b>frozen</b> flag in the tuple header. A frozen tuple is treated as visible to everyone forever, regardless of its XID — so wraparound can’t affect it.</p><p>Each table remembers the oldest unfrozen XID it might contain in <code>pg_class.relfrozenxid</code>; each database keeps the minimum of its tables in <code>pg_database.datfrozenxid</code>. VACUUM advances these as it freezes. Pages where everything is frozen get the <b>all-frozen</b> bit in the visibility map and can be skipped next time.</p><p>Key settings:</p><ul><li><code>vacuum_freeze_min_age</code> (50 M) — tuples older than this get frozen when VACUUM visits their page.</li><li><code>vacuum_freeze_table_age</code> (150 M) — when a table’s <code>relfrozenxid</code> is this old, VACUUM does an <b>aggressive</b> scan of every page that isn’t already all-frozen.</li><li><code>autovacuum_freeze_max_age</code> (200 M) — at this age autovacuum forces a <b>“to prevent wraparound”</b> vacuum, even if autovacuum is disabled. These runs don’t cancel themselves for lock conflicts.</li><li><code>vacuum_failsafe_age</code> (1.6 B, PG 14+) — emergency mode: VACUUM skips index cleanup and ignores cost throttling to finish freezing as fast as possible.</li></ul><p>Since PG 16, VACUUM also freezes whole pages opportunistically when it would write a full-page image anyway, and PG 18 adds <b>eager freezing</b> of all-visible pages during normal vacuums — both spread the work out instead of saving it for one huge aggressive run.</p>',
        },
        {
          h: 'Monitoring: the queries to put on a dashboard',
          p: '<p>Watch the age of the oldest unfrozen XID per database and per table. Healthy systems with default settings hover around 200 M or below. Alert well before 1 billion; the hard stop is near 2.1 billion.</p>',
          code: `-- Per database: how far toward wraparound?
SELECT datname,
       age(datfrozenxid)                                     AS xid_age,
       round(100.0 * age(datfrozenxid) / 2147483648, 1)      AS pct_to_wraparound,
       mxid_age(datminmxid)                                  AS multixact_age
FROM pg_database
ORDER BY xid_age DESC;

-- Per table: which tables need freezing most?
SELECT c.oid::regclass                        AS table_name,
       age(c.relfrozenxid)                    AS xid_age,
       pg_size_pretty(pg_total_relation_size(c.oid)) AS size
FROM pg_class c
WHERE c.relkind IN ('r', 'm', 't')
ORDER BY age(c.relfrozenxid) DESC
LIMIT 5;`,
          out: `  datname  |  xid_age  | pct_to_wraparound | multixact_age
-----------+-----------+-------------------+---------------
 shop      | 212440193 |               9.9 |       1022931
 postgres  |  48120022 |               2.2 |       1022931
 template1 |  48120022 |               2.2 |       1022931
(3 rows)

          table_name           |  xid_age  |  size
-------------------------------+-----------+--------
 public.order_items            | 212440193 | 182 GB
 pg_toast.pg_toast_16610       | 201882011 | 14 GB
 public.orders                 |  97310442 | 61 GB
(3 rows)`,
          tip: 'A table slightly above 200 M is normal — that is when the anti-wraparound vacuum starts. What matters is that the number goes back down after it finishes. A steadily climbing age means something is blocking it.',
        },
        {
          h: 'What blocks freezing',
          p: '<p>VACUUM can only freeze tuples older than the <b>xmin horizon</b>, so the same things that block dead-tuple cleanup block freezing:</p><ul><li>Long-running or <b>idle-in-transaction</b> sessions (<code>pg_stat_activity.backend_xmin</code>).</li><li><b>Prepared transactions</b> left behind by a two-phase-commit coordinator (<code>pg_prepared_xacts</code>).</li><li><b>Replication slots</b> with an old <code>xmin</code> or <code>catalog_xmin</code> — including slots for replicas or CDC tools that no longer exist.</li><li>Standbys with <code>hot_standby_feedback = on</code> running long queries.</li><li>Orphaned temporary tables left by crashed sessions (autovacuum can’t process temp tables).</li><li>Autovacuum that is too throttled to finish huge tables, or keeps getting cancelled.</li></ul>',
          code: `-- Oldest holders of the horizon, in one place
SELECT 'session' AS kind, pid::text AS id, age(backend_xmin) AS age
FROM pg_stat_activity WHERE backend_xmin IS NOT NULL
UNION ALL
SELECT 'prepared xact', gid, age(transaction) FROM pg_prepared_xacts
UNION ALL
SELECT 'slot', slot_name, greatest(age(xmin), age(catalog_xmin)) FROM pg_replication_slots
ORDER BY age DESC NULLS LAST
LIMIT 5;`,
          out: `     kind      |       id        |    age
---------------+-----------------+-----------
 slot          | debezium_orders | 611203112
 session       | 77120           |    912334
 session       | 81240           |         2
(3 rows)`,
        },
        {
          h: 'The warnings, and what to do if you get there',
          p: '<p>When fewer than about 40 million XIDs remain before wraparound, every transaction logs a warning such as <code>database "shop" must be vacuumed within 39985967 transactions</code>. When only about 3 million remain, Postgres refuses to start any command that would assign a new XID — in recent versions the error reads roughly “database is not accepting commands that assign new transaction IDs to avoid wraparound data loss”. Reads still work; writes don’t.</p><p><b>Emergency playbook:</b></p><ol><li>Find and remove blockers: terminate old sessions, <code>ROLLBACK PREPARED</code> stale prepared transactions, drop dead replication slots.</li><li>Run <code>VACUUM (FREEZE, VERBOSE)</code> on the oldest tables first (from the per-table query), as a superuser. Since PG 14 the failsafe already skips index work when very close; you can also pass <code>INDEX_CLEANUP OFF</code>.</li><li>Run several in parallel on different tables (<code>vacuumdb --freeze --jobs=N</code>) and remove cost delays.</li><li>Do <b>not</b> restart into single-user mode as old blog posts suggest: since PG 16 the docs recommend plain VACUUM in normal multi-user mode, which is safer and lets you parallelize.</li></ol>',
          code: `-- Clear blockers
SELECT pg_terminate_backend(77120);
SELECT pg_drop_replication_slot('debezium_orders');

-- Freeze the oldest table quickly
SET vacuum_cost_delay = 0;
VACUUM (FREEZE, VERBOSE, INDEX_CLEANUP OFF) public.order_items;`,
          tip: 'Also watch <b>multixact</b> wraparound — the same problem for shared row locks. Monitor <code>mxid_age(datminmxid)</code>; <code>autovacuum_multixact_freeze_max_age</code> defaults to 400 M.',
        },
      ],
      gotchas: [
        'Disabling autovacuum doesn’t stop anti-wraparound vacuums — but it does mean they arrive as one huge, unthrottled surprise on a busy table.',
        'Cancelling a “(to prevent wraparound)” autovacuum to make an ALTER TABLE go through just restarts it later — and the table keeps getting older. Let it finish or tune it.',
        'A forgotten replication slot (e.g. from a CDC tool you removed) silently holds back freezing for the whole cluster <i>and</i> retains WAL.',
        'Huge insert-only tables used to be vacuumed only for wraparound. Since PG 13 the insert thresholds help, but very large tables may still need per-table tuning.',
      ],
      tryit: [
        {
          task: 'Show the XID age of every database and the five oldest tables in yours.',
          sol: `SELECT datname, age(datfrozenxid) FROM pg_database ORDER BY 2 DESC;

SELECT oid::regclass, age(relfrozenxid)
FROM pg_class WHERE relkind IN ('r','m','t')
ORDER BY 2 DESC LIMIT 5;`,
        },
        {
          task: 'Measure your XID burn rate: read <code>pg_current_xact_id()</code>, wait a minute under normal load, read it again, and estimate how many days until 200 million XIDs are used.',
          hint: 'Calling <code>pg_current_xact_id()</code> itself consumes one XID per call.',
          sol: `SELECT pg_current_xact_id()::text::bigint AS x1, now() AS t1 \\gset
-- ...wait 60 seconds...
SELECT (pg_current_xact_id()::text::bigint - :x1)
       / extract(epoch FROM now() - :'t1'::timestamptz) AS xids_per_sec;
-- days = 200000000 / (xids_per_sec * 86400)`,
        },
        {
          task: 'Freeze a small table and confirm its <code>relfrozenxid</code> age dropped to (near) zero.',
          sol: `SELECT age(relfrozenxid) FROM pg_class WHERE relname = 'accounts';
VACUUM (FREEZE) accounts;
SELECT age(relfrozenxid) FROM pg_class WHERE relname = 'accounts';`,
        },
      ],
      quiz: [
        {
          q: 'Why does PostgreSQL need to freeze tuples?',
          opts: ['To compress old data', 'Because 32-bit XIDs wrap around, and unfrozen old rows would appear to be from the future', 'To move old rows into TOAST', 'To make them read-only for users'],
          a: 1,
          why: 'Freezing marks a tuple as visible to everyone regardless of its XID, so circular XID comparison can no longer misjudge it.',
        },
        {
          q: 'At what age does autovacuum force an anti-wraparound vacuum on a table by default?',
          opts: ['50 million', '150 million', '200 million', '2 billion'],
          a: 2,
          why: '<code>autovacuum_freeze_max_age</code> defaults to 200 million. 50 M is vacuum_freeze_min_age and 150 M is vacuum_freeze_table_age.',
        },
        {
          q: 'Which of these can prevent VACUUM from advancing relfrozenxid?',
          opts: ['A large shared_buffers', 'An old replication slot that nobody consumes', 'Too many indexes', 'A high work_mem'],
          a: 1,
          why: 'Replication slots with old xmin/catalog_xmin hold back the horizon, just like long transactions and stale prepared transactions.',
        },
        {
          q: 'Your database is refusing writes due to wraparound. What is the modern recommended approach?',
          opts: ['Restore from backup', 'Restart in single-user mode and run VACUUM', 'Remove blockers, then run VACUUM (FREEZE) on the oldest tables as superuser in normal mode', 'Increase autovacuum_freeze_max_age to 2 billion'],
          a: 2,
          why: 'Since PG 16 the docs recommend normal-mode VACUUM; single-user mode is unnecessary. First remove whatever is holding back the horizon.',
        },
      ],
      keywords: ['wraparound', 'relfrozenxid', 'datfrozenxid', 'freeze', 'autovacuum_freeze_max_age', 'vacuum_failsafe_age', 'multixact', 'xid8'],
      docs: [
        ['Preventing Transaction ID Wraparound Failures', 'https://www.postgresql.org/docs/current/routine-vacuuming.html#VACUUM-FOR-WRAPAROUND'],
        ['Automatic Vacuuming settings', 'https://www.postgresql.org/docs/current/runtime-config-autovacuum.html'],
      ],
      related: ['vacuum', 'mvcc', 'monitoring', 'replication-logical'],
    },

    {
      id: 'transactions-isolation',
      stage: 'internals',
      level: 2,
      e: '🔒',
      title: 'Transactions and isolation levels',
      one: 'A transaction groups statements into one all-or-nothing unit; the isolation level decides how much a transaction can see of other transactions running at the same time.',
      why: 'Race conditions in money transfers, inventory, bookings and counters are bugs of isolation. Knowing exactly what Read Committed allows — and when to reach for Repeatable Read, Serializable, or a row lock — is what separates code that works in testing from code that works under load.',
      analogy: { e: '🎬', t: 'Read Committed is watching a live broadcast — every glance shows the latest picture. Repeatable Read is watching a recording made when you pressed play. Serializable is a referee who cancels any game whose result couldn’t have happened if the players had taken turns.' },
      sections: [
        {
          h: 'BEGIN, COMMIT, ROLLBACK and autocommit',
          p: '<p>Without <code>BEGIN</code>, every statement is its own transaction and commits immediately (<b>autocommit</b>). With <code>BEGIN</code>, nothing is visible to others until <code>COMMIT</code>, and <code>ROLLBACK</code> undoes everything — including DDL like <code>CREATE TABLE</code>, which is transactional in Postgres.</p><p>If any statement fails, the whole transaction is <b>aborted</b>: every following command is rejected until you end it with ROLLBACK (COMMIT also just rolls back).</p>',
          code: `BEGIN;
UPDATE accounts SET balance = balance - 100 WHERE id = 1;
UPDATE accounts SET balance = balance + 100 WHERE id = 2;
COMMIT;

BEGIN;
INSERT INTO accounts VALUES (1, 'dup', 0);   -- fails: duplicate key
SELECT 1;`,
          out: `ERROR:  duplicate key value violates unique constraint "accounts_pkey"
DETAIL:  Key (id)=(1) already exists.
ERROR:  current transaction is aborted, commands ignored until end of transaction block`,
          tip: 'In interactive psql, <code>\\set ON_ERROR_ROLLBACK interactive</code> silently wraps each statement in a savepoint, so a typo doesn’t abort your whole transaction.',
        },
        {
          h: 'SAVEPOINT — partial rollback',
          p: '<p>A <b>savepoint</b> marks a point inside a transaction you can roll back to without losing earlier work. Drivers and ORMs use them for “nested transactions”.</p>',
          code: `BEGIN;
INSERT INTO orders (customer_id, total) VALUES (42, 99.00);
SAVEPOINT before_coupon;
UPDATE coupons SET used = true WHERE code = 'WELCOME10';   -- suppose this fails or is unwanted
ROLLBACK TO SAVEPOINT before_coupon;                       -- order insert is kept
RELEASE SAVEPOINT before_coupon;
COMMIT;`,
          tip: 'Savepoints aren’t free: each one that writes uses a subtransaction ID. Hundreds of active subtransactions in one transaction (e.g. a savepoint per row in a loop, or PL/pgSQL EXCEPTION blocks) can cause severe slowdowns.',
        },
        {
          h: 'The anomalies and the four levels',
          p: '<p>The SQL standard defines isolation by which <b>anomalies</b> are allowed:</p><ul><li><b>Dirty read</b> — seeing another transaction’s uncommitted changes. <i>Never happens in Postgres.</i></li><li><b>Non-repeatable read</b> — reading the same row twice and getting different values because someone committed in between.</li><li><b>Phantom read</b> — running the same <code>WHERE</code> twice and getting a different set of rows.</li><li><b>Serialization anomaly</b> — the result of concurrent transactions couldn’t happen in any one-at-a-time order (e.g. <b>write skew</b>).</li></ul><p>Postgres levels (set per transaction):</p>',
          code: `Level             Dirty read   Non-repeatable  Phantom              Serialization anomaly
----------------  -----------  --------------  -------------------  ---------------------
Read Uncommitted  no (=RC)     possible        possible             possible
Read Committed    no           possible        possible             possible
Repeatable Read   no           no              no (in Postgres)     possible
Serializable      no           no              no                   no`,
          lang: 'text',
          tip: 'Read Uncommitted behaves exactly like Read Committed in Postgres. Repeatable Read is stronger than the standard requires: it prevents phantoms too, because it is snapshot isolation.',
        },
        {
          h: 'Read Committed (the default) and the lost update',
          p: '<p>In <b>Read Committed</b>, each <i>statement</i> sees a fresh snapshot. That is usually what you want, but it allows the <b>lost update</b> when your app reads a value, computes in code, and writes it back:</p><p>If an UPDATE finds that its target row was changed by a concurrent transaction, Read Committed waits for that transaction, then <b>re-checks the WHERE clause against the newest version</b> and updates that. So <code>SET balance = balance - 30</code> is safe, but writing back a value computed from an earlier SELECT is not.</p>',
          code: `-- Both sessions, Read Committed:
-- A: SELECT balance FROM accounts WHERE id = 1;   -> 100
-- B: SELECT balance FROM accounts WHERE id = 1;   -> 100
-- A: UPDATE accounts SET balance = 70 WHERE id = 1;   (app computed 100 - 30)
-- B: UPDATE accounts SET balance = 50 WHERE id = 1;   (app computed 100 - 50; waits for A, then overwrites)
-- Final balance: 50.  A's withdrawal of 30 is LOST.

-- Fix 1: let the database do the arithmetic (atomic)
UPDATE accounts SET balance = balance - 30 WHERE id = 1 AND balance >= 30;

-- Fix 2: lock the row while you think
BEGIN;
SELECT balance FROM accounts WHERE id = 1 FOR UPDATE;   -- B now waits here
UPDATE accounts SET balance = 70 WHERE id = 1;
COMMIT;`,
        },
        {
          h: 'Repeatable Read: one snapshot for the whole transaction',
          p: '<p>In <b>Repeatable Read</b>, the snapshot is taken at the <b>first statement</b> of the transaction (not at BEGIN) and reused until the end. Every query sees the same consistent picture — perfect for reports and exports.</p><p>If you try to update or delete a row that another transaction changed and committed after your snapshot, Postgres cannot silently use the newer version, so it raises an error with SQLSTATE <b>40001</b>. Your app must retry the whole transaction.</p>',
          code: `-- A
BEGIN ISOLATION LEVEL REPEATABLE READ;
SELECT balance FROM accounts WHERE id = 1;          -- 100

-- B (autocommit)
UPDATE accounts SET balance = balance - 50 WHERE id = 1;

-- A
UPDATE accounts SET balance = balance - 30 WHERE id = 1;`,
          out: `ERROR:  could not serialize access due to concurrent update`,
        },
        {
          h: 'Serializable (SSI) and write skew',
          p: '<p>Repeatable Read still allows <b>write skew</b>: two transactions each read overlapping data, make a decision, and write <i>different</i> rows. Classic example: a hospital requires at least one doctor on call. Alice and Bob are both on call and both ask to go off at the same moment. Each checks “is someone else on call?” — yes — and updates their own row. Both commit; nobody is on call.</p><p><b>Serializable</b> uses <b>Serializable Snapshot Isolation (SSI)</b>: it runs like Repeatable Read but tracks what each transaction read (<i>SIRead</i> predicate locks — they never block anyone). If it detects a dangerous pattern of read/write dependencies, it aborts one transaction with 40001. It can occasionally abort transactions that would have been fine (false positives), so <b>retry logic is mandatory</b>.</p>',
          code: `CREATE TABLE doctors (name text PRIMARY KEY, on_call boolean);
INSERT INTO doctors VALUES ('alice', true), ('bob', true);

-- A
BEGIN ISOLATION LEVEL SERIALIZABLE;
SELECT count(*) FROM doctors WHERE on_call;            -- 2
UPDATE doctors SET on_call = false WHERE name = 'alice';

-- B
BEGIN ISOLATION LEVEL SERIALIZABLE;
SELECT count(*) FROM doctors WHERE on_call;            -- 2
UPDATE doctors SET on_call = false WHERE name = 'bob';

-- A
COMMIT;      -- succeeds
-- B
COMMIT;`,
          out: `ERROR:  could not serialize access due to read/write dependencies among transactions
DETAIL:  Reason code: Canceled on identification as a pivot, during commit attempt.
HINT:  The transaction might succeed if retried.`,
          tip: 'Serializable works best when <b>all</b> transactions that touch the data use it, transactions are short, and read-only ones are declared <code>READ ONLY</code>. For long reports, <code>BEGIN ISOLATION LEVEL SERIALIZABLE READ ONLY DEFERRABLE</code> waits for a safe snapshot and then can never be aborted.',
        },
        {
          h: 'Retrying correctly in application code',
          p: '<p>Treat SQLSTATE <code>40001</code> (serialization_failure) and <code>40P01</code> (deadlock_detected) as “try again”. Retry the <b>entire</b> transaction from BEGIN — including the reads, because decisions were based on them — with a small random backoff and a retry limit. Also useful:</p><ul><li><code>SET default_transaction_isolation = \'serializable\'</code> per role or database.</li><li><code>idle_in_transaction_session_timeout</code> — kill sessions that sit idle inside a transaction.</li><li><code>transaction_timeout</code> (PG 17) — cap the total duration of any transaction.</li></ul>',
          code: `for attempt in 1..5:
    try:
        BEGIN ISOLATION LEVEL SERIALIZABLE
        ... all reads and writes ...
        COMMIT
        break
    except SQLSTATE in ('40001', '40P01'):
        ROLLBACK
        sleep(random(10ms .. 50ms) * attempt)
else:
    raise "gave up after 5 attempts"`,
          lang: 'text',
        },
      ],
      widget: 'isolation',
      gotchas: [
        'Read-modify-write in application code (SELECT, compute, UPDATE with a literal) loses updates under the default Read Committed. Use atomic UPDATEs, <code>SELECT ... FOR UPDATE</code>, or a higher isolation level with retries.',
        'In Repeatable Read, the snapshot is taken at the first query, not at <code>BEGIN</code>. Anything other sessions commit between your BEGIN and your first query <b>is</b> visible to you.',
        'Serializable without a retry loop just turns race conditions into random errors for your users.',
        'Long transactions (even read-only ones in Repeatable Read) hold back VACUUM for the entire database.',
        'After an error inside a transaction, every statement fails until ROLLBACK — ORMs that swallow the first error then report a confusing “current transaction is aborted”.',
      ],
      tryit: [
        {
          task: 'Reproduce the lost update with two psql sessions using literal values, then repeat it with <code>SELECT ... FOR UPDATE</code> and confirm the second session waits.',
          sol: `-- A and B: BEGIN; SELECT balance FROM accounts WHERE id = 1;
-- A: UPDATE accounts SET balance = 70 WHERE id = 1; COMMIT;
-- B: UPDATE accounts SET balance = 50 WHERE id = 1; COMMIT;   -- A's change lost

-- With locking:
-- A: BEGIN; SELECT balance FROM accounts WHERE id = 1 FOR UPDATE;
-- B: BEGIN; SELECT balance FROM accounts WHERE id = 1 FOR UPDATE;   -- blocks
-- A: UPDATE accounts SET balance = 70 WHERE id = 1; COMMIT;
-- B: (unblocks, sees 70) ...`,
        },
        {
          task: 'Run the on-call doctors example first in REPEATABLE READ (both commit — write skew) and then in SERIALIZABLE (one fails).',
          sol: `UPDATE doctors SET on_call = true;
-- A: BEGIN ISOLATION LEVEL REPEATABLE READ; SELECT count(*) FROM doctors WHERE on_call;
-- B: BEGIN ISOLATION LEVEL REPEATABLE READ; SELECT count(*) FROM doctors WHERE on_call;
-- A: UPDATE doctors SET on_call = false WHERE name = 'alice'; COMMIT;
-- B: UPDATE doctors SET on_call = false WHERE name = 'bob'; COMMIT;
SELECT * FROM doctors;   -- nobody on call
-- Repeat with SERIALIZABLE: B's COMMIT fails with 40001.`,
        },
        {
          task: 'Use a savepoint to insert three accounts where the second one violates a constraint, keeping the first and third.',
          sol: `BEGIN;
INSERT INTO accounts VALUES (10, 'carol', 10);
SAVEPOINT s1;
INSERT INTO accounts VALUES (10, 'dup', 0);   -- error
ROLLBACK TO SAVEPOINT s1;
INSERT INTO accounts VALUES (11, 'dave', 20);
COMMIT;
SELECT * FROM accounts WHERE id IN (10, 11);`,
        },
      ],
      quiz: [
        {
          q: 'What is the default isolation level in PostgreSQL?',
          opts: ['Read Uncommitted', 'Read Committed', 'Repeatable Read', 'Serializable'],
          a: 1,
          why: 'Read Committed is the default. Each statement sees data committed before that statement began.',
        },
        {
          q: 'Which anomaly can still happen in Repeatable Read in PostgreSQL?',
          opts: ['Dirty read', 'Non-repeatable read', 'Phantom read', 'Write skew (serialization anomaly)'],
          a: 3,
          why: 'Postgres Repeatable Read is snapshot isolation: no dirty, non-repeatable or phantom reads, but write skew is possible. Only Serializable prevents it.',
        },
        {
          q: 'What should an application do when it gets SQLSTATE 40001?',
          opts: ['Ignore it — the data was saved', 'Retry only the failed statement', 'Roll back and retry the whole transaction', 'Switch to Read Uncommitted'],
          a: 2,
          why: 'The transaction was aborted. Because its decisions were based on reads that may now be stale, the entire transaction must be re-run.',
        },
        {
          q: 'Under Read Committed, two sessions both run UPDATE accounts SET balance = balance - 10 WHERE id = 1 at the same time. What is the result?',
          opts: ['One update is lost', 'Both apply; the second waits and then uses the newest row version', 'The second gets a serialization error', 'Deadlock'],
          a: 1,
          why: 'The second UPDATE waits for the first to commit, then re-evaluates on the latest version, so both decrements apply.',
        },
      ],
      keywords: ['BEGIN', 'COMMIT', 'SAVEPOINT', 'Read Committed', 'Repeatable Read', 'Serializable', 'SSI', 'write skew', 'lost update', '40001'],
      docs: [
        ['Transaction Isolation', 'https://www.postgresql.org/docs/current/transaction-iso.html'],
        ['SET TRANSACTION', 'https://www.postgresql.org/docs/current/sql-set-transaction.html'],
        ['Serialization Failure Handling', 'https://www.postgresql.org/docs/current/mvcc-serialization-failure-handling.html'],
      ],
      related: ['mvcc', 'locks', 'procedures-transactions', 'app-integration'],
    },

    {
      id: 'locks',
      stage: 'internals',
      level: 3,
      e: '🔐',
      title: 'Locks — table locks, row locks, deadlocks and advisory locks',
      one: 'Postgres uses table-level locks to stop conflicting operations (like DROP during a SELECT) and row-level locks to stop two writers changing the same row at once; MVCC means plain reads almost never wait.',
      why: 'Most “the database froze” incidents are lock queues: a migration waiting for an ACCESS EXCLUSIVE lock behind a long query, with every other query piling up behind it. Knowing the lock modes and the blocking-tree query turns a panic into a two-minute fix.',
      analogy: { e: '🚪', t: 'Table locks are rules for the whole room (“no renovations while people are inside”). Row locks are a “taken” sign on one chair. And the queue at the door is strictly first come, first served — even for people who would only take a peek.' },
      sections: [
        {
          h: 'Table-level lock modes',
          p: '<p>Every statement automatically takes a lock on each table it touches. There are eight modes, from weakest to strongest. You almost never request them yourself — what matters is knowing <b>which commands take which mode</b>:</p><ul><li><b>ACCESS SHARE</b> — <code>SELECT</code>. Conflicts only with ACCESS EXCLUSIVE.</li><li><b>ROW SHARE</b> — <code>SELECT ... FOR UPDATE / FOR SHARE</code>.</li><li><b>ROW EXCLUSIVE</b> — <code>INSERT</code>, <code>UPDATE</code>, <code>DELETE</code>, <code>MERGE</code>. (Many writers can hold it together; row locks sort out conflicts.)</li><li><b>SHARE UPDATE EXCLUSIVE</b> — <code>VACUUM</code>, <code>ANALYZE</code>, <code>CREATE INDEX CONCURRENTLY</code>, <code>REINDEX CONCURRENTLY</code>, some <code>ALTER TABLE</code> forms (e.g. <code>VALIDATE CONSTRAINT</code>). Conflicts with itself, so two vacuums can’t run on one table.</li><li><b>SHARE</b> — <code>CREATE INDEX</code> (non-concurrent). Blocks writes, allows reads.</li><li><b>SHARE ROW EXCLUSIVE</b> — <code>CREATE TRIGGER</code>, adding a foreign key.</li><li><b>EXCLUSIVE</b> — <code>REFRESH MATERIALIZED VIEW CONCURRENTLY</code>. Allows only plain reads.</li><li><b>ACCESS EXCLUSIVE</b> — <code>DROP</code>, <code>TRUNCATE</code>, <code>VACUUM FULL</code>, <code>CLUSTER</code>, <code>LOCK TABLE</code>, and most <code>ALTER TABLE</code> forms. Conflicts with <b>everything</b>, even plain SELECT.</li></ul><p>Table locks are held until the <b>end of the transaction</b>, not the end of the statement.</p>',
          code: `Requested mode            conflicts with held modes
------------------------  -----------------------------------------------
ACCESS SHARE              ACCESS EXCLUSIVE
ROW SHARE                 EXCLUSIVE, ACCESS EXCLUSIVE
ROW EXCLUSIVE             SHARE, SHARE ROW EXCL., EXCLUSIVE, ACCESS EXCL.
SHARE UPDATE EXCLUSIVE    SHARE UPDATE EXCL., SHARE, SHARE ROW EXCL., EXCLUSIVE, ACCESS EXCL.
SHARE                     ROW EXCL., SHARE UPDATE EXCL., SHARE ROW EXCL., EXCLUSIVE, ACCESS EXCL.
SHARE ROW EXCLUSIVE       ROW EXCL., SHARE UPDATE EXCL., SHARE, SHARE ROW EXCL., EXCLUSIVE, ACCESS EXCL.
EXCLUSIVE                 everything except ACCESS SHARE
ACCESS EXCLUSIVE          everything`,
          lang: 'text',
        },
        {
          h: 'The lock queue: how one ALTER TABLE takes down an app',
          p: '<p>Lock requests wait in a <b>first-in, first-out queue</b>. A request that conflicts with someone <i>waiting</i> ahead of it also waits — even if it doesn’t conflict with the current holder. So:</p><ol><li>Session A runs a long report (holds ACCESS SHARE), or forgot to commit after a SELECT.</li><li>Session B runs <code>ALTER TABLE orders ADD COLUMN note text</code>. That needs ACCESS EXCLUSIVE, so it waits for A.</li><li>Every new <code>SELECT</code> on <code>orders</code> needs ACCESS SHARE, which conflicts with B’s <i>queued</i> request — so they all queue behind B. The app is down, even though the ALTER itself would take milliseconds.</li></ol><p>The fix: always set <code>lock_timeout</code> in migrations, so B gives up quickly instead of blocking everyone, and retry.</p>',
          code: `-- In every migration:
SET lock_timeout = '3s';
ALTER TABLE orders ADD COLUMN note text;
-- If it fails with "canceling statement due to lock timeout", retry later.`,
          tip: '<code>lock_timeout</code> limits waiting for a lock; <code>statement_timeout</code> limits the whole statement; <code>deadlock_timeout</code> (1 s) is just how long to wait before running the deadlock check.',
        },
        {
          h: 'Seeing locks: pg_locks and the blocking tree',
          p: '<p><code>pg_locks</code> lists every lock held or awaited. <code>granted = false</code> means waiting. The easiest way to find <b>who blocks whom</b> is <code>pg_blocking_pids(pid)</code>, which returns the PIDs blocking a given process — including ones that are simply ahead of it in the queue.</p>',
          code: `-- Locks on one table
SELECT l.pid, l.mode, l.granted, a.state, left(a.query, 40) AS query
FROM pg_locks l JOIN pg_stat_activity a USING (pid)
WHERE l.relation = 'orders'::regclass;

-- Who is waiting, and on whom?
SELECT pid, pg_blocking_pids(pid) AS blocked_by,
       wait_event_type, now() - query_start AS waiting, left(query, 40) AS query
FROM pg_stat_activity
WHERE cardinality(pg_blocking_pids(pid)) > 0;`,
          out: `  pid  |        mode         | granted |        state        |                  query
-------+---------------------+---------+---------------------+------------------------------------------
 70101 | AccessShareLock     | t       | idle in transaction | SELECT * FROM orders LIMIT 1;
 70102 | AccessExclusiveLock | f       | active              | ALTER TABLE orders ADD COLUMN note text;
 70103 | AccessShareLock     | f       | active              | SELECT * FROM orders WHERE id = 1;
(3 rows)

  pid  | blocked_by | wait_event_type |     waiting     |                  query
-------+------------+-----------------+-----------------+------------------------------------------
 70102 | {70101}    | Lock            | 00:02:14.21004  | ALTER TABLE orders ADD COLUMN note text;
 70103 | {70102}    | Lock            | 00:01:58.90311  | SELECT * FROM orders WHERE id = 1;
(2 rows)`,
        },
        {
          h: 'The full blocking tree (a DBA favourite)',
          p: '<p>During an incident you want the <b>root blocker</b> — the session at the top of the chain — because terminating it releases everything below. This recursive query draws the tree:</p>',
          code: `WITH RECURSIVE tree AS (
  SELECT a.pid, a.pid AS root, 0 AS depth, ARRAY[a.pid] AS path
  FROM pg_stat_activity a
  WHERE cardinality(pg_blocking_pids(a.pid)) = 0
    AND EXISTS (SELECT 1 FROM pg_stat_activity b
                WHERE a.pid = ANY (pg_blocking_pids(b.pid)))
  UNION ALL
  SELECT b.pid, t.root, t.depth + 1, t.path || b.pid
  FROM tree t
  JOIN pg_stat_activity b ON t.pid = ANY (pg_blocking_pids(b.pid))
  WHERE b.pid <> ALL (t.path)
)
SELECT repeat('  ', depth) || pid AS blocking_tree,
       a.state, now() - a.xact_start AS xact_age, left(a.query, 40) AS query
FROM tree JOIN pg_stat_activity a USING (pid)
ORDER BY root, path;

-- Then, if appropriate:
SELECT pg_cancel_backend(70101);     -- cancel its current query
SELECT pg_terminate_backend(70101);  -- or end the whole session`,
          out: ` blocking_tree |        state        |    xact_age     |                  query
---------------+---------------------+-----------------+------------------------------------------
 70101         | idle in transaction | 00:02:31.11204  | SELECT * FROM orders LIMIT 1;
   70102       | active              | 00:02:14.21771  | ALTER TABLE orders ADD COLUMN note text;
     70103     | active              | 00:01:58.90876  | SELECT * FROM orders WHERE id = 1;
(3 rows)`,
          tip: 'An <b>idle in transaction</b> session at the root can’t be fixed by <code>pg_cancel_backend</code> (there is no running query). Use <code>pg_terminate_backend</code>, and set <code>idle_in_transaction_session_timeout</code> so it doesn’t happen again.',
        },
        {
          h: 'Row-level locks: FOR UPDATE and friends',
          p: '<p>Row locks protect individual rows. UPDATE and DELETE take them automatically; you can take them explicitly in a SELECT. Four strengths:</p><ul><li><code>FOR UPDATE</code> — exclusive. Taken by <code>DELETE</code> and by <code>UPDATE</code> that changes a unique/primary key column. Blocks all other row locks.</li><li><code>FOR NO KEY UPDATE</code> — taken by ordinary <code>UPDATE</code>s that don’t change key columns. Does <b>not</b> block FOR KEY SHARE.</li><li><code>FOR SHARE</code> — shared; blocks updates and deletes but not other sharers.</li><li><code>FOR KEY SHARE</code> — weakest; taken by <b>foreign key checks</b> on the referenced parent row. Only blocks deletes and key changes.</li></ul><p>The NO KEY / KEY SHARE split exists so that inserting child rows (which key-share-lock the parent) doesn’t block normal updates of the parent.</p><p>Row locks are stored <b>in the row itself</b> (its <code>xmax</code>), not in shared memory, so you can lock millions of rows. In <code>pg_locks</code> you only see a <i>waiter</i>, as a wait on the holder’s <code>transactionid</code>.</p>',
          code: `BEGIN;
SELECT * FROM accounts WHERE id = 1 FOR UPDATE;          -- wait if someone holds it
-- A second session trying the same row with NOWAIT errors immediately instead of waiting:
SELECT * FROM accounts WHERE id = 1 FOR UPDATE NOWAIT;
SELECT * FROM jobs WHERE status = 'queued'
ORDER BY id LIMIT 10
FOR UPDATE SKIP LOCKED;                                   -- skip rows others locked (job queues)
COMMIT;`,
          out: `ERROR:  could not obtain lock on row in relation "accounts"`,
          tip: '<code>SKIP LOCKED</code> is what makes Postgres a solid job queue: many workers can each grab different jobs without waiting for each other.',
        },
        {
          h: 'Deadlocks',
          p: '<p>A <b>deadlock</b> is a cycle: A waits for B while B waits for A. Neither can proceed. After <code>deadlock_timeout</code> (1 s) of waiting, Postgres checks for cycles and aborts one transaction with SQLSTATE <code>40P01</code>; the other continues.</p><p>Prevention: lock rows in a <b>consistent order</b> (e.g. always lowest id first), keep transactions short, and retry on 40P01.</p>',
          code: `-- A                                   -- B
BEGIN;                                  BEGIN;
UPDATE accounts SET balance = balance - 10 WHERE id = 1;
                                        UPDATE accounts SET balance = balance - 10 WHERE id = 2;
UPDATE accounts SET balance = balance + 10 WHERE id = 2;   -- waits for B
                                        UPDATE accounts SET balance = balance + 10 WHERE id = 1;   -- cycle!`,
          out: `ERROR:  deadlock detected
DETAIL:  Process 70102 waits for ShareLock on transaction 5012; blocked by process 70101.
Process 70101 waits for ShareLock on transaction 5013; blocked by process 70102.
HINT:  See server log for query details.
CONTEXT:  while updating tuple (0,1) in relation "accounts"`,
          tip: 'Turn on <code>log_lock_waits</code>: any wait longer than <code>deadlock_timeout</code> is logged with who was blocking — invaluable for diagnosing lock problems after the fact.',
        },
        {
          h: 'Advisory locks: locks on ideas, not rows',
          p: '<p><b>Advisory locks</b> lock an arbitrary number that means something to <i>your application</i> — “only one instance of the nightly billing job may run”, “only one worker processes tenant 42”. Postgres enforces mutual exclusion but attaches no meaning.</p><ul><li><code>pg_advisory_lock(key)</code> / <code>pg_advisory_unlock(key)</code> — session-level: held until you unlock or disconnect.</li><li><code>pg_advisory_xact_lock(key)</code> — released automatically at transaction end (safer).</li><li><code>pg_try_advisory_lock(key)</code> — returns true/false instead of waiting.</li><li><code>..._shared</code> variants allow many shared holders.</li></ul>',
          code: `-- Only one billing run at a time, across all app servers
SELECT pg_try_advisory_lock(hashtext('nightly-billing')) AS got_it;

-- ... do the work if got_it ...
SELECT pg_advisory_unlock(hashtext('nightly-billing'));

-- Transaction-scoped: no unlock needed
BEGIN;
SELECT pg_advisory_xact_lock(42);   -- e.g. tenant id
-- ...
COMMIT;

SELECT locktype, objid, mode, granted, pid FROM pg_locks WHERE locktype = 'advisory';`,
          out: ` got_it
--------
 t
(1 row)`,
          tip: 'Session-level advisory locks don’t mix with PgBouncer in <b>transaction</b> mode: your next transaction may run on a different server connection, so you can never unlock. Use the <code>_xact_</code> variants there.',
        },
      ],
      widget: 'locks',
      gotchas: [
        'Running DDL without <code>lock_timeout</code> on a busy table can freeze every query on that table while it waits in the lock queue.',
        'Locks are held until COMMIT/ROLLBACK. A transaction that does a quick UPDATE and then calls a slow external API keeps the row locked the whole time.',
        'Foreign keys without an index on the referencing column make <code>DELETE</code> on the parent scan the child table — slow, and it holds locks longer.',
        '<code>pg_cancel_backend</code> does nothing to an idle-in-transaction session holding locks; use <code>pg_terminate_backend</code>.',
        'Lock rows in a consistent order across your code paths, or deadlocks will appear under load.',
      ],
      tryit: [
        {
          task: 'Reproduce the lock queue: session A runs <code>BEGIN; SELECT * FROM accounts;</code> (no commit). Session B runs <code>ALTER TABLE accounts ADD COLUMN note text;</code>. Session C runs <code>SELECT * FROM accounts;</code>. In a fourth session, find the root blocker.',
          sol: `SELECT pid, pg_blocking_pids(pid) AS blocked_by, state, left(query, 50)
FROM pg_stat_activity
WHERE cardinality(pg_blocking_pids(pid)) > 0;
-- C is blocked by B, B is blocked by A. Fix: COMMIT in A, or terminate A.`,
        },
        {
          task: 'Repeat the previous exercise, but in session B first run <code>SET lock_timeout = \'2s\';</code>. What happens to B and to C?',
          sol: `SET lock_timeout = '2s';
ALTER TABLE accounts ADD COLUMN note text;
-- ERROR:  canceling statement due to lock timeout
-- C proceeds immediately once B gives up.`,
        },
        {
          task: 'Build a mini job queue: create a <code>jobs</code> table with 10 queued jobs, then in two sessions grab 3 jobs each with <code>FOR UPDATE SKIP LOCKED</code> and confirm they get different jobs.',
          sol: `CREATE TABLE jobs (id serial PRIMARY KEY, status text DEFAULT 'queued');
INSERT INTO jobs (status) SELECT 'queued' FROM generate_series(1, 10);

-- Session A and B:
BEGIN;
SELECT id FROM jobs WHERE status = 'queued' ORDER BY id LIMIT 3 FOR UPDATE SKIP LOCKED;
-- A gets 1,2,3; B gets 4,5,6
COMMIT;`,
        },
        {
          task: 'Create a deadlock on purpose with two sessions updating rows 1 and 2 in opposite order, read the error, then fix it by updating in id order.',
          sol: `-- Fixed version: both sessions lock the rows in the same order (id 1, then id 2)
BEGIN;
SELECT * FROM accounts WHERE id IN (1, 2) ORDER BY id FOR UPDATE;
UPDATE accounts SET balance = balance - 10 WHERE id = 1;
UPDATE accounts SET balance = balance + 10 WHERE id = 2;
COMMIT;`,
        },
      ],
      quiz: [
        {
          q: 'Which lock does a plain SELECT take, and what does it conflict with?',
          opts: ['ROW SHARE; conflicts with UPDATE', 'ACCESS SHARE; conflicts only with ACCESS EXCLUSIVE', 'SHARE; conflicts with INSERT', 'No lock at all'],
          a: 1,
          why: 'SELECT takes ACCESS SHARE, which only conflicts with ACCESS EXCLUSIVE (DROP, TRUNCATE, most ALTER TABLE, VACUUM FULL…).',
        },
        {
          q: 'An ALTER TABLE is waiting for a lock behind a long-running SELECT. What happens to new SELECTs on that table?',
          opts: ['They run normally', 'They queue behind the ALTER TABLE', 'They cancel the ALTER TABLE', 'They get a deadlock error'],
          a: 1,
          why: 'The lock queue is FIFO; new ACCESS SHARE requests conflict with the queued ACCESS EXCLUSIVE request and wait behind it.',
        },
        {
          q: 'Which row lock does a foreign key check take on the parent row?',
          opts: ['FOR UPDATE', 'FOR NO KEY UPDATE', 'FOR SHARE', 'FOR KEY SHARE'],
          a: 3,
          why: 'FK checks take FOR KEY SHARE, the weakest mode, so normal (non-key) updates of the parent are not blocked.',
        },
        {
          q: 'What does pg_blocking_pids(pid) return?',
          opts: ['All PIDs in the same database', 'PIDs of sessions blocking the given process, including those ahead of it in the lock queue', 'PIDs the given process is blocking', 'Only PIDs involved in deadlocks'],
          a: 1,
          why: 'It returns blockers — both holders of conflicting locks (hard blocks) and conflicting waiters ahead in the queue (soft blocks).',
        },
        {
          q: 'Why are session-level advisory locks risky behind PgBouncer in transaction mode?',
          opts: ['PgBouncer doesn’t support SELECT', 'The unlock may run on a different server connection than the lock', 'Advisory locks are disabled in poolers', 'They become table locks'],
          a: 1,
          why: 'In transaction pooling, consecutive transactions of one client can use different server connections, so session state like advisory locks leaks.',
        },
      ],
      keywords: ['ACCESS EXCLUSIVE', 'pg_locks', 'pg_blocking_pids', 'FOR UPDATE', 'SKIP LOCKED', 'NOWAIT', 'deadlock', 'lock_timeout', 'advisory lock', 'lock queue'],
      docs: [
        ['Explicit Locking', 'https://www.postgresql.org/docs/current/explicit-locking.html'],
        ['pg_locks', 'https://www.postgresql.org/docs/current/view-pg-locks.html'],
        ['Advisory Lock Functions', 'https://www.postgresql.org/docs/current/functions-admin.html#FUNCTIONS-ADVISORY-LOCKS'],
      ],
      related: ['transactions-isolation', 'migrations', 'queue-skip-locked', 'monitoring'],
    },

    {
      id: 'memory',
      stage: 'internals',
      level: 2,
      e: '🧠',
      title: 'Memory — shared_buffers, work_mem and friends',
      one: 'Postgres uses one shared page cache (shared_buffers) plus per-operation working memory (work_mem, maintenance_work_mem) in each backend, and relies on the operating system’s file cache for everything else.',
      why: 'Memory settings decide whether sorts and hashes run in RAM or spill to disk, whether your working set stays cached, and whether the server gets killed by the out-of-memory killer. A few numbers, set sensibly, often give the biggest performance win for the least effort.',
      analogy: { e: '🗃️', t: 'shared_buffers is the team’s shared desk, the OS page cache is the filing cabinet right behind it, and work_mem is each person’s personal scratch pad — handed out per task, so many tasks at once can need many pads.' },
      sections: [
        {
          h: 'shared_buffers and double buffering',
          p: '<p><code>shared_buffers</code> is Postgres’s own cache of 8 KB pages, shared by all backends. Every read and write of table and index data goes through it. The default is a tiny <b>128 MB</b>.</p><p>Postgres reads files through the operating system, so data is often cached <b>twice</b>: once in shared_buffers and once in the OS <b>page cache</b> (“double buffering”). That is why shared_buffers is not set to most of RAM. The common starting point is <b>about 25% of RAM</b> on a dedicated server, leaving the rest to the OS cache and to per-backend memory.</p><p>Changing shared_buffers requires a <b>restart</b>. On large servers, use <b>huge pages</b> on Linux (<code>huge_pages = try</code> is the default; configure <code>vm.nr_hugepages</code>; <code>SHOW shared_memory_size_in_huge_pages</code> tells you how many, PG 15+).</p>',
          code: `SHOW shared_buffers;

-- Cache hit ratio for this database (shared_buffers only)
SELECT datname,
       round(100.0 * blks_hit / nullif(blks_hit + blks_read, 0), 2) AS cache_hit_pct
FROM pg_stat_database
WHERE datname = current_database();`,
          out: ` shared_buffers
----------------
 128MB
(1 row)

 datname | cache_hit_pct
---------+---------------
 shop    |         99.31
(1 row)`,
          tip: '“blks_read” means “not in shared_buffers” — many of those reads were actually served from the OS page cache, not disk. A ratio around 99% is typical for OLTP; a sudden drop is what matters.',
        },
        {
          h: 'What is in the cache? pg_buffercache',
          p: '<p>The <code>pg_buffercache</code> extension shows which relations occupy shared_buffers right now. PG 16 added a cheap <code>pg_buffercache_summary()</code>.</p>',
          code: `CREATE EXTENSION IF NOT EXISTS pg_buffercache;

SELECT * FROM pg_buffercache_summary();          -- PG 16+

SELECT c.relname,
       count(*)                          AS buffers,
       pg_size_pretty(count(*) * 8192)   AS cached
FROM pg_buffercache b
JOIN pg_class c ON b.relfilenode = pg_relation_filenode(c.oid)
WHERE b.reldatabase = (SELECT oid FROM pg_database WHERE datname = current_database())
GROUP BY c.relname
ORDER BY buffers DESC
LIMIT 5;`,
          out: ` buffers_used | buffers_unused | buffers_dirty | buffers_pinned | usagecount_avg
--------------+----------------+---------------+----------------+----------------
        16384 |              0 |           412 |              3 |           2.71
(1 row)

      relname      | buffers | cached
-------------------+---------+--------
 orders            |    7102 | 55 MB
 orders_pkey       |    2745 | 21 MB
 order_items       |    2510 | 20 MB
 users             |    1290 | 10 MB
 users_email_key   |     611 | 4888 kB
(5 rows)`,
          tip: '<code>pg_prewarm</code> can load a table into cache after a restart (<code>SELECT pg_prewarm(\'orders\');</code>), and its <code>autoprewarm</code> worker reloads the previous cache contents automatically.',
        },
        {
          h: 'work_mem: per operation, not per connection',
          p: '<p><code>work_mem</code> (default <b>4 MB</b>) is the memory a single <b>sort</b> or <b>hash</b> operation may use before spilling to temporary files on disk. Hash operations may use <code>work_mem × hash_mem_multiplier</code> (default 2.0).</p><p>The trap: it is per <i>operation</i>. One complex query can have five sorts and hashes, each allowed <code>work_mem</code>; parallel workers each get their own; and you have many connections. Worst case ≈ <code>work_mem × operations × connections</code>. So keep the global value moderate and raise it <b>per session or per role</b> for heavy reports.</p><p>You can see spills in EXPLAIN ANALYZE: “external merge Disk:” for sorts, “Batches: 8” (more than 1) for hashes.</p>',
          code: `CREATE TABLE sales AS
SELECT g AS id, (random() * 1000)::numeric(10,2) AS amount, md5(g::text) AS note
FROM generate_series(1, 1000000) g;

SET work_mem = '4MB';
EXPLAIN (ANALYZE, COSTS OFF) SELECT * FROM sales ORDER BY amount;

SET work_mem = '256MB';
EXPLAIN (ANALYZE, COSTS OFF) SELECT * FROM sales ORDER BY amount;`,
          out: `                              QUERY PLAN
----------------------------------------------------------------------
 Sort (actual time=612.401..781.155 rows=1000000 loops=1)
   Sort Key: amount
   Sort Method: external merge  Disk: 54840kB
   ->  Seq Scan on sales (actual time=0.012..61.330 rows=1000000 loops=1)
 Planning Time: 0.061 ms
 Execution Time: 812.774 ms

                              QUERY PLAN
----------------------------------------------------------------------
 Sort (actual time=301.920..368.004 rows=1000000 loops=1)
   Sort Key: amount
   Sort Method: quicksort  Memory: 118214kB
   ->  Seq Scan on sales (actual time=0.010..58.902 rows=1000000 loops=1)
 Planning Time: 0.055 ms
 Execution Time: 396.517 ms`,
        },
        {
          h: 'Temp files: catching spills in production',
          p: '<p>Spilled sorts and hashes write <b>temporary files</b>. Track them so you know whether work_mem is too small for real queries:</p>',
          code: `-- Totals per database since stats reset
SELECT datname, temp_files, pg_size_pretty(temp_bytes) AS temp_size
FROM pg_stat_database
WHERE datname = current_database();

-- Log every temp file over 10 MB with the query that made it
ALTER SYSTEM SET log_temp_files = '10MB';
SELECT pg_reload_conf();

-- Give one heavy role more memory
ALTER ROLE reporting SET work_mem = '256MB';`,
          out: ` datname | temp_files | temp_size
---------+------------+-----------
 shop    |      18233 | 412 GB
(1 row)`,
        },
        {
          h: 'maintenance_work_mem, effective_cache_size and the rest',
          p: '<ul><li><code>maintenance_work_mem</code> (64 MB) — for <code>CREATE INDEX</code>, <code>VACUUM</code>, <code>ALTER TABLE ADD FOREIGN KEY</code>. Few run at once, so 1–2 GB is common on big servers. Autovacuum uses <code>autovacuum_work_mem</code> if set (default -1 = use maintenance_work_mem) <i>per worker</i>.</li><li><code>effective_cache_size</code> (4 GB) — <b>allocates nothing</b>. It tells the planner how much data is likely cached (shared_buffers + OS cache). Higher values make index scans look cheaper. Set to ~50–75% of RAM.</li><li><code>temp_buffers</code> (8 MB) — per-session cache for temporary tables.</li><li><code>wal_buffers</code> (-1 = 1/32 of shared_buffers, max 16 MB by default) — rarely needs changing.</li></ul><p>A backend’s private memory is organized in <b>memory contexts</b>. Since PG 14 you can inspect your own with <code>pg_backend_memory_contexts</code>, or ask another backend to dump its contexts to the log with <code>pg_log_backend_memory_contexts(pid)</code>.</p>',
          code: `SELECT name, pg_size_pretty(total_bytes) AS total
FROM pg_backend_memory_contexts
ORDER BY total_bytes DESC
LIMIT 3;`,
          out: `          name           | total
-------------------------+--------
 CacheMemoryContext      | 1024 kB
 TopMemoryContext        | 161 kB
 MessageContext          | 64 kB
(3 rows)`,
        },
        {
          h: 'I/O statistics with pg_stat_io (PG 16+)',
          p: '<p><code>pg_stat_io</code> breaks down reads, writes, extends, cache hits and evictions by <b>backend type</b>, <b>object</b> (relation / temp relation / WAL in PG 18) and <b>context</b> (normal, vacuum, bulkread, bulkwrite). It answers questions like “are client backends writing dirty pages themselves because the background writer can’t keep up?” PG 18 adds byte counters (<code>read_bytes</code>, <code>write_bytes</code>) and WAL I/O rows.</p>',
          code: `SELECT backend_type, object, context, reads, writes, hits, evictions
FROM pg_stat_io
WHERE reads > 0 OR writes > 0
ORDER BY reads DESC NULLS LAST
LIMIT 5;`,
          out: `   backend_type    |  object  | context  |  reads  | writes  |   hits    | evictions
-------------------+----------+----------+---------+---------+-----------+-----------
 client backend    | relation | normal   | 8123301 |   41022 | 912033120 |   7920113
 autovacuum worker | relation | vacuum   | 1203321 |       0 |  20391022 |         0
 client backend    | relation | bulkread |  611202 |       0 |    120339 |         0
 checkpointer      | relation | normal   |         | 9182331 |           |
 background writer | relation | normal   |         |  120331 |           |
(5 rows)`,
          tip: 'If <code>client backend</code> writes in context <code>normal</code> are large compared to checkpointer and background writer writes, backends are doing their own evictions — consider a larger shared_buffers or a more aggressive background writer.',
        },
      ],
      gotchas: [
        'Setting <code>work_mem = 1GB</code> globally “to make sorts fast” can make the server run out of memory under concurrency. Raise it per role or per session instead.',
        '<code>effective_cache_size</code> reserves no memory — it only nudges the planner. Setting it doesn’t fix cache misses.',
        'Giving shared_buffers 75% of RAM usually hurts: the OS cache, work_mem and connection overhead get squeezed, and double buffering wastes the rest.',
        'On Linux, the OOM killer may kill a backend; the postmaster then restarts all connections. Use <code>vm.overcommit_memory = 2</code> on dedicated database hosts.',
      ],
      tryit: [
        {
          task: 'Find the sort spill point: run <code>EXPLAIN (ANALYZE)</code> on a sort of the <code>sales</code> table at <code>work_mem</code> 4MB, 32MB and 256MB and note the Sort Method each time.',
          sol: `SET work_mem = '4MB';   EXPLAIN (ANALYZE) SELECT * FROM sales ORDER BY amount;
SET work_mem = '32MB';  EXPLAIN (ANALYZE) SELECT * FROM sales ORDER BY amount;
SET work_mem = '256MB'; EXPLAIN (ANALYZE) SELECT * FROM sales ORDER BY amount;
RESET work_mem;`,
        },
        {
          task: 'List the five relations that take the most space in shared_buffers and what percentage of the cache each uses.',
          sol: `SELECT c.relname, count(*) AS buffers,
       round(100.0 * count(*) / (SELECT count(*) FROM pg_buffercache), 1) AS pct_of_cache
FROM pg_buffercache b
JOIN pg_class c ON b.relfilenode = pg_relation_filenode(c.oid)
GROUP BY c.relname
ORDER BY buffers DESC
LIMIT 5;`,
        },
        {
          task: 'Check how many temp files your database has created and turn on logging of temp files larger than 1 MB.',
          sol: `SELECT temp_files, pg_size_pretty(temp_bytes) FROM pg_stat_database WHERE datname = current_database();
ALTER SYSTEM SET log_temp_files = '1MB';
SELECT pg_reload_conf();`,
        },
      ],
      quiz: [
        {
          q: 'What is a common starting value for shared_buffers on a dedicated database server?',
          opts: ['128 MB regardless of RAM', 'About 25% of RAM', 'About 90% of RAM', 'Equal to the disk size'],
          a: 1,
          why: 'Around 25% of RAM, leaving room for the OS page cache (which Postgres relies on) and per-backend memory.',
        },
        {
          q: 'work_mem = 64MB. A query has three sort/hash nodes and runs on 20 connections at once. What is the rough worst-case memory?',
          opts: ['64 MB', '192 MB', 'About 3.8 GB or more', 'work_mem is shared, so 64 MB total'],
          a: 2,
          why: '64 MB × 3 operations × 20 connections ≈ 3.8 GB, more with hash_mem_multiplier and parallel workers.',
        },
        {
          q: 'What does effective_cache_size do?',
          opts: ['Allocates an extra cache', 'Tells the planner how much data is probably cached, influencing index vs. sequential scan choices', 'Limits the OS page cache', 'Sets the size of the WAL cache'],
          a: 1,
          why: 'It is a planner hint only; no memory is allocated.',
        },
        {
          q: 'In EXPLAIN ANALYZE you see “Sort Method: external merge  Disk: 54840kB”. What does it mean?',
          opts: ['The sort used an index', 'The sort did not fit in work_mem and spilled to temporary files', 'The table is TOASTed', 'The query used parallel workers'],
          a: 1,
          why: 'External merge means the sort spilled to disk. Raising work_mem (for that session) can make it an in-memory quicksort.',
        },
      ],
      keywords: ['shared_buffers', 'work_mem', 'maintenance_work_mem', 'effective_cache_size', 'hash_mem_multiplier', 'temp files', 'pg_buffercache', 'pg_stat_io', 'huge pages'],
      docs: [
        ['Resource Consumption', 'https://www.postgresql.org/docs/current/runtime-config-resource.html'],
        ['pg_buffercache', 'https://www.postgresql.org/docs/current/pgbuffercache.html'],
        ['pg_stat_io', 'https://www.postgresql.org/docs/current/monitoring-stats.html#MONITORING-PG-STAT-IO-VIEW'],
      ],
      related: ['config-tuning', 'architecture', 'explain', 'monitoring'],
    },

    // ───────────────────────────── perf ─────────────────────────────

    {
      id: 'indexes-btree',
      stage: 'perf',
      level: 2,
      e: '🌳',
      title: 'B-tree indexes — how they work and what they can do',
      one: 'A B-tree index is a sorted, balanced tree of column values pointing to rows, letting Postgres find a value or a range in a handful of page reads instead of scanning the whole table.',
      why: 'B-tree is the default index type and handles the vast majority of real queries. Knowing exactly which operators and sort orders it supports — and what each index costs on writes — is the core skill of performance work.',
      analogy: { e: '📖', t: 'A phone book’s thumb tabs: jump to “M”, then to “Ma”, then the page. Three hops, even for a book with millions of names — and once you’re there, the following names are already in order.' },
      sections: [
        {
          h: 'The structure',
          p: '<p>A B-tree index is a tree of 8 KB pages:</p><ul><li><b>Leaf pages</b> at the bottom hold entries <code>(key value → ctid)</code>, sorted by key. Leaf pages are linked left-and-right, so a range scan just walks sideways.</li><li><b>Internal pages</b> above hold separator keys and pointers to child pages.</li><li>One <b>root page</b> at the top, plus a <b>metapage</b> (block 0) that says where the root is.</li></ul><p>It is <b>balanced</b>: every leaf is at the same depth. Each page holds hundreds of entries, so the tree is very shallow: 3 levels reach tens of millions of rows, 4 levels billions. Finding one row costs ~3–4 index page reads plus one heap page read — and the upper levels are almost always cached.</p>',
          code: `CREATE TABLE orders (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id bigint NOT NULL,
  status      text   NOT NULL,
  total       numeric(10,2) NOT NULL,
  created_at  timestamptz NOT NULL
);
INSERT INTO orders (customer_id, status, total, created_at)
SELECT (random() * 50000)::int,
       (ARRAY['new','paid','shipped','delivered','cancelled'])[1 + (random() * 4)::int],
       (random() * 500)::numeric(10,2),
       now() - random() * interval '730 days'
FROM generate_series(1, 1000000);
ANALYZE orders;

CREATE EXTENSION IF NOT EXISTS pageinspect;
SELECT root, level FROM bt_metap('orders_pkey');
SELECT type, live_items, avg_item_size, free_size FROM bt_page_stats('orders_pkey', 1);`,
          out: ` root | level
------+-------
  412 |     2
(1 row)

 type | live_items | avg_item_size | free_size
------+------------+---------------+-----------
 l    |        367 |            16 |       808
(1 row)`,
          tip: '<code>level = 2</code> means root → internal → leaf: three hops for any of the 1 million ids. Leaf pages built by CREATE INDEX are filled to the index fillfactor (90%), leaving room for future inserts.',
        },
        {
          h: 'What a B-tree can do',
          p: '<p>A B-tree supports the operators <code>&lt;  &lt;=  =  &gt;=  &gt;</code> and everything built on them:</p><ul><li>Equality and ranges: <code>=</code>, <code>BETWEEN</code>, <code>IN (...)</code> / <code>= ANY(array)</code>, <code>&gt;</code>, <code>&lt;</code>.</li><li><code>IS NULL</code> / <code>IS NOT NULL</code> (NULLs are indexed).</li><li><b>Sorting</b>: <code>ORDER BY</code> in index order (or exactly reversed, via a backward scan) needs no Sort step — great with <code>LIMIT</code>.</li><li><code>min()</code> / <code>max()</code> in one probe.</li><li><b>Prefix</b> <code>LIKE \'abc%\'</code> — only if the column uses the <code>C</code> collation or the index uses <code>text_pattern_ops</code>.</li></ul><p>It <b>cannot</b> help with <code>LIKE \'%abc\'</code>, functions applied to the column (unless you build an expression index), or <code>&lt;&gt;</code> on most rows.</p>',
          code: `CREATE INDEX orders_created_at_idx ON orders (created_at);

EXPLAIN SELECT * FROM orders
WHERE created_at >= now() - interval '1 day'
ORDER BY created_at DESC
LIMIT 20;`,
          out: `                                              QUERY PLAN
-------------------------------------------------------------------------------------------------------
 Limit  (cost=0.43..2.31 rows=20 width=40)
   ->  Index Scan Backward using orders_created_at_idx on orders  (cost=0.43..129.64 rows=1370 width=40)
         Index Cond: (created_at >= (now() - '1 day'::interval))
(3 rows)`,
        },
        {
          h: 'Index scan, bitmap scan, or sequential scan?',
          p: '<p>The planner picks how to use (or ignore) an index based on how many rows match:</p><ul><li><b>Index Scan</b> — walk the index and fetch each matching heap row in index order. Best for a few rows, or when order matters.</li><li><b>Bitmap Index Scan + Bitmap Heap Scan</b> — collect all matching ctids into a bitmap first, then read heap pages in physical order. Best for “medium” selectivity (thousands of rows spread around), and can combine several indexes with BitmapAnd/BitmapOr.</li><li><b>Seq Scan</b> — read the whole table. Best when a large fraction of rows match; random index lookups would cost more than reading everything sequentially.</li></ul><p>So “Postgres isn’t using my index” is often the right decision. Check row estimates before forcing anything.</p>',
          code: `CREATE INDEX orders_customer_id_idx ON orders (customer_id);

EXPLAIN SELECT * FROM orders WHERE customer_id = 42;           -- ~20 rows
EXPLAIN SELECT * FROM orders WHERE customer_id < 2000;         -- ~40,000 rows
EXPLAIN SELECT * FROM orders WHERE customer_id > 1000;         -- almost all rows`,
          out: ` Bitmap Heap Scan on orders  (cost=4.59..80.15 rows=20 width=40)
   Recheck Cond: (customer_id = 42)
   ->  Bitmap Index Scan on orders_customer_id_idx  (cost=0.00..4.58 rows=20 width=0)
         Index Cond: (customer_id = 42)

 Bitmap Heap Scan on orders  (cost=446.98..9901.43 rows=39811 width=40)
   Recheck Cond: (customer_id < 2000)
   ->  Bitmap Index Scan on orders_customer_id_idx  (cost=0.00..437.03 rows=39811 width=0)
         Index Cond: (customer_id < 2000)

 Seq Scan on orders  (cost=0.00..20834.00 rows=980120 width=40)
   Filter: (customer_id > 1000)`,
        },
        {
          h: 'Index-only scans and the visibility map',
          p: '<p>If every column a query needs is <b>in the index</b>, Postgres can answer from the index alone — an <b>Index Only Scan</b>. There is a catch: the index has no visibility information (no xmin/xmax). Postgres checks the <b>visibility map</b>: if the heap page is marked all-visible, it trusts the index entry; otherwise it must visit the heap (“Heap Fetches”).</p><p>So index-only scans are only fast on tables that are <b>well vacuumed</b>. After a big batch of updates, “Heap Fetches” climbs until VACUUM runs.</p>',
          code: `VACUUM orders;
EXPLAIN (ANALYZE, BUFFERS)
SELECT customer_id FROM orders WHERE customer_id BETWEEN 100 AND 200;`,
          out: `                                         QUERY PLAN
----------------------------------------------------------------------------------------------
 Index Only Scan using orders_customer_id_idx on orders  (cost=0.42..48.66 rows=2001 width=8)
                                    (actual time=0.019..0.311 rows=2034.00 loops=1)
   Index Cond: ((customer_id >= 100) AND (customer_id <= 200))
   Heap Fetches: 0
   Index Searches: 1
   Buffers: shared hit=9
 Planning Time: 0.094 ms
 Execution Time: 0.398 ms
(7 rows)`,
          tip: 'This is PG 18 output: it shows <code>Index Searches</code> (how many times the index was descended) and fractional actual row counts. Earlier versions omit those two details.',
        },
        {
          h: 'What indexes cost',
          p: '<p>Indexes aren’t free:</p><ul><li><b>Writes:</b> every INSERT adds an entry to <i>every</i> index; every non-HOT UPDATE adds entries too; each costs WAL. Five indexes can make writes several times slower than none.</li><li><b>Space and cache:</b> indexes compete with table data for shared_buffers and disk.</li><li><b>HOT:</b> indexing a frequently updated column disables HOT updates for those updates.</li><li><b>Planning:</b> more indexes = more options for the planner to consider.</li></ul><p>Modern B-trees soften this: <b>deduplication</b> (PG 13) stores repeated keys once with a list of ctids, often shrinking indexes on low-cardinality columns 3× or more; <b>bottom-up deletion</b> (PG 14) removes old versions from leaf pages before they split.</p>',
          code: `SELECT indexrelid::regclass AS index_name,
       pg_size_pretty(pg_relation_size(indexrelid)) AS size
FROM pg_index WHERE indrelid = 'orders'::regclass;`,
          out: `       index_name        |  size
-------------------------+-------
 orders_pkey             | 21 MB
 orders_created_at_idx   | 21 MB
 orders_customer_id_idx  | 7056 kB
(3 rows)`,
          tip: '<code>orders_customer_id_idx</code> is a third of the size of the primary key because many orders share a customer — deduplication at work.',
        },
        {
          h: 'Multicolumn B-trees and skip scan (PG 18)',
          p: '<p>A multicolumn index <code>(a, b)</code> is sorted by <code>a</code>, then by <code>b</code> within each <code>a</code> — like a phone book sorted by last name, then first name. It is most efficient when the query constrains the <b>leading</b> column(s).</p><p>Before PG 18, a query with only <code>WHERE b = ...</code> could at best scan the entire index. <b>PG 18 adds skip scan</b>: if the leading column has <b>few distinct values</b>, Postgres internally does one quick search per distinct value of <code>a</code> (“skipping” between them). This can make an existing index useful for more queries — but an index that leads with the filtered column is still faster.</p>',
          code: `DROP INDEX IF EXISTS orders_created_at_idx;   -- so only the multicolumn index can help
CREATE INDEX orders_status_created_idx ON orders (status, created_at);

-- No condition on status, the leading column:
EXPLAIN (ANALYZE, COSTS OFF)
SELECT count(*) FROM orders
WHERE created_at >= now() - interval '1 hour';`,
          out: `                                          QUERY PLAN
------------------------------------------------------------------------------------------------
 Aggregate (actual time=0.081..0.082 rows=1.00 loops=1)
   ->  Index Only Scan using orders_status_created_idx on orders (actual time=0.031..0.074 rows=57.00 loops=1)
         Index Cond: (created_at >= (now() - '01:00:00'::interval))
         Heap Fetches: 0
         Index Searches: 6
 Planning Time: 0.142 ms
 Execution Time: 0.103 ms
(7 rows)`,
          tip: '<code>Index Searches: 6</code> — roughly one descent into the index per distinct status value, instead of reading the whole index. With a leading column of thousands of distinct values, skip scan stops paying off and the planner won’t choose it.',
        },
      ],
      widget: 'btree',
      gotchas: [
        '<code>WHERE lower(email) = ...</code> cannot use an index on <code>email</code>. Create an expression index on <code>lower(email)</code> instead.',
        '<code>LIKE \'abc%\'</code> only uses a normal B-tree with the C collation; with other collations create the index with <code>text_pattern_ops</code>.',
        'Index-only scans silently degrade into regular index scans when the visibility map is stale — watch <code>Heap Fetches</code>.',
        'Adding an index “just in case” slows every write and costs cache. Every index should earn its keep (check <code>idx_scan</code>).',
        'An index on a column where most rows share one value is rarely used for that value — but a partial index on the rare values can be excellent.',
      ],
      tryit: [
        {
          task: 'Using the <code>orders</code> table above, run EXPLAIN for <code>WHERE customer_id = 42</code> before and after creating an index on <code>customer_id</code>. Compare costs.',
          sol: `DROP INDEX IF EXISTS orders_customer_id_idx;
EXPLAIN SELECT * FROM orders WHERE customer_id = 42;
CREATE INDEX orders_customer_id_idx ON orders (customer_id);
EXPLAIN SELECT * FROM orders WHERE customer_id = 42;`,
        },
        {
          task: 'Make prefix search on <code>users.email</code> use an index regardless of collation, and verify with EXPLAIN.',
          hint: 'Use the <code>text_pattern_ops</code> operator class.',
          sol: `CREATE INDEX users_email_pattern_idx ON users (email text_pattern_ops);
EXPLAIN SELECT * FROM users WHERE email LIKE 'ada%';
-- Index Cond: ((email ~>=~ 'ada'::text) AND (email ~<~ 'adb'::text))`,
        },
        {
          task: 'Show an index-only scan degrade: update 30% of <code>orders</code>, run an index-only query with EXPLAIN (ANALYZE) and look at Heap Fetches; then VACUUM and run it again.',
          sol: `UPDATE orders SET total = total + 1 WHERE id % 3 = 0;
EXPLAIN (ANALYZE) SELECT customer_id FROM orders WHERE customer_id BETWEEN 100 AND 200;
VACUUM orders;
EXPLAIN (ANALYZE) SELECT customer_id FROM orders WHERE customer_id BETWEEN 100 AND 200;`,
        },
      ],
      quiz: [
        {
          q: 'Which query can a plain B-tree index on created_at help with?',
          opts: ['WHERE created_at::date = \'2026-01-01\'', 'WHERE created_at BETWEEN \'2026-01-01\' AND \'2026-02-01\' ORDER BY created_at', 'WHERE extract(dow FROM created_at) = 1', 'None — B-trees only do equality'],
          a: 1,
          why: 'Ranges and ORDER BY on the bare column are exactly what B-trees do. Casting or applying functions to the column prevents use of a plain index.',
        },
        {
          q: 'Why can an Index Only Scan still read the table (Heap Fetches > 0)?',
          opts: ['The index is corrupt', 'Some heap pages aren’t marked all-visible in the visibility map, so visibility must be checked in the heap', 'Index-only scans always read the heap', 'The query used SELECT *'],
          a: 1,
          why: 'Indexes have no visibility info; Postgres relies on the visibility map, which VACUUM maintains.',
        },
        {
          q: 'What does B-tree skip scan in PostgreSQL 18 allow?',
          opts: ['Using an index on (a, b) for WHERE b = ? when a has few distinct values', 'Skipping VACUUM on indexed tables', 'Scanning indexes in parallel', 'Indexing only every other row'],
          a: 0,
          why: 'Skip scan repeatedly searches the index once per distinct leading value, making a missing condition on the leading column cheap when it has low cardinality.',
        },
        {
          q: 'A query matches 90% of a large table. Why might Postgres choose a sequential scan despite an index?',
          opts: ['The index is invalid', 'Reading the whole table sequentially is cheaper than hundreds of thousands of random index lookups', 'Indexes are disabled for large tables', 'Statistics are always wrong'],
          a: 1,
          why: 'For low selectivity, a sequential scan is the cheapest plan. That is correct behaviour.',
        },
      ],
      keywords: ['B-tree', 'leaf page', 'Index Scan', 'Bitmap Heap Scan', 'Index Only Scan', 'Heap Fetches', 'deduplication', 'skip scan', 'text_pattern_ops'],
      docs: [
        ['B-Tree Indexes', 'https://www.postgresql.org/docs/current/btree.html'],
        ['Index Types', 'https://www.postgresql.org/docs/current/indexes-types.html'],
        ['Index-Only Scans and Covering Indexes', 'https://www.postgresql.org/docs/current/indexes-index-only-scans.html'],
      ],
      related: ['index-types', 'index-tricks', 'explain', 'storage'],
    },

    {
      id: 'index-types',
      stage: 'perf',
      level: 2,
      e: '🗂️',
      title: 'Index types — Hash, GIN, GiST, SP-GiST, BRIN and bloom',
      one: 'Besides B-tree, Postgres ships index types built for other shapes of data: GIN for “contains” searches in JSONB, arrays and text, GiST/SP-GiST for geometry, ranges and nearest-neighbour, BRIN for huge naturally ordered tables, and more.',
      why: 'Picking the right index type turns a 30-second JSONB or text search into milliseconds, or replaces a 20 GB B-tree with a 2 MB BRIN. It is one of Postgres’s biggest advantages over simpler databases.',
      analogy: { e: '🧰', t: 'A toolbox: a B-tree is the screwdriver you use daily, GIN is a book’s back-of-the-book index (word → pages), GiST is a map with nested regions, and BRIN is the sticky note on each shelf saying “dates from March to April in here”.' },
      sections: [
        {
          h: 'The menu',
          p: '<p>Every index type is an <b>access method</b>. You choose it with <code>USING</code>:</p><ul><li><b>btree</b> (default) — equality, ranges, sorting. Most columns.</li><li><b>hash</b> — equality only.</li><li><b>gin</b> — “which rows contain this element?” — JSONB, arrays, full-text search, trigram search.</li><li><b>gist</b> — overlapping/containment/nearest-neighbour for geometry, ranges, network addresses; powers exclusion constraints.</li><li><b>spgist</b> — space-partitioned trees (quadtrees, tries) for points, IP addresses, text prefixes.</li><li><b>brin</b> — tiny summaries of block ranges for huge tables whose physical order follows the column (time series).</li><li><b>bloom</b> (contrib extension) — equality on arbitrary combinations of many columns.</li></ul>',
          code: `SELECT amname FROM pg_am WHERE amtype = 'i' ORDER BY amname;`,
          out: ` amname
--------
 brin
 btree
 gin
 gist
 hash
 spgist
(6 rows)`,
        },
        {
          h: 'Hash: equality only',
          p: '<p>A hash index stores a 4-byte hash of each value. It supports <b>only <code>=</code></b>: no ranges, no sorting, no uniqueness, no multicolumn. It has been crash-safe (WAL-logged) since PG 10.</p><p>When it can win: equality lookups on <b>long values</b> (URLs, long tokens), where a hash index is much smaller than a B-tree that stores the whole key. For normal integers and short strings, B-tree is just as fast and more flexible.</p>',
          code: `CREATE TABLE short_links (code text PRIMARY KEY, target_url text NOT NULL);
CREATE INDEX short_links_target_hash ON short_links USING hash (target_url);

EXPLAIN SELECT code FROM short_links WHERE target_url = 'https://example.com/some/very/long/path';`,
        },
        {
          h: 'GIN: the inverted index',
          p: '<p><b>GIN</b> (Generalized Inverted Index) splits each value into <b>elements</b> — array items, JSONB keys and values, words (lexemes), or trigrams — and stores, for each element, the list of rows containing it. That makes “contains” queries fast:</p><ul><li><b>Arrays</b>: <code>@&gt;</code> (contains), <code>&lt;@</code>, <code>&amp;&amp;</code> (overlaps).</li><li><b>JSONB</b>: default <code>jsonb_ops</code> supports <code>@&gt;</code>, <code>?</code>, <code>?|</code>, <code>?&amp;</code>, <code>@?</code>, <code>@@</code>. <code>jsonb_path_ops</code> supports only <code>@&gt;</code>, <code>@?</code>, <code>@@</code> but is smaller and faster.</li><li><b>Full-text</b>: <code>tsvector @@ tsquery</code>.</li><li><b>pg_trgm</b>: <code>LIKE \'%word%\'</code>, <code>ILIKE</code>, regex and similarity search on plain text.</li></ul><p>Trade-off: GIN is slow to update (one row can add dozens of entries). <code>fastupdate</code> (on by default) buffers new entries in a pending list that is merged later, which speeds writes but can make some searches slower until cleanup. PG 18 can build GIN indexes in parallel.</p>',
          code: `CREATE TABLE products (id serial PRIMARY KEY, name text, attrs jsonb, tags text[]);

CREATE INDEX products_attrs_gin ON products USING gin (attrs jsonb_path_ops);
CREATE INDEX products_tags_gin  ON products USING gin (tags);

SELECT id, name FROM products WHERE attrs @> '{"color": "red", "size": "M"}';
SELECT id, name FROM products WHERE tags && ARRAY['sale', 'clearance'];

-- Substring search on any text column
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX products_name_trgm ON products USING gin (name gin_trgm_ops);
SELECT id, name FROM products WHERE name ILIKE '%waterproof%';`,
          tip: '<code>attrs->>\'color\' = \'red\'</code> does <b>not</b> use a GIN index on <code>attrs</code>. Write it as containment (<code>attrs @&gt; \'{"color":"red"}\'</code>) or create a B-tree expression index on <code>(attrs->>\'color\')</code>.',
        },
        {
          h: 'GiST and SP-GiST: shapes, ranges and nearest neighbour',
          p: '<p><b>GiST</b> (Generalized Search Tree) is a balanced tree where each entry describes a region that contains everything below it (think bounding boxes). It answers <b>overlap, containment and distance</b> questions:</p><ul><li>Geometry and geography (PostGIS), <code>point</code>, <code>box</code>, <code>circle</code>.</li><li>Range types: <code>&amp;&amp;</code> overlap, <code>@&gt;</code> contains — and <b>exclusion constraints</b> such as “no two bookings for the same room may overlap”.</li><li><b>K-nearest-neighbour</b>: <code>ORDER BY location &lt;-&gt; point LIMIT 5</code> walks the index in distance order.</li><li>pg_trgm also has a GiST opclass, which supports similarity KNN.</li></ul><p><b>SP-GiST</b> (space-partitioned GiST) builds <i>unbalanced</i> structures — quadtrees, k-d trees, radix tries — that suit data that partitions naturally: points, <code>inet</code>/<code>cidr</code>, and text prefixes (<code>^@</code>, starts-with).</p>',
          code: `-- No double bookings, enforced by the database
CREATE EXTENSION IF NOT EXISTS btree_gist;   -- lets GiST handle plain = on room_id
CREATE TABLE bookings (
  room_id int,
  during  tstzrange,
  EXCLUDE USING gist (room_id WITH =, during WITH &&)
);

-- Five nearest stores
CREATE TABLE stores (id serial PRIMARY KEY, name text, location point);
CREATE INDEX stores_location_gist ON stores USING gist (location);
SELECT name FROM stores ORDER BY location <-> point '(55.27, 25.20)' LIMIT 5;

-- Prefix search with SP-GiST
CREATE TABLE pages (path text);
CREATE INDEX pages_path_spgist ON pages USING spgist (path);
SELECT * FROM pages WHERE path ^@ '/api/v2/';`,
        },
        {
          h: 'BRIN: tiny indexes for huge, ordered tables',
          p: '<p><b>BRIN</b> (Block Range INdex) doesn’t index rows at all. For each range of table pages (default 128 pages = 1 MB) it stores a summary — by default the <b>min and max</b> value. A query for a time window skips every block range whose min/max can’t match, then checks rows in the remaining blocks.</p><p>It works only when the column’s values follow the <b>physical order</b> of the table — typically append-only data like logs, events, metrics where <code>created_at</code> keeps increasing. Check <code>correlation</code> in <code>pg_stats</code>: close to 1 or -1 is good. The payoff is enormous: a BRIN can be thousands of times smaller than a B-tree. PG 14 added <code>minmax_multi</code> (handles a few outliers) and PG 17 builds BRIN in parallel.</p>',
          code: `CREATE TABLE page_views AS
SELECT g AS id, timestamptz '2025-01-01' + g * interval '3 seconds' AS viewed_at, (random() * 1000)::int AS page_id
FROM generate_series(1, 10000000) g;

CREATE INDEX page_views_viewed_btree ON page_views (viewed_at);
CREATE INDEX page_views_viewed_brin  ON page_views USING brin (viewed_at);

SELECT indexrelid::regclass AS index_name, pg_size_pretty(pg_relation_size(indexrelid)) AS size
FROM pg_index WHERE indrelid = 'page_views'::regclass;

SELECT correlation FROM pg_stats WHERE tablename = 'page_views' AND attname = 'viewed_at';`,
          out: `       index_name        |  size
-------------------------+--------
 page_views_viewed_btree | 214 MB
 page_views_viewed_brin  | 24 kB
(2 rows)

 correlation
-------------
           1
(1 row)`,
          tip: 'BRIN plans show as a Bitmap Heap Scan with “Rows Removed by Index Recheck” — expected, since whole 1 MB ranges are read. If you later UPDATE or DELETE heavily and rows get reused out of order, BRIN effectiveness drops.',
        },
        {
          h: 'bloom, and how to choose',
          p: '<p>The <code>bloom</code> contrib extension builds a compact signature per row over many columns and supports <b>equality on any combination</b> of them — useful for wide “filter by any of 10 attributes” tables where you can’t build a B-tree for every combination. It is lossy (rechecks rows) and supports only <code>=</code>.</p><p><b>Quick guide:</b></p><ul><li>Scalars with =, &lt;, &gt;, sorting → <b>B-tree</b>.</li><li>JSONB containment, arrays, full-text, <code>LIKE \'%x%\'</code> → <b>GIN</b>.</li><li>Ranges, overlaps, exclusion constraints, geometry, nearest-neighbour → <b>GiST</b>.</li><li>Points / IPs / prefixes with natural partitioning → <b>SP-GiST</b>.</li><li>Huge append-only table, filter by time → <b>BRIN</b>.</li><li>Equality on long keys only → maybe <b>hash</b>.</li><li>Vectors / embeddings → HNSW or IVFFlat from the <b>pgvector</b> extension.</li></ul>',
          code: `CREATE EXTENSION IF NOT EXISTS bloom;
CREATE TABLE listings (id int, beds int, baths int, city_id int, type_id int, agent_id int);
CREATE INDEX listings_bloom ON listings USING bloom (beds, baths, city_id, type_id, agent_id);
SELECT * FROM listings WHERE baths = 2 AND agent_id = 77;   -- any column combination`,
        },
      ],
      gotchas: [
        'A GIN index on a JSONB column doesn’t help <code>-&gt;&gt;</code> equality filters; use <code>@&gt;</code> or a B-tree expression index.',
        'GIN indexes slow down writes noticeably; on write-heavy tables measure before adding one, and watch the pending list (<code>gin_pending_list_limit</code>).',
        'BRIN on a column that isn’t physically ordered is nearly useless: every range’s min/max covers almost everything.',
        'Hash indexes can’t enforce UNIQUE and can’t serve ORDER BY or ranges — B-tree is usually the better default.',
      ],
      tryit: [
        {
          task: 'Create the <code>page_views</code> table above and compare the plan, buffers and time for a one-hour window using the B-tree and then the BRIN index (drop the B-tree in between).',
          sol: `EXPLAIN (ANALYZE, BUFFERS) SELECT count(*) FROM page_views
WHERE viewed_at BETWEEN '2025-02-01' AND '2025-02-01 01:00';

DROP INDEX page_views_viewed_btree;

EXPLAIN (ANALYZE, BUFFERS) SELECT count(*) FROM page_views
WHERE viewed_at BETWEEN '2025-02-01' AND '2025-02-01 01:00';`,
        },
        {
          task: 'Insert 100,000 products with random tags and make <code>WHERE tags @&gt; ARRAY[\'sale\']</code> use an index.',
          sol: `INSERT INTO products (name, tags)
SELECT 'Product ' || g,
       CASE WHEN g % 10 = 0 THEN ARRAY['sale','new'] ELSE ARRAY['regular'] END
FROM generate_series(1, 100000) g;
ANALYZE products;
EXPLAIN SELECT count(*) FROM products WHERE tags @> ARRAY['sale'];`,
        },
        {
          task: 'Prove the exclusion constraint works: insert two overlapping bookings for room 1 and read the error.',
          sol: `INSERT INTO bookings VALUES (1, '[2026-11-01 10:00, 2026-11-01 12:00)');
INSERT INTO bookings VALUES (1, '[2026-11-01 11:00, 2026-11-01 13:00)');
-- ERROR:  conflicting key value violates exclusion constraint "bookings_room_id_during_excl"`,
        },
      ],
      quiz: [
        {
          q: 'Which index type best supports WHERE attrs @> \'{"color":"red"}\' on a JSONB column?',
          opts: ['B-tree', 'Hash', 'GIN', 'BRIN'],
          a: 2,
          why: 'GIN indexes the keys and values inside each JSONB document and supports containment (@>).',
        },
        {
          q: 'When is a BRIN index a great choice?',
          opts: ['Random UUID primary keys', 'A huge append-only table filtered by a timestamp that increases with insertion order', 'Small lookup tables', 'JSONB documents'],
          a: 1,
          why: 'BRIN stores min/max per block range, so it only prunes well when values correlate with physical order.',
        },
        {
          q: 'Which index type powers EXCLUDE constraints like “no overlapping bookings”?',
          opts: ['GiST', 'Hash', 'BRIN', 'bloom'],
          a: 0,
          why: 'Exclusion constraints need an index that supports the overlap operator (&&) — GiST (with btree_gist for scalar columns).',
        },
        {
          q: 'What can a hash index NOT do?',
          opts: ['Equality lookups', 'Be crash-safe', 'Range queries and ORDER BY', 'Index text columns'],
          a: 2,
          why: 'Hash indexes only support =. They have been WAL-logged and crash-safe since PostgreSQL 10.',
        },
      ],
      keywords: ['GIN', 'GiST', 'SP-GiST', 'BRIN', 'hash index', 'bloom', 'jsonb_path_ops', 'pg_trgm', 'exclusion constraint', 'KNN'],
      docs: [
        ['Index Types', 'https://www.postgresql.org/docs/current/indexes-types.html'],
        ['GIN Indexes', 'https://www.postgresql.org/docs/current/gin.html'],
        ['BRIN Indexes', 'https://www.postgresql.org/docs/current/brin.html'],
      ],
      related: ['indexes-btree', 'jsonb', 'full-text-search', 'ranges'],
    },

    {
      id: 'index-tricks',
      stage: 'perf',
      level: 2,
      e: '🎯',
      title: 'Index tricks — multicolumn, partial, expression, covering, concurrent',
      one: 'The right shape of index — the correct column order, a WHERE clause, an expression, or extra INCLUDE columns — often matters more than the index type, and building it CONCURRENTLY keeps production online.',
      why: 'These techniques give you small, precise indexes that match your real queries. And knowing how to find unused, duplicate and invalid indexes lets you remove dead weight that slows every write.',
      analogy: { e: '✂️', t: 'A tailored suit versus off-the-rack: an index cut exactly to the query’s shape is smaller, faster and cheaper to keep than a generic one.' },
      sections: [
        {
          h: 'Multicolumn indexes: column order matters',
          p: '<p>An index on <code>(customer_id, created_at)</code> is sorted by customer, then by date within each customer. Rules of thumb:</p><ol><li>Put columns tested with <b>equality first</b>, then the one used for a <b>range or ORDER BY</b>.</li><li>The index is most useful when the query constrains a <b>leftmost prefix</b>: <code>(a)</code>, <code>(a, b)</code>, <code>(a, b, c)</code>. A condition on only <code>b</code> can’t use the tree efficiently (PG 18’s skip scan helps when <code>a</code> has few distinct values).</li><li>For mixed sort directions, declare them: <code>ORDER BY a, b DESC</code> needs <code>(a, b DESC)</code>.</li></ol><p>This index serves “latest 10 orders of a customer” with no sort at all:</p>',
          code: `CREATE INDEX orders_customer_created_idx ON orders (customer_id, created_at DESC);

EXPLAIN SELECT * FROM orders
WHERE customer_id = 42
ORDER BY created_at DESC
LIMIT 10;`,
          out: `                                             QUERY PLAN
-----------------------------------------------------------------------------------------------------
 Limit  (cost=0.42..38.52 rows=10 width=40)
   ->  Index Scan using orders_customer_created_idx on orders  (cost=0.42..76.62 rows=20 width=40)
         Index Cond: (customer_id = 42)
(3 rows)`,
          tip: 'An index on <code>(customer_id, created_at)</code> makes a separate index on <code>(customer_id)</code> redundant — the leading column can be used on its own.',
        },
        {
          h: 'Partial indexes: index only the rows you query',
          p: '<p>A <b>partial index</b> has a <code>WHERE</code> clause. Only rows matching it are indexed, so it is small and cheap to maintain. Perfect when queries always target a small subset: unprocessed jobs, active users, non-deleted rows.</p><p>The planner uses it only if it can prove the query’s WHERE <b>implies</b> the index’s WHERE — so write the same condition in the query.</p><p>Partial <b>unique</b> indexes express rules like “email must be unique among non-deleted users”.</p>',
          code: `-- Only 1% of orders are 'new', but the dashboard queries them constantly
CREATE INDEX orders_new_created_idx ON orders (created_at) WHERE status = 'new';

EXPLAIN SELECT * FROM orders WHERE status = 'new' ORDER BY created_at LIMIT 50;

-- Soft-delete-friendly uniqueness
CREATE UNIQUE INDEX users_email_active_key ON users (email) WHERE deleted_at IS NULL;`,
          tip: 'With prepared statements, <code>WHERE status = $1</code> in a <i>generic</i> plan can’t prove <code>status = \'new\'</code>, so the partial index may be ignored. Write the literal in the query when the partial condition is fixed.',
        },
        {
          h: 'Expression indexes: index a computed value',
          p: '<p>A plain index on <code>email</code> can’t serve <code>WHERE lower(email) = ...</code>. Index the <b>expression</b> instead; the query must use the exact same expression. Expressions must be <b>IMMUTABLE</b> (same input always gives the same output). ANALYZE also gathers statistics on indexed expressions, which improves estimates.</p>',
          code: `CREATE INDEX users_lower_email_idx ON users (lower(email));
SELECT * FROM users WHERE lower(email) = lower('Ada@Example.com');

-- JSONB field lookups with a B-tree
CREATE INDEX products_color_idx ON products ((attrs->>'color'));
SELECT * FROM products WHERE attrs->>'color' = 'red';

-- This fails: the result depends on the TimeZone setting
CREATE INDEX ON orders ((created_at::date));`,
          out: `ERROR:  functions in index expression must be marked IMMUTABLE`,
          tip: 'For timestamptz, don’t index a date cast. Query a range instead: <code>created_at &gt;= \'2026-10-01\' AND created_at &lt; \'2026-10-02\'</code>, served by a plain index on <code>created_at</code>.',
        },
        {
          h: 'Covering indexes with INCLUDE',
          p: '<p><code>INCLUDE</code> adds extra columns to the index <b>leaf entries</b> without making them part of the search key. Queries that need only the key plus the included columns can use an <b>index-only scan</b> and never touch the table. Included columns don’t affect uniqueness, so you can add them to a unique index too.</p>',
          code: `CREATE INDEX orders_customer_incl_idx ON orders (customer_id) INCLUDE (status, total);

EXPLAIN SELECT status, total FROM orders WHERE customer_id = 42;`,
          out: `                                         QUERY PLAN
--------------------------------------------------------------------------------------------
 Index Only Scan using orders_customer_incl_idx on orders  (cost=0.42..4.77 rows=20 width=14)
   Index Cond: (customer_id = 42)
(2 rows)`,
          tip: 'Don’t INCLUDE big or frequently updated columns: the index gets fatter and updates to them can no longer be HOT.',
        },
        {
          h: 'Building and rebuilding without downtime',
          p: '<p>A normal <code>CREATE INDEX</code> takes a SHARE lock: reads work, but <b>all writes wait</b> until it finishes — minutes or hours on a big table. In production use <code>CREATE INDEX CONCURRENTLY</code>:</p><ul><li>Writes continue. It scans the table twice and waits for existing transactions, so it takes longer.</li><li>It can’t run inside a transaction block (many migration tools wrap migrations in one — turn that off for this step).</li><li>If it fails (deadlock, unique violation, cancel), it leaves an <b>INVALID</b> index that still slows writes. Drop it and retry.</li></ul><p><code>REINDEX INDEX CONCURRENTLY</code> (PG 12+) rebuilds a bloated or corrupt index online.</p>',
          code: `CREATE INDEX CONCURRENTLY orders_status_idx ON orders (status);

-- Progress of a running build
SELECT phase, blocks_done, blocks_total FROM pg_stat_progress_create_index;

-- Find invalid indexes left by failed concurrent builds
SELECT indexrelid::regclass AS index_name, indrelid::regclass AS table_name
FROM pg_index WHERE NOT indisvalid;

DROP INDEX CONCURRENTLY IF EXISTS orders_status_idx;
REINDEX INDEX CONCURRENTLY orders_customer_id_idx;`,
        },
        {
          h: 'Finding unused, duplicate and missing indexes',
          p: '<p>Every index costs writes, WAL, disk and cache. Audit them regularly. <code>pg_stat_user_indexes.idx_scan</code> counts how often each index was used since the last stats reset (PG 16 adds <code>last_idx_scan</code>). Check <b>every replica</b> too — stats are per server, and an index unused on the primary might serve reads on a standby.</p>',
          code: `-- Unused indexes (excluding ones that enforce constraints)
SELECT s.relname AS table_name, s.indexrelname AS index_name,
       pg_size_pretty(pg_relation_size(s.indexrelid)) AS size,
       s.idx_scan, s.last_idx_scan
FROM pg_stat_user_indexes s
JOIN pg_index i ON i.indexrelid = s.indexrelid
WHERE s.idx_scan = 0
  AND NOT i.indisunique
  AND NOT EXISTS (SELECT 1 FROM pg_constraint c WHERE c.conindid = s.indexrelid)
ORDER BY pg_relation_size(s.indexrelid) DESC;

-- Exact duplicates (same table, columns, opclasses, expression and predicate)
SELECT indrelid::regclass AS table_name,
       array_agg(indexrelid::regclass) AS duplicate_indexes,
       pg_size_pretty(sum(pg_relation_size(indexrelid))) AS total_size
FROM pg_index
GROUP BY indrelid, indkey::text, indclass::text, indcollation::text,
         coalesce(indexprs::text, ''), coalesce(indpred::text, '')
HAVING count(*) > 1;

-- Foreign keys whose first column has no index starting with it
SELECT c.conrelid::regclass AS table_name, c.conname, a.attname
FROM pg_constraint c
JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
WHERE c.contype = 'f'
  AND NOT EXISTS (SELECT 1 FROM pg_index i
                  WHERE i.indrelid = c.conrelid AND i.indkey[0] = c.conkey[1]);`,
          out: ` table_name |       index_name        |  size  | idx_scan | last_idx_scan
------------+-------------------------+--------+----------+---------------
 orders     | orders_status_total_idx | 31 MB  |        0 |
 sessions   | sessions_ua_idx         | 812 MB |        0 |
(2 rows)`,
        },
      ],
      gotchas: [
        'Column order in a multicolumn index is not cosmetic: <code>(created_at, customer_id)</code> is poor for <code>WHERE customer_id = 42 ORDER BY created_at</code>.',
        'A failed <code>CREATE INDEX CONCURRENTLY</code> leaves an INVALID index that is maintained on every write but never used. Check <code>pg_index.indisvalid</code> after migrations.',
        'Expression indexes only match the identical expression: an index on <code>lower(email)</code> does nothing for <code>upper(email)</code> or <code>email ILIKE ...</code>.',
        'Before dropping an “unused” index, check how long stats have been collecting and check replicas — a monthly report might be its only user.',
      ],
      tryit: [
        {
          task: 'Write the index that makes <code>SELECT * FROM orders WHERE status = \'paid\' AND customer_id = 7 ORDER BY created_at DESC LIMIT 5</code> need no sort, and verify with EXPLAIN.',
          hint: 'Equality columns first, then the sort column.',
          sol: `CREATE INDEX orders_cust_status_created_idx ON orders (customer_id, status, created_at DESC);
EXPLAIN SELECT * FROM orders
WHERE status = 'paid' AND customer_id = 7
ORDER BY created_at DESC LIMIT 5;`,
        },
        {
          task: 'Create a partial index for orders with status <code>\'new\'</code>, then compare its size with a full index on <code>created_at</code>.',
          sol: `CREATE INDEX orders_new_idx  ON orders (created_at) WHERE status = 'new';
CREATE INDEX orders_full_idx ON orders (created_at);
SELECT indexrelid::regclass, pg_size_pretty(pg_relation_size(indexrelid))
FROM pg_index WHERE indexrelid IN ('orders_new_idx'::regclass, 'orders_full_idx'::regclass);`,
        },
        {
          task: 'Simulate a failed concurrent build: create a table with duplicate values, try <code>CREATE UNIQUE INDEX CONCURRENTLY</code>, find the invalid index and clean it up.',
          sol: `CREATE TABLE dup_test (v int);
INSERT INTO dup_test VALUES (1), (1);
CREATE UNIQUE INDEX CONCURRENTLY dup_test_v_key ON dup_test (v);   -- fails
SELECT indexrelid::regclass FROM pg_index WHERE NOT indisvalid;
DROP INDEX CONCURRENTLY dup_test_v_key;`,
        },
      ],
      quiz: [
        {
          q: 'Which index best serves WHERE customer_id = ? ORDER BY created_at DESC LIMIT 10?',
          opts: ['(created_at)', '(created_at, customer_id)', '(customer_id, created_at DESC)', 'Two separate indexes'],
          a: 2,
          why: 'Equality column first, then the sort column: the index delivers that customer’s rows already in the requested order.',
        },
        {
          q: 'What happens if CREATE INDEX CONCURRENTLY fails halfway?',
          opts: ['It rolls back cleanly', 'It leaves an INVALID index that must be dropped', 'The table is locked until restart', 'It retries automatically'],
          a: 1,
          why: 'Concurrent builds can’t be rolled back atomically; the half-built index remains marked invalid.',
        },
        {
          q: 'Why does CREATE INDEX ON orders ((created_at::date)) fail for a timestamptz column?',
          opts: ['Dates can’t be indexed', 'The cast depends on the TimeZone setting, so it isn’t IMMUTABLE', 'You need a GIN index', 'Expression indexes require INCLUDE'],
          a: 1,
          why: 'Index expressions must be immutable. Converting timestamptz to date depends on the session time zone.',
        },
        {
          q: 'What does INCLUDE (status, total) add to an index on (customer_id)?',
          opts: ['It makes status and total searchable keys', 'It stores them in leaf entries so queries can use index-only scans', 'It enforces uniqueness on them', 'It sorts by them'],
          a: 1,
          why: 'INCLUDE columns are payload, not search keys, enabling covering (index-only) scans.',
        },
      ],
      keywords: ['multicolumn index', 'partial index', 'expression index', 'INCLUDE', 'covering index', 'CONCURRENTLY', 'REINDEX', 'indisvalid', 'unused indexes', 'idx_scan'],
      docs: [
        ['Multicolumn Indexes', 'https://www.postgresql.org/docs/current/indexes-multicolumn.html'],
        ['Partial Indexes', 'https://www.postgresql.org/docs/current/indexes-partial.html'],
        ['CREATE INDEX', 'https://www.postgresql.org/docs/current/sql-createindex.html'],
      ],
      related: ['indexes-btree', 'index-types', 'migrations', 'maintenance'],
    },

    {
      id: 'explain',
      stage: 'perf',
      level: 2,
      e: '🔍',
      title: 'EXPLAIN — reading query plans',
      one: 'EXPLAIN shows the plan Postgres chose for a query — a tree of steps with estimated costs and row counts — and EXPLAIN ANALYZE runs it and adds the real times, row counts and buffer usage.',
      why: 'Every “why is this query slow?” investigation ends in an EXPLAIN plan. Being able to read one — spot the bad estimate, the spilling sort, the nested loop that runs 100,000 times — is the single most valuable performance skill.',
      analogy: { e: '🗺️', t: 'EXPLAIN is the route your GPS planned before you set off; EXPLAIN ANALYZE is the trip log afterwards, showing where you actually got stuck in traffic.' },
      sections: [
        {
          h: 'EXPLAIN vs EXPLAIN ANALYZE',
          p: '<ul><li><code>EXPLAIN</code> — plans the query but does <b>not</b> run it. Instant, safe. Shows estimates only.</li><li><code>EXPLAIN ANALYZE</code> — <b>runs</b> the query for real, then shows estimates <i>and</i> actuals. Measurement adds some overhead.</li><li><code>EXPLAIN (ANALYZE, BUFFERS)</code> — also shows how many 8 KB pages each step touched. In <b>PG 18, BUFFERS is included automatically</b> with ANALYZE.</li></ul><p>Because ANALYZE really executes the statement, wrap data-changing statements in a transaction you roll back.</p>',
          code: `EXPLAIN SELECT * FROM orders WHERE customer_id = 42;

-- Safe way to analyze a DELETE/UPDATE
BEGIN;
EXPLAIN (ANALYZE, BUFFERS) DELETE FROM orders WHERE created_at < now() - interval '700 days';
ROLLBACK;`,
          out: `                                      QUERY PLAN
--------------------------------------------------------------------------------------
 Index Scan using orders_customer_id_idx on orders  (cost=0.42..84.39 rows=20 width=40)
   Index Cond: (customer_id = 42)
(2 rows)`,
        },
        {
          h: 'Reading one node: cost, rows, width, actual time, loops',
          p: '<p>Each line with <code>-&gt;</code> is a <b>node</b> (a step). For each node:</p><ul><li><code>cost=0.42..84.39</code> — estimated <b>startup cost</b> (before the first row) and <b>total cost</b> (all rows), in arbitrary planner units (roughly “sequential page reads”). Compare costs between plans, not to milliseconds.</li><li><code>rows=20</code> — estimated rows this node outputs.</li><li><code>width=40</code> — estimated average row size in bytes.</li><li><code>actual time=0.031..0.084</code> — real milliseconds to first row .. last row, <b>per loop</b>.</li><li><code>rows=20</code> (actual) — real rows output, <b>per loop</b> (PG 18 shows two decimals, e.g. <code>20.04</code>).</li><li><code>loops=500</code> — how many times this node ran. Total rows = rows × loops; total time ≈ time × loops.</li></ul><p>Read a plan from the <b>innermost (most indented) nodes outward</b>: leaves read data, parents combine it. Each parent’s time <i>includes</i> its children’s.</p>',
        },
        {
          h: 'A full example (PG 18 output)',
          p: '<p>Customers from New Zealand and their order counts. Walk it bottom-up: a Seq Scan on <code>customers</code> finds 500 NZ customers (discarding 49,500); for <b>each</b> of them (loops=500) an Index Scan finds about 20 orders; the Nested Loop joins them (10,021 rows); HashAggregate groups by name.</p>',
          code: `EXPLAIN (ANALYZE, BUFFERS)
SELECT c.name, count(*)
FROM customers c
JOIN orders o ON o.customer_id = c.id
WHERE c.country = 'NZ'
GROUP BY c.name;`,
          out: `                                                                  QUERY PLAN
-----------------------------------------------------------------------------------------------------------------------------------------------
 HashAggregate  (cost=5212.40..5217.40 rows=500 width=19) (actual time=21.407..21.512 rows=497.00 loops=1)
   Group Key: c.name
   Batches: 1  Memory Usage: 105kB
   Buffers: shared hit=10612 read=233
   ->  Nested Loop  (cost=0.42..5162.40 rows=10000 width=11) (actual time=0.071..18.334 rows=10021.00 loops=1)
         Buffers: shared hit=10612 read=233
         ->  Seq Scan on customers c  (cost=0.00..993.00 rows=500 width=19) (actual time=0.012..4.102 rows=500.00 loops=1)
               Filter: (country = 'NZ'::text)
               Rows Removed by Filter: 49500
               Buffers: shared hit=368
         ->  Index Scan using orders_customer_id_idx on orders o  (cost=0.42..8.14 rows=20 width=8) (actual time=0.004..0.026 rows=20.04 loops=500)
               Index Cond: (customer_id = c.id)
               Buffers: shared hit=10244 read=233
 Planning:
   Buffers: shared hit=12
 Planning Time: 0.311 ms
 Execution Time: 21.644 ms
(17 rows)`,
          tip: '<b>Buffers</b>: <code>shared hit</code> = found in shared_buffers; <code>read</code> = fetched from the OS (page cache or disk); <code>dirtied</code>/<code>written</code> = pages changed / written out by this query; <code>temp read/written</code> = spills to temp files. Buffers are often a more stable signal than time, which depends on caching.',
        },
        {
          h: 'The node zoo',
          p: '<p><b>Scans</b> (leaves):</p><ul><li><b>Seq Scan</b> — reads every page. Fine for small tables or when most rows match.</li><li><b>Index Scan</b> — walks an index, fetches each heap row. Few rows, or order needed.</li><li><b>Index Only Scan</b> — answers from the index; watch <code>Heap Fetches</code>.</li><li><b>Bitmap Index Scan → Bitmap Heap Scan</b> — collects matching row locations, then reads heap pages in physical order. <code>Recheck Cond</code> and <code>lossy</code> blocks appear when the bitmap ran out of memory.</li></ul><p><b>Joins</b>:</p><ul><li><b>Nested Loop</b> — for each outer row, look up inner rows. Great when the outer side is small and the inner has an index. Terrible when the outer side is unexpectedly huge.</li><li><b>Hash Join</b> — builds a hash table from the smaller input (the <code>Hash</code> node), probes it with the other. Good for big unsorted inputs. <code>Batches</code> &gt; 1 means it spilled to disk.</li><li><b>Merge Join</b> — merges two inputs sorted on the join key. Good when both are already sorted (indexes).</li></ul><p><b>Others</b>: <b>Sort</b> (<code>quicksort</code> in memory, <code>top-N heapsort</code> for LIMIT, <code>external merge</code> = spilled), <b>Incremental Sort</b>, <b>HashAggregate</b> / <b>GroupAggregate</b>, <b>Limit</b>, <b>Gather</b> / <b>Gather Merge</b> (parallel workers), <b>Memoize</b> (caches inner lookups of a nested loop), <b>Materialize</b>, <b>Append</b> (partitions, UNION ALL), <b>CTE Scan</b>, <b>SubPlan</b>.</p>',
          code: `-- A hash join with a spilling hash table
SET work_mem = '1MB';
EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF)
SELECT * FROM orders o JOIN customers c ON c.id = o.customer_id;
RESET work_mem;`,
          out: `                         QUERY PLAN
-------------------------------------------------------------
 Hash Join (actual rows=1000000.00 loops=1)
   Hash Cond: (o.customer_id = c.id)
   Buffers: shared hit=8702, temp read=4590 written=4590
   ->  Seq Scan on orders o (actual rows=1000000.00 loops=1)
         Buffers: shared hit=8334
   ->  Hash (actual rows=50000.00 loops=1)
         Buckets: 32768  Batches: 4  Memory Usage: 785kB
         Buffers: shared hit=368, temp written=247
         ->  Seq Scan on customers c (actual rows=50000.00 loops=1)
               Buffers: shared hit=368
 Planning Time: 0.201 ms
 Execution Time: 402.118 ms`,
        },
        {
          h: 'Red flags to look for',
          p: '<ol><li><b>Estimates far from actuals</b> (10× or more) — <code>rows=10</code> estimated, <code>rows=250000</code> actual. The planner chose its plan for the wrong world. Usually stale or insufficient statistics, correlated columns, or functions in WHERE. Fix the estimate and the plan usually fixes itself.</li><li><b>Huge “Rows Removed by Filter”</b> — reading lots of rows to keep a few: a missing or unusable index.</li><li><b>Nested Loop with a big <code>loops</code></b> on the inner side and a slow inner node.</li><li><b>Sort Method: external merge</b> or <b>Hash Batches &gt; 1</b> — spilling to disk; consider more <code>work_mem</code> for this query.</li><li><b>Heap Fetches</b> high in an Index Only Scan — table needs VACUUM.</li><li><b>Large <code>read</code> buffer counts</b> — data not cached; I/O bound.</li><li>Where does the <b>time jump</b>? Find the deepest node whose actual time is much larger than its children’s — that’s where time is spent.</li></ol>',
          tip: 'For big plans, paste the text output into a visualizer such as explain.depesz.com or explain.dalibo.com — they highlight the most expensive nodes and estimate mismatches.',
        },
        {
          h: 'More EXPLAIN options',
          p: '<ul><li><code>VERBOSE</code> — output columns, schema-qualified names, query identifier.</li><li><code>SETTINGS</code> — lists non-default planner settings that influenced the plan.</li><li><code>WAL</code> — WAL records/bytes generated (with ANALYZE).</li><li><code>FORMAT JSON</code> (or YAML, XML) — machine-readable for tools.</li><li><code>TIMING OFF</code> — keep row counts but skip per-node timing to reduce overhead.</li><li><code>GENERIC_PLAN</code> (PG 16) — plan a query containing <code>$1</code> placeholders, as a prepared statement would.</li><li><code>SERIALIZE</code> (PG 17) — includes the cost of converting results to the wire format (including de-TOASTing), which plain ANALYZE skips.</li><li><code>MEMORY</code> (PG 17) — memory used by the planner.</li></ul><p>Turn on <code>track_io_timing</code> to see <code>I/O Timings</code> for reads and writes.</p>',
          code: `EXPLAIN (GENERIC_PLAN) SELECT * FROM orders WHERE customer_id = $1;

EXPLAIN (ANALYZE, BUFFERS, SERIALIZE, SETTINGS)
SELECT * FROM orders WHERE created_at > now() - interval '1 day';`,
        },
      ],
      widget: 'explain',
      gotchas: [
        '<code>EXPLAIN ANALYZE</code> really runs the statement — an <code>EXPLAIN ANALYZE DELETE</code> deletes rows. Wrap it in <code>BEGIN; ... ROLLBACK;</code>.',
        'Actual time and rows are <b>per loop</b>. A node showing 0.03 ms with loops=100000 actually took 3 seconds.',
        'Costs are planner units, not milliseconds. Use them to compare plans for the same query, not across queries.',
        'Running the same query twice gives a faster second run because pages are now cached — compare Buffers (hit vs read), not only time.',
        'A plan on your laptop with 1,000 rows tells you nothing about production with 100 million. Test on realistic data volumes and statistics.',
      ],
      tryit: [
        {
          task: 'Run <code>EXPLAIN (ANALYZE, BUFFERS)</code> on a query filtering <code>orders</code> by <code>total &gt; 499</code>. Identify the node type, rows removed by filter, and buffers. Then add an index and compare.',
          sol: `EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM orders WHERE total > 499;
CREATE INDEX orders_total_idx ON orders (total);
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM orders WHERE total > 499;`,
        },
        {
          task: 'Force each join method for the same query using <code>enable_hashjoin</code>, <code>enable_mergejoin</code> and <code>enable_nestloop</code> (for learning only!) and compare execution times.',
          sol: `EXPLAIN ANALYZE SELECT count(*) FROM orders o JOIN customers c ON c.id = o.customer_id;
SET enable_hashjoin = off;
EXPLAIN ANALYZE SELECT count(*) FROM orders o JOIN customers c ON c.id = o.customer_id;
SET enable_mergejoin = off;
EXPLAIN ANALYZE SELECT count(*) FROM orders o JOIN customers c ON c.id = o.customer_id;
RESET ALL;`,
        },
        {
          task: 'Find a sort that spills: sort <code>orders</code> by <code>total</code> with <code>work_mem = \'1MB\'</code>, then with a <code>LIMIT 10</code>. What sort methods do you see?',
          sol: `SET work_mem = '1MB';
EXPLAIN (ANALYZE) SELECT * FROM orders ORDER BY total;            -- external merge
EXPLAIN (ANALYZE) SELECT * FROM orders ORDER BY total LIMIT 10;   -- top-N heapsort
RESET work_mem;`,
        },
      ],
      quiz: [
        {
          q: 'A node shows actual time=0.020..0.050 rows=3 loops=10000. Roughly how much total time and how many rows?',
          opts: ['0.05 ms and 3 rows', 'About 500 ms and 30,000 rows', '10,000 ms and 3 rows', 'Can’t tell'],
          a: 1,
          why: 'Times and rows are per loop: 0.05 ms × 10,000 ≈ 500 ms; 3 × 10,000 = 30,000 rows.',
        },
        {
          q: 'What is the most common root cause of a bad plan?',
          opts: ['Too little shared_buffers', 'Row estimates far from reality', 'Too many CPU cores', 'Using EXPLAIN without ANALYZE'],
          a: 1,
          why: 'The planner picks plans based on estimated row counts. When estimates are badly wrong, the chosen join methods and scans are wrong too.',
        },
        {
          q: 'What does “Buffers: shared hit=120 read=8000” tell you?',
          opts: ['120 pages were read from disk', 'Most pages were not in shared_buffers and had to be fetched from the OS/disk', 'The query wrote 8000 pages', 'The query used 8000 MB'],
          a: 1,
          why: '“hit” pages were already in shared_buffers; “read” pages came from the OS page cache or disk.',
        },
        {
          q: 'What changed about EXPLAIN in PostgreSQL 18?',
          opts: ['EXPLAIN ANALYZE no longer runs the query', 'BUFFERS is shown by default with ANALYZE', 'Costs are now in milliseconds', 'FORMAT JSON was removed'],
          a: 1,
          why: 'PG 18 includes buffer statistics automatically with EXPLAIN ANALYZE, and also shows Index Searches and fractional row counts.',
        },
      ],
      keywords: ['EXPLAIN', 'ANALYZE', 'BUFFERS', 'cost', 'loops', 'Nested Loop', 'Hash Join', 'Merge Join', 'Bitmap Heap Scan', 'Rows Removed by Filter'],
      docs: [
        ['Using EXPLAIN', 'https://www.postgresql.org/docs/current/using-explain.html'],
        ['EXPLAIN', 'https://www.postgresql.org/docs/current/sql-explain.html'],
      ],
      related: ['planner-stats', 'query-tuning', 'indexes-btree', 'pg-stat-statements'],
    },

    {
      id: 'planner-stats',
      stage: 'perf',
      level: 3,
      e: '📊',
      title: 'The planner and statistics',
      one: 'The planner estimates how many rows each step will produce using statistics sampled by ANALYZE, turns those into costs with a simple cost model, and picks the cheapest plan — so good statistics mean good plans.',
      why: 'When a query that was fast yesterday is slow today, it’s usually not the index — it’s an estimate gone wrong. Knowing where estimates come from (pg_stats), how to improve them (statistics targets, extended statistics) and how the cost model works lets you fix plans properly instead of fighting them.',
      analogy: { e: '🧮', t: 'A travel planner who has never seen the roads, only a summary survey of them. With a good survey the routes are great; with an outdated or too-coarse one, it confidently sends you through a traffic jam.' },
      sections: [
        {
          h: 'How the planner chooses',
          p: '<p>For each query the planner generates candidate plans: different scan types for each table, different <b>join orders</b>, and different <b>join methods</b>. For each candidate it estimates:</p><ol><li><b>Selectivity</b> — what fraction of rows each condition keeps, from statistics.</li><li><b>Row counts</b> — table rows × selectivity.</li><li><b>Cost</b> — pages to read and rows to process, weighted by cost constants.</li></ol><p>The cheapest total cost wins. With many tables, exhaustive search gets expensive: past <code>join_collapse_limit</code> / <code>from_collapse_limit</code> (8) the planner stops reordering explicit joins freely, and from <code>geqo_threshold</code> (12) tables it switches to a genetic (heuristic) search.</p>',
        },
        {
          h: 'The cost model, by hand',
          p: '<p>Costs are built from a few constants:</p><ul><li><code>seq_page_cost</code> = 1.0 — read a page sequentially.</li><li><code>random_page_cost</code> = 4.0 — read a page randomly (index lookups). On SSDs, 1.1–1.5 is common.</li><li><code>cpu_tuple_cost</code> = 0.01 — process one row.</li><li><code>cpu_index_tuple_cost</code> = 0.005 — process one index entry.</li><li><code>cpu_operator_cost</code> = 0.0025 — evaluate one operator or function.</li></ul><p>A sequential scan costs <code>pages × seq_page_cost + rows × cpu_tuple_cost</code>, plus <code>rows × cpu_operator_cost</code> per filter condition. You can verify this yourself:</p>',
          code: `SELECT relpages, reltuples FROM pg_class WHERE relname = 'orders';
-- 8334 pages, 1e+06 rows  ->  8334 * 1.0 + 1000000 * 0.01 = 18334

EXPLAIN SELECT * FROM orders;
EXPLAIN SELECT * FROM orders WHERE total > 100;   -- + 1000000 * 0.0025 = 20834`,
          out: ` relpages | reltuples
----------+-----------
     8334 |     1e+06
(1 row)

                          QUERY PLAN
---------------------------------------------------------------
 Seq Scan on orders  (cost=0.00..18334.00 rows=1000000 width=40)
(1 row)

                          QUERY PLAN
--------------------------------------------------------------
 Seq Scan on orders  (cost=0.00..20834.00 rows=800102 width=40)
   Filter: (total > '100'::numeric)
(2 rows)`,
        },
        {
          h: 'pg_stats: what ANALYZE learns about each column',
          p: '<p><code>ANALYZE</code> reads a random sample of <b>300 × default_statistics_target</b> rows (30,000 with the default target of 100) and stores per-column statistics in <code>pg_statistic</code>, readable through the <code>pg_stats</code> view:</p><ul><li><code>null_frac</code> — fraction of NULLs.</li><li><code>n_distinct</code> — number of distinct values; negative means a fraction of rows (-1 = all unique).</li><li><code>most_common_vals</code> / <code>most_common_freqs</code> (MCV) — the most frequent values and how often they occur.</li><li><code>histogram_bounds</code> — boundaries splitting the remaining values into equal-population buckets, for range estimates.</li><li><code>correlation</code> — how closely physical row order follows this column’s order (affects index scan cost; matters for BRIN).</li></ul><p>For <code>status = \'cancelled\'</code>, the planner looks up its MCV frequency: 0.1246 × 1,000,000 ≈ 124,600 rows.</p>',
          code: `SELECT null_frac, n_distinct, most_common_vals, most_common_freqs, correlation
FROM pg_stats
WHERE tablename = 'orders' AND attname = 'status';

EXPLAIN SELECT * FROM orders WHERE status = 'cancelled';`,
          out: ` null_frac | n_distinct |             most_common_vals             |            most_common_freqs             | correlation
-----------+------------+------------------------------------------+------------------------------------------+-------------
         0 |          5 | {paid,shipped,delivered,new,cancelled}   | {0.2513,0.2497,0.249,0.1254,0.1246}      |  0.19920112
(1 row)

                          QUERY PLAN
--------------------------------------------------------------
 Seq Scan on orders  (cost=0.00..20834.00 rows=124600 width=40)
   Filter: (status = 'cancelled'::text)
(2 rows)`,
        },
        {
          h: 'Where estimates go wrong',
          p: '<ul><li><b>Stale statistics</b> — after a bulk load or big delete, before autovacuum has re-analyzed. Run <code>ANALYZE table</code> right after big data changes (and always for temp tables).</li><li><b>Functions or expressions on columns</b> — the planner has no stats for <code>lower(status)</code>, so it guesses: 0.5% for equality, 33% for ranges. An expression index (or expression statistics, PG 14+) gives it real stats.</li><li><b>Correlated columns</b> — the planner multiplies selectivities as if columns were independent. <code>city = \'Dubai\' AND country = \'AE\'</code> gets underestimated badly.</li><li><b>Skewed data</b> beyond the MCV list or histogram resolution — raise the statistics target for that column.</li><li><b>Generic plans for prepared statements</b> — after 5 executions Postgres may switch to a parameter-independent plan. If it’s bad for skewed values, try <code>plan_cache_mode = force_custom_plan</code>.</li></ul>',
          code: `EXPLAIN SELECT * FROM orders WHERE lower(status) = 'cancelled';
-- rows=5000: a blind 0.5% guess (real: ~124,600)

ALTER TABLE orders ALTER COLUMN customer_id SET STATISTICS 1000;  -- finer stats for one column
ANALYZE orders;`,
          out: `                         QUERY PLAN
------------------------------------------------------------
 Seq Scan on orders  (cost=0.00..23334.00 rows=5000 width=40)
   Filter: (lower(status) = 'cancelled'::text)
(2 rows)`,
        },
        {
          h: 'Extended statistics: teaching the planner about correlations',
          p: '<p><code>CREATE STATISTICS</code> collects statistics across <b>several columns</b> (or expressions) together:</p><ul><li><code>dependencies</code> — functional dependencies (“zip code determines city”), fixes AND-ed equality estimates.</li><li><code>ndistinct</code> — distinct count of column combinations, fixes <code>GROUP BY a, b</code> estimates.</li><li><code>mcv</code> — most common <i>combinations</i> of values, the most precise for skewed combos.</li></ul><p>They are populated by the next ANALYZE.</p>',
          code: `CREATE TABLE addresses (id serial, city text, zip_code text);
INSERT INTO addresses (city, zip_code)
SELECT 'city_' || (g % 100), 'zip_' || (g % 100) FROM generate_series(1, 100000) g;
ANALYZE addresses;

EXPLAIN SELECT * FROM addresses WHERE city = 'city_7' AND zip_code = 'zip_7';

CREATE STATISTICS addresses_city_zip (dependencies, ndistinct, mcv) ON city, zip_code FROM addresses;
ANALYZE addresses;

EXPLAIN SELECT * FROM addresses WHERE city = 'city_7' AND zip_code = 'zip_7';

SELECT statistics_name, attnames, dependencies FROM pg_stats_ext WHERE tablename = 'addresses';`,
          out: `                          QUERY PLAN
--------------------------------------------------------------
 Seq Scan on addresses  (cost=0.00..2137.00 rows=10 width=22)
   Filter: ((city = 'city_7'::text) AND (zip_code = 'zip_7'::text))
(2 rows)

                          QUERY PLAN
---------------------------------------------------------------
 Seq Scan on addresses  (cost=0.00..2137.00 rows=1000 width=22)
   Filter: ((city = 'city_7'::text) AND (zip_code = 'zip_7'::text))
(2 rows)`,
          tip: 'Before: 1% × 1% × 100,000 = 10 rows (100× too low). After: 1,000 — exactly right. In a join, that difference decides between a nested loop and a hash join.',
        },
        {
          h: 'Steering the planner (carefully) and version notes',
          p: '<p>Fix estimates first; force plans last. Tools, from gentle to blunt:</p><ul><li>Accurate cost settings for your hardware: <code>random_page_cost</code>, <code>effective_cache_size</code>, <code>effective_io_concurrency</code>.</li><li>Per-query experiments: <code>SET enable_seqscan = off</code>, <code>enable_nestloop = off</code>, etc. These don’t forbid a method, they make it look extremely expensive. Use them to <i>test</i> whether another plan is faster, not as permanent fixes.</li><li>Rewriting the query (e.g. a <code>MATERIALIZED</code> CTE to fence part of it).</li><li>The <code>pg_hint_plan</code> extension adds Oracle-style hints when you truly need them.</li></ul><p><b>PG 18</b>: <code>pg_upgrade</code> now carries over optimizer statistics, so plans are good immediately after a major upgrade (extended statistics still need an <code>ANALYZE</code>; <code>vacuumdb --analyze-in-stages --missing-stats-only</code> fills just the gaps).</p>',
          code: `SHOW default_statistics_target;
SHOW random_page_cost;

BEGIN;
SET LOCAL enable_seqscan = off;      -- experiment only, in this transaction
EXPLAIN ANALYZE SELECT * FROM orders WHERE status = 'new';
ROLLBACK;`,
        },
      ],
      gotchas: [
        'Never leave <code>enable_* = off</code> in postgresql.conf as a “fix”; it distorts every other query’s plan.',
        'After loading data into a new or temp table, query plans are based on guesses until you run <code>ANALYZE</code>. Autovacuum never analyzes temp tables.',
        'Raising <code>default_statistics_target</code> globally makes ANALYZE and planning slower everywhere; raise it per column where estimates are bad.',
        'Extended statistics aren’t used across tables (no cross-table join correlations) and only help the column combinations you declared.',
      ],
      tryit: [
        {
          task: 'Compute the estimated cost of <code>SELECT * FROM orders</code> by hand from <code>pg_class</code> and the cost settings, and check it against EXPLAIN.',
          sol: `SELECT relpages * current_setting('seq_page_cost')::float8
     + reltuples * current_setting('cpu_tuple_cost')::float8 AS my_estimate
FROM pg_class WHERE relname = 'orders';
EXPLAIN SELECT * FROM orders;`,
        },
        {
          task: 'Look at the MCV list and histogram for <code>orders.total</code>. Use them to explain the row estimate for <code>WHERE total &lt; 50</code>.',
          sol: `SELECT n_distinct, most_common_vals, histogram_bounds
FROM pg_stats WHERE tablename = 'orders' AND attname = 'total';
EXPLAIN SELECT * FROM orders WHERE total < 50;
-- ~10% of buckets lie below 50 -> about 100,000 rows`,
        },
        {
          task: 'Create the <code>addresses</code> table, observe the underestimate, add extended statistics, and confirm the estimate is fixed.',
          sol: `-- see the section above
CREATE STATISTICS addresses_city_zip (dependencies) ON city, zip_code FROM addresses;
ANALYZE addresses;
EXPLAIN SELECT * FROM addresses WHERE city = 'city_7' AND zip_code = 'zip_7';`,
        },
        {
          task: 'Fix the blind estimate for <code>lower(status) = \'cancelled\'</code> without creating an index.',
          hint: 'PG 14+ supports statistics on expressions.',
          sol: `CREATE STATISTICS orders_lower_status ON (lower(status)) FROM orders;
ANALYZE orders;
EXPLAIN SELECT * FROM orders WHERE lower(status) = 'cancelled';`,
        },
      ],
      quiz: [
        {
          q: 'How many rows does ANALYZE sample per table with default_statistics_target = 100?',
          opts: ['100', '3,000', '30,000', 'All rows'],
          a: 2,
          why: 'ANALYZE samples 300 × the statistics target rows — 30,000 by default.',
        },
        {
          q: 'Two columns are perfectly correlated (zip determines city). What does the planner do by default for city = X AND zip = Y?',
          opts: ['Detects the correlation automatically', 'Multiplies the selectivities, underestimating rows', 'Uses only the first condition', 'Refuses to plan the query'],
          a: 1,
          why: 'Without extended statistics, conditions are assumed independent. CREATE STATISTICS (dependencies/mcv) fixes this.',
        },
        {
          q: 'What does random_page_cost = 4 vs seq_page_cost = 1 express?',
          opts: ['Random reads are assumed 4× as expensive as sequential reads', 'Indexes are 4× larger', '4 pages are read at a time', 'The disk has 4 spindles'],
          a: 0,
          why: 'It is the relative cost of a non-sequential page fetch. On SSDs the real gap is small, so lower values (1.1–1.5) are common.',
        },
        {
          q: 'Which PostgreSQL 18 change helps right after a major version upgrade?',
          opts: ['pg_upgrade preserves optimizer statistics', 'ANALYZE is no longer needed ever', 'The planner ignores statistics', 'Extended statistics are created automatically'],
          a: 0,
          why: 'PG 18’s pg_upgrade carries over most planner statistics, avoiding a period of bad plans before ANALYZE completes.',
        },
      ],
      keywords: ['planner', 'cost model', 'pg_stats', 'ANALYZE', 'selectivity', 'most_common_vals', 'histogram', 'default_statistics_target', 'CREATE STATISTICS', 'random_page_cost'],
      docs: [
        ['Statistics Used by the Planner', 'https://www.postgresql.org/docs/current/planner-stats.html'],
        ['pg_stats', 'https://www.postgresql.org/docs/current/view-pg-stats.html'],
        ['CREATE STATISTICS', 'https://www.postgresql.org/docs/current/sql-createstatistics.html'],
      ],
      related: ['explain', 'query-tuning', 'config-tuning', 'vacuum'],
    },

    {
      id: 'query-tuning',
      stage: 'perf',
      level: 2,
      e: '🏎️',
      title: 'Query tuning — common slow patterns and their fixes',
      one: 'Most slow queries fall into a handful of recognizable patterns — a condition the index can’t use, deep OFFSET pagination, N+1 queries, NOT IN, giant IN lists — each with a standard fix.',
      why: 'You rarely need exotic tricks. Recognizing these patterns in code review and in EXPLAIN output fixes the majority of real-world performance problems, often turning seconds into milliseconds with a one-line change.',
      analogy: { e: '🩺', t: 'A doctor doesn’t run every test on every patient: they recognize common symptoms and know the usual cure. Query tuning is pattern recognition plus a quick test to confirm.' },
      sections: [
        {
          h: 'The workflow',
          p: '<ol><li><b>Find</b> the queries that matter: top total time in <code>pg_stat_statements</code>, slow-query logs, or APM traces. Fix what costs the most overall, not the scariest-looking query.</li><li><b>Reproduce</b> with real parameter values and run <code>EXPLAIN (ANALYZE, BUFFERS)</code> on production-like data.</li><li><b>Diagnose</b>: where does the time go? Are estimates right? Is the filter index-friendly?</li><li><b>Fix one thing</b>: rewrite, add or change an index, update statistics, adjust a setting for that query.</li><li><b>Verify</b> with EXPLAIN ANALYZE again, and watch the query’s numbers in pg_stat_statements after deploying.</li></ol>',
        },
        {
          h: 'Make conditions index-friendly',
          p: '<p>An index on <code>col</code> is used for <code>col OP constant</code>. Wrapping the column in a function or a cast hides it from the index:</p><ul><li><b>Functions on columns</b>: <code>date_trunc(\'day\', created_at) = ...</code>, <code>lower(email) = ...</code>, <code>created_at::date = ...</code>. Rewrite as a range on the bare column, or build an expression index.</li><li><b>Implicit casts</b>: comparing a <code>bigint</code> column to a <code>numeric</code> value (e.g. a driver sending <code>42.0</code>) casts the <i>column</i> to numeric — no index. Send the right type.</li><li><b>Leading wildcards</b>: <code>LIKE \'%gmail.com\'</code> can’t use a B-tree. Use a <code>pg_trgm</code> GIN index, or store a reversed/extracted column.</li></ul>',
          code: `-- Slow: function on the column
EXPLAIN SELECT count(*) FROM orders WHERE date_trunc('day', created_at) = '2026-10-01';
-- Fast: range on the bare column
EXPLAIN SELECT count(*) FROM orders
WHERE created_at >= '2026-10-01' AND created_at < '2026-10-02';

-- Implicit cast trap
EXPLAIN SELECT * FROM orders WHERE customer_id = 42.0;`,
          out: `                         QUERY PLAN
------------------------------------------------------------
 Seq Scan on orders  (cost=0.00..23334.00 rows=5000 width=40)
   Filter: ((customer_id)::numeric = 42.0)
(2 rows)`,
          tip: 'Look for <code>(column)::sometype</code> inside a Filter line — it almost always means a type mismatch between your parameter and the column.',
        },
        {
          h: 'Pagination: OFFSET vs keyset',
          p: '<p><code>LIMIT 20 OFFSET 100000</code> must produce and throw away 100,000 rows before returning 20. Page 5,000 is slow, and rows shift between pages when data changes.</p><p><b>Keyset (cursor) pagination</b> remembers the last row seen and asks for rows after it. With a matching index, every page costs the same, no matter how deep. Use a unique tie-breaker (the primary key) so ordering is total.</p>',
          code: `CREATE INDEX orders_created_id_idx ON orders (created_at, id);

-- Slow on deep pages
SELECT id, created_at, total FROM orders
ORDER BY created_at DESC, id DESC
LIMIT 20 OFFSET 100000;

-- Fast on every page: pass the last row's (created_at, id) from the previous page
SELECT id, created_at, total FROM orders
WHERE (created_at, id) < ('2026-03-14 09:12:44+00', 581233)
ORDER BY created_at DESC, id DESC
LIMIT 20;`,
          tip: 'The row comparison <code>(created_at, id) &lt; (x, y)</code> is index-friendly in Postgres and handles ties correctly — much better than <code>created_at &lt; x OR (created_at = x AND id &lt; y)</code>.',
        },
        {
          h: 'Rewrites: OR, NOT IN and correlated subqueries',
          p: '<ul><li><b>OR across different columns or tables</b> often forces a sequential scan. Postgres can combine two indexes with a <i>BitmapOr</i> when both columns are in the same table and indexed; across a join it can’t, so rewrite as <code>UNION</code>.</li><li><b>NOT IN (subquery)</b> returns no rows at all if the subquery yields a single NULL, and is hard to optimize. Use <code>NOT EXISTS</code>, which becomes an efficient <i>anti join</i>.</li><li><b>Correlated subqueries in the SELECT list</b> run once per row. Rewrite as a JOIN with GROUP BY, or a <code>LATERAL</code> join.</li></ul>',
          code: `-- OR across a join: hard to index
SELECT o.* FROM orders o JOIN customers c ON c.id = o.customer_id
WHERE o.id = 581233 OR c.email = 'ada@example.com';

-- UNION: each branch uses its own index
SELECT o.* FROM orders o WHERE o.id = 581233
UNION
SELECT o.* FROM orders o JOIN customers c ON c.id = o.customer_id
WHERE c.email = 'ada@example.com';

-- NOT IN -> NOT EXISTS (anti join, NULL-safe)
SELECT c.id FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);`,
        },
        {
          h: 'Application patterns: N+1, SELECT *, huge IN lists',
          p: '<ul><li><b>N+1 queries</b>: the app loads 100 orders, then runs one query per order to load its customer — 101 round trips. Each query is fast; together they are slow. Fix with a JOIN, or one query with <code>WHERE id = ANY($1)</code> (most ORMs have “eager loading” / “preload”).</li><li><b>SELECT *</b>: transfers unused columns, de-TOASTs large text/JSONB, and prevents index-only scans. Select the columns you need.</li><li><b>Huge IN lists</b> (thousands of literals) make parsing and planning slow and flood <code>pg_stat_statements</code> with variants. Pass one array parameter: <code>= ANY($1::bigint[])</code>. For very large sets, join against <code>unnest($1)</code> or a temp table. (PG 18’s pg_stat_statements groups IN lists of different lengths into one entry.)</li></ul>',
          code: `-- N+1 (what the ORM does in a loop)
SELECT * FROM customers WHERE id = 17;
SELECT * FROM customers WHERE id = 23;
-- ... 98 more

-- One query instead
SELECT * FROM customers WHERE id = ANY ('{17,23,31,42}'::bigint[]);

-- Join a big list of ids
SELECT o.* FROM orders o
JOIN unnest('{17,23,31,42}'::bigint[]) AS ids(id) ON o.customer_id = ids.id;`,
        },
        {
          h: 'count(*) and big batch writes',
          p: '<p><b>Exact counts</b> of big tables are slow in Postgres because MVCC means every row’s visibility must be checked; an index-only scan on a well-vacuumed table helps but it still touches every entry. Options: show an <b>estimate</b> (from <code>pg_class.reltuples</code> or from EXPLAIN), cap the count (“10,000+”), or maintain a counter table.</p><p><b>Huge UPDATE/DELETE statements</b> hold locks for a long time, generate a burst of WAL (replica lag) and dead tuples, and can’t be resumed if they fail. Process in batches of a few thousand rows, committing between batches.</p>',
          code: `-- Fast estimate instead of count(*)
SELECT reltuples::bigint AS estimated_rows FROM pg_class WHERE relname = 'orders';

-- "Is there more than 1000?" without counting everything
SELECT count(*) FROM (SELECT 1 FROM orders WHERE status = 'new' LIMIT 1001) t;

-- Delete old rows in batches (repeat until 0 rows deleted)
DELETE FROM orders
WHERE id IN (SELECT id FROM orders
             WHERE created_at < now() - interval '2 years'
             LIMIT 5000);`,
          tip: 'For recurring bulk deletes of old data, consider partitioning by time: dropping a partition is instant and leaves no dead tuples.',
        },
      ],
      gotchas: [
        'Adding an index doesn’t help if the query wraps the column in a function or cast. Check the Filter vs Index Cond lines in EXPLAIN.',
        'OFFSET looks fine in development with 100 rows and becomes the slowest query in production at page 5,000.',
        '<code>NOT IN</code> with a subquery that can return NULL silently returns zero rows — a correctness bug, not just a performance one.',
        'Fixing a query in isolation can hide the real problem: 10,000 calls per minute of a 2 ms query (N+1) is worse than one 5-second report.',
      ],
      tryit: [
        {
          task: 'Rewrite <code>WHERE extract(year FROM created_at) = 2025</code> so it can use an index on <code>created_at</code>, and compare plans.',
          sol: `EXPLAIN SELECT count(*) FROM orders WHERE extract(year FROM created_at) = 2025;
EXPLAIN SELECT count(*) FROM orders
WHERE created_at >= '2025-01-01' AND created_at < '2026-01-01';`,
        },
        {
          task: 'Compare <code>OFFSET 500000</code> pagination with keyset pagination using EXPLAIN ANALYZE.',
          sol: `EXPLAIN ANALYZE SELECT id, created_at FROM orders
ORDER BY created_at DESC, id DESC LIMIT 20 OFFSET 500000;

-- grab a row near that position to use as the cursor
SELECT created_at, id FROM orders ORDER BY created_at DESC, id DESC OFFSET 499999 LIMIT 1;

EXPLAIN ANALYZE SELECT id, created_at FROM orders
WHERE (created_at, id) < ('<created_at from above>', <id from above>)
ORDER BY created_at DESC, id DESC LIMIT 20;`,
        },
        {
          task: 'Show the NOT IN NULL trap: find customers without orders using NOT IN, insert an order with a NULL customer_id into a copy table, and run it again.',
          sol: `CREATE TEMP TABLE o2 AS SELECT customer_id FROM orders;
SELECT count(*) FROM customers WHERE id NOT IN (SELECT customer_id FROM o2);
INSERT INTO o2 VALUES (NULL);
SELECT count(*) FROM customers WHERE id NOT IN (SELECT customer_id FROM o2);   -- 0!
SELECT count(*) FROM customers c WHERE NOT EXISTS (SELECT 1 FROM o2 WHERE o2.customer_id = c.id);`,
        },
      ],
      quiz: [
        {
          q: 'Why is WHERE created_at::date = \'2026-10-01\' slow even with an index on created_at?',
          opts: ['Dates can’t be indexed', 'The cast hides the column from the index, forcing a scan', 'The planner ignores date literals', 'It needs a hash index'],
          a: 1,
          why: 'An index on created_at can only be used for conditions on the bare column. Use a half-open range instead.',
        },
        {
          q: 'What is the main advantage of keyset pagination over OFFSET?',
          opts: ['It returns more rows', 'Every page costs about the same, because skipped rows aren’t produced', 'It doesn’t need ORDER BY', 'It works without indexes'],
          a: 1,
          why: 'OFFSET must generate and discard all earlier rows; keyset seeks directly to the position via the index.',
        },
        {
          q: 'An ORM loads 200 orders and then issues one SELECT per order for its customer. What is this called, and what fixes it?',
          opts: ['A deadlock; retry', 'The N+1 problem; use a join or a single ANY(array) query', 'Bloat; VACUUM', 'A cartesian product; add a WHERE clause'],
          a: 1,
          why: 'N+1 multiplies round trips. Eager loading with a join or one batched query solves it.',
        },
        {
          q: 'Why prefer NOT EXISTS over NOT IN (subquery)?',
          opts: ['NOT IN is not valid SQL', 'NOT IN returns no rows if the subquery yields any NULL, and is harder to optimize', 'NOT EXISTS uses less disk', 'They are identical'],
          a: 1,
          why: 'Three-valued logic makes NOT IN with a NULL unknown for every row. NOT EXISTS is NULL-safe and planned as an anti join.',
        },
      ],
      keywords: ['sargable', 'implicit cast', 'keyset pagination', 'OFFSET', 'N+1', 'NOT EXISTS', 'UNION', 'ANY(array)', 'count(*)', 'batching'],
      docs: [
        ['Performance Tips', 'https://www.postgresql.org/docs/current/performance-tips.html'],
        ['Examining Index Usage', 'https://www.postgresql.org/docs/current/indexes-examine.html'],
      ],
      related: ['explain', 'pg-stat-statements', 'index-tricks', 'app-integration'],
    },

    {
      id: 'pg-stat-statements',
      stage: 'perf',
      level: 2,
      e: '🏆',
      title: 'pg_stat_statements, auto_explain and slow query logs',
      one: 'pg_stat_statements records how often every distinct query runs and how much time and I/O it uses in total, so you can find the queries that really cost your database the most.',
      why: 'Without it you are guessing. With it, “what should we optimize?” becomes a sorted list. It is the first extension any production Postgres should enable, and every managed service supports it.',
      analogy: { e: '🧾', t: 'An itemized phone bill: instead of “you spent a lot”, it lists every number you called, how many times, and how long — the expensive habits jump out immediately.' },
      sections: [
        {
          h: 'Setting it up',
          p: '<p><code>pg_stat_statements</code> ships with Postgres (contrib) but must be <b>preloaded</b>, which needs a restart. Then create the extension in the database(s) where you want to query it — the data is collected cluster-wide either way.</p>',
          code: `# postgresql.conf
shared_preload_libraries = 'pg_stat_statements'
pg_stat_statements.max = 10000      # distinct statements tracked (default 5000)
pg_stat_statements.track = top      # top-level statements; 'all' includes those inside functions
track_io_timing = on                # adds I/O time columns (cheap on most hardware)`,
          lang: 'conf',
          tip: 'After the restart: <code>CREATE EXTENSION pg_stat_statements;</code>. Check <code>SHOW shared_preload_libraries;</code> if the view complains that it “must be loaded via shared_preload_libraries”.',
        },
        {
          h: 'What it records',
          p: '<p>Queries are <b>normalized</b>: literals become <code>$1</code>, <code>$2</code>, so <code>WHERE id = 7</code> and <code>WHERE id = 8</code> are one entry, identified by <code>queryid</code>. For each entry (per user and database) it accumulates:</p><ul><li><code>calls</code>, <code>rows</code></li><li><code>total_exec_time</code>, <code>mean_exec_time</code>, <code>min/max/stddev_exec_time</code> (ms), plus planning times if <code>track_planning</code> is on</li><li><code>shared_blks_hit</code> / <code>shared_blks_read</code> / <code>shared_blks_dirtied</code> / <code>shared_blks_written</code>, <code>temp_blks_read/written</code></li><li>I/O timing columns (<code>shared_blk_read_time</code> etc. — renamed in PG 17 from <code>blk_read_time</code>)</li><li><code>wal_records</code>, <code>wal_bytes</code>; JIT counters; and in PG 17 <code>stats_since</code> to know when each entry began collecting</li></ul><p>PG 18 adds parallel worker counters and groups <code>IN (...)</code> lists of different lengths into a single entry.</p>',
          code: `CREATE EXTENSION IF NOT EXISTS pg_stat_statements;
SELECT count(*) FROM pg_stat_statements;`,
        },
        {
          h: 'The queries you will actually run',
          p: '<p><b>Top by total time</b> is the most important view: it shows where the database spends its time overall. A 2 ms query called 10 million times beats a 10-second report run once.</p>',
          code: `-- 1. Biggest total time (what to optimize first)
SELECT calls,
       round(total_exec_time::numeric / 60000, 2)                          AS total_min,
       round(mean_exec_time::numeric, 2)                                   AS mean_ms,
       round(100 * total_exec_time / sum(total_exec_time) OVER (), 1)      AS pct,
       left(regexp_replace(query, '\\s+', ' ', 'g'), 60)                   AS query
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 5;`,
          out: `  calls   | total_min | mean_ms  | pct  |                            query
----------+-----------+----------+------+--------------------------------------------------------------
   912334 |    412.81 |    27.15 | 38.2 | SELECT * FROM orders WHERE status = $1 ORDER BY created_at D
 18233019 |    171.40 |     0.56 | 15.9 | SELECT id, email, name FROM users WHERE id = $1
     1440 |     98.12 |  4088.33 |  9.1 | SELECT date_trunc($1, created_at) AS day, sum(total) FROM or
   210331 |     61.07 |    17.42 |  5.7 | UPDATE sessions SET last_seen = now() WHERE token = $1
       31 |     44.90 | 86903.22 |  4.2 | DELETE FROM events WHERE created_at < $1
(5 rows)`,
          tip: 'The first row: 27 ms average, nearly a million calls, 38% of all database time. One index (e.g. on <code>(status, created_at)</code>) here is worth more than tuning everything else combined.',
        },
        {
          h: 'More angles: slowest, I/O-heaviest, spilling',
          p: '<p>Sort by different columns to find different problems.</p>',
          code: `-- 2. Slowest on average (with enough calls to matter)
SELECT calls, round(mean_exec_time::numeric, 1) AS mean_ms, left(query, 60) AS query
FROM pg_stat_statements WHERE calls > 50
ORDER BY mean_exec_time DESC LIMIT 5;

-- 3. Most data read from outside shared_buffers (I/O heavy)
SELECT calls, shared_blks_read,
       round(100.0 * shared_blks_hit / nullif(shared_blks_hit + shared_blks_read, 0), 1) AS hit_pct,
       left(query, 60) AS query
FROM pg_stat_statements
ORDER BY shared_blks_read DESC LIMIT 5;

-- 4. Spilling to temp files (work_mem too small for them)
SELECT calls, pg_size_pretty(temp_blks_written * 8192) AS temp_written, left(query, 60) AS query
FROM pg_stat_statements WHERE temp_blks_written > 0
ORDER BY temp_blks_written DESC LIMIT 5;

-- 5. Most WAL generated (write-heavy, drives replica lag and backup size)
SELECT calls, pg_size_pretty(wal_bytes) AS wal, left(query, 60) AS query
FROM pg_stat_statements ORDER BY wal_bytes DESC LIMIT 5;

-- Start a fresh measurement window
SELECT pg_stat_statements_reset();`,
          tip: 'The stats are cumulative since the last reset. To compare before/after a deploy, snapshot the view into a table periodically (or use a monitoring tool that does) instead of resetting constantly.',
        },
        {
          h: 'Slow query logging',
          p: '<p>pg_stat_statements tells you <i>which</i> query shapes are expensive, but not the specific parameter values. The server log fills that gap:</p><ul><li><code>log_min_duration_statement = \'250ms\'</code> — log every statement slower than this, with its duration (and parameters, up to <code>log_parameter_max_length</code>).</li><li><code>log_min_duration_sample</code> + <code>log_statement_sample_rate</code> (PG 13+) — log only a sample of moderately slow statements on busy systems.</li><li><code>log_line_prefix</code> — include time, pid, user, database, application name and (PG 14+) <code>%Q</code> query id to join with pg_stat_statements.</li></ul><p>Tools like <b>pgBadger</b> turn these logs into reports.</p>',
          code: `ALTER SYSTEM SET log_min_duration_statement = '250ms';
ALTER SYSTEM SET log_line_prefix = '%m [%p] %q%u@%d app=%a qid=%Q ';
SELECT pg_reload_conf();

-- Per database or role is also possible:
ALTER DATABASE shop SET log_min_duration_statement = '100ms';`,
        },
        {
          h: 'auto_explain: capture the plan of slow queries automatically',
          p: '<p>A query that is slow at 3 a.m. may be fast when you rerun it at 10 a.m. <code>auto_explain</code> logs the <b>actual plan</b> of any statement slower than a threshold, at the moment it ran.</p><ul><li><code>auto_explain.log_min_duration</code> — threshold.</li><li><code>auto_explain.log_analyze</code> — include actual rows/times (adds overhead to <i>all</i> statements; combine with <code>log_timing = off</code> to reduce it).</li><li><code>auto_explain.log_buffers</code>, <code>log_nested_statements</code> (plans inside functions), <code>log_format = json</code>, <code>sample_rate</code>.</li></ul>',
          code: `-- Try it in one session (superuser):
LOAD 'auto_explain';
SET auto_explain.log_min_duration = '200ms';
SET auto_explain.log_analyze = on;
SET auto_explain.log_buffers = on;
SELECT count(*) FROM orders o JOIN customers c ON c.id = o.customer_id;   -- plan appears in the server log

-- Server-wide in postgresql.conf (restart for shared_preload_libraries):
--   shared_preload_libraries = 'pg_stat_statements,auto_explain'
--   auto_explain.log_min_duration = '500ms'
--   auto_explain.log_analyze = on
--   auto_explain.log_timing = off`,
        },
      ],
      gotchas: [
        'Forgetting that <code>shared_preload_libraries</code> needs a <b>restart</b>, not a reload — the extension then errors when queried.',
        'Sorting only by mean time hides the real cost: cheap queries called millions of times usually dominate total load.',
        'Setting <code>log_min_duration_statement = 0</code> on a busy server logs every statement and can overwhelm disk and I/O.',
        'If <code>pg_stat_statements.max</code> is too small for your workload, rarely-run entries get evicted and statistics churn. Check <code>pg_stat_statements_info.dealloc</code>.',
      ],
      tryit: [
        {
          task: 'Enable pg_stat_statements on your local server, run a pgbench workload, and list the top 5 queries by total time.',
          sol: `-- postgresql.conf: shared_preload_libraries = 'pg_stat_statements'; restart
CREATE EXTENSION pg_stat_statements;
-- shell: pgbench -i shop && pgbench -c 4 -T 30 shop
SELECT calls, round(total_exec_time::numeric, 1) AS total_ms, left(query, 70)
FROM pg_stat_statements ORDER BY total_exec_time DESC LIMIT 5;`,
        },
        {
          task: 'Run the same query with three different literal values and confirm they appear as one normalized entry.',
          sol: `SELECT * FROM orders WHERE customer_id = 1;
SELECT * FROM orders WHERE customer_id = 2;
SELECT * FROM orders WHERE customer_id = 3;
SELECT calls, query FROM pg_stat_statements WHERE query LIKE '%customer_id = $1%';`,
        },
        {
          task: 'Use auto_explain in your session to log the plan of any query slower than 50 ms, run a slow query, and find the plan in the server log.',
          sol: `LOAD 'auto_explain';
SET auto_explain.log_min_duration = '50ms';
SET auto_explain.log_analyze = on;
SELECT * FROM orders ORDER BY total DESC LIMIT 10;
-- then look in the log directory: SELECT pg_current_logfile();`,
        },
      ],
      quiz: [
        {
          q: 'Which ordering of pg_stat_statements usually finds the best optimization target first?',
          opts: ['ORDER BY max_exec_time DESC', 'ORDER BY total_exec_time DESC', 'ORDER BY rows DESC', 'ORDER BY queryid'],
          a: 1,
          why: 'Total time = calls × mean. It shows where the database spends most of its time overall.',
        },
        {
          q: 'What does pg_stat_statements do with literal values in queries?',
          opts: ['Stores every distinct literal combination separately', 'Normalizes them to placeholders like $1 so similar queries are grouped', 'Removes the WHERE clause', 'Encrypts them'],
          a: 1,
          why: 'Normalization groups queries that differ only in constants under one queryid.',
        },
        {
          q: 'What is the purpose of auto_explain?',
          opts: ['Automatically creates indexes', 'Logs execution plans of statements slower than a threshold', 'Rewrites slow queries', 'Explains error messages'],
          a: 1,
          why: 'It captures the real plan at the moment a slow statement ran, which is invaluable for intermittent slowness.',
        },
        {
          q: 'After adding pg_stat_statements to shared_preload_libraries, what must you do?',
          opts: ['Run SELECT pg_reload_conf()', 'Restart the server and CREATE EXTENSION', 'Nothing', 'Run VACUUM FULL'],
          a: 1,
          why: 'Preloaded libraries are loaded at server start, so a restart is required; the extension then exposes the view.',
        },
      ],
      keywords: ['pg_stat_statements', 'total_exec_time', 'queryid', 'normalization', 'auto_explain', 'log_min_duration_statement', 'shared_preload_libraries', 'pgBadger'],
      docs: [
        ['pg_stat_statements', 'https://www.postgresql.org/docs/current/pgstatstatements.html'],
        ['auto_explain', 'https://www.postgresql.org/docs/current/auto-explain.html'],
        ['Error Reporting and Logging', 'https://www.postgresql.org/docs/current/runtime-config-logging.html'],
      ],
      related: ['query-tuning', 'explain', 'monitoring', 'extensions'],
    },

    {
      id: 'config-tuning',
      stage: 'perf',
      level: 2,
      e: '🎛️',
      title: 'Configuration tuning — the settings that matter',
      one: 'Postgres ships with very conservative defaults; a dozen settings for memory, I/O cost, WAL/checkpoints, connections and parallelism, sized to your hardware, cover most of the tuning you will ever need.',
      why: 'The defaults are designed to start on a tiny machine, not to run fast on a 64 GB server. Setting the big-ticket items correctly is cheap, low-risk, and often gives more speed than weeks of query tuning.',
      analogy: { e: '🚗', t: 'A new car delivered in “valet mode”: it runs, but slowly and carefully. Tuning is switching to the right driving mode for your road — not rebuilding the engine.' },
      sections: [
        {
          h: 'How settings are changed',
          p: '<p>Settings live in <code>postgresql.conf</code>, plus <code>postgresql.auto.conf</code> which <code>ALTER SYSTEM</code> writes (it wins over postgresql.conf). Each setting has a <b>context</b> that says how it takes effect:</p><ul><li><code>postmaster</code> — needs a <b>restart</b> (e.g. <code>shared_buffers</code>, <code>max_connections</code>, <code>shared_preload_libraries</code>, <code>io_method</code>).</li><li><code>sighup</code> — <b>reload</b> is enough (<code>SELECT pg_reload_conf()</code>).</li><li><code>user</code> / <code>superuser</code> — can also be set per session (<code>SET</code>), per role or per database (<code>ALTER ROLE / DATABASE ... SET</code>).</li></ul>',
          code: `SELECT name, setting, unit, context, pending_restart
FROM pg_settings
WHERE name IN ('shared_buffers', 'work_mem', 'max_wal_size', 'random_page_cost');

-- Everything you have changed from the defaults
SELECT name, setting, source FROM pg_settings
WHERE source NOT IN ('default', 'override') ORDER BY name;`,
          out: `       name       | setting | unit |  context   | pending_restart
------------------+---------+------+------------+-----------------
 max_wal_size     | 1024    | MB   | sighup     | f
 random_page_cost | 4       |      | user       | f
 shared_buffers   | 16384   | 8kB  | postmaster | f
 work_mem         | 4096    | kB   | user       | f
(4 rows)`,
          tip: 'Note the units: <code>shared_buffers</code> 16384 × 8 kB = 128 MB. <code>pending_restart = t</code> means you changed it but haven’t restarted yet.',
        },
        {
          h: 'Memory',
          p: '<ul><li><code>shared_buffers</code> — ~25% of RAM (restart).</li><li><code>effective_cache_size</code> — ~50–75% of RAM; a planner hint, allocates nothing.</li><li><code>work_mem</code> — per sort/hash operation. Start with 16–64 MB for OLTP; raise per role/session for analytics. Watch temp file stats.</li><li><code>maintenance_work_mem</code> — 512 MB–2 GB on large servers (index builds, VACUUM).</li><li><code>autovacuum_work_mem</code> — leave at -1 or set explicitly; multiplied by <code>autovacuum_max_workers</code>.</li><li><code>huge_pages</code> — configure Linux huge pages for shared_buffers over ~8 GB.</li></ul>',
        },
        {
          h: 'Planner costs and I/O',
          p: '<ul><li><code>random_page_cost</code> — default 4 assumes spinning disks. On SSD/NVMe and most cloud volumes use <b>1.1–1.5</b>, so the planner uses indexes more readily.</li><li><code>effective_io_concurrency</code> — how many concurrent reads to issue for prefetching (bitmap heap scans, and in PG 18 more scan types via async I/O). PG 18 raised the default from 1 to <b>16</b>; for SSDs 100–200 is common. <code>maintenance_io_concurrency</code> is the same for maintenance work.</li><li><code>io_combine_limit</code> (PG 17) — largest combined read size (default 128 kB).</li><li><code>io_method</code> (PG 18) — <code>worker</code> (default), <code>io_uring</code> (Linux), or <code>sync</code>; <code>io_workers</code> sets the worker count.</li></ul>',
        },
        {
          h: 'WAL and checkpoints',
          p: '<ul><li><code>max_wal_size</code> — default 1 GB triggers checkpoints too often on busy systems. 4–16 GB (or more) is typical; the goal is that most checkpoints are <i>timed</i>, not <i>requested</i> (see <code>pg_stat_checkpointer</code>).</li><li><code>min_wal_size</code> — WAL kept for recycling, e.g. 1–2 GB.</li><li><code>checkpoint_timeout</code> — 5 min default; 15–30 min reduces full-page writes (but lengthens crash recovery).</li><li><code>checkpoint_completion_target</code> — 0.9 (the default since PG 14) spreads checkpoint I/O.</li><li><code>wal_compression</code> — <code>lz4</code> or <code>zstd</code> (PG 15+) shrinks full-page images; costs a little CPU.</li><li><code>wal_buffers</code> — the automatic value (-1) is fine.</li></ul>',
        },
        {
          h: 'Connections, workers and autovacuum',
          p: '<ul><li><code>max_connections</code> — default 100. Keep it modest (a few hundred at most) and put a <b>pooler</b> in front; thousands of backends hurt throughput and memory.</li><li><code>max_worker_processes</code> (8), <code>max_parallel_workers</code> (8), <code>max_parallel_workers_per_gather</code> (2), <code>max_parallel_maintenance_workers</code> (2) — raise in proportion to CPU cores for analytical workloads.</li><li><code>autovacuum_max_workers</code> (3) — more for many busy tables; <code>autovacuum_vacuum_cost_limit</code> 1000–2000 on SSDs; lower scale factors for big tables.</li><li>Safety nets: <code>statement_timeout</code> and <code>idle_in_transaction_session_timeout</code> per role, <code>lock_timeout</code> for migrations.</li></ul>',
        },
        {
          h: 'A starting point for a 64 GB / 16 vCPU / SSD server',
          p: '<p>Tools like <b>PGTune</b> (pgtune.leopard.in.ua) generate a similar baseline from your RAM, CPUs, disk type and workload. Treat any template as a starting point, then <b>measure</b> with <code>pgbench</code> or your real workload, and change one thing at a time.</p>',
          code: `# postgresql.conf — OLTP baseline, 64 GB RAM, 16 vCPU, NVMe
max_connections = 200                 # with a pooler in front
shared_buffers = 16GB
effective_cache_size = 48GB
work_mem = 32MB
maintenance_work_mem = 2GB
huge_pages = try

random_page_cost = 1.1
effective_io_concurrency = 200

wal_compression = lz4
max_wal_size = 16GB
min_wal_size = 2GB
checkpoint_timeout = 15min
checkpoint_completion_target = 0.9

max_worker_processes = 16
max_parallel_workers = 8
max_parallel_workers_per_gather = 4
max_parallel_maintenance_workers = 4

autovacuum_max_workers = 5
autovacuum_vacuum_cost_limit = 2000

shared_preload_libraries = 'pg_stat_statements'`,
          lang: 'conf',
          tip: 'On Linux also: disable transparent huge pages, keep <code>vm.swappiness</code> low, consider <code>vm.overcommit_memory = 2</code>, and use a filesystem like ext4 or XFS with <code>noatime</code>.',
        },
      ],
      gotchas: [
        'Copying a “high-performance config” with <code>work_mem = 1GB</code> and <code>max_connections = 1000</code> is a recipe for out-of-memory kills.',
        'Editing postgresql.conf when <code>ALTER SYSTEM</code> has set the same parameter does nothing — postgresql.auto.conf wins. Check <code>pg_settings.sourcefile</code>.',
        'Forgetting to restart after changing a <code>postmaster</code>-context setting; check <code>pending_restart</code>.',
        'Managed services (RDS, Cloud SQL, Azure) set some of these for you and lock others; change them through parameter groups/flags, not ALTER SYSTEM.',
      ],
      tryit: [
        {
          task: 'List every setting on your server that differs from the default, with where it was set.',
          sol: `SELECT name, setting, unit, source, sourcefile
FROM pg_settings
WHERE source NOT IN ('default', 'override')
ORDER BY name;`,
        },
        {
          task: 'Set <code>random_page_cost</code> to 1.1 just for your session and see how the plan for a medium-selectivity query changes.',
          sol: `EXPLAIN SELECT * FROM orders WHERE customer_id < 5000;
SET random_page_cost = 1.1;
EXPLAIN SELECT * FROM orders WHERE customer_id < 5000;
RESET random_page_cost;`,
        },
        {
          task: 'Use ALTER SYSTEM to raise <code>max_wal_size</code> to 4GB, reload, and confirm the new value — then find which file it was written to.',
          sol: `ALTER SYSTEM SET max_wal_size = '4GB';
SELECT pg_reload_conf();
SHOW max_wal_size;
SELECT name, setting, sourcefile FROM pg_settings WHERE name = 'max_wal_size';`,
        },
      ],
      quiz: [
        {
          q: 'Which setting change requires a server restart?',
          opts: ['work_mem', 'random_page_cost', 'shared_buffers', 'log_min_duration_statement'],
          a: 2,
          why: 'shared_buffers has context postmaster: shared memory is sized at startup.',
        },
        {
          q: 'Why lower random_page_cost on SSD storage?',
          opts: ['To reduce WAL', 'Random reads on SSDs cost about the same as sequential reads, so indexes should look cheaper to the planner', 'To use less memory', 'It disables sequential scans'],
          a: 1,
          why: 'The default 4.0 models spinning disks. On SSDs, values around 1.1–1.5 reflect reality better.',
        },
        {
          q: 'pg_stat_checkpointer shows far more requested than timed checkpoints. What should you raise?',
          opts: ['checkpoint_completion_target', 'max_wal_size', 'shared_buffers', 'wal_buffers'],
          a: 1,
          why: 'Requested checkpoints happen when max_wal_size worth of WAL has been written before checkpoint_timeout. A larger max_wal_size lets checkpoints be time-driven.',
        },
        {
          q: 'What did PostgreSQL 18 change about effective_io_concurrency?',
          opts: ['It was removed', 'Its default rose from 1 to 16', 'It now requires a restart', 'It only applies to Windows'],
          a: 1,
          why: 'PG 18 raised the default to 16 to make prefetching and async I/O effective out of the box.',
        },
      ],
      keywords: ['postgresql.conf', 'ALTER SYSTEM', 'pg_settings', 'shared_buffers', 'random_page_cost', 'effective_io_concurrency', 'max_wal_size', 'checkpoint_completion_target', 'PGTune'],
      docs: [
        ['Server Configuration', 'https://www.postgresql.org/docs/current/runtime-config.html'],
        ['Query Planning settings', 'https://www.postgresql.org/docs/current/runtime-config-query.html'],
        ['Tuning Your PostgreSQL Server (wiki)', 'https://wiki.postgresql.org/wiki/Tuning_Your_PostgreSQL_Server'],
      ],
      related: ['memory', 'config-files', 'wal', 'connection-pooling'],
    },

    {
      id: 'connection-pooling',
      stage: 'perf',
      level: 2,
      e: '🏊',
      title: 'Connection pooling and PgBouncer',
      one: 'A connection pooler keeps a small set of real database connections open and shares them among many clients, because each Postgres connection is a whole process that is expensive to create and to keep.',
      why: 'Serverless functions, autoscaling app servers and per-thread connections can easily open thousands of connections and bring Postgres to its knees. A pooler is the standard fix — but its transaction mode changes what your app may do with session state.',
      analogy: { e: '🚕', t: 'A taxi rank instead of everyone buying a car: a few cars (server connections) serve a long line of passengers (clients), each riding only as long as they need.' },
      sections: [
        {
          h: 'Why connections are expensive',
          p: '<ul><li><b>A process per connection</b>: each new connection forks a backend, authenticates and builds caches — a few milliseconds, much more with TLS and many catalog objects.</li><li><b>Memory</b>: each backend uses several MB of private memory even when idle, more as its catalog and plan caches grow, plus <code>work_mem</code> when it runs queries.</li><li><b>Contention</b>: more <i>active</i> backends than CPU cores just means waiting, context switches and lock contention. Throughput usually peaks at a small multiple of the core count, then <b>falls</b>.</li><li><b>Idle connections still cost</b>: they hold memory and slots, and every snapshot has to consider every backend (PG 14 made this much cheaper, but not free).</li></ul><p>Look at a typical busy app database: hundreds of connections, almost all idle.</p>',
          code: `SELECT state, count(*)
FROM pg_stat_activity
WHERE backend_type = 'client backend'
GROUP BY state
ORDER BY count(*) DESC;`,
          out: `        state        | count
---------------------+-------
 idle                |   612
 active              |    14
 idle in transaction |     9
(3 rows)`,
          tip: '612 idle connections, 14 doing work. A pooler could serve this load with roughly 20–40 real connections.',
        },
        {
          h: 'Where pooling happens',
          p: '<ul><li><b>In the application</b>: HikariCP (Java), the pool in node-postgres (<code>pg.Pool</code>), psycopg_pool / SQLAlchemy (Python), pgx pool (Go). Every app needs this, but each instance has its own pool — 50 app pods × 20 connections = 1,000 connections.</li><li><b>An external pooler</b> between apps and Postgres: <b>PgBouncer</b> (the classic, single-threaded, very light), <b>PgCat</b> and <b>Odyssey</b> (multi-threaded), <b>Supavisor</b>, cloud offerings like RDS Proxy. Many app instances share one small set of server connections.</li></ul><p>A popular starting point for the number of <i>active</i> server connections is roughly <b>cores × 2</b> (plus a little for I/O waits), then tune by measuring. Much bigger pools usually make things slower, not faster.</p>',
        },
        {
          h: 'PgBouncer pool modes',
          p: '<ul><li><b>Session</b> — a client keeps one server connection until it disconnects. Everything works (it behaves like a direct connection), but you only save connection setup time, not connection count.</li><li><b>Transaction</b> — a client gets a server connection only for the duration of a <b>transaction</b>, then it goes back to the pool. This is where the big wins are: thousands of clients on a few dozen connections. Most production setups use it.</li><li><b>Statement</b> — returned after every statement; multi-statement transactions are forbidden. Rarely used.</li></ul>',
          code: `; /etc/pgbouncer/pgbouncer.ini
[databases]
shop = host=10.0.0.5 port=5432 dbname=shop

[pgbouncer]
listen_addr = 0.0.0.0
listen_port = 6432
auth_type = scram-sha-256
auth_file = /etc/pgbouncer/userlist.txt
pool_mode = transaction
max_client_conn = 5000          ; clients PgBouncer accepts
default_pool_size = 30          ; server connections per (database, user) pair
reserve_pool_size = 5           ; extra connections when clients wait too long
server_idle_timeout = 300
max_prepared_statements = 200   ; PgBouncer 1.21+: protocol-level prepared statements in transaction mode`,
          lang: 'conf',
          tip: 'Apps then connect to port 6432 instead of 5432 — usually the only change needed in the connection string.',
        },
        {
          h: 'Transaction-mode pitfalls',
          p: '<p>In transaction mode, two consecutive transactions from the same client may run on <b>different server connections</b>. Anything that lives in the <i>session</i> breaks or leaks to other clients:</p><ul><li><code>SET</code> (e.g. <code>SET search_path</code>, <code>SET timezone</code>) — leaks to whoever gets that connection next. Use <code>SET LOCAL</code> inside a transaction, or set defaults per role/database.</li><li><b>Session advisory locks</b> — use <code>pg_advisory_xact_lock</code> instead.</li><li><code>LISTEN</code> — needs a dedicated, direct (or session-mode) connection.</li><li><b>Temporary tables</b> and <code>WITH HOLD</code> cursors — survive on the server connection, not your client.</li><li><b>Prepared statements</b> — SQL-level <code>PREPARE</code> doesn’t work. Protocol-level named prepared statements (what most drivers use) work with <b>PgBouncer 1.21+</b> when <code>max_prepared_statements</code> is set; with older versions, disable them in the driver.</li></ul>',
          code: `-- Safe in transaction mode: setting scoped to the transaction
BEGIN;
SET LOCAL statement_timeout = '5s';
SET LOCAL app.tenant_id = '42';
SELECT * FROM invoices;   -- e.g. used by RLS policies via current_setting('app.tenant_id')
COMMIT;`,
        },
        {
          h: 'Watching the pooler',
          p: '<p>PgBouncer has an admin console: connect to the special database <code>pgbouncer</code> and use <code>SHOW</code> commands. The key numbers in <code>SHOW POOLS</code>: <code>cl_active</code> (clients linked to a server connection), <code>cl_waiting</code> (clients <b>waiting</b> for one — should be ~0), <code>sv_active</code>, <code>sv_idle</code>, and <code>maxwait</code> (seconds the oldest client has waited). The output below is trimmed to those columns.</p>',
          code: `psql -h 127.0.0.1 -p 6432 -U pgbouncer_admin pgbouncer
pgbouncer=# SHOW POOLS;
pgbouncer=# SHOW STATS;
pgbouncer=# SHOW CLIENTS;`,
          lang: 'sh',
          out: ` database |  user  | cl_active | cl_waiting | sv_active | sv_idle | sv_used | maxwait | pool_mode
----------+--------+-----------+------------+-----------+---------+---------+---------+-------------
 shop     | app    |      1840 |          0 |        22 |       8 |       0 |       0 | transaction
(1 row)`,
          tip: 'Persistent <code>cl_waiting &gt; 0</code> with a growing <code>maxwait</code> means the pool is too small <i>or</i> transactions are too slow (often idle-in-transaction app code). Check the database side before just enlarging the pool.',
        },
        {
          h: 'Sizing max_connections',
          p: '<p>Add up every pool that can connect: <code>default_pool_size</code> × (database, user) pairs on each PgBouncer, plus direct connections from migrations, cron jobs, monitoring, replication and admins. Keep <code>max_connections</code> a bit above that total, not 10× above it.</p><ul><li><code>superuser_reserved_connections</code> (3) keeps slots for superusers when the server is full.</li><li><code>reserved_connections</code> (PG 16) reserves slots for roles granted <code>pg_use_reserved_connections</code> — e.g. your monitoring user.</li><li><code>idle_session_timeout</code> (PG 14) closes sessions idle too long; <code>idle_in_transaction_session_timeout</code> closes ones stuck in a transaction.</li></ul>',
          code: `SHOW max_connections;
SELECT count(*) AS used,
       current_setting('max_connections')::int AS max,
       round(100.0 * count(*) / current_setting('max_connections')::int, 1) AS pct
FROM pg_stat_activity
WHERE backend_type = 'client backend';`,
          out: ` max_connections
-----------------
 200
(1 row)

 used | max | pct
------+-----+------
   47 | 200 | 23.5
(1 row)`,
        },
      ],
      widget: 'pooling',
      gotchas: [
        'Raising <code>max_connections</code> to 5,000 instead of adding a pooler trades a clear error (“too many clients”) for slow, memory-starved chaos.',
        '<code>SET search_path</code> or <code>SET role</code> through a transaction-mode pooler leaks to other clients. Use <code>SET LOCAL</code> or per-role defaults.',
        'Session-level advisory locks and LISTEN don’t work reliably behind transaction pooling.',
        'Long transactions defeat pooling: a connection held by a slow or idle-in-transaction client can’t serve anyone else.',
        'Serverless platforms that open a connection per invocation need a pooler (or a serverless-aware driver/proxy) even at low traffic.',
      ],
      tryit: [
        {
          task: 'Count your client connections by state, application name and user to see who is holding connections.',
          sol: `SELECT usename, application_name, state, count(*)
FROM pg_stat_activity
WHERE backend_type = 'client backend'
GROUP BY 1, 2, 3
ORDER BY count(*) DESC;`,
        },
        {
          task: 'Measure connection overhead: run pgbench with and without <code>-C</code> (new connection per transaction) and compare TPS.',
          sol: `pgbench -i shop
pgbench -c 8 -T 20 -S shop       # reused connections
pgbench -c 8 -T 20 -S -C shop    # new connection for every transaction`,
        },
        {
          task: 'Install PgBouncer locally (e.g. <code>brew install pgbouncer</code>), configure transaction mode in front of your database, connect through port 6432, and run <code>SHOW POOLS</code> while pgbench runs through it.',
          sol: `# pgbouncer.ini as in the lesson, pointing at localhost:5432
pgbouncer -d /path/to/pgbouncer.ini
pgbench -h 127.0.0.1 -p 6432 -c 50 -T 30 shop
psql -h 127.0.0.1 -p 6432 pgbouncer -c 'SHOW POOLS;'`,
        },
      ],
      quiz: [
        {
          q: 'Why is opening thousands of direct connections to Postgres a problem?',
          opts: ['Postgres limits connections to 100 forever', 'Each connection is a separate process with its own memory, and too many active backends cause contention', 'Connections are encrypted', 'It disables autovacuum'],
          a: 1,
          why: 'The process-per-connection model makes each connection costly, and throughput drops when far more backends than cores are active.',
        },
        {
          q: 'In PgBouncer transaction mode, when is a server connection returned to the pool?',
          opts: ['When the client disconnects', 'At the end of each transaction', 'After every statement, even inside a transaction', 'Every 5 minutes'],
          a: 1,
          why: 'Transaction mode assigns a server connection per transaction, which is what allows huge client counts on few server connections.',
        },
        {
          q: 'Which of these is safe in transaction pooling mode?',
          opts: ['SET search_path = tenant_42', 'pg_advisory_lock(1) ... later pg_advisory_unlock(1)', 'SET LOCAL statement_timeout = \'5s\' inside a transaction', 'LISTEN orders_channel'],
          a: 2,
          why: 'SET LOCAL lasts only until the end of the transaction, so it cannot leak. The others rely on session state.',
        },
        {
          q: 'SHOW POOLS shows cl_waiting = 300 and maxwait growing. What does it mean?',
          opts: ['Everything is healthy', 'Clients are queuing for server connections: the pool is too small or transactions are too slow', 'Postgres is down', 'TLS is misconfigured'],
          a: 1,
          why: 'Waiting clients mean demand exceeds available server connections; check for slow or idle-in-transaction work before enlarging the pool.',
        },
      ],
      keywords: ['connection pooling', 'PgBouncer', 'transaction mode', 'session mode', 'max_connections', 'pool size', 'prepared statements', 'SET LOCAL', 'cl_waiting'],
      docs: [
        ['PgBouncer configuration', 'https://www.pgbouncer.org/config.html'],
        ['Connections and Authentication settings', 'https://www.postgresql.org/docs/current/runtime-config-connection.html'],
      ],
      related: ['architecture', 'app-integration', 'config-tuning', 'locks'],
    },

    {
      id: 'partitioning',
      stage: 'perf',
      level: 3,
      e: '🧩',
      title: 'Table partitioning',
      one: 'Declarative partitioning splits one big logical table into smaller physical tables by a key (a date range, a list of values, or a hash), so queries can skip irrelevant partitions and old data can be dropped instantly.',
      why: 'For very large, time-based tables, partitioning turns “delete last year’s data” from a multi-hour, bloat-producing DELETE into an instant DROP, and keeps indexes and vacuum work per partition manageable. Done wrongly, it makes every query slower — so know when it helps.',
      analogy: { e: '🗄️', t: 'A filing cabinet with one drawer per month. Looking for March? Open one drawer. Throwing out 2023? Pull out those drawers and recycle them — no need to sift through every folder.' },
      sections: [
        {
          h: 'The idea and the three strategies',
          p: '<p>A <b>partitioned table</b> is a parent that holds no rows itself. Rows live in <b>partitions</b> — ordinary tables attached to it — chosen by the <b>partition key</b>:</p><ul><li><b>RANGE</b> — contiguous ranges, almost always time: one partition per day, week or month.</li><li><b>LIST</b> — explicit values: per region, per tenant tier, per status.</li><li><b>HASH</b> — rows spread evenly over N partitions by a hash of the key; for splitting a huge table with no natural range.</li></ul><p>Inserts are routed automatically, queries go to the parent, and partitions can be sub-partitioned.</p>',
        },
        {
          h: 'Range partitioning by month',
          p: '<p>Range bounds are <b>inclusive at the start and exclusive at the end</b> (<code>FROM (\'2026-10-01\') TO (\'2026-11-01\')</code>), so adjacent partitions don’t overlap. A <b>DEFAULT</b> partition can catch rows that fit nowhere else, but it has costs: attaching a new partition must scan it, and <code>DETACH ... CONCURRENTLY</code> is not allowed while one exists. Many teams skip it and simply create partitions well ahead of time.</p>',
          code: `CREATE TABLE events (
  id         bigserial,
  created_at timestamptz NOT NULL,
  user_id    bigint NOT NULL,
  kind       text NOT NULL,
  payload    jsonb,
  PRIMARY KEY (id, created_at)          -- must include the partition key
) PARTITION BY RANGE (created_at);

CREATE TABLE events_2026_09 PARTITION OF events FOR VALUES FROM ('2026-09-01') TO ('2026-10-01');
CREATE TABLE events_2026_10 PARTITION OF events FOR VALUES FROM ('2026-10-01') TO ('2026-11-01');
CREATE TABLE events_2026_11 PARTITION OF events FOR VALUES FROM ('2026-11-01') TO ('2026-12-01');
-- Optional catch-all (see the caveats above):
-- CREATE TABLE events_default PARTITION OF events DEFAULT;

CREATE INDEX ON events (user_id, created_at);   -- created on every partition automatically

INSERT INTO events (created_at, user_id, kind)
VALUES ('2026-10-17 10:00+00', 42, 'login'), ('2026-09-03 08:30+00', 7, 'signup');

SELECT tableoid::regclass AS partition, id, created_at, kind FROM events;`,
          out: `   partition    | id |       created_at       |  kind
----------------+----+------------------------+--------
 events_2026_09 |  2 | 2026-09-03 08:30:00+00 | signup
 events_2026_10 |  1 | 2026-10-17 10:00:00+00 | login
(2 rows)`,
          tip: 'Identity columns (<code>GENERATED ... AS IDENTITY</code>) on partitioned tables need PG 17+. <code>bigserial</code>, used here, works on every version.',
        },
        {
          h: 'List and hash partitioning',
          p: '<p>List partitions name their values; hash partitions use <code>MODULUS</code> and <code>REMAINDER</code>.</p>',
          code: `CREATE TABLE customers_by_region (
  id bigint, region text NOT NULL, name text
) PARTITION BY LIST (region);
CREATE TABLE customers_emea PARTITION OF customers_by_region FOR VALUES IN ('EU', 'UK', 'AE');
CREATE TABLE customers_amer PARTITION OF customers_by_region FOR VALUES IN ('US', 'CA', 'BR');

CREATE TABLE sessions_hashed (
  token text NOT NULL, user_id bigint, data jsonb
) PARTITION BY HASH (token);
CREATE TABLE sessions_h0 PARTITION OF sessions_hashed FOR VALUES WITH (MODULUS 4, REMAINDER 0);
CREATE TABLE sessions_h1 PARTITION OF sessions_hashed FOR VALUES WITH (MODULUS 4, REMAINDER 1);
CREATE TABLE sessions_h2 PARTITION OF sessions_hashed FOR VALUES WITH (MODULUS 4, REMAINDER 2);
CREATE TABLE sessions_h3 PARTITION OF sessions_hashed FOR VALUES WITH (MODULUS 4, REMAINDER 3);

SELECT relid, parentrelid, isleaf, level FROM pg_partition_tree('customers_by_region');`,
          out: `        relid        |     parentrelid     | isleaf | level
---------------------+---------------------+--------+-------
 customers_by_region |                     | f      |     0
 customers_emea      | customers_by_region | t      |     1
 customers_amer      | customers_by_region | t      |     1
(3 rows)`,
        },
        {
          h: 'Partition pruning',
          p: '<p>The main query-time benefit: when the WHERE clause constrains the partition key, the planner <b>prunes</b> partitions that can’t contain matching rows.</p><ul><li><b>Plan-time pruning</b> with constants: pruned partitions don’t appear in the plan at all.</li><li><b>Run-time pruning</b> with parameters, <code>now()</code>, or values from a join: the plan lists all partitions but EXPLAIN ANALYZE shows <code>Subplans Removed: N</code> or <code>(never executed)</code>.</li></ul><p>Pruning only works when the query filters on the <b>partition key itself</b>. A query by <code>user_id</code> alone must visit every partition (each one’s index, at least).</p>',
          code: `EXPLAIN SELECT count(*) FROM events
WHERE created_at >= '2026-10-01' AND created_at < '2026-10-08';

EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF)
SELECT count(*) FROM events
WHERE created_at > now() - interval '1 day' AND created_at <= now();`,
          out: `                                         QUERY PLAN
--------------------------------------------------------------------------------------------
 Aggregate  (cost=37.12..37.13 rows=1 width=8)
   ->  Seq Scan on events_2026_10 events  (cost=0.00..36.75 rows=147 width=0)
         Filter: ((created_at >= '2026-10-01 00:00:00+00'::timestamp with time zone) AND (created_at < '2026-10-08 00:00:00+00'::timestamp with time zone))
(3 rows)

                               QUERY PLAN
------------------------------------------------------------------------
 Aggregate (actual rows=1.00 loops=1)
   ->  Append (actual rows=1.00 loops=1)
         Subplans Removed: 2
         ->  Seq Scan on events_2026_10 events_1 (actual rows=1.00 loops=1)
               Filter: ((created_at <= now()) AND (created_at > (now() - '1 day'::interval)))
 Planning Time: 0.402 ms
 Execution Time: 0.081 ms`,
          tip: 'Check <code>enable_partition_pruning</code> is on (the default). <code>enable_partitionwise_join</code> and <code>enable_partitionwise_aggregate</code> (off by default) let joins and aggregates run per partition when both sides are partitioned the same way.',
        },
        {
          h: 'Indexes, constraints and keys',
          p: '<ul><li><code>CREATE INDEX</code> on the parent creates a matching index on every partition (and on future ones).</li><li><b>Unique constraints and primary keys must include all partition key columns</b> — each partition can only enforce uniqueness within itself. There are no global indexes.</li><li>Foreign keys <i>from</i> and <i>to</i> partitioned tables are supported (to them since PG 12).</li><li><code>CREATE INDEX CONCURRENTLY</code> can’t be run on the parent. Instead: create the parent index with <code>ON ONLY</code> (invalid at first), build each partition’s index concurrently, then <code>ALTER INDEX ... ATTACH PARTITION</code> each; the parent index becomes valid when all are attached.</li></ul>',
          code: `CREATE INDEX events_kind_idx ON ONLY events (kind);                      -- parent only, invalid for now
CREATE INDEX CONCURRENTLY events_2026_10_kind_idx ON events_2026_10 (kind);
ALTER INDEX events_kind_idx ATTACH PARTITION events_2026_10_kind_idx;
-- ...repeat for each partition; events_kind_idx turns valid after the last one`,
        },
        {
          h: 'Partition lifecycle: create ahead, detach and drop old',
          p: '<p>Range-partitioned tables need maintenance: create future partitions <b>before</b> data arrives (otherwise rows go to DEFAULT, or inserts fail without one), and remove old ones.</p><ul><li><code>DETACH PARTITION ... CONCURRENTLY</code> (PG 14+) detaches without blocking queries; the detached table can be archived, dumped, or dropped.</li><li><code>DROP TABLE events_2025_01</code> deletes a month instantly — no DELETE, no dead tuples, no VACUUM.</li><li><code>ATTACH PARTITION</code> of an existing table scans it to verify the bounds unless a matching <code>CHECK</code> constraint already proves them — add the constraint first (validated without heavy locks) and attaching is near-instant.</li><li>Automate with <b>pg_partman</b> (often with <b>pg_cron</b>) or your own scheduled job.</li></ul>',
          code: `-- Retire the oldest month
ALTER TABLE events DETACH PARTITION events_2026_09 CONCURRENTLY;
DROP TABLE events_2026_09;

-- Bring in a pre-loaded table cheaply
CREATE TABLE events_2026_12 (LIKE events INCLUDING DEFAULTS INCLUDING CONSTRAINTS);
ALTER TABLE events_2026_12 ADD CONSTRAINT events_2026_12_bounds
  CHECK (created_at >= '2026-12-01' AND created_at < '2027-01-01');
-- ...bulk load data...
ALTER TABLE events ATTACH PARTITION events_2026_12 FOR VALUES FROM ('2026-12-01') TO ('2027-01-01');`,
          tip: 'If you do use a DEFAULT partition: attaching a new partition must scan the default to make sure none of its rows belong to the new range, and <code>DETACH PARTITION ... CONCURRENTLY</code> is refused while a default partition exists (use a plain DETACH, which takes a stronger lock).',
        },
        {
          h: 'When partitioning helps — and when it hurts',
          p: '<p><b>Good reasons:</b></p><ul><li>Data retention: regularly dropping old time ranges.</li><li>Very large tables (hundreds of GB+) where most queries hit a recent slice: smaller indexes stay cached, vacuum and index rebuilds are per partition.</li><li>Bulk loading into a fresh partition, then attaching it.</li></ul><p><b>Reasons it can hurt:</b></p><ul><li>Queries that don’t filter on the partition key now visit every partition — often slower than one big table with a good index.</li><li>Planning time and lock overhead grow with the number of partitions a query touches. Hundreds to a few thousand partitions are workable in modern versions; far more is asking for trouble. (PG 18 made the fast-path lock table scale with <code>max_locks_per_transaction</code>, which helps queries touching many partitions.)</li><li>No global unique constraints: “email unique across all partitions” is impossible unless email is the key.</li></ul><p>Rule of thumb: don’t partition a 10 GB table for speed — index it. Partition when you need lifecycle management or the table is truly huge.</p>',
        },
      ],
      widget: 'partition',
      gotchas: [
        'Forgetting to create next month’s partition: inserts fail with “no partition of relation found for row” (or silently pile into a DEFAULT partition). Automate creation well ahead.',
        'A primary key that doesn’t include the partition key is rejected: <code>unique constraint on partitioned table must include all partitioning columns</code>.',
        'Wrapping the partition key in a function (<code>WHERE date(created_at) = ...</code>) prevents pruning — use ranges on the bare column.',
        'Updating a row’s partition key moves it to another partition (delete + insert under the hood) — fine occasionally, costly if frequent.',
        'Too many tiny partitions (e.g. hourly for years) inflate planning time and memory for every query.',
      ],
      tryit: [
        {
          task: 'Create the monthly <code>events</code> table above, insert 300,000 rows spread over three months with <code>generate_series</code>, and count rows per partition.',
          sol: `INSERT INTO events (created_at, user_id, kind)
SELECT timestamptz '2026-09-01' + random() * interval '90 days',
       (random() * 10000)::int, 'click'
FROM generate_series(1, 300000);

SELECT tableoid::regclass AS partition, count(*)
FROM events GROUP BY 1 ORDER BY 1;`,
        },
        {
          task: 'Compare EXPLAIN for a query filtering on <code>created_at</code> versus one filtering only on <code>user_id</code>. How many partitions does each touch?',
          sol: `EXPLAIN SELECT count(*) FROM events WHERE created_at >= '2026-10-01' AND created_at < '2026-10-02';
EXPLAIN SELECT count(*) FROM events WHERE user_id = 42;   -- every partition`,
        },
        {
          task: 'Retire the oldest partition with DETACH CONCURRENTLY and drop it; then add a partition for December 2026.',
          sol: `ALTER TABLE events DETACH PARTITION events_2026_09 CONCURRENTLY;
DROP TABLE events_2026_09;
CREATE TABLE events_2026_12 PARTITION OF events FOR VALUES FROM ('2026-12-01') TO ('2027-01-01');`,
        },
      ],
      quiz: [
        {
          q: 'A range partition is declared FOR VALUES FROM (\'2026-10-01\') TO (\'2026-11-01\'). Where does a row with created_at = \'2026-11-01 00:00\' go?',
          opts: ['Into this partition', 'Into the November partition (upper bound is exclusive)', 'It is rejected', 'Into both'],
          a: 1,
          why: 'Range bounds include the lower and exclude the upper value, so adjacent partitions never overlap.',
        },
        {
          q: 'What is the main requirement for partition pruning?',
          opts: ['The table must have a DEFAULT partition', 'The query must filter on the partition key (without wrapping it in a function)', 'enable_seqscan must be off', 'The table must use hash partitioning'],
          a: 1,
          why: 'Pruning compares the WHERE clause with partition bounds, which only works for conditions on the key itself.',
        },
        {
          q: 'Why must a primary key on a partitioned table include the partition key?',
          opts: ['It is a syntax rule with no reason', 'Uniqueness is enforced per partition; with the key included, duplicates can only collide within one partition', 'To speed up inserts', 'Because hash partitioning requires it'],
          a: 1,
          why: 'There are no global indexes, so uniqueness is only guaranteed if equal keys must land in the same partition.',
        },
        {
          q: 'Which is the best way to delete a whole month of old data in a monthly partitioned table?',
          opts: ['A DELETE of that month’s rows with a WHERE on created_at', 'TRUNCATE events', 'DETACH (CONCURRENTLY) and DROP that month’s partition', 'VACUUM FULL events'],
          a: 2,
          why: 'Dropping a partition is instant and creates no dead tuples. TRUNCATE on the parent would delete everything.',
        },
      ],
      keywords: ['PARTITION BY RANGE', 'LIST', 'HASH', 'partition pruning', 'DEFAULT partition', 'ATTACH PARTITION', 'DETACH CONCURRENTLY', 'pg_partman', 'partition key'],
      docs: [
        ['Table Partitioning', 'https://www.postgresql.org/docs/current/ddl-partitioning.html'],
        ['CREATE TABLE (PARTITION BY)', 'https://www.postgresql.org/docs/current/sql-createtable.html'],
      ],
      related: ['create-table', 'maintenance', 'timescale-citus', 'query-tuning'],
    },

    {
      id: 'parallel-query',
      stage: 'perf',
      level: 2,
      e: '👥',
      title: 'Parallel query and JIT',
      one: 'For big scans, joins and aggregates, Postgres can split one query across several worker processes that each handle part of the data, and can compile hot expressions to machine code with JIT.',
      why: 'Parallelism can make large reports several times faster on a multi-core server — or quietly do nothing because a function isn’t marked parallel safe or no workers are free. JIT can help heavy analytics but often hurts short OLTP queries. Knowing the knobs lets you get the benefit without the surprises.',
      analogy: { e: '🧑‍🤝‍🧑', t: 'Counting votes: instead of one person counting every ballot, the head counter (leader) hands stacks to helpers, each counts their stack, and the leader adds up the subtotals.' },
      sections: [
        {
          h: 'How a parallel plan works',
          p: '<p>When the planner thinks it pays off, it inserts a <b>Gather</b> (or <b>Gather Merge</b>, which keeps sorted order) node. Below it, the plan runs in the <b>leader</b> backend and in several <b>parallel workers</b> (background processes) at the same time. Each process handles part of the input — a <b>Parallel Seq Scan</b> hands out blocks of the table to whoever asks next — and Gather collects the results.</p><p>Aggregates run in two stages: each process computes a <b>Partial Aggregate</b>, and a <b>Finalize Aggregate</b> above Gather combines them.</p>',
          code: `EXPLAIN (ANALYZE)
SELECT count(*) FROM page_views;      -- 10 million rows from the index-types lesson`,
          out: `                                                                 QUERY PLAN
-----------------------------------------------------------------------------------------------------------------------------------------------
 Finalize Aggregate  (cost=116789.55..116789.56 rows=1 width=8) (actual time=318.402..320.880 rows=1.00 loops=1)
   Buffers: shared hit=2112 read=61594
   ->  Gather  (cost=116789.33..116789.54 rows=2 width=8) (actual time=318.231..320.861 rows=3.00 loops=1)
         Workers Planned: 2
         Workers Launched: 2
         Buffers: shared hit=2112 read=61594
         ->  Partial Aggregate  (cost=115789.33..115789.34 rows=1 width=8) (actual time=315.440..315.441 rows=1.00 loops=3)
               Buffers: shared hit=2112 read=61594
               ->  Parallel Seq Scan on page_views  (cost=0.00..105372.67 rows=4166667 width=0) (actual time=0.031..201.998 rows=3333333.33 loops=3)
                     Buffers: shared hit=2112 read=61594
 Planning Time: 0.071 ms
 Execution Time: 320.931 ms
(12 rows)`,
          tip: '<code>loops=3</code> = leader + 2 workers, each producing about a third of the rows. <b>Workers Launched</b> lower than <b>Workers Planned</b> means the worker pool was exhausted at that moment.',
        },
        {
          h: 'The settings',
          p: '<ul><li><code>max_worker_processes</code> (8) — total background worker slots for everything (parallel workers, logical replication, extensions). Restart required.</li><li><code>max_parallel_workers</code> (8) — how many of those may be used for parallel queries at once.</li><li><code>max_parallel_workers_per_gather</code> (2) — workers per Gather node. 0 disables parallel query.</li><li><code>max_parallel_maintenance_workers</code> (2) — for CREATE INDEX and VACUUM.</li><li><code>min_parallel_table_scan_size</code> (8 MB), <code>min_parallel_index_scan_size</code> (512 kB) — smaller relations aren’t parallelized. The number of workers grows with table size (roughly one more each time the size triples).</li><li><code>parallel_setup_cost</code> (1000) and <code>parallel_tuple_cost</code> (0.1) — planner costs for starting workers and passing rows to the leader.</li></ul>',
          code: `SET max_parallel_workers_per_gather = 4;          -- this session
ALTER TABLE page_views SET (parallel_workers = 6); -- override the size-based guess for one table

EXPLAIN SELECT page_id, count(*) FROM page_views GROUP BY page_id;`,
        },
        {
          h: 'What can and can’t run in parallel',
          p: '<p><b>Parallel-aware operations</b> include sequential, index, index-only and bitmap heap scans; hash joins (with a shared <b>Parallel Hash</b>), nested loops and merge joins; aggregates; <code>Append</code> over partitions; and <code>UNION ALL</code>.</p><p><b>No parallelism when:</b></p><ul><li>The query <b>writes</b> data — except <code>CREATE TABLE ... AS</code>, <code>SELECT INTO</code>, <code>CREATE MATERIALIZED VIEW</code> and <code>REFRESH MATERIALIZED VIEW</code>, whose SELECT part can be parallel.</li><li>It calls a function marked <code>PARALLEL UNSAFE</code> — <b>the default for user-defined functions</b>. Mark functions <code>PARALLEL SAFE</code> when they only read data and have no side effects.</li><li>It runs through a cursor or a PL/pgSQL <code>FOR</code> loop that may be suspended.</li><li>The tables are small, or a LIMIT makes a serial plan cheaper.</li><li>All worker slots are busy (Workers Launched: 0 — the leader does all the work alone).</li></ul>',
          code: `-- User functions default to PARALLEL UNSAFE, which blocks parallel plans
CREATE FUNCTION net_amount(total numeric) RETURNS numeric
LANGUAGE sql IMMUTABLE PARALLEL SAFE
AS $$ SELECT total / 1.05 $$;

SELECT proname, proparallel FROM pg_proc WHERE proname = 'net_amount';   -- s = safe, r = restricted, u = unsafe`,
          out: `  proname   | proparallel
------------+-------------
 net_amount | s
(1 row)`,
        },
        {
          h: 'Parallel maintenance',
          p: '<ul><li><code>CREATE INDEX</code> builds B-tree indexes in parallel (PG 11+), <b>BRIN</b> since PG 17 and <b>GIN</b> since PG 18, using up to <code>max_parallel_maintenance_workers</code>.</li><li><code>VACUUM (PARALLEL n)</code> processes a table’s <b>indexes</b> in parallel (PG 13+); autovacuum does not use this.</li><li><code>pg_dump -j</code> / <code>pg_restore -j</code> parallelize across tables (client-side, separate connections).</li></ul>',
          code: `SET max_parallel_maintenance_workers = 4;
SET maintenance_work_mem = '2GB';
CREATE INDEX page_views_page_idx ON page_views (page_id);

VACUUM (PARALLEL 4, VERBOSE) orders;`,
        },
        {
          h: 'JIT compilation',
          p: '<p>If Postgres was built with LLVM support, <b>JIT</b> (just-in-time compilation) can compile WHERE-clause expressions, projections and tuple deforming into native code. It’s <code>on</code> by default (PG 12+) but only kicks in for queries whose estimated cost exceeds <code>jit_above_cost</code> (100,000); inlining and heavy optimization start at <code>jit_inline_above_cost</code> / <code>jit_optimize_above_cost</code> (500,000).</p><p>Compilation itself costs tens to hundreds of milliseconds. For long analytical queries over millions of rows that pays off; for a 50 ms query that the planner <i>overestimated</i>, JIT can make it several times slower. Many OLTP deployments set <code>jit = off</code> or raise the thresholds. Check the JIT section at the bottom of EXPLAIN ANALYZE:</p>',
          code: `EXPLAIN (ANALYZE, COSTS OFF)
SELECT sum(total * 1.05) FROM orders WHERE total > 10;`,
          out: ` ...
 Planning Time: 0.093 ms
 JIT:
   Functions: 6
   Options: Inlining false, Optimization false, Expressions true, Deforming true
   Timing: Generation 0.812 ms (Deform 0.301 ms), Inlining 0.000 ms, Optimization 0.402 ms, Emission 6.871 ms, Total 8.085 ms
 Execution Time: 141.330 ms`,
          tip: 'If JIT “Total” time is a big share of execution time across many queries (also visible as <code>jit_*_time</code> columns in pg_stat_statements), raise <code>jit_above_cost</code> or turn JIT off for that workload: <code>ALTER ROLE app SET jit = off;</code>.',
        },
      ],
      gotchas: [
        'User-defined functions are <code>PARALLEL UNSAFE</code> by default; one such call in a query silently disables parallelism for the whole query.',
        'Parallel workers each get their own <code>work_mem</code>, so a parallel hash join can use several times the memory you expect.',
        'Under heavy concurrency, parallelism can hurt total throughput: workers compete with other sessions for CPU. OLTP systems often keep <code>max_parallel_workers_per_gather</code> low.',
        'JIT can make medium queries slower because compile time is spent up front; watch the JIT timing block.',
      ],
      tryit: [
        {
          task: 'Run EXPLAIN ANALYZE on <code>SELECT count(*) FROM page_views</code> with <code>max_parallel_workers_per_gather</code> set to 0, 2 and 4, and compare execution times.',
          sol: `SET max_parallel_workers_per_gather = 0; EXPLAIN ANALYZE SELECT count(*) FROM page_views;
SET max_parallel_workers_per_gather = 2; EXPLAIN ANALYZE SELECT count(*) FROM page_views;
SET max_parallel_workers_per_gather = 4; EXPLAIN ANALYZE SELECT count(*) FROM page_views;
RESET max_parallel_workers_per_gather;`,
        },
        {
          task: 'Create a SQL function without a parallel label, use it in a WHERE clause on <code>page_views</code>, and check whether the plan is parallel. Then mark it PARALLEL SAFE and compare.',
          sol: `CREATE FUNCTION is_even(n int) RETURNS boolean LANGUAGE plpgsql IMMUTABLE AS $$ BEGIN RETURN n % 2 = 0; END $$;
EXPLAIN SELECT count(*) FROM page_views WHERE is_even(page_id);   -- no Gather
ALTER FUNCTION is_even(int) PARALLEL SAFE;
EXPLAIN SELECT count(*) FROM page_views WHERE is_even(page_id);   -- Gather appears`,
        },
        {
          task: 'Compare a heavy aggregate with <code>jit = on</code> and <code>jit = off</code>, and read the JIT timing block.',
          sol: `SET jit = on;  EXPLAIN (ANALYZE) SELECT page_id, sum(id * 2), avg(id) FROM page_views GROUP BY page_id;
SET jit = off; EXPLAIN (ANALYZE) SELECT page_id, sum(id * 2), avg(id) FROM page_views GROUP BY page_id;
RESET jit;`,
        },
      ],
      quiz: [
        {
          q: 'In a parallel plan with Workers Launched: 2, why does the Parallel Seq Scan show loops=3?',
          opts: ['The table was scanned three times', 'The leader also participates, so three processes each scan part of the table', 'It is a planner bug', 'Three partitions were scanned'],
          a: 1,
          why: 'By default the leader participates (parallel_leader_participation = on), so leader + 2 workers = 3 loops, each covering part of the table.',
        },
        {
          q: 'What is the default parallel safety of a user-defined function?',
          opts: ['PARALLEL SAFE', 'PARALLEL RESTRICTED', 'PARALLEL UNSAFE', 'It is inferred automatically'],
          a: 2,
          why: 'Functions default to PARALLEL UNSAFE, which prevents a parallel plan. Mark side-effect-free functions PARALLEL SAFE.',
        },
        {
          q: 'Which statement can use a parallel plan for its query part?',
          opts: ['UPDATE orders SET ...', 'DELETE FROM orders ...', 'CREATE TABLE summary AS SELECT ...', 'INSERT INTO orders VALUES (...)'],
          a: 2,
          why: 'CREATE TABLE AS (and SELECT INTO, materialized view creation/refresh) can run their SELECT in parallel; ordinary DML cannot.',
        },
        {
          q: 'When does JIT compilation kick in by default?',
          opts: ['For every query', 'When the query’s estimated cost exceeds jit_above_cost (100,000)', 'Only for functions written in C', 'Only on replicas'],
          a: 1,
          why: 'JIT is cost-based: only queries the planner considers expensive get compiled, with more aggressive optimization above 500,000.',
        },
      ],
      keywords: ['parallel query', 'Gather', 'Parallel Seq Scan', 'Partial Aggregate', 'max_parallel_workers_per_gather', 'PARALLEL SAFE', 'parallel index build', 'JIT', 'jit_above_cost'],
      docs: [
        ['Parallel Query', 'https://www.postgresql.org/docs/current/parallel-query.html'],
        ['Just-in-Time Compilation (JIT)', 'https://www.postgresql.org/docs/current/jit.html'],
      ],
      related: ['explain', 'config-tuning', 'functions-sql', 'index-types'],
    },
  ]);
})(window.SD);
