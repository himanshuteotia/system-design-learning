// Postgres lessons — 🚀 Onboarding (start) and 🧱 SQL foundations (sql).
(function (SD) {
  'use strict';
  SD.pgAdd([

    // ───────────────────────────── start ─────────────────────────────

    {
      id: 'what-is-postgres',
      stage: 'start',
      level: 1,
      e: '🐘',
      title: 'What PostgreSQL is (and why everyone uses it)',
      one: 'PostgreSQL is a free, open-source relational database server that stores your data in tables and lets many apps read and change it safely with SQL.',
      why: 'Postgres is the default database for a huge share of new projects, from tiny side projects to banks. Knowing what it is good and bad at helps you decide <b>when</b> to use it and what to watch out for before you hit problems in production.',
      analogy: { e: '🏦', t: 'Postgres is like a bank vault with a very strict clerk. You hand the clerk a request in SQL; the clerk checks the rules, writes everything in a ledger first so nothing is lost, and lets many customers work at once without seeing each other’s half-finished business.' },
      sections: [
        {
          h: 'The one-minute picture',
          p: '<p><b>PostgreSQL</b> (say “post-gres-Q-L”, or just “Postgres”) is a <b>relational database management system</b>: it stores data as rows in tables, enforces rules on that data, and answers questions written in <b>SQL</b>.</p><p>It runs as a <b>server</b>. Your app, the <code>psql</code> terminal, or a GUI are <b>clients</b> that connect to it, usually on port <code>5432</code>. Every connection gets its own server process, and the server makes sure that concurrent work stays correct.</p><ul><li><b>ACID</b> transactions: changes are all-or-nothing (Atomic), always obey your rules (Consistent), don’t see each other’s half-done work (Isolated), and survive crashes once committed (Durable).</li><li><b>MVCC</b> (multi-version concurrency control): readers never block writers and writers never block readers.</li><li><b>Extensible</b>: you can add data types, functions, index types and whole features (extensions) without forking the database.</li></ul>',
          code: `SELECT version();
SHOW server_version;`,
          out: ` server_version
----------------
 17.6
(1 row)`,
          tip: '<code>SELECT version();</code> prints the full build string (OS, compiler). <code>SHOW server_version_num;</code> gives a number like <code>170006</code> that is easy to compare in scripts.',
        },
        {
          h: 'A short history',
          p: '<ul><li><b>1986</b> — Professor Michael Stonebraker starts the <b>POSTGRES</b> project at UC Berkeley as the successor to his earlier Ingres database (“post-Ingres”). It used its own query language, PostQUEL.</li><li><b>1994–95</b> — two students, Andrew Yu and Jolly Chen, replace PostQUEL with SQL and release <b>Postgres95</b>.</li><li><b>1996</b> — renamed <b>PostgreSQL</b> to show the SQL support; version numbering restarts at 6.0.</li><li><b>Today</b> — developed by the <b>PostgreSQL Global Development Group</b>, a community of volunteers and companies. No single company owns it, so it cannot be bought, closed, or relicensed.</li></ul><p>It ships under the <b>PostgreSQL License</b>, a short permissive licence similar to BSD/MIT: you can use it commercially, embed it, and modify it for free.</p>',
        },
        {
          h: 'Why it’s so popular',
          p: '<ul><li><b>Reliable</b>: decades of hardening. It writes every change to a write-ahead log (WAL) before touching data files, so a power cut doesn’t corrupt committed data.</li><li><b>Standards-friendly SQL</b>: window functions, CTEs, <code>MERGE</code>, <code>JSON_TABLE</code>, lateral joins, and a strict type system.</li><li><b>Rich data types</b>: <code>jsonb</code>, arrays, ranges, <code>uuid</code>, <code>inet</code>, geometric types, full-text search, and your own custom types.</li><li><b>Extensions</b>: PostGIS (maps and geo), pgvector (AI embeddings), TimescaleDB (time series), Citus (sharding), pg_stat_statements (query stats) and many more.</li><li><b>Everywhere</b>: every cloud offers managed Postgres (RDS, Aurora, Cloud SQL, AlloyDB, Azure, Supabase, Neon…). Many “new” databases also speak the Postgres wire protocol.</li></ul><p>Since 2023 it has been the most-used database in the Stack Overflow Developer Survey.</p>',
        },
        {
          h: 'What it’s great at — and where it struggles',
          p: '<p><b>Great at:</b></p><ul><li>Transactional apps (OLTP): users, orders, payments, inventory — anything where correctness matters.</li><li>Mixed workloads: relational data <i>plus</i> JSON documents, geo data, full-text search, vectors — in one database.</li><li>Complex queries: joins across many tables, analytics with window functions, reporting.</li></ul><p><b>Weaker at / needs care:</b></p><ul><li><b>Many connections</b>: one OS process per connection means thousands of direct connections hurt. Use a pooler like PgBouncer.</li><li><b>Update-heavy tables</b>: MVCC leaves old row versions behind (“dead tuples”). <b>VACUUM</b> (usually autovacuum) must clean them up, or tables bloat.</li><li><b>Horizontal write scaling</b>: one primary takes all writes. Sharding needs Citus or app-level work.</li><li><b>Huge analytical scans</b>: it is a row store. Columnar warehouses (ClickHouse, BigQuery, DuckDB) are much faster for scanning billions of rows.</li><li><b>Major version upgrades</b> need a tool (<code>pg_upgrade</code>, dump/restore, or logical replication) — not just a package update.</li></ul>',
        },
        {
          h: 'Versions and the release cycle',
          p: '<p>Since version 10, numbers are <code>MAJOR.MINOR</code>: in <code>17.6</code>, <b>17</b> is the major version and <b>6</b> is the sixth bug-fix release. (Before 10, the major was two numbers: <code>9.6</code>.)</p><ul><li>A new <b>major</b> version ships every autumn (PG 17 in Sept 2024, PG 18 in Sept 2025). Majors can change the on-disk format, so upgrading needs <code>pg_upgrade</code> or similar.</li><li><b>Minor</b> releases come out roughly every three months with bug and security fixes only. Upgrading is “install new binaries, restart”. Always run the latest minor.</li><li>Each major is supported for <b>5 years</b>.</li></ul>',
          code: `SHOW server_version_num;   -- 170006 means 17.6
SELECT current_setting('server_version_num')::int >= 170000 AS is_pg17_or_newer;`,
          out: ` is_pg17_or_newer
------------------
 t
(1 row)`,
        },
        {
          h: 'How a request flows',
          p: '<ol><li>A client opens a connection (TCP or a local Unix socket) to the server process called the <b>postmaster</b>.</li><li>The postmaster checks authentication rules (<code>pg_hba.conf</code>) and starts a dedicated <b>backend process</b> for that connection.</li><li>The client sends SQL. The backend <b>parses</b> it, the <b>planner</b> picks the cheapest way to run it, and the <b>executor</b> runs it, reading pages from shared memory or disk.</li><li>Changes are recorded in the <b>WAL</b> first, then results stream back to the client.</li></ol><p>You will meet each of these pieces again in the “How Postgres works inside” stage.</p>',
        },
      ],
      gotchas: [
        '“Postgres” and “PostgreSQL” are the same product. The official name is PostgreSQL; “Postgres” is an accepted nickname.',
        'The word <code>postgres</code> means three different things: the <b>server program</b>, the default <b>superuser role</b>, and the default <b>database</b>. Read error messages carefully to see which one is meant.',
        'SQL dialects differ. Postgres uses double quotes for identifiers (<code>"Order"</code>) and single quotes for strings (<code>\'text\'</code>) — MySQL-style backticks are a syntax error.',
        'Version <code>9.6</code> is a <b>major</b> version, but <code>17.6</code> is a <b>minor</b> release of 17. The numbering scheme changed at 10.',
      ],
      tryit: [
        { task: 'Print the server version as a number and check whether it is at least 17.', sol: `SHOW server_version_num;
SELECT current_setting('server_version_num')::int >= 170000;` },
        { task: 'Find out who you are connected as, which database you are in, and the server time.', sol: `SELECT current_user, current_database(), now();` },
        { task: 'Count how many extensions your installation could install right now.', hint: 'There is a catalog view named <code>pg_available_extensions</code>.', sol: `SELECT count(*) FROM pg_available_extensions;` },
      ],
      quiz: [
        { q: 'What does the “Q” in the original 1996 rename to PostgreSQL signal?', opts: ['It switched from PostQUEL to SQL', 'It became a commercial product', 'It added a query cache', 'It became a NoSQL store'], a: 0, why: 'Postgres95 replaced the PostQUEL language with SQL, and the 1996 rename to PostgreSQL highlighted that SQL support.' },
        { q: 'In version 17.6, what is “17”?', opts: ['The minor version', 'The major version', 'The build number', 'The protocol version'], a: 1, why: 'Since PG 10 the first number is the major version; the second is the minor (bug-fix) release.' },
        { q: 'Which is a well-known weakness of PostgreSQL out of the box?', opts: ['Each connection is a separate process, so thousands of connections are expensive', 'No JSON support', 'No transactions', 'It cannot run on Linux'], a: 0, why: 'Postgres uses a process per connection; large connection counts need a pooler like PgBouncer. It has full transactions and excellent JSON support.' },
        { q: 'How long is each major version supported?', opts: ['1 year', '2 years', 'Forever', '5 years'], a: 3, why: 'The community supports each major version for five years with minor (bug-fix and security) releases.' },
        { q: 'Who owns PostgreSQL?', opts: ['Nobody — it is run by the PostgreSQL Global Development Group under a permissive licence', 'Microsoft', 'A single startup', 'Oracle'], a: 0, why: 'PostgreSQL is community-developed under the PostgreSQL License; no company can close or relicense it.' },
      ],
      keywords: ['RDBMS', 'ACID', 'MVCC', 'open source', 'PostgreSQL License', 'major version', 'minor version', 'extensions'],
      docs: [
        ['About PostgreSQL', 'https://www.postgresql.org/about/'],
        ['A Brief History of PostgreSQL', 'https://www.postgresql.org/docs/current/history.html'],
        ['Versioning Policy', 'https://www.postgresql.org/support/versioning/'],
      ],
      related: ['install', 'architecture', 'versions', 'pg-vs-others'],
    },

    {
      id: 'install',
      stage: 'start',
      level: 1,
      e: '📦',
      title: 'Install Postgres (macOS, Linux, Windows, Docker)',
      one: 'Install a PostgreSQL server and its command-line tools, start it, and prove it accepts connections.',
      why: 'Almost every beginner problem — “connection refused”, “role does not exist”, “command not found: psql” — comes from the install step. Ten careful minutes here saves hours of confusion later.',
      analogy: { e: '🔌', t: 'Installing Postgres is like installing a kitchen appliance: put it in place (install), plug it in (start the service), and press a button to check the light comes on (pg_isready).' },
      sections: [
        {
          h: 'Pick one method',
          p: '<ul><li><b>macOS</b>: Postgres.app (easiest, click-to-start) or Homebrew (if you already use it).</li><li><b>Linux</b>: your package manager, ideally with the official PGDG repository so you get the newest version.</li><li><b>Windows</b>: the EDB installer from postgresql.org (or use WSL2 and follow the Linux steps).</li><li><b>Any OS</b>: Docker — great for throwaway databases and matching production versions per project.</li></ul><p>Install <b>only one</b> at first. Two servers fighting over port 5432 is the most common source of “but I just created that table!” confusion. Prefer the newest major version (17 or 18).</p>',
        },
        {
          h: 'macOS: Homebrew or Postgres.app',
          p: '<p><b>Homebrew.</b> Versioned formulas like <code>postgresql@17</code> are “keg-only”: the binaries are not put on your <code>PATH</code> automatically, so add them yourself. Homebrew creates a cluster where <b>your macOS username</b> is the superuser (there is no <code>postgres</code> role).</p>',
          code: `brew install postgresql@17
brew services start postgresql@17        # start now and at login

# put psql, pg_dump, createdb ... on your PATH (zsh)
echo 'export PATH="$(brew --prefix postgresql@17)/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc

psql --version          # psql (PostgreSQL) 17.x
createdb                # creates a database named after you
psql                    # connects to it

brew services stop postgresql@17         # stop
brew services list                       # see what is running`,
          lang: 'sh',
          tip: '<p><b>Postgres.app</b> alternative: download it from postgresapp.com, drag it to Applications, open it and click <b>Initialize</b>. Then add its tools to your PATH once:</p><p><code>sudo mkdir -p /etc/paths.d &amp;&amp; echo /Applications/Postgres.app/Contents/Versions/latest/bin | sudo tee /etc/paths.d/postgresapp</code></p><p>Open a new terminal window afterwards. Postgres.app also makes a superuser named after you plus a database with your name.</p>',
        },
        {
          h: 'Linux: Debian/Ubuntu and RHEL/Fedora',
          p: '<p>The distro package is often one or two majors behind. The <b>PGDG</b> (PostgreSQL Global Development Group) repositories give you current versions. On Debian/Ubuntu the package creates and starts a cluster called <code>main</code> automatically, and only the OS user <code>postgres</code> can log in at first (via <b>peer</b> authentication: the OS username must match the database role).</p>',
          code: `# Debian / Ubuntu — add the official PGDG apt repo, then install
sudo apt install -y postgresql-common
sudo /usr/share/postgresql-common/pgdg/apt.postgresql.org.sh
sudo apt install -y postgresql-17

sudo systemctl status postgresql      # is it running?
pg_lsclusters                         # Ver Cluster Port Status ...
sudo -u postgres psql                 # log in as the postgres superuser

# make yourself a superuser role + database so plain "psql" works
sudo -u postgres createuser --superuser "$USER"
createdb "$USER"

# RHEL / Rocky / Alma 9
sudo dnf install -y https://download.postgresql.org/pub/repos/yum/reporpms/EL-9-x86_64/pgdg-redhat-repo-latest.noarch.rpm
sudo dnf -qy module disable postgresql
sudo dnf install -y postgresql17-server
sudo /usr/pgsql-17/bin/postgresql-17-setup initdb
sudo systemctl enable --now postgresql-17`,
          lang: 'sh',
        },
        {
          h: 'Windows and Docker',
          p: '<p><b>Windows.</b> Download the EDB installer from <code>postgresql.org/download/windows</code>. It installs the server, <b>Command Line Tools</b>, <b>pgAdmin 4</b> and Stack Builder. You choose a password for the <code>postgres</code> superuser — write it down. Postgres then runs as a Windows service (e.g. <code>postgresql-x64-17</code>), manageable from <code>services.msc</code>. To use <code>psql</code> from any terminal, add <code>C:\\Program Files\\PostgreSQL\\17\\bin</code> to your PATH, or use the “SQL Shell (psql)” Start-menu entry.</p><p><b>Docker.</b> One command gives you a clean server. Always use a <b>named volume</b> so data survives container removal.</p>',
          code: `docker run --name pg \\
  -e POSTGRES_PASSWORD=devpass \\
  -p 5432:5432 \\
  -v pgdata:/var/lib/postgresql/data \\
  -d postgres:17

docker exec -it pg psql -U postgres     # psql inside the container
psql -h localhost -U postgres           # or from your host, if psql is installed
docker logs pg                          # server log
docker stop pg && docker start pg       # data stays in the pgdata volume`,
          lang: 'sh',
          tip: 'For the <code>postgres:18</code> image and newer, the data directory moved: mount the volume at <code>/var/lib/postgresql</code> (data lives in <code>/var/lib/postgresql/18/docker</code>). Mounting the old <code>/data</code> path on 18 will not persist data the way you expect.',
        },
        {
          h: 'Verify it works',
          p: '<p>Three quick checks: the client is on your PATH, the server answers, and you can run SQL.</p>',
          code: `psql --version
pg_isready                 # or: pg_isready -h localhost -p 5432
psql -d postgres -c 'SELECT version();'`,
          lang: 'sh',
          out: `psql (PostgreSQL) 17.6
/tmp:5432 - accepting connections
                    version
------------------------------------------------
 PostgreSQL 17.6 on aarch64-apple-darwin, ...
(1 row)`,
          tip: '<code>pg_isready</code> exit codes: 0 = accepting, 1 = rejecting (e.g. starting up), 2 = no response, 3 = bad parameters. Handy in scripts and Docker health checks.',
        },
        {
          h: 'When it doesn’t work: the classic errors',
          p: '<ul><li><code>command not found: psql</code> — the tools are not on your PATH (Homebrew keg-only, Postgres.app, Windows). Fix the PATH and open a new terminal.</li><li><code>connection to server on socket "/tmp/.s.PGSQL.5432" failed: No such file or directory</code> or <code>Connection refused</code> — the server is not running, is on another port, or (on Linux) uses <code>/var/run/postgresql</code> as the socket directory. Start it (<code>brew services start …</code>, <code>sudo systemctl start postgresql</code>, <code>docker start pg</code>) and check <code>pg_isready</code>.</li><li><code>FATAL:  role "himanshu" does not exist</code> — psql defaults the user name to your OS username. Either connect as an existing role (<code>psql -U postgres</code>) or create yours: <code>sudo -u postgres createuser --superuser "$USER"</code>.</li><li><code>FATAL:  database "himanshu" does not exist</code> — psql also defaults the <b>database</b> name to your username. Run <code>createdb</code> or connect with <code>psql -d postgres</code>.</li><li><code>FATAL:  Peer authentication failed for user "postgres"</code> — on Linux, local socket logins require the OS user to match. Use <code>sudo -u postgres psql</code>, or connect over TCP with a password: <code>psql -h localhost -U postgres</code>.</li><li><code>password authentication failed</code> — wrong password, or you are reaching a <i>different</i> server than you think (e.g. Docker and Homebrew both on 5432). Check with <code>lsof -i :5432</code> (macOS/Linux).</li></ul>',
          code: `# who is listening on 5432?
lsof -nP -iTCP:5432 -sTCP:LISTEN

# where are the logs?
#   Homebrew:  $(brew --prefix)/var/log/postgresql@17.log
#   Debian:    /var/log/postgresql/postgresql-17-main.log
#   Docker:    docker logs pg
#   Windows:   C:\\Program Files\\PostgreSQL\\17\\data\\log\\`,
          lang: 'sh',
        },
      ],
      gotchas: [
        'Installing via two methods (e.g. Homebrew <b>and</b> Docker) gives two servers. Only one can own port 5432; the other fails to start or silently uses a different port, and you end up talking to the wrong one.',
        'Homebrew’s <code>postgresql@17</code> is keg-only. If <code>psql --version</code> shows an older version, an older <code>psql</code> is earlier on your PATH.',
        'A Docker container without a volume loses all data when you <code>docker rm</code> it. Use <code>-v pgdata:…</code>.',
        'Upgrading the package from 16 to 17 does <b>not</b> upgrade your data. A new major needs <code>pg_upgrade</code> or dump/restore; the old cluster keeps running on its own version.',
        'On Windows, psql may warn “Console code page (437) differs from Windows code page (1252)”. Run <code>chcp 1252</code> first or use Windows Terminal to avoid garbled non-ASCII characters.',
      ],
      tryit: [
        { task: 'Check that the server is up from the shell, then print the server’s data directory and port from SQL.', hint: 'Use <code>pg_isready</code>, then <code>SHOW</code>.', sol: `-- shell: pg_isready
SHOW data_directory;
SHOW port;` },
        { task: 'Find where the server writes its log and whether the logging collector is on.', sol: `SHOW logging_collector;
SHOW log_directory;
SELECT pg_current_logfile();` },
        { task: 'Start a throwaway Postgres 17 in Docker on port 5433 (so it doesn’t clash with a local install) and connect to it.', sol: `-- shell:
-- docker run --name pgtest -e POSTGRES_PASSWORD=devpass -p 5433:5432 -d postgres:17
-- psql -h localhost -p 5433 -U postgres
SELECT version();` },
      ],
      quiz: [
        { q: 'You run <code>psql</code> on a fresh Ubuntu install and get <code>FATAL: role "alice" does not exist</code>. Why?', opts: ['Postgres is not installed', 'psql uses your OS username as the role name, and only the postgres role exists', 'The port is wrong', 'The password is wrong'], a: 1, why: 'psql defaults the role (and database) name to your OS username. Debian/Ubuntu only create the <code>postgres</code> role, so create yours with <code>sudo -u postgres createuser --superuser alice</code>.' },
        { q: 'What does <code>pg_isready</code> tell you?', opts: ['Whether your queries are fast', 'Whether a backup is ready', 'Whether the server is accepting connections', 'Whether autovacuum is running'], a: 2, why: '<code>pg_isready</code> only checks the connection status of a server, with exit codes 0–3.' },
        { q: 'Why add <code>-v pgdata:/var/lib/postgresql/data</code> to <code>docker run</code> for postgres:17?', opts: ['To speed up queries', 'It sets the password', 'To enable SSL', 'So the data survives when the container is removed'], a: 3, why: 'Without a volume, the data lives in the container’s writable layer and disappears with <code>docker rm</code>.' },
        { q: '<code>Connection refused</code> on <code>localhost:5432</code> most likely means…', opts: ['No server is listening on that host/port', 'The table doesn’t exist', 'Wrong password', 'You lack SELECT privilege'], a: 0, why: 'Connection refused happens before authentication: nothing is listening there. Start the server or fix the port.' },
      ],
      keywords: ['Homebrew', 'Postgres.app', 'Docker', 'PGDG', 'apt', 'pg_isready', 'peer authentication', 'role does not exist', 'connection refused'],
      docs: [
        ['Downloads', 'https://www.postgresql.org/download/'],
        ['Starting the Database Server', 'https://www.postgresql.org/docs/current/server-start.html'],
        ['Docker Official Image', 'https://hub.docker.com/_/postgres'],
      ],
      related: ['psql', 'first-db', 'auth-hba', 'upgrades'],
    },

    {
      id: 'psql',
      stage: 'start',
      level: 1,
      e: '⌨️',
      title: 'psql — the command line you’ll use every day',
      one: 'psql is Postgres’s official terminal client: you type SQL and backslash “meta-commands” to explore and manage databases.',
      why: 'psql is available everywhere Postgres is — servers, containers, CI. It is faster than any GUI for exploring schemas, running scripts, and timing queries. Most docs and Stack Overflow answers assume it.',
      analogy: { e: '🧭', t: 'SQL is what you say to the database; backslash commands are psql’s own shortcuts, like a car’s dashboard buttons that never reach the engine.' },
      sections: [
        {
          h: 'Connecting',
          p: '<p>psql needs a host, port, user and database. Anything you leave out falls back to environment variables, then to defaults (local socket, port 5432, your OS username for both user and database).</p>',
          code: `psql -h localhost -p 5432 -U app -d shop
psql "postgresql://app:secret@localhost:5432/shop?sslmode=disable"
psql service=shop          # named entry from ~/.pg_service.conf

# environment variables work for every libpq tool (psql, pg_dump, ...)
export PGHOST=localhost PGPORT=5432 PGUSER=app PGDATABASE=shop
psql

# ~/.pgpass stores passwords so you aren't prompted (chmod 600!)
# hostname:port:database:username:password
echo 'localhost:5432:shop:app:secret' >> ~/.pgpass
chmod 600 ~/.pgpass`,
          lang: 'sh',
          tip: 'Avoid <code>PGPASSWORD</code> and passwords in URIs on shared machines — they show up in shell history and process lists. <code>~/.pgpass</code> is safer.',
        },
        {
          h: 'Getting around: the essential meta-commands',
          p: '<p>Meta-commands start with a backslash, are handled by psql itself, and don’t need a semicolon. Add <code>+</code> for more detail and <code>S</code> to include system objects.</p><ul><li><code>\\?</code> help for meta-commands; <code>\\h CREATE TABLE</code> SQL syntax help</li><li><code>\\l</code> list databases; <code>\\c shop</code> connect to another database</li><li><code>\\dt</code> tables; <code>\\dv</code> views; <code>\\di</code> indexes; <code>\\ds</code> sequences</li><li><code>\\d orders</code> describe a table (columns, indexes, constraints); <code>\\d+ orders</code> adds size, storage, comments</li><li><code>\\dn</code> schemas; <code>\\du</code> roles; <code>\\df</code> functions; <code>\\dx</code> installed extensions</li><li><code>\\dt sales.*</code> patterns: all tables in schema <code>sales</code></li><li><code>\\conninfo</code> who and where you are connected</li><li><code>\\q</code> quit (or Ctrl-D)</li></ul>',
          code: `\\l
\\c shop
\\dt
\\d customers
\\du`,
          out: `          List of relations
 Schema |   Name    | Type  | Owner
--------+-----------+-------+-------
 public | customers | table | app
 public | orders    | table | app
(2 rows)`,
        },
        {
          h: 'Working faster: \\x, \\timing, \\e, \\i, \\watch',
          p: '<ul><li><code>\\x auto</code> switches to vertical “expanded” output when rows are too wide for the screen.</li><li><code>\\timing on</code> prints how long each statement took (client-side round trip).</li><li><code>\\e</code> opens the last query in <code>$EDITOR</code>; save and quit to run it.</li><li><code>\\i path/file.sql</code> runs a script file; <code>\\ir</code> resolves the path relative to the current script.</li><li><code>\\watch 2</code> re-runs the last query every 2 seconds (Ctrl-C to stop). Since PG 16 you can limit runs: <code>\\watch i=1 c=5</code>.</li><li><code>\\g</code> runs the buffer again; <code>\\gx</code> runs it once in expanded mode.</li><li><code>\\s</code> shows history; <code>\\! ls</code> runs a shell command.</li></ul>',
          code: `\\timing on
\\x auto
SELECT count(*) FROM orders;
SELECT now(), count(*) FROM pg_stat_activity \\watch 2`,
          out: `Timing is on.
Expanded display is used automatically.
 count
-------
 10000
(1 row)

Time: 1.204 ms`,
        },
        {
          h: 'Variables, \\gset and client-side \\copy',
          p: '<p>psql has its own variables. <code>\\set</code> sets one, <code>:name</code> interpolates it, <code>:\'name\'</code> quotes it as a string literal, <code>:"name"</code> as an identifier. <code>\\gset</code> stores the columns of a one-row result into variables.</p><p><code>\\copy</code> is like SQL <code>COPY</code> but reads/writes files on <b>your</b> machine, not the server’s — so it works with managed databases and needs no superuser rights.</p>',
          code: `\\set cust_id 42
SELECT * FROM orders WHERE customer_id = :cust_id;

SELECT count(*) AS n, max(created_at) AS last_order FROM orders \\gset
\\echo :n orders, last at :last_order

\\copy customers TO 'customers.csv' WITH (FORMAT csv, HEADER)
\\copy customers (name, email) FROM 'new_customers.csv' WITH (FORMAT csv, HEADER)`,
        },
        {
          h: 'Scripting with psql',
          p: '<p>For automation, run psql non-interactively. Key flags:</p><ul><li><code>-c \'SQL\'</code> run one command; <code>-f file.sql</code> run a file</li><li><code>-v ON_ERROR_STOP=1</code> stop at the first error and exit non-zero (otherwise psql keeps going!)</li><li><code>-X</code> ignore <code>~/.psqlrc</code> so personal settings don’t change script output</li><li><code>-A -t</code> unaligned, tuples-only output — clean values for shell scripts</li><li><code>-1</code> (or <code>--single-transaction</code>) wrap the whole file in one transaction</li></ul>',
          code: `psql -X -v ON_ERROR_STOP=1 -1 -f migrate.sql shop
COUNT=$(psql -X -A -t -c 'SELECT count(*) FROM orders' shop)
echo "orders: $COUNT"`,
          lang: 'sh',
        },
        {
          h: 'A good ~/.psqlrc',
          p: '<p>psql runs <code>~/.psqlrc</code> at start-up (on Windows: <code>%APPDATA%\\postgresql\\psqlrc.conf</code>). These settings make daily work much nicer:</p>',
          code: `\\set QUIET 1
\\pset null '∅'                          -- show NULL visibly (vs empty string)
\\x auto
\\timing on
\\set ON_ERROR_ROLLBACK interactive      -- a typo doesn't kill your open transaction
\\set COMP_KEYWORD_CASE upper            -- tab-complete keywords in UPPER case
\\set HISTCONTROL ignoredups
\\set HISTFILE ~/.psql_history- :DBNAME  -- separate history per database
\\set PROMPT1 '%n@%/%R%# '               -- user@db=#
\\set PROMPT2 '%R%# '
\\unset QUIET`,
          tip: '<code>ON_ERROR_ROLLBACK interactive</code> puts an implicit savepoint before each statement <i>only</i> in interactive sessions, so a failed statement inside <code>BEGIN</code> doesn’t abort everything you did before it.',
        },
      ],
      gotchas: [
        'Forgetting the semicolon: psql waits for more input and the prompt changes from <code>=#</code> to <code>-#</code>. Type <code>;</code> and Enter, or <code>\\r</code> to reset the buffer.',
        'Without <code>-v ON_ERROR_STOP=1</code>, <code>psql -f</code> keeps running after errors and still exits 0 in many cases. Always set it in CI and deploy scripts.',
        '<code>COPY … FROM \'/path\'</code> reads from the <b>server’s</b> filesystem and needs special privileges. For files on your laptop use <code>\\copy</code>.',
        'Unquoted identifiers are folded to lower case: <code>\\d Customers</code> looks for <code>customers</code>. Use <code>\\d "Customers"</code> if the table was created with quotes.',
        'In PG 18, <code>\\conninfo</code> prints a table instead of one sentence — scripts that parse it may need updating.',
      ],
      tryit: [
        { task: 'Turn on timing and expanded auto mode, then list all schemas and roles.', sol: `\\timing on
\\x auto
\\dn
\\du` },
        { task: 'Store the current database name and your role name into psql variables with one query, then echo them.', hint: 'Alias the columns, then use <code>\\gset</code>.', sol: `SELECT current_database() AS db, current_user AS me \\gset
\\echo connected to :db as :me` },
        { task: 'Watch the number of active connections every 3 seconds, 5 times (PG 16+).', sol: `SELECT count(*) FROM pg_stat_activity WHERE state = 'active' \\watch i=3 c=5` },
        { task: 'Show the full definition (with storage and size) of a system catalog table, <code>pg_class</code>.', sol: `\\d+ pg_class` },
      ],
      quiz: [
        { q: 'Which command describes a table’s columns, indexes and constraints?', opts: ['\\dt orders', '\\d orders', '\\l orders', '\\df orders'], a: 1, why: '<code>\\d name</code> describes one object. <code>\\dt</code> only lists tables; <code>\\l</code> lists databases; <code>\\df</code> lists functions.' },
        { q: 'You want to load a CSV from your laptop into a managed cloud database. What do you use?', opts: ['COPY … FROM \'file.csv\'', '\\i file.csv', '\\copy … FROM \'file.csv\'', 'pg_restore file.csv'], a: 2, why: '<code>\\copy</code> streams the client-side file through the connection. Server-side <code>COPY FROM \'file\'</code> would look on the database server’s disk.' },
        { q: 'What does <code>-v ON_ERROR_STOP=1</code> do?', opts: ['Stops the server on error', 'Hides errors', 'Rolls back all past transactions', 'Makes psql stop running a script at the first error and exit with an error code'], a: 3, why: 'By default psql continues after an error in a script. ON_ERROR_STOP makes it stop and return a non-zero exit status.' },
        { q: 'Where does psql get the database name if you don’t give one?', opts: ['From PGDATABASE, else your user name', 'Always “postgres”', 'From the first database alphabetically', 'It refuses to connect'], a: 0, why: 'libpq falls back to the <code>PGDATABASE</code> environment variable, and then to the user name.' },
      ],
      keywords: ['psql', 'meta-command', '\\d', '\\x', '\\timing', '\\copy', '\\gset', '\\watch', '.psqlrc', '.pgpass'],
      docs: [
        ['psql reference', 'https://www.postgresql.org/docs/current/app-psql.html'],
        ['The Password File', 'https://www.postgresql.org/docs/current/libpq-pgpass.html'],
        ['Environment Variables (libpq)', 'https://www.postgresql.org/docs/current/libpq-envars.html'],
      ],
      related: ['install', 'gui-tools', 'first-db', 'crud'],
    },

    {
      id: 'gui-tools',
      stage: 'start',
      level: 1,
      e: '🖥️',
      title: 'GUI tools: pgAdmin, DBeaver, DataGrip, TablePlus, Postico',
      one: 'GUI clients let you browse tables, edit rows and write queries with a mouse, autocomplete and visual explain plans.',
      why: 'A good GUI makes exploring an unfamiliar schema and reading query plans much faster. But GUIs also make it easy to accidentally edit production data or leave transactions open, so pick one and learn its safety settings.',
      analogy: { e: '🗺️', t: 'psql is a compass; a GUI is a map app. The map is easier for exploring, but you still want the compass when the battery (or the server SSH session) is all you have.' },
      sections: [
        {
          h: 'The main options',
          p: '<ul><li><b>pgAdmin 4</b> — the long-standing open-source admin tool for Postgres. Free, runs as a desktop app or in a browser, ships with the Windows installer. Strong at admin tasks: roles, backups, server dashboards, graphical EXPLAIN. The UI can feel heavy.</li><li><b>DBeaver Community</b> — free, open source, works with almost every database. Good ER diagrams, data export, SSH tunnels. Java-based, so a little slower.</li><li><b>DataGrip</b> (JetBrains) — excellent autocomplete, refactoring and query console; same engine is inside IntelliJ/PyCharm/etc. Commercial licence (check JetBrains’ current terms; there is a free non-commercial option).</li><li><b>TablePlus</b> — fast, native, clean UI on macOS/Windows/Linux. Free tier with limits (tabs/connections), paid licence for full use.</li><li><b>Postico 2</b> — macOS-only, very polished and Postgres-focused. Free trial, paid licence.</li><li><b>Others</b>: Beekeeper Studio (open source), the PostgreSQL extension for VS Code, Azure Data Studio-style tools, and web consoles in Supabase/Neon/RDS.</li></ul>',
        },
        {
          h: 'When to use which',
          p: '<ul><li><b>Learning, admin, Windows</b>: pgAdmin — it is already installed with the EDB installer and exposes every Postgres feature.</li><li><b>Many database engines at work</b>: DBeaver (free) or DataGrip (paid).</li><li><b>You live in a JetBrains IDE</b>: the built-in Database tool (DataGrip engine).</li><li><b>Quick browsing on a Mac</b>: Postico or TablePlus.</li><li><b>Servers, containers, scripts, CI</b>: psql. Always.</li></ul><p>It is perfectly normal to use a GUI for browsing and explain plans while keeping psql for scripts and production access.</p>',
        },
        {
          h: 'Connecting a GUI',
          p: '<p>Every GUI asks for the same five things as psql: <b>host</b>, <b>port</b> (5432), <b>database</b>, <b>user</b>, <b>password</b>. Most also accept a connection URI like <code>postgresql://app@localhost:5432/shop</code>.</p><ul><li>For Docker, use host <code>localhost</code> and the published port.</li><li>For remote servers that are not open to the internet, use the GUI’s <b>SSH tunnel</b> option (bastion host) instead of opening port 5432.</li><li>For cloud databases, set <b>SSL mode</b> to <code>require</code> or stricter (<code>verify-full</code> with the provider’s CA certificate).</li></ul><p>If the GUI can’t connect, test the same parameters with psql — the error message is usually clearer.</p>',
          code: `# the same parameters, tested with psql
psql "host=localhost port=5432 dbname=shop user=app sslmode=prefer"

# an SSH tunnel by hand (what the GUI does for you)
ssh -N -L 6543:db.internal:5432 me@bastion.example.com
psql -h localhost -p 6543 -U app shop`,
          lang: 'sh',
        },
        {
          h: 'Safety settings worth changing',
          p: '<ul><li><b>Auto-commit vs manual commit.</b> In manual-commit mode, the GUI opens a transaction and waits for you to press Commit. Leaving it open holds locks and blocks VACUUM (you will see <code>idle in transaction</code> sessions). Prefer auto-commit, and use explicit <code>BEGIN … COMMIT</code> when you need a transaction.</li><li><b>Mark production connections</b> as production (DBeaver, DataGrip and TablePlus can colour them red and ask for confirmation).</li><li><b>Use a read-only role</b> for browsing production, e.g. a role granted <code>pg_read_all_data</code>.</li><li><b>Row limits</b>: GUIs fetch only the first 100–500 rows. “Only 200 rows” doesn’t mean the table has 200 rows.</li><li><b>Statement timeout</b>: set <code>statement_timeout</code> on your personal role so an accidental huge query is cancelled.</li></ul>',
          code: `-- a safe read-only login for GUI browsing (PG 14+ predefined role)
CREATE ROLE analyst LOGIN PASSWORD 'change-me';
GRANT pg_read_all_data TO analyst;
ALTER ROLE analyst SET statement_timeout = '30s';
ALTER ROLE analyst SET default_transaction_read_only = on;`,
        },
      ],
      gotchas: [
        'A GUI in manual-commit mode silently leaves a transaction open after a SELECT. Hours later, autovacuum can’t clean up and other sessions wait on locks.',
        'Editing a cell in a grid runs a real <code>UPDATE</code>. Some tools need a primary key to identify the row; without one they may refuse — or update more rows than you expect.',
        'Your GUI’s result grid shows times like <code>2025-03-01 10:00</code> in its own time zone setting, not necessarily the server’s. Check the session <code>TimeZone</code>.',
        'Saved passwords in GUI config files are a security risk on shared laptops; prefer the OS keychain option where offered.',
      ],
      tryit: [
        { task: 'Install any GUI, connect to your local server, and find the same table list that <code>\\dt</code> shows in psql. Then run this query in both tools and compare the time zone shown.', sol: `SHOW TimeZone;
SELECT now();` },
        { task: 'Create a read-only role for browsing and connect to it from your GUI. Prove it can’t write.', sol: `CREATE ROLE reader LOGIN PASSWORD 'reader-pass';
GRANT pg_read_all_data TO reader;
ALTER ROLE reader SET default_transaction_read_only = on;
-- connect as reader, then:
CREATE TABLE should_fail (id int);   -- ERROR: cannot execute CREATE TABLE in a read-only transaction` },
        { task: 'Find sessions a GUI may have left idle inside a transaction.', sol: `SELECT pid, usename, application_name, state, now() - xact_start AS open_for
FROM pg_stat_activity
WHERE state = 'idle in transaction'
ORDER BY open_for DESC;` },
      ],
      quiz: [
        { q: 'Which tool is installed by default with the Windows EDB installer?', opts: ['pgAdmin 4', 'DataGrip', 'Postico', 'TablePlus'], a: 0, why: 'The EDB installer bundles pgAdmin 4 along with the server and command-line tools.' },
        { q: 'Why can manual-commit mode in a GUI hurt the database?', opts: ['It uses more CPU', 'It disables indexes', 'It leaves transactions open, holding locks and blocking vacuum cleanup', 'It drops connections'], a: 2, why: 'An open (“idle in transaction”) session keeps locks and an old snapshot, which stops VACUUM from removing dead rows.' },
        { q: 'How should you reach a database on a private network from your laptop GUI?', opts: ['Open port 5432 to the internet', 'Use trust in pg_hba.conf', 'Disable authentication', 'Use an SSH tunnel through a bastion host'], a: 3, why: 'An SSH tunnel keeps the database private while letting your GUI connect through a trusted jump host.' },
      ],
      keywords: ['pgAdmin', 'DBeaver', 'DataGrip', 'TablePlus', 'Postico', 'SSH tunnel', 'auto-commit', 'pg_read_all_data'],
      docs: [
        ['pgAdmin', 'https://www.pgadmin.org/'],
        ['PostgreSQL Clients (wiki)', 'https://wiki.postgresql.org/wiki/PostgreSQL_Clients'],
      ],
      related: ['psql', 'roles-privileges', 'monitoring', 'explain'],
    },

    {
      id: 'first-db',
      stage: 'start',
      level: 1,
      e: '🌱',
      title: 'Your first database, user, table and query — in 10 minutes',
      one: 'Create an app user and a database it owns, make a table, insert rows, query, update and delete them — the whole loop end to end.',
      why: 'This is the workflow you will repeat for every project. Doing it once by hand shows how roles, databases and tables fit together, and why apps should never connect as the superuser.',
      analogy: { e: '🏠', t: 'The superuser is the building manager with all the keys. You give your app its own flat (database) and its own key (role) — it can rearrange its flat but can’t wander into other people’s.' },
      sections: [
        {
          h: 'Step 1 — create a role and a database (as superuser)',
          p: '<p>Connect as a superuser (<code>psql -d postgres</code> on Homebrew/Postgres.app, <code>sudo -u postgres psql</code> on Linux, <code>psql -U postgres</code> on Docker/Windows). Then create a <b>role</b> that can log in, and a <b>database</b> owned by it.</p><p>In Postgres, “user” and “role” are the same thing: a user is just a role with the <code>LOGIN</code> attribute.</p>',
          code: `CREATE ROLE shop_app LOGIN PASSWORD 'shop-dev-pass';
CREATE DATABASE shop OWNER shop_app;
\\l shop`,
          out: `                                                  List of databases
 Name |  Owner   | Encoding | Locale Provider | Collate |  Ctype  | ... | Access privileges
------+----------+----------+-----------------+---------+---------+-----+-------------------
 shop | shop_app | UTF8     | libc            | C       | C       | ... |
(1 row)`,
          tip: 'Because <code>shop_app</code> owns the database, it also owns that database’s <code>public</code> schema (since PG 15 the <code>public</code> schema is owned by <code>pg_database_owner</code>), so it can create tables there. Other roles can’t, unless granted.',
        },
        {
          h: 'Step 2 — connect as the app user',
          p: '<p>Connect over TCP (<code>-h localhost</code>) so password authentication is used. From inside psql you can also switch with <code>\\c</code>.</p>',
          code: `\\c shop shop_app localhost
-- or from the shell: psql -h localhost -U shop_app -d shop
SELECT current_user, current_database();`,
          out: ` current_user | current_database
--------------+------------------
 shop_app     | shop
(1 row)`,
        },
        {
          h: 'Step 3 — create a table',
          p: '<p>A table has typed columns and rules. Here: an auto-generated <b>primary key</b>, a required name, a unique email, and a creation timestamp that defaults to “now”.</p>',
          code: `CREATE TABLE customers (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name       text        NOT NULL,
  email      text        NOT NULL UNIQUE,
  city       text,
  created_at timestamptz NOT NULL DEFAULT now()
);
\\d customers`,
          out: `                                Table "public.customers"
   Column   |           Type           | Collation | Nullable |           Default
------------+--------------------------+-----------+----------+------------------------------
 id         | bigint                   |           | not null | generated always as identity
 name       | text                     |           | not null |
 email      | text                     |           | not null |
 city       | text                     |           |          |
 created_at | timestamp with time zone |           | not null | now()
Indexes:
    "customers_pkey" PRIMARY KEY, btree (id)
    "customers_email_key" UNIQUE CONSTRAINT, btree (email)`,
        },
        {
          h: 'Step 4 — insert and query',
          p: '<p>Leave out <code>id</code> and <code>created_at</code> — Postgres fills them in. <code>RETURNING</code> hands back the generated values, so you don’t need a second query.</p>',
          code: `INSERT INTO customers (name, email, city) VALUES
  ('Asha Rao',    'asha@example.com',  'Pune'),
  ('Ben Carter',  'ben@example.com',   'Leeds'),
  ('Chen Wei',    'chen@example.com',  NULL)
RETURNING id, name;

SELECT id, name, city
FROM customers
WHERE city IS NOT NULL
ORDER BY name;`,
          out: ` id |    name
----+------------
  1 | Asha Rao
  2 | Ben Carter
  3 | Chen Wei
(3 rows)

INSERT 0 3
 id |    name    | city
----+------------+-------
  1 | Asha Rao   | Pune
  2 | Ben Carter | Leeds
(2 rows)`,
        },
        {
          h: 'Step 5 — update, delete, and try it safely in a transaction',
          p: '<p>Wrap risky changes in <code>BEGIN</code> … <code>COMMIT</code>. Check the row count psql prints (<code>UPDATE 1</code>); if it is not what you expected, <code>ROLLBACK</code> and nothing happened.</p>',
          code: `BEGIN;
UPDATE customers SET city = 'Shanghai' WHERE email = 'chen@example.com';
DELETE FROM customers WHERE email = 'ben@example.com';
SELECT name, city FROM customers ORDER BY id;
COMMIT;      -- or ROLLBACK; to undo both changes`,
          out: `BEGIN
UPDATE 1
DELETE 1
   name   |   city
----------+----------
 Asha Rao | Pune
 Chen Wei | Shanghai
(2 rows)

COMMIT`,
        },
        {
          h: 'Step 6 — the same thing from shell tools, and cleaning up',
          p: '<p>The client tools <code>createuser</code>, <code>createdb</code>, <code>dropdb</code> are thin wrappers around the SQL commands. To start over, drop the database first (it must have no connections), then the role.</p>',
          code: `createuser --login --pwprompt shop_app
createdb --owner=shop_app shop

# clean up (run as superuser)
dropdb shop            # PG 13+: dropdb --force shop kicks out open sessions
dropuser shop_app`,
          lang: 'sh',
        },
      ],
      gotchas: [
        '<code>DROP DATABASE</code> fails with “database is being accessed by other users” if anyone (including your other psql tab) is connected. Disconnect, or use <code>DROP DATABASE shop WITH (FORCE)</code> (PG 13+).',
        'You can’t drop the database you are connected to. Connect to <code>postgres</code> first.',
        'Connecting via Unix socket may use <b>peer</b> auth (OS user must match). Use <code>-h localhost</code> to force password auth for app roles.',
        'Letting the app connect as <code>postgres</code> works, but one SQL injection then owns the whole server. Always create a dedicated, non-superuser role.',
        'An <code>UPDATE</code> or <code>DELETE</code> without <code>WHERE</code> hits every row. Write the <code>WHERE</code> first, or run inside <code>BEGIN</code> so you can roll back.',
      ],
      tryit: [
        { task: 'Add a <code>products</code> table with an identity id, a unique SKU, a name and a price that must be positive. Insert two products and return their ids.', sol: `CREATE TABLE products (
  id    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  sku   text NOT NULL UNIQUE,
  name  text NOT NULL,
  price numeric(10,2) NOT NULL CHECK (price > 0)
);
INSERT INTO products (sku, name, price) VALUES
  ('MUG-01', 'Coffee mug', 9.50),
  ('TEE-01', 'T-shirt', 19.00)
RETURNING id;` },
        { task: 'Try inserting a customer with a duplicate email and read the error. Then insert a product with price 0.', sol: `INSERT INTO customers (name, email) VALUES ('Asha 2', 'asha@example.com');
-- ERROR:  duplicate key value violates unique constraint "customers_email_key"
INSERT INTO products (sku, name, price) VALUES ('FREE-1', 'Sticker', 0);
-- ERROR:  new row for relation "products" violates check constraint "products_price_check"` },
        { task: 'Inside a transaction, delete every customer, check the count is 0, then roll back and confirm they are back.', sol: `BEGIN;
DELETE FROM customers;
SELECT count(*) FROM customers;   -- 0
ROLLBACK;
SELECT count(*) FROM customers;   -- back to the original count` },
      ],
      quiz: [
        { q: 'In Postgres, what is the difference between a user and a role?', opts: ['A user is a role with the LOGIN attribute', 'Users are global, roles are per database', 'Roles cannot own objects', 'There is no such thing as a role'], a: 0, why: '<code>CREATE USER</code> is just <code>CREATE ROLE … LOGIN</code>. Roles are cluster-wide.' },
        { q: 'What does <code>RETURNING id</code> on an INSERT do?', opts: ['Returns the inserted rows’ id values in the same statement', 'Validates the id', 'Rolls back if id is null', 'Creates an index on id'], a: 0, why: 'RETURNING sends back columns of the affected rows — perfect for generated ids — without a second query.' },
        { q: 'Why can <code>shop_app</code> create tables in <code>public</code> in its own database on PG 15+?', opts: ['Everyone can create in public', 'Because it is a superuser', 'Because the database owner owns the public schema via pg_database_owner', 'Because tables are created in pg_catalog'], a: 2, why: 'PG 15 revoked CREATE on public from PUBLIC, but the public schema is owned by <code>pg_database_owner</code>, i.e. the database owner.' },
        { q: 'You ran <code>UPDATE … </code> inside <code>BEGIN</code> and psql says <code>UPDATE 5000</code> but you expected 1. What do you do?', opts: ['COMMIT and fix later', 'Restart the server', 'VACUUM', 'ROLLBACK'], a: 3, why: 'Nothing is permanent until COMMIT. ROLLBACK undoes everything since BEGIN.' },
      ],
      keywords: ['CREATE ROLE', 'CREATE DATABASE', 'OWNER', 'CREATE TABLE', 'INSERT', 'RETURNING', 'BEGIN', 'ROLLBACK'],
      docs: [
        ['Tutorial: Creating a Database', 'https://www.postgresql.org/docs/current/tutorial-createdb.html'],
        ['CREATE ROLE', 'https://www.postgresql.org/docs/current/sql-createrole.html'],
        ['CREATE DATABASE', 'https://www.postgresql.org/docs/current/sql-createdatabase.html'],
      ],
      related: ['cluster-db-schema', 'create-table', 'crud', 'roles-privileges'],
    },

    {
      id: 'cluster-db-schema',
      stage: 'start',
      level: 1,
      e: '🪆',
      title: 'Cluster → database → schema → table (and search_path)',
      one: 'One Postgres server (a “cluster”) holds many databases; each database holds schemas; each schema holds tables and other objects.',
      why: 'Mixing up these levels causes classic errors: “relation does not exist” (wrong schema or search_path), “cross-database references are not implemented” (wrong level), or tables created in the wrong place. Getting the model right also matters for security.',
      analogy: { e: '🏢', t: 'A cluster is an office building, databases are separate companies on different floors (they can’t walk into each other’s rooms), schemas are departments on one floor, and tables are filing cabinets. Roles are building passes that work on every floor — if the floor lets you in.' },
      sections: [
        {
          h: 'The four levels',
          p: '<ul><li><b>Cluster (instance)</b> — one running server: one data directory, one port, one set of config files. Confusingly, “cluster” here does <i>not</i> mean several machines.</li><li><b>Database</b> — an isolated container inside the cluster. A connection is always to exactly <b>one</b> database. You cannot join tables across databases in one query.</li><li><b>Schema</b> — a namespace inside a database. Schemas can be mixed freely in one query: <code>sales.orders JOIN billing.invoices</code>.</li><li><b>Objects</b> — tables, views, sequences, functions, types, indexes live inside a schema.</li></ul><p>Some things are <b>cluster-wide</b> (shared by all databases): <b>roles</b>, <b>tablespaces</b>, and the list of databases itself.</p>',
          code: `SELECT datname FROM pg_database ORDER BY datname;   -- databases in this cluster
SELECT nspname FROM pg_namespace ORDER BY nspname;  -- schemas in THIS database`,
          out: `  datname
-----------
 postgres
 shop
 template0
 template1
(4 rows)`,
        },
        {
          h: 'Databases you get for free',
          p: '<ul><li><code>postgres</code> — an empty default database so tools always have somewhere to connect.</li><li><code>template1</code> — the template that <code>CREATE DATABASE</code> copies. Anything you add here (an extension, a table) appears in every new database.</li><li><code>template0</code> — a pristine, read-only template. Use it to create a database with a different encoding or locale, or to restore a dump cleanly: <code>CREATE DATABASE x TEMPLATE template0;</code></li></ul>',
        },
        {
          h: 'Schemas: public, pg_catalog and your own',
          p: '<p>Every new database has these schemas:</p><ul><li><code>public</code> — the default place for your objects.</li><li><code>pg_catalog</code> — the system catalog (built-in tables like <code>pg_class</code> and all built-in functions).</li><li><code>information_schema</code> — SQL-standard views over the catalog.</li><li><code>pg_toast</code> and <code>pg_temp_N</code> — internal storage for large values and your session’s temporary tables.</li></ul><p>Create your own schemas to group objects by area (<code>billing</code>, <code>analytics</code>) or by app/tenant, and to manage privileges per group.</p>',
          code: `CREATE SCHEMA billing AUTHORIZATION shop_app;
CREATE TABLE billing.invoices (
  id     bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  amount numeric(12,2) NOT NULL
);
\\dn`,
          out: `      List of schemas
  Name   |       Owner
---------+-------------------
 billing | shop_app
 public  | pg_database_owner
(2 rows)`,
        },
        {
          h: 'search_path: how unqualified names are found',
          p: '<p>When you write <code>orders</code> without a schema, Postgres searches the schemas in <code>search_path</code> in order and uses the first match. New objects go into the <b>first</b> schema in the list that exists. The default is <code>"$user", public</code>: a schema named after your role (if it exists), then <code>public</code>. <code>pg_catalog</code> is always searched (first, unless you list it explicitly).</p>',
          code: `SHOW search_path;
SELECT * FROM invoices;              -- ERROR: relation "invoices" does not exist
SET search_path = billing, public;   -- this session only
SELECT * FROM invoices;              -- now found in billing

-- make it permanent for a role or a database
ALTER ROLE shop_app SET search_path = billing, public;
ALTER DATABASE shop SET search_path = billing, public;`,
          out: `   search_path
-----------------
 "$user", public
(1 row)`,
          tip: 'In application code and migrations, <b>schema-qualify</b> names (<code>billing.invoices</code>) or set <code>search_path</code> explicitly. Relying on whatever the current search_path happens to be causes “works on my machine” bugs.',
        },
        {
          h: 'Security: why PG 15 changed the public schema',
          p: '<p>Before PG 15, <b>every</b> role could create objects in <code>public</code>. An attacker with any login could create a function named like a built-in (e.g. a lookalike <code>lower(text)</code> with a better type match) and trick other users into running it via search_path (CVE-2018-1058).</p><p>Since <b>PG 15</b>, <code>CREATE</code> on <code>public</code> is no longer granted to <code>PUBLIC</code>, and the schema is owned by <code>pg_database_owner</code>. If you upgraded an older cluster with <code>pg_upgrade</code>, you keep the old permissive setting — revoke it yourself:</p>',
          code: `REVOKE CREATE ON SCHEMA public FROM PUBLIC;

-- who can do what on each schema?
SELECT nspname, nspacl FROM pg_namespace WHERE nspname NOT LIKE 'pg_%';`,
        },
        {
          h: 'Crossing database boundaries',
          p: '<p>A name with three parts, <code>shop.public.customers</code>, only works if <code>shop</code> is the database you are connected to. Otherwise you get <code>cross-database references are not implemented</code>. If you need data from another database, use <code>postgres_fdw</code> (foreign tables) or <code>dblink</code> — or, better, put related data in one database with several schemas.</p><p>Rule of thumb: <b>one database per application</b>, <b>schemas inside it</b> to organise. Separate databases when you need hard isolation (different apps, different owners, independent dumps).</p>',
        },
      ],
      widget: 'hierarchy',
      gotchas: [
        '“relation \"orders\" does not exist” often means the table is in another schema or was created with quotes (<code>"Orders"</code>). Check <code>\\dt *.*orders*</code> and <code>SHOW search_path</code>.',
        'Roles are cluster-wide, but privileges are per object. A role that exists everywhere may still have no <code>CONNECT</code> or <code>USAGE</code> rights in a given database or schema.',
        'Objects you add to <code>template1</code> are copied into every new database — handy for extensions, surprising for test tables.',
        'Having a schema with the same name as a role puts it <b>first</b> in the default search_path (<code>"$user"</code>), so that role’s unqualified table names resolve there.',
        'Before PG 15 any user could create objects in <code>public</code>. Clusters upgraded with <code>pg_upgrade</code> keep that old default.',
      ],
      tryit: [
        { task: 'Create a schema <code>analytics</code>, a table <code>analytics.daily_sales</code> in it, then query it without the schema prefix by changing <code>search_path</code> for your session.', sol: `CREATE SCHEMA analytics;
CREATE TABLE analytics.daily_sales (day date PRIMARY KEY, total numeric(12,2));
SET search_path = analytics, public;
SELECT * FROM daily_sales;` },
        { task: 'List every user table in the database with its schema, excluding system schemas.', sol: `SELECT table_schema, table_name
FROM information_schema.tables
WHERE table_type = 'BASE TABLE'
  AND table_schema NOT IN ('pg_catalog', 'information_schema')
ORDER BY 1, 2;` },
        { task: 'Try a cross-database reference to see the error, then show which schema an unqualified name resolves to.', hint: 'Cast a name to <code>regclass</code>; it prints schema-qualified if not in search_path.', sol: `SELECT * FROM postgres.pg_catalog.pg_class;   -- ERROR unless connected to postgres
SELECT 'daily_sales'::regclass;` },
      ],
      quiz: [
        { q: 'Which of these is shared across all databases in a cluster?', opts: ['Roles', 'Schemas', 'Tables', 'Sequences'], a: 0, why: 'Roles (and tablespaces) are global objects. Tables, schemas and sequences belong to one database.' },
        { q: 'With <code>search_path = billing, public</code>, where does <code>CREATE TABLE notes (…)</code> put the table?', opts: ['billing', 'public', 'pg_catalog', 'It errors'], a: 0, why: 'New objects go in the first existing schema in search_path — billing.' },
        { q: 'You need to join a table from database A with one from database B. What happens with a plain query?', opts: ['It works if both are on the same server', 'It uses a foreign key', 'Error: cross-database references are not implemented', 'It copies the table automatically'], a: 2, why: 'A connection sees one database. Use postgres_fdw/dblink, or put the data in schemas of one database.' },
        { q: 'What did PG 15 change about the public schema?', opts: ['It was removed', 'It moved to pg_catalog', 'It became read-only for superusers', 'CREATE on it is no longer granted to all roles, and it is owned by pg_database_owner'], a: 3, why: 'This closes the search_path trojan-function hole for new clusters.' },
      ],
      keywords: ['cluster', 'database', 'schema', 'search_path', 'public', 'pg_catalog', 'template1', 'template0'],
      docs: [
        ['Schemas', 'https://www.postgresql.org/docs/current/ddl-schemas.html'],
        ['Managing Databases: Overview', 'https://www.postgresql.org/docs/current/manage-ag-overview.html'],
        ['Template Databases', 'https://www.postgresql.org/docs/current/manage-ag-templatedbs.html'],
      ],
      related: ['first-db', 'roles-privileges', 'fdw', 'schema-design'],
    },

    {
      id: 'sample-data',
      stage: 'start',
      level: 1,
      e: '🎲',
      title: 'Load sample data and a practice plan',
      one: 'Get realistic data to practise on: a sample database like Pagila, a built-in pgbench dataset, or millions of fake rows made with generate_series.',
      why: 'You can’t learn indexing, EXPLAIN or query tuning on a table with five rows — everything is instant. Realistic volumes show you what the planner actually does and why some queries are slow.',
      analogy: { e: '🏋️', t: 'Learning SQL on an empty database is like learning to drive in an empty car park. Sample data is the real road, with traffic.' },
      sections: [
        {
          h: 'Option 1 — Pagila (the classic DVD-rental schema)',
          p: '<p><b>Pagila</b> is a Postgres port of MySQL’s Sakila sample: films, actors, customers, rentals and payments across ~15 tables with foreign keys, views, functions and partitioned payments. It is ideal for practising joins and aggregates. Get the SQL files from the Pagila GitHub repository (<code>devrimgunduz/pagila</code>).</p>',
          code: `createdb pagila
psql -d pagila -f pagila-schema.sql
psql -d pagila -f pagila-data.sql
psql -d pagila -c '\\dt'`,
          lang: 'sh',
          tip: 'The popular <b>dvdrental</b> database used by many tutorials is the same idea, shipped as a <code>.tar</code> archive: <code>createdb dvdrental &amp;&amp; pg_restore -d dvdrental dvdrental.tar</code>. Other good samples: Chinook (music store), Northwind (orders), and the Postgres Pro “airlines” demo database.',
        },
        {
          h: 'Option 2 — pgbench, already installed',
          p: '<p><code>pgbench</code> ships with Postgres. Its <code>-i</code> (initialise) mode creates four tables; scale factor 1 = 100,000 rows in <code>pgbench_accounts</code>. It is a quick way to get a big, simple table, and you can then use pgbench to run load tests.</p>',
          code: `createdb bench
pgbench -i -s 10 bench          # 1,000,000 accounts
psql -d bench -c 'SELECT count(*) FROM pgbench_accounts;'
pgbench -c 4 -T 30 bench        # 4 clients for 30 seconds of TPC-B-like load`,
          lang: 'sh',
        },
        {
          h: 'Option 3 — make your own with generate_series',
          p: '<p><code>generate_series(start, stop)</code> returns a set of rows; combine it with <code>random()</code> to create any amount of fake data in seconds. This is the most flexible approach because you control the shape, sizes and skew.</p>',
          code: `CREATE TABLE customers AS
SELECT g AS id,
       'Customer ' || g AS name,
       'user' || g || '@example.com' AS email,
       (ARRAY['Pune','Leeds','Austin','Berlin','Dubai'])[1 + floor(random() * 5)::int] AS city
FROM generate_series(1, 100000) AS g;
ALTER TABLE customers ADD PRIMARY KEY (id);

CREATE TABLE orders AS
SELECT g AS id,
       1 + floor(random() * 100000)::int AS customer_id,
       round((random() * 500)::numeric, 2) AS amount,
       (ARRAY['new','paid','shipped','cancelled'])[1 + floor(random() * 4)::int] AS status,
       now() - random() * interval '365 days' AS created_at
FROM generate_series(1, 1000000) AS g;
ALTER TABLE orders ADD PRIMARY KEY (id);
ANALYZE customers, orders;

SELECT pg_size_pretty(pg_total_relation_size('orders'));`,
          out: ` pg_size_pretty
----------------
 87 MB
(1 row)`,
          tip: 'PG 17 added <code>random(min, max)</code>: <code>random(1, 100000)</code> returns a random integer in that inclusive range, which is simpler than <code>1 + floor(random() * n)::int</code>.',
        },
        {
          h: 'Make data realistic: skew and dates',
          p: '<p>Real data is not uniform. A few customers place most orders; most rows are recent. Skew matters because the planner chooses differently for common and rare values.</p>',
          code: `-- skewed: low customer ids get far more orders (power curve)
SELECT 1 + floor(100000 * power(random(), 3))::int AS customer_id
FROM generate_series(1, 5);

-- one row per day for a year, handy for time-series practice
SELECT d::date AS day, round((1000 + random() * 500)::numeric, 2) AS revenue
FROM generate_series('2025-01-01'::date, '2025-12-31', interval '1 day') AS d
LIMIT 3;

SELECT setseed(0.42);   -- makes random() repeatable for this session`,
        },
        {
          h: 'A practice plan',
          p: '<ol><li><b>Week 1 — SQL basics</b> on Pagila: filter, sort, join films ↔ actors ↔ categories, group rentals by month.</li><li><b>Week 2 — Advanced SQL</b>: window functions (top 3 films per category), CTEs, upserts, JSONB.</li><li><b>Week 3 — Performance</b> on the 1M-row <code>orders</code> table: run <code>EXPLAIN ANALYZE</code>, add indexes, compare plans, try partial and multicolumn indexes.</li><li><b>Week 4 — Internals and ops</b>: watch MVCC with <code>xmin</code>/<code>xmax</code>, vacuum, locks between two psql sessions, take a <code>pg_dump</code> and restore it.</li></ol><p>Keep a scratch file of queries; re-run them after every change so you see the effect.</p>',
        },
      ],
      gotchas: [
        '<code>CREATE TABLE … AS</code> copies data only — no primary key, indexes, defaults or constraints. Add them afterwards.',
        'After a bulk load, run <code>ANALYZE</code> (or wait for autovacuum). Until then, the planner’s row estimates are guesses and plans may look odd.',
        '<code>random()</code> is volatile: it is re-evaluated per row, which is what you want here, but it means the same query returns different data each run. Use <code>setseed()</code> for repeatability.',
        'A pg_dump <code>.sql</code> file is loaded with <code>psql -f</code>; a custom/tar archive (<code>.dump</code>, <code>.tar</code>) needs <code>pg_restore</code>. Using the wrong tool gives confusing errors.',
      ],
      tryit: [
        { task: 'Create a <code>page_views</code> table with 500,000 rows over the last 30 days, with a random <code>user_id</code> between 1 and 10,000 and a random path from a list of five.', sol: `CREATE TABLE page_views AS
SELECT g AS id,
       1 + floor(random() * 10000)::int AS user_id,
       (ARRAY['/','/pricing','/docs','/blog','/signup'])[1 + floor(random() * 5)::int] AS path,
       now() - random() * interval '30 days' AS viewed_at
FROM generate_series(1, 500000) AS g;
ANALYZE page_views;` },
        { task: 'Count page views per path, most popular first, and check the table size.', sol: `SELECT path, count(*) FROM page_views GROUP BY path ORDER BY count(*) DESC;
SELECT pg_size_pretty(pg_total_relation_size('page_views'));` },
        { task: 'Generate the first day of every month in 2025.', sol: `SELECT generate_series('2025-01-01'::date, '2025-12-01', interval '1 month')::date AS month_start;` },
      ],
      quiz: [
        { q: 'What does <code>pgbench -i -s 10</code> create in pgbench_accounts?', opts: ['1,000,000 rows', '100,000 rows', '10 rows', '10 tables'], a: 0, why: 'Each scale unit is 100,000 accounts, so scale 10 = 1,000,000 rows.' },
        { q: 'Why run ANALYZE after loading sample data?', opts: ['To compress it', 'To create indexes', 'To update planner statistics so it estimates row counts correctly', 'To check constraints'], a: 2, why: 'ANALYZE samples the table and stores statistics the planner uses to pick plans.' },
        { q: 'Which function generates a set of rows from 1 to N?', opts: ['range(1, N)', 'series(N)', 'generate_series(1, N)', 'seq(1, N)'], a: 2, why: '<code>generate_series</code> is a set-returning function for integers, numerics and timestamps.' },
        { q: 'How do you load a <code>.tar</code> archive created by pg_dump?', opts: ['psql -f file.tar', 'COPY FROM', '\\i file.tar', 'pg_restore -d db file.tar'], a: 3, why: 'Archive formats (custom, directory, tar) are read by pg_restore; plain .sql files by psql.' },
      ],
      keywords: ['Pagila', 'dvdrental', 'pgbench', 'generate_series', 'random()', 'setseed', 'pg_restore', 'ANALYZE'],
      docs: [
        ['Set Returning Functions', 'https://www.postgresql.org/docs/current/functions-srf.html'],
        ['pgbench', 'https://www.postgresql.org/docs/current/pgbench.html'],
        ['Pagila sample database', 'https://github.com/devrimgunduz/pagila'],
      ],
      related: ['explain', 'indexes-btree', 'backups', 'crud'],
    },

    // ────────────────────────────── sql ──────────────────────────────

    {
      id: 'data-types',
      stage: 'sql',
      level: 1,
      e: '🔢',
      title: 'Data types — and how to choose them',
      one: 'Every column has a type that decides what values it accepts, how much space they take, and which operations and indexes work on them.',
      why: 'Types are your first line of data quality and the hardest thing to change later — switching <code>int</code> to <code>bigint</code> on a billion-row table rewrites it. Picking <code>numeric</code> for money and <code>timestamptz</code> for time avoids whole classes of bugs.',
      analogy: { e: '🧰', t: 'Types are labelled drawers: the “screws” drawer refuses nails. It feels strict, but you never find a sandwich in the screws drawer at 3 a.m.' },
      sections: [
        {
          h: 'Numbers: integers, numeric, floats',
          p: '<ul><li><code>smallint</code> (2 bytes, ±32,767), <code>integer</code>/<code>int</code> (4 bytes, ±2.1 billion), <code>bigint</code> (8 bytes, ±9.2×10<sup>18</sup>). Overflow raises an error — it never wraps silently.</li><li><code>numeric(p, s)</code> (alias <code>decimal</code>) — <b>exact</b> decimal arithmetic, up to 131,072 digits before the point. <code>numeric(12,2)</code> = 12 digits total, 2 after the point. Slower than integers, but correct. Use it for <b>money</b> and anything that must add up exactly.</li><li><code>real</code> (4 bytes, ~6 digits) and <code>double precision</code> (8 bytes, ~15 digits) — fast binary floating point, <b>inexact</b>. Good for measurements and science, bad for money.</li></ul><p>Integer division truncates: <code>7 / 2</code> is <code>3</code>. Make one side numeric to get decimals.</p>',
          code: `SELECT 7 / 2            AS int_div,
       7 / 2.0          AS numeric_div,
       0.1::float8 + 0.2::float8 AS float_sum,
       0.1 + 0.2        AS numeric_sum;

SELECT 2147483647::int + 1;   -- ERROR:  integer out of range`,
          out: ` int_div |    numeric_div     |      float_sum      | numeric_sum
---------+--------------------+---------------------+-------------
       3 | 3.5000000000000000 | 0.30000000000000004 |         0.3
(1 row)`,
          tip: 'Use <code>bigint</code> for primary keys of any table that might grow. Running out of <code>int</code> ids at 2.1 billion is a real, recurring production outage.',
        },
        {
          h: 'Text: text, varchar(n), char(n)',
          p: '<ul><li><code>text</code> — any length, the idiomatic choice.</li><li><code>varchar(n)</code> — text with a maximum length; inserting a longer value is an error.</li><li><code>char(n)</code> — pads with spaces to exactly <i>n</i>. Almost never what you want.</li></ul><p>In Postgres all three are stored the same way and have the <b>same performance</b>. There is no speed bonus for <code>varchar(255)</code>. If you need a length rule, many teams prefer <code>text</code> plus a <code>CHECK (char_length(x) &lt;= 200)</code>, which is easier to change later.</p><p>Strings use <b>single quotes</b>: <code>\'O\'\'Brien\'</code> (double the quote to escape it). Double quotes are for identifiers (table/column names).</p>',
          code: `SELECT 'abcdef'::varchar(3)    AS cast_truncates,
       length('ab'::char(5))   AS char_len,
       'O''Brien'              AS escaped;

CREATE TABLE t (code varchar(3));
INSERT INTO t VALUES ('abcd');   -- ERROR:  value too long for type character varying(3)`,
          out: ` cast_truncates | char_len | escaped
----------------+----------+---------
 abc            |        2 | O'Brien
(1 row)`,
        },
        {
          h: 'Time: timestamptz (almost always), timestamp, date, interval',
          p: '<ul><li><code>timestamptz</code> (<code>timestamp with time zone</code>) — an absolute instant. Input with an offset is converted to UTC for storage; output is shown in the session’s <code>TimeZone</code>. It does <b>not</b> store the original zone. 8 bytes, microsecond precision.</li><li><code>timestamp</code> (without time zone) — a wall-clock reading with no zone. “2025-03-30 02:30” in which city? Ambiguous across zones and DST changes.</li><li><code>date</code> — a calendar day (4 bytes). <code>time</code> — time of day.</li><li><code>interval</code> — a duration: <code>interval \'2 hours 30 minutes\'</code>, <code>now() - interval \'7 days\'</code>.</li></ul><p>Rule: use <code>timestamptz</code> for “when did this happen”. Use <code>date</code> for birthdays and calendar days.</p>',
          code: `SET TimeZone = 'UTC';
SELECT '2025-06-01 12:00:00+04'::timestamptz AS stored_instant;

SET TimeZone = 'Asia/Kolkata';
SELECT '2025-06-01 12:00:00+04'::timestamptz AS same_instant_in_india;`,
          out: `     stored_instant
------------------------
 2025-06-01 08:00:00+00
(1 row)

 same_instant_in_india
---------------------------
 2025-06-01 13:30:00+05:30
(1 row)`,
        },
        {
          h: 'Boolean, uuid, bytea, json/jsonb and friends',
          p: '<ul><li><code>boolean</code> — <code>true</code>/<code>false</code>/<code>NULL</code>. Accepts <code>\'yes\'</code>, <code>\'t\'</code>, <code>\'1\'</code> as input; psql shows <code>t</code>/<code>f</code>.</li><li><code>uuid</code> — 128-bit id, stored in 16 bytes (never store UUIDs as 36-char text). <code>gen_random_uuid()</code> is built in (PG 13+); <code>uuidv7()</code> arrives in PG 18.</li><li><code>bytea</code> — raw bytes (small files, hashes, encrypted blobs).</li><li><code>jsonb</code> — parsed, binary JSON: indexable, deduplicates keys, fast to query. <code>json</code> keeps the exact input text (whitespace, key order, duplicate keys). Prefer <code>jsonb</code>.</li><li>Also built in: arrays (<code>int[]</code>, <code>text[]</code>), ranges (<code>tstzrange</code>, <code>int4range</code>), <code>inet</code>/<code>cidr</code> (IP addresses), <code>macaddr</code>, enums, <code>tsvector</code> (full-text search), geometric types, <code>xml</code>.</li></ul>',
          code: `SELECT true AND 'yes'::boolean       AS b,
       gen_random_uuid()            AS id,
       '{"plan":"pro","seats":5}'::jsonb -> 'seats' AS seats,
       '192.168.1.0/24'::cidr >> '192.168.1.42'::inet AS in_subnet;

SELECT pg_typeof(42), pg_typeof(4.2), pg_typeof(now());`,
          out: ` b |                  id                  | seats | in_subnet
---+--------------------------------------+-------+-----------
 t | 4b0e5f1c-2a8e-4f3b-9c55-7d1e2a6f9b31 | 5     | t
(1 row)

 pg_typeof | pg_typeof |        pg_typeof
-----------+-----------+--------------------------
 integer   | numeric   | timestamp with time zone
(1 row)`,
        },
        {
          h: 'Casting and how to choose',
          p: '<p>Convert types with <code>value::type</code> (Postgres style) or <code>CAST(value AS type)</code> (standard). Bad input is an error: <code>\'abc\'::int</code> fails with <code>invalid input syntax for type integer</code>. PG 16+ has <code>pg_input_is_valid(\'abc\', \'integer\')</code> to test first.</p><p><b>Cheat sheet</b>:</p><ul><li>IDs → <code>bigint GENERATED ALWAYS AS IDENTITY</code> or <code>uuid</code></li><li>Money → <code>numeric(12,2)</code> (or integer cents). Avoid the <code>money</code> type: its formatting depends on locale settings.</li><li>Names, emails, descriptions → <code>text</code></li><li>Event times → <code>timestamptz</code>; calendar days → <code>date</code></li><li>Flags → <code>boolean</code></li><li>Counts → <code>integer</code> or <code>bigint</code></li><li>Ratios, sensor readings → <code>double precision</code></li><li>Flexible attributes → <code>jsonb</code> (but keep columns you filter/join on as real columns)</li></ul>',
          code: `SELECT '42'::int + 1                       AS plus_one,
       CAST('2025-12-25' AS date) - current_date AS days_until,
       pg_input_is_valid('12x', 'integer')  AS valid_int,   -- PG 16+
       round(19.999::numeric, 2)            AS rounded;`,
        },
      ],
      gotchas: [
        'Floating point is inexact: <code>0.1 + 0.2</code> as <code>float8</code> is <code>0.30000000000000004</code>. Never store money in <code>real</code>/<code>double precision</code>.',
        '<code>varchar(n)</code> gives no performance benefit over <code>text</code> in Postgres. An explicit cast (<code>::varchar(3)</code>) silently truncates, while an INSERT of a too-long value errors.',
        '<code>timestamp</code> (without tz) does not store a zone. Mixing it with <code>timestamptz</code> causes silent conversions using the session’s TimeZone.',
        'Integer division truncates: <code>count_a / count_b</code> gives 0 for 1/3. Cast one side: <code>count_a::numeric / count_b</code>.',
        'Changing a column’s type later (e.g. <code>int</code> → <code>bigint</code>) rewrites the whole table under an exclusive lock. Choose generously up front.',
      ],
      tryit: [
        { task: 'Show that a <code>numeric</code> sum of 0.1 ten times is exactly 1, but a <code>float8</code> sum is not.', hint: 'Use <code>generate_series(1,10)</code> with <code>sum()</code>.', sol: `SELECT sum(0.1::numeric) AS exact, sum(0.1::float8) AS inexact
FROM generate_series(1, 10);` },
        { task: 'Display the current time in UTC, in New York and in Dubai, from one <code>now()</code> value.', sol: `SELECT now() AT TIME ZONE 'UTC'               AS utc,
       now() AT TIME ZONE 'America/New_York'  AS new_york,
       now() AT TIME ZONE 'Asia/Dubai'        AS dubai;` },
        { task: 'Pick types and create an <code>invoices</code> table: id, public uuid, customer email, amount, currency code (3 letters), paid flag, issued time, due date.', sol: `CREATE TABLE invoices (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  public_id   uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  email       text NOT NULL,
  amount      numeric(12,2) NOT NULL,
  currency    char(3) NOT NULL DEFAULT 'USD',
  paid        boolean NOT NULL DEFAULT false,
  issued_at   timestamptz NOT NULL DEFAULT now(),
  due_on      date NOT NULL
);` },
      ],
      quiz: [
        { q: 'Which type should store prices?', opts: ['numeric(12,2)', 'double precision', 'real', 'money'], a: 0, why: '<code>numeric</code> is exact decimal. Floats are inexact; <code>money</code> depends on the <code>lc_monetary</code> locale setting.' },
        { q: 'In Postgres, which is fastest for strings?', opts: ['char(n)', 'varchar(n)', 'text', 'They perform the same'], a: 3, why: 'All three use the same storage; <code>char(n)</code> can even be slower because of padding. Use <code>text</code> unless you need a limit.' },
        { q: 'What does <code>timestamptz</code> store?', opts: ['The time plus the original time zone name', 'Local wall-clock time', 'An absolute instant (UTC internally), shown in the session time zone', 'A Unix timestamp as text'], a: 2, why: 'It converts input to UTC and displays it in the current <code>TimeZone</code>; it does not keep the original zone.' },
        { q: 'What is <code>SELECT 5 / 2;</code>?', opts: ['2.5', '3', '2', 'An error'], a: 2, why: 'Both operands are integers, so integer division truncates to 2.' },
        { q: 'Inserting 2,147,483,648 into an <code>int</code> column…', opts: ['Wraps to a negative number', 'Is stored as bigint automatically', 'Is truncated', 'Raises “integer out of range”'], a: 3, why: 'Postgres checks ranges and raises an error rather than overflowing silently.' },
      ],
      keywords: ['bigint', 'numeric', 'double precision', 'text', 'varchar', 'timestamptz', 'uuid', 'jsonb', 'cast'],
      docs: [
        ['Data Types', 'https://www.postgresql.org/docs/current/datatype.html'],
        ['Numeric Types', 'https://www.postgresql.org/docs/current/datatype-numeric.html'],
        ['Date/Time Types', 'https://www.postgresql.org/docs/current/datatype-datetime.html'],
      ],
      related: ['create-table', 'dates-times', 'jsonb', 'schema-design'],
    },

    {
      id: 'create-table',
      stage: 'sql',
      level: 1,
      e: '🏗️',
      title: 'CREATE, ALTER and DROP TABLE',
      one: 'DDL (data definition language) creates and changes table structure: columns, defaults, and special table kinds like temporary and unlogged tables.',
      why: 'You will change table structure for the life of every app. Knowing which <code>ALTER TABLE</code> forms are instant and which rewrite the table or take heavy locks is the difference between a smooth deploy and an outage.',
      analogy: { e: '📐', t: 'CREATE TABLE draws the blueprint; ALTER TABLE renovates the building while people live in it — some changes are a coat of paint, others mean everyone moves out for a while.' },
      sections: [
        {
          h: 'CREATE TABLE',
          p: '<p>List columns with a name, a type, and optional constraints and defaults. <code>IF NOT EXISTS</code> skips creation (with a notice) if a table of that name already exists — it does <b>not</b> check that the existing table has the same columns.</p><p>Names: unquoted identifiers are folded to <b>lower case</b>; use <code>snake_case</code> and never quote. Identifiers longer than 63 bytes are truncated.</p>',
          code: `CREATE TABLE IF NOT EXISTS products (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  sku         text        NOT NULL UNIQUE,
  name        text        NOT NULL,
  price       numeric(10,2) NOT NULL DEFAULT 0,
  tags        text[]      NOT NULL DEFAULT '{}',
  created_at  timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE products IS 'Things we sell';
COMMENT ON COLUMN products.sku IS 'Stock keeping unit, unique per product';

CREATE TABLE IF NOT EXISTS products (id int);`,
          out: `CREATE TABLE
COMMENT
COMMENT
NOTICE:  relation "products" already exists, skipping
CREATE TABLE`,
        },
        {
          h: 'ALTER TABLE: the everyday changes',
          p: '<p>One <code>ALTER TABLE</code> can do several actions separated by commas — they run in one pass, which is cheaper than separate statements.</p>',
          code: `ALTER TABLE products ADD COLUMN description text;
ALTER TABLE products ADD COLUMN IF NOT EXISTS weight_g integer;
ALTER TABLE products RENAME COLUMN weight_g TO weight_grams;
ALTER TABLE products ALTER COLUMN price SET DEFAULT 9.99;
ALTER TABLE products ALTER COLUMN description SET NOT NULL;   -- scans table to check
ALTER TABLE products ALTER COLUMN description DROP NOT NULL;
ALTER TABLE products DROP COLUMN IF EXISTS weight_grams;
ALTER TABLE products RENAME TO catalog_items;
ALTER TABLE catalog_items RENAME TO products;

-- change a type, converting existing data with USING
ALTER TABLE products ALTER COLUMN price TYPE numeric(12,2);
ALTER TABLE products
  ADD COLUMN active boolean NOT NULL DEFAULT true,
  ADD COLUMN archived_at timestamptz;`,
        },
        {
          h: 'Which changes are cheap, which rewrite the table',
          p: '<p>Almost every <code>ALTER TABLE</code> takes an <b>ACCESS EXCLUSIVE</b> lock — it blocks all reads and writes on the table while it runs. That is fine if it takes milliseconds, painful if it takes minutes.</p><ul><li><b>Instant (metadata only)</b>: add a nullable column; add a column with a <b>non-volatile</b> default (PG 11+), e.g. <code>DEFAULT 0</code> or <code>DEFAULT now()</code>; drop a column (space is reclaimed later); rename; set/drop default; widen <code>varchar(n)</code> or change <code>varchar</code> → <code>text</code>.</li><li><b>Full scan, no rewrite</b>: <code>SET NOT NULL</code> (checks every row — unless a validated <code>CHECK (col IS NOT NULL)</code> constraint already proves it).</li><li><b>Full rewrite</b> (copies the table and rebuilds indexes): add a column with a <b>volatile</b> default like <code>DEFAULT gen_random_uuid()</code> or <code>clock_timestamp()</code>; most type changes such as <code>int</code> → <code>bigint</code>.</li></ul>',
          code: `-- protect production: give up instead of queueing behind a long query
SET lock_timeout = '3s';
ALTER TABLE products ADD COLUMN rating numeric(2,1);`,
          tip: 'Even an instant ALTER must <b>wait</b> for its ACCESS EXCLUSIVE lock. While it waits behind a long-running SELECT, every new query on that table queues behind it. Always set <code>lock_timeout</code> for migrations and retry. See the <b>migrations</b> lesson.',
        },
        {
          h: 'DROP TABLE and transactional DDL',
          p: '<p><code>DROP TABLE</code> removes the table, its data, indexes, triggers and constraints. If views or foreign keys depend on it, Postgres refuses unless you add <code>CASCADE</code> (which drops dependent views and FK <i>constraints</i>, not the other tables).</p><p>In Postgres, DDL is <b>transactional</b>: <code>CREATE</code>, <code>ALTER</code> and <code>DROP</code> can be rolled back. That makes migrations much safer than in databases where DDL auto-commits.</p>',
          code: `BEGIN;
DROP TABLE products;
SELECT count(*) FROM products;   -- ERROR: relation "products" does not exist
ROLLBACK;
SELECT count(*) FROM products;   -- it's back

DROP TABLE IF EXISTS old_imports;
DROP TABLE customers CASCADE;    -- also drops views/FK constraints that depend on it`,
        },
        {
          h: 'TEMP and UNLOGGED tables',
          p: '<ul><li><b>Temporary tables</b> live only for your session (or transaction with <code>ON COMMIT DROP</code>), are visible only to you, and live in a private <code>pg_temp</code> schema. Great for staging data in a multi-step job. Autovacuum doesn’t process them, so <code>ANALYZE</code> them yourself after loading.</li><li><b>Unlogged tables</b> skip the WAL, so writes are much faster — but after a crash they are <b>truncated</b> (emptied), and they are not replicated to standbys. Use for caches, scratch data, and bulk-load staging you can regenerate.</li></ul>',
          code: `CREATE TEMP TABLE import_rows (email text, amount numeric) ON COMMIT DROP;

CREATE UNLOGGED TABLE session_cache (
  key        text PRIMARY KEY,
  value      jsonb NOT NULL,
  expires_at timestamptz NOT NULL
);
ALTER TABLE session_cache SET LOGGED;     -- rewrites, now crash-safe
ALTER TABLE session_cache SET UNLOGGED;`,
        },
        {
          h: 'Copying structure: CREATE TABLE AS and LIKE',
          p: '<ul><li><code>CREATE TABLE … AS SELECT</code> (CTAS) creates a table from a query result. Only column names and types are copied — <b>no</b> constraints, defaults or indexes. <code>WITH NO DATA</code> copies just the shape.</li><li><code>CREATE TABLE new (LIKE old INCLUDING ALL)</code> copies columns plus defaults, NOT NULL and CHECK constraints, indexes (including PK/unique), identity and generated column definitions, comments, and storage settings. It never copies foreign keys or data.</li></ul>',
          code: `CREATE TABLE expensive_products AS
SELECT id, name, price FROM products WHERE price > 100;

CREATE TABLE products_archive (LIKE products INCLUDING ALL);
INSERT INTO products_archive OVERRIDING SYSTEM VALUE
SELECT * FROM products WHERE NOT active;

CREATE TABLE products_shape AS TABLE products WITH NO DATA;`,
        },
      ],
      gotchas: [
        '<code>CREATE TABLE IF NOT EXISTS</code> only checks the <b>name</b>. If an older table with different columns exists, your script carries on happily with the wrong structure.',
        'Creating a table as <code>"UserAccounts"</code> (quoted) forces you to quote it forever. Unquoted <code>UserAccounts</code> becomes <code>useraccounts</code>.',
        'Adding a column with <code>DEFAULT gen_random_uuid()</code> or <code>DEFAULT clock_timestamp()</code> rewrites the whole table (volatile default). <code>DEFAULT now()</code> is fast because <code>now()</code> is stable within a transaction.',
        '<code>DROP COLUMN</code> is instant but doesn’t free disk space immediately; space is reused as rows are updated, or reclaimed by a rewrite (<code>VACUUM FULL</code>, pg_repack).',
        'Unlogged tables are emptied after a crash and are missing on replicas. Never keep data you can’t rebuild in them.',
      ],
      tryit: [
        { task: 'Create a table <code>events</code> with an identity id, a <code>name</code>, a <code>payload jsonb</code> defaulting to an empty object, and <code>created_at</code>. Then add a nullable <code>user_id bigint</code> column and rename <code>name</code> to <code>event_type</code>.', sol: `CREATE TABLE events (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name       text NOT NULL,
  payload    jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE events ADD COLUMN user_id bigint;
ALTER TABLE events RENAME COLUMN name TO event_type;` },
        { task: 'Prove DDL is transactional: inside a transaction, drop a column, check <code>\\d</code>, then roll back.', sol: `BEGIN;
ALTER TABLE events DROP COLUMN payload;
\\d events
ROLLBACK;
\\d events` },
        { task: 'Make an empty copy of <code>events</code> with all its defaults and indexes, and compare with a CTAS copy using <code>\\d</code>.', sol: `CREATE TABLE events_like (LIKE events INCLUDING ALL);
CREATE TABLE events_ctas AS SELECT * FROM events WITH NO DATA;
\\d events_like
\\d events_ctas` },
        { task: 'Convert a text column of numbers to integer using <code>USING</code>.', sol: `CREATE TABLE legacy (qty text);
INSERT INTO legacy VALUES ('1'), ('25'), (' 7 ');
ALTER TABLE legacy ALTER COLUMN qty TYPE integer USING trim(qty)::integer;` },
      ],
      quiz: [
        { q: 'Which change is instant on a large table in PG 11+?', opts: ['ADD COLUMN status text NOT NULL DEFAULT \'new\'', 'ALTER COLUMN id TYPE bigint', 'ADD COLUMN token uuid DEFAULT gen_random_uuid()', 'SET LOGGED'], a: 0, why: 'A constant (non-volatile) default is stored in the catalog and returned for old rows without a rewrite. The others rewrite the table.' },
        { q: 'What does CREATE TABLE … AS SELECT copy?', opts: ['Everything including indexes', 'Only constraints', 'Columns and data only — no constraints, defaults or indexes', 'Only indexes'], a: 2, why: 'CTAS creates a plain table from the result; use LIKE … INCLUDING ALL to copy definitions.' },
        { q: 'What happens to an UNLOGGED table after a server crash?', opts: ['Nothing', 'It is truncated (emptied)', 'It becomes read-only', 'It is converted to a temp table'], a: 1, why: 'Without WAL, Postgres can’t guarantee consistency, so it resets unlogged tables to empty during crash recovery.' },
        { q: 'Why set lock_timeout before ALTER TABLE in production?', opts: ['To make the ALTER faster', 'To skip constraint checks', 'So a waiting ACCESS EXCLUSIVE lock request gives up instead of blocking every query that queues behind it', 'It is required by Postgres'], a: 2, why: 'Lock requests queue in order. An ALTER waiting behind a long query blocks all new queries on the table until it gets the lock.' },
      ],
      keywords: ['DDL', 'CREATE TABLE', 'ALTER TABLE', 'DROP TABLE', 'TEMP', 'UNLOGGED', 'CREATE TABLE AS', 'LIKE', 'lock_timeout'],
      docs: [
        ['CREATE TABLE', 'https://www.postgresql.org/docs/current/sql-createtable.html'],
        ['ALTER TABLE', 'https://www.postgresql.org/docs/current/sql-altertable.html'],
        ['Modifying Tables', 'https://www.postgresql.org/docs/current/ddl-alter.html'],
      ],
      related: ['constraints', 'data-types', 'migrations', 'locks'],
    },

    {
      id: 'constraints',
      stage: 'sql',
      level: 1,
      e: '🛡️',
      title: 'Constraints: PRIMARY KEY, FOREIGN KEY, UNIQUE, CHECK, NOT NULL, EXCLUDE',
      one: 'Constraints are rules the database enforces on every write, so bad data can’t get in no matter which app or script writes it.',
      why: 'Application validation has bugs, races and bypasses (a manual fix in psql, a second service). Database constraints are the only rules that are always true. They also help the planner and document your model.',
      analogy: { e: '🚧', t: 'Constraints are guard rails on a mountain road. Good drivers rarely touch them, but the one time someone does, they save the day.' },
      sections: [
        {
          h: 'NOT NULL, DEFAULT, PRIMARY KEY, UNIQUE',
          p: '<ul><li><code>NOT NULL</code> — the column must have a value. Make it the default for every column that should always be filled.</li><li><code>PRIMARY KEY</code> — unique + not null, one per table. Creates a unique B-tree index named <code>&lt;table&gt;_pkey</code>.</li><li><code>UNIQUE</code> — no two rows share the value(s). Also creates a unique index. Can span several columns: <code>UNIQUE (tenant_id, email)</code>.</li></ul><p>Name constraints yourself (<code>CONSTRAINT name …</code>) when the name will show up in error handling; otherwise Postgres generates names like <code>customers_email_key</code>.</p>',
          code: `CREATE TABLE customers (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id  bigint NOT NULL,
  email      text   NOT NULL,
  CONSTRAINT customers_tenant_email_uq UNIQUE (tenant_id, email)
);
INSERT INTO customers (tenant_id, email) VALUES (1, 'asha@example.com');
INSERT INTO customers (tenant_id, email) VALUES (1, 'asha@example.com');`,
          out: `INSERT 0 1
ERROR:  duplicate key value violates unique constraint "customers_tenant_email_uq"
DETAIL:  Key (tenant_id, email)=(1, asha@example.com) already exists.`,
        },
        {
          h: 'UNIQUE and NULLs: NULLS NOT DISTINCT (PG 15+)',
          p: '<p>By default, NULLs are <b>not equal</b> to each other, so a unique column can hold many NULLs. Often that’s what you want (many customers without a phone number). When it isn’t — say “at most one row per (user, deleted_at = NULL)” — PG 15 added <code>NULLS NOT DISTINCT</code>, which treats NULLs as equal for the constraint.</p>',
          code: `CREATE TABLE api_keys (
  user_id    bigint NOT NULL,
  revoked_at timestamptz,
  UNIQUE NULLS NOT DISTINCT (user_id, revoked_at)
);
INSERT INTO api_keys VALUES (1, NULL);
INSERT INTO api_keys VALUES (1, NULL);   -- ERROR: duplicate key ... (only one active key)

-- the classic alternative, works on every version: a partial unique index
CREATE UNIQUE INDEX one_active_key ON api_keys (user_id) WHERE revoked_at IS NULL;`,
        },
        {
          h: 'CHECK constraints',
          p: '<p>A <code>CHECK</code> is a boolean expression that must not be false for any row. It can use several columns of the <b>same row</b>, but not other rows or tables.</p><p>Important: a CHECK passes when the expression is <b>NULL</b> (unknown), not just true. <code>CHECK (price &gt; 0)</code> allows a NULL price — add <code>NOT NULL</code> too.</p>',
          code: `CREATE TABLE orders (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id bigint NOT NULL REFERENCES customers (id),
  status      text   NOT NULL DEFAULT 'new'
              CHECK (status IN ('new', 'paid', 'shipped', 'cancelled')),
  total       numeric(12,2) NOT NULL CHECK (total >= 0),
  shipped_at  timestamptz,
  CONSTRAINT shipped_has_date
    CHECK (status <> 'shipped' OR shipped_at IS NOT NULL)
);
INSERT INTO orders (customer_id, status, total) VALUES (1, 'shipped', 20);`,
          out: `ERROR:  new row for relation "orders" violates check constraint "shipped_has_date"
DETAIL:  Failing row contains (1, 1, shipped, 20.00, null).`,
        },
        {
          h: 'FOREIGN KEY and ON DELETE actions',
          p: '<p>A foreign key says “this value must exist in that other table’s key”. The referenced columns must have a PRIMARY KEY or UNIQUE constraint. What happens when the parent row is deleted (or its key updated) is up to you:</p><ul><li><code>NO ACTION</code> (default) — error if children exist; checked at the end of the statement and can be deferred.</li><li><code>RESTRICT</code> — like NO ACTION but checked immediately and never deferrable.</li><li><code>CASCADE</code> — delete (or update) the children too.</li><li><code>SET NULL</code> / <code>SET DEFAULT</code> — reset the child column. PG 15+ lets you list which columns to reset: <code>ON DELETE SET NULL (author_id)</code>.</li></ul><p><b>Postgres does not create an index on the referencing column.</b> Without one, every parent delete scans the whole child table, and joins are slower. Index your foreign-key columns.</p>',
          code: `CREATE TABLE order_items (
  order_id   bigint NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  product_id bigint NOT NULL REFERENCES products (id) ON DELETE RESTRICT,
  qty        int    NOT NULL CHECK (qty > 0),
  PRIMARY KEY (order_id, product_id)
);
CREATE INDEX ON order_items (product_id);   -- order_id is covered by the PK's leading column

INSERT INTO order_items VALUES (999, 1, 1);`,
          out: `ERROR:  insert or update on table "order_items" violates foreign key constraint "order_items_order_id_fkey"
DETAIL:  Key (order_id)=(999) is not present in table "orders".`,
        },
        {
          h: 'Deferrable constraints',
          p: '<p>Normally constraints are checked per statement. A <code>DEFERRABLE</code> constraint can be checked at <code>COMMIT</code> instead — useful for circular references or swapping unique values between rows. Only <code>UNIQUE</code>, <code>PRIMARY KEY</code>, <code>FOREIGN KEY</code> and <code>EXCLUDE</code> can be deferrable; <code>CHECK</code> and <code>NOT NULL</code> are always immediate.</p>',
          code: `CREATE TABLE playlist_tracks (
  playlist_id int NOT NULL,
  position    int NOT NULL,
  track       text NOT NULL,
  CONSTRAINT playlist_position_uq UNIQUE (playlist_id, position)
    DEFERRABLE INITIALLY IMMEDIATE
);
INSERT INTO playlist_tracks VALUES (1, 1, 'Intro'), (1, 2, 'Outro');

BEGIN;
SET CONSTRAINTS playlist_position_uq DEFERRED;
UPDATE playlist_tracks SET position = 3 - position WHERE playlist_id = 1;  -- swap 1 and 2
COMMIT;   -- checked here: OK`,
          tip: 'A deferrable unique constraint can’t be used as the conflict target of <code>INSERT … ON CONFLICT</code>, and is slightly slower. Make constraints deferrable only when you need it.',
        },
        {
          h: 'EXCLUDE constraints and adding constraints to live tables',
          p: '<p>An <b>exclusion constraint</b> generalises UNIQUE: no two rows may satisfy all the listed operator comparisons. The classic use is “no overlapping bookings for the same room”. Using <code>=</code> on a plain column inside a GiST index needs the <code>btree_gist</code> extension.</p><p>On big existing tables, add CHECK and FOREIGN KEY constraints in two steps so you don’t block writes during the full check: <code>NOT VALID</code> (instant, enforced for new rows) then <code>VALIDATE CONSTRAINT</code> (scans with a weaker lock). PG 18 also supports <code>NOT VALID</code> for NOT NULL constraints, and <code>NOT ENFORCED</code> CHECK/FK constraints that document a rule without checking it.</p>',
          code: `CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE TABLE room_bookings (
  room_id int       NOT NULL,
  during  tstzrange NOT NULL,
  EXCLUDE USING gist (room_id WITH =, during WITH &&)
);
INSERT INTO room_bookings VALUES (101, '[2025-06-01 10:00, 2025-06-01 11:00)');
INSERT INTO room_bookings VALUES (101, '[2025-06-01 10:30, 2025-06-01 12:00)');
-- ERROR:  conflicting key value violates exclusion constraint "room_bookings_room_id_during_excl"

-- live-table pattern
ALTER TABLE orders ADD CONSTRAINT total_cap CHECK (total < 1000000) NOT VALID;
ALTER TABLE orders VALIDATE CONSTRAINT total_cap;

-- list a table's constraints
SELECT conname, contype, pg_get_constraintdef(oid)
FROM pg_constraint WHERE conrelid = 'orders'::regclass;`,
        },
      ],
      gotchas: [
        'Foreign-key columns are <b>not</b> indexed automatically. Deleting one parent row then scans the entire child table — a classic hidden slowdown.',
        'A CHECK constraint passes when its expression is NULL. <code>CHECK (qty &gt; 0)</code> still allows <code>qty = NULL</code> unless the column is <code>NOT NULL</code>.',
        'UNIQUE allows multiple NULLs by default. Use <code>NULLS NOT DISTINCT</code> (PG 15+) or a partial unique index if NULL should count once.',
        '<code>ON DELETE CASCADE</code> chains can delete far more than you expect (customer → orders → items → shipments). Use it for true “owned” children only.',
        'Adding a FK or CHECK to a large table in one step locks writes while it scans. Use <code>NOT VALID</code> then <code>VALIDATE CONSTRAINT</code>.',
      ],
      tryit: [
        { task: 'Create <code>authors</code> and <code>books</code> where deleting an author sets <code>books.author_id</code> to NULL. Index the FK. Delete an author and check the book.', sol: `CREATE TABLE authors (id int PRIMARY KEY, name text NOT NULL);
CREATE TABLE books (
  id int PRIMARY KEY,
  title text NOT NULL,
  author_id int REFERENCES authors (id) ON DELETE SET NULL
);
CREATE INDEX ON books (author_id);
INSERT INTO authors VALUES (1, 'Ursula');
INSERT INTO books VALUES (1, 'The Dispossessed', 1);
DELETE FROM authors WHERE id = 1;
SELECT * FROM books;` },
        { task: 'Add a CHECK that a product’s <code>sale_price</code> is less than <code>price</code> when present. Test with a bad row.', sol: `CREATE TABLE deals (
  id int PRIMARY KEY,
  price numeric(10,2) NOT NULL,
  sale_price numeric(10,2),
  CHECK (sale_price IS NULL OR sale_price < price)
);
INSERT INTO deals VALUES (1, 10, 12);   -- ERROR: violates check constraint` },
        { task: 'Allow at most one <i>primary</i> address per user, using a partial unique index.', sol: `CREATE TABLE addresses (
  id serial PRIMARY KEY,
  user_id int NOT NULL,
  is_primary boolean NOT NULL DEFAULT false
);
CREATE UNIQUE INDEX one_primary_address ON addresses (user_id) WHERE is_primary;` },
      ],
      quiz: [
        { q: 'Which constraint does Postgres NOT back with an index automatically?', opts: ['PRIMARY KEY', 'UNIQUE', 'EXCLUDE', 'FOREIGN KEY (on the referencing column)'], a: 3, why: 'PK, UNIQUE and EXCLUDE need an index to work. FK enforcement uses the parent’s unique index; the child column is left unindexed unless you add one.' },
        { q: 'A table has <code>CHECK (discount &lt;= 50)</code> and no NOT NULL. Is <code>discount = NULL</code> allowed?', opts: ['Yes — NULL makes the check unknown, which passes', 'No', 'Only for superusers', 'Only if DEFERRABLE'], a: 0, why: 'A CHECK only fails when the expression is false. NULL comparisons yield unknown, which passes.' },
        { q: 'What does <code>UNIQUE NULLS NOT DISTINCT</code> (PG 15) change?', opts: ['It forbids NULLs', 'NULLs are treated as equal, so only one NULL per key is allowed', 'It makes the index smaller', 'Nothing'], a: 1, why: 'By default NULLs are distinct and unlimited; NULLS NOT DISTINCT treats them as one value.' },
        { q: 'Difference between NO ACTION and RESTRICT on a FK?', opts: ['None at all', 'NO ACTION is checked at the end of the statement and can be deferred; RESTRICT is checked immediately and can’t be deferred', 'RESTRICT cascades', 'NO ACTION sets NULL'], a: 1, why: 'Both prevent orphaning children; only NO ACTION can be deferred to the end of the statement or transaction.' },
        { q: 'Which constraint stops two overlapping bookings for the same room?', opts: ['UNIQUE (room_id, during)', 'EXCLUDE USING gist (room_id WITH =, during WITH &amp;&amp;)', 'CHECK', 'FOREIGN KEY'], a: 1, why: 'UNIQUE only catches identical values. EXCLUDE with the overlap operator &amp;&amp; rejects any overlapping range.' },
      ],
      keywords: ['PRIMARY KEY', 'FOREIGN KEY', 'ON DELETE CASCADE', 'UNIQUE', 'NULLS NOT DISTINCT', 'CHECK', 'DEFERRABLE', 'EXCLUDE', 'NOT VALID'],
      docs: [
        ['Constraints', 'https://www.postgresql.org/docs/current/ddl-constraints.html'],
        ['CREATE TABLE (constraint syntax)', 'https://www.postgresql.org/docs/current/sql-createtable.html'],
      ],
      related: ['create-table', 'nulls', 'ranges', 'migrations'],
    },

    {
      id: 'crud',
      stage: 'sql',
      level: 1,
      e: '✏️',
      title: 'INSERT, SELECT, UPDATE, DELETE, TRUNCATE and COPY',
      one: 'The four everyday data commands (create, read, update, delete), plus TRUNCATE to empty a table fast and COPY to move data in and out in bulk.',
      why: 'This is most of the SQL an application runs. Postgres adds powerful extras — <code>RETURNING</code>, <code>UPDATE … FROM</code>, <code>DELETE … USING</code>, <code>COPY</code> — that save round trips and make bulk work fast.',
      analogy: { e: '📒', t: 'A table is a ledger. INSERT writes new lines, UPDATE corrects lines, DELETE crosses them out, TRUNCATE tears out every page at once, and COPY photocopies a whole stack in or out.' },
      sections: [
        {
          h: 'INSERT: single, multi-row, from a query, RETURNING',
          p: '<p>Always list the target columns — it keeps working when columns are added later. One multi-row <code>INSERT</code> is far faster than many single-row ones (one round trip, one transaction). <code>RETURNING</code> gives back generated ids or any expression.</p>',
          code: `CREATE TABLE customers (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name       text NOT NULL,
  email      text NOT NULL UNIQUE,
  city       text,
  vip        boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO customers (name, email, city) VALUES
  ('Asha Rao',   'asha@example.com', 'Pune'),
  ('Ben Carter', 'ben@example.com',  'Leeds'),
  ('Chen Wei',   'chen@example.com', 'Austin')
RETURNING id, email;

-- copy rows produced by a query
INSERT INTO customers (name, email, city)
SELECT name, lower(email), city FROM signups WHERE confirmed;

-- a row of nothing but defaults
CREATE TABLE heartbeats (id bigint GENERATED ALWAYS AS IDENTITY, at timestamptz DEFAULT now());
INSERT INTO heartbeats DEFAULT VALUES;`,
          out: ` id |      email
----+------------------
  1 | asha@example.com
  2 | ben@example.com
  3 | chen@example.com
(3 rows)

INSERT 0 3`,
          tip: 'The command tag <code>INSERT 0 3</code> means 3 rows inserted (the 0 is a legacy OID field, always 0). For “insert or update if it exists”, see <b>upsert-returning</b> (<code>ON CONFLICT</code>, <code>MERGE</code>).',
        },
        {
          h: 'SELECT basics',
          p: '<p>A <code>SELECT</code> is logically evaluated in this order: <code>FROM</code>/<code>JOIN</code> → <code>WHERE</code> → <code>GROUP BY</code> → <code>HAVING</code> → <code>SELECT</code> list → <code>DISTINCT</code> → <code>ORDER BY</code> → <code>LIMIT</code>. That’s why a column alias defined in the SELECT list can be used in <code>ORDER BY</code> but not in <code>WHERE</code>.</p><p>Name the columns you need instead of <code>SELECT *</code> in application code: it sends less data, survives schema changes, and allows index-only scans.</p>',
          code: `SELECT id,
       name,
       upper(city)                    AS city_upper,
       created_at::date               AS signup_day,
       CASE WHEN vip THEN 'VIP' ELSE 'regular' END AS tier
FROM customers
WHERE city IS NOT NULL
ORDER BY signup_day DESC, name
LIMIT 10;

TABLE customers;   -- shorthand for SELECT * FROM customers`,
        },
        {
          h: 'UPDATE, including UPDATE … FROM',
          p: '<p><code>UPDATE</code> changes columns in the rows matched by <code>WHERE</code>. You can set several columns at once, use the old values in expressions, and pull values from another table with <code>FROM</code> (a Postgres extension; the join condition goes in <code>WHERE</code>).</p>',
          code: `UPDATE customers SET city = 'Mumbai' WHERE email = 'asha@example.com';

UPDATE products
SET price = price * 1.10,
    updated_at = now()
WHERE category = 'kitchen'
RETURNING id, price;

-- mark customers VIP if they spent over 1000, using another table
UPDATE customers AS c
SET vip = true
FROM (SELECT customer_id, sum(total) AS spent
      FROM orders GROUP BY customer_id) AS s
WHERE s.customer_id = c.id
  AND s.spent > 1000;`,
          tip: 'If the <code>FROM</code> side matches a target row <b>more than once</b>, only one of the matches is used and which one is unpredictable. Aggregate or deduplicate the source first, as above.',
        },
        {
          h: 'DELETE, DELETE … USING, and big deletes',
          p: '<p><code>DELETE</code> removes matched rows; <code>USING</code> joins another table into the condition. <code>RETURNING</code> shows what you removed. Remember that under MVCC deleted rows become dead tuples that VACUUM must clean — a 50-million-row delete in one statement creates a lot of bloat and a long transaction. Delete in batches instead.</p>',
          code: `DELETE FROM sessions WHERE expires_at < now() RETURNING id;

-- delete orders of test customers
DELETE FROM orders AS o
USING customers AS c
WHERE o.customer_id = c.id
  AND c.email LIKE '%@test.invalid';

-- batch delete: run repeatedly until it reports DELETE 0
DELETE FROM events
WHERE id IN (
  SELECT id FROM events
  WHERE created_at < now() - interval '90 days'
  LIMIT 10000
);`,
        },
        {
          h: 'TRUNCATE',
          p: '<p><code>TRUNCATE</code> empties a table instantly by swapping in new empty files instead of deleting row by row. It leaves no dead tuples. In Postgres it is <b>transactional</b> (can be rolled back), but it takes an <b>ACCESS EXCLUSIVE</b> lock and doesn’t fire <code>ON DELETE</code> triggers.</p>',
          code: `TRUNCATE staging_orders;
TRUNCATE staging_orders, staging_items RESTART IDENTITY;   -- also reset identity/serial counters
TRUNCATE customers CASCADE;   -- also truncates tables with FKs pointing at it (careful!)`,
        },
        {
          h: 'COPY: bulk load and export',
          p: '<p><code>COPY</code> is the fastest way to move many rows: one command streams CSV, text or binary data. <code>COPY … FROM \'/path\'</code> reads a file <b>on the database server</b> and needs superuser or the <code>pg_read_server_files</code> role. From your own machine use psql’s <code>\\copy</code> or <code>COPY … FROM STDIN</code> through your driver.</p><ul><li>PG 17: <code>ON_ERROR ignore</code> skips rows with bad values instead of failing the whole load; <code>LOG_VERBOSITY verbose</code> reports each skipped row.</li><li>PG 18: <code>REJECT_LIMIT n</code> fails the load if more than <i>n</i> rows are bad (used with <code>ON_ERROR ignore</code>).</li></ul>',
          code: `COPY customers (name, email, city)
FROM '/srv/import/customers.csv'
WITH (FORMAT csv, HEADER true);

-- export a query result to the client
COPY (SELECT id, email FROM customers WHERE vip) TO STDOUT WITH (FORMAT csv, HEADER);

-- PG 17+: skip malformed rows instead of aborting
COPY customers (name, email, city)
FROM '/srv/import/messy.csv'
WITH (FORMAT csv, HEADER true, ON_ERROR ignore, LOG_VERBOSITY verbose);

-- psql, file on your laptop
\\copy customers (name, email, city) FROM 'customers.csv' WITH (FORMAT csv, HEADER)`,
          out: `NOTICE:  skipping row due to data type incompatibility at line 7 for column "...": ...
NOTICE:  1 row was skipped due to data type incompatibility
COPY 999`,
        },
      ],
      gotchas: [
        '<code>UPDATE</code> or <code>DELETE</code> without <code>WHERE</code> affects every row. Write the WHERE first, run a <code>SELECT count(*)</code> with the same WHERE, or work inside <code>BEGIN</code>.',
        '<code>INSERT INTO t VALUES (…)</code> without a column list breaks (or silently misaligns values) when a column is added or reordered.',
        'In <code>UPDATE … FROM</code>, a target row matching several source rows is updated only once, with an arbitrary match.',
        'Server-side <code>COPY FROM \'file\'</code> looks on the database host’s filesystem. On managed databases use <code>\\copy</code> or <code>COPY FROM STDIN</code>.',
        '<code>TRUNCATE</code> needs an ACCESS EXCLUSIVE lock — it waits for (and blocks) every query on the table.',
      ],
      tryit: [
        { task: 'Insert three products in one statement and get back their ids and prices.', sol: `CREATE TABLE products (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL, category text, price numeric(10,2) NOT NULL
);
INSERT INTO products (name, category, price) VALUES
  ('Coffee mug', 'kitchen', 9.50),
  ('Tea pot', 'kitchen', 24.00),
  ('Notebook', 'office', 4.99)
RETURNING id, price;` },
        { task: 'Raise kitchen prices by 5% (rounded to 2 decimals) and show the old-to-new change in one statement.', hint: 'In a plain UPDATE, RETURNING sees the new values; a CTE that reads the old row first is one way. PG 18 adds <code>RETURNING old.price, new.price</code>.', sol: `UPDATE products SET price = round(price * 1.05, 2)
WHERE category = 'kitchen'
RETURNING id, name, price AS new_price;
-- PG 18+:
-- UPDATE products SET price = round(price * 1.05, 2)
-- WHERE category = 'kitchen' RETURNING old.price AS before, new.price AS after;` },
        { task: 'Export all products to CSV on your machine with psql, then load it back into a new table.', sol: `\\copy products TO 'products.csv' WITH (FORMAT csv, HEADER)
CREATE TABLE products_copy (LIKE products);
\\copy products_copy FROM 'products.csv' WITH (FORMAT csv, HEADER)` },
        { task: 'Delete every product in category <code>office</code> and return the deleted names.', sol: `DELETE FROM products WHERE category = 'office' RETURNING name;` },
      ],
      quiz: [
        { q: 'What is the fastest way to load 10 million rows from a CSV?', opts: ['COPY (or \\copy)', 'Multi-row INSERTs of 1 row each', '10 million INSERTs', 'UPDATE … FROM'], a: 0, why: 'COPY streams data with minimal per-row overhead and is the standard bulk-load path.' },
        { q: 'Why can’t you use a SELECT-list alias in WHERE?', opts: ['Aliases are case-sensitive', 'It’s a bug', 'Only ORDER BY supports expressions', 'WHERE is evaluated before the SELECT list'], a: 3, why: 'Logically WHERE runs before the SELECT list, so the alias doesn’t exist yet. ORDER BY runs after, so it can use aliases.' },
        { q: 'Which statement is true about TRUNCATE in Postgres?', opts: ['It is transactional but takes an ACCESS EXCLUSIVE lock', 'It fires ON DELETE row triggers', 'It cannot be rolled back', 'It leaves dead tuples for VACUUM'], a: 0, why: 'TRUNCATE can be rolled back, doesn’t fire row-level delete triggers, creates no dead tuples, and needs the strongest table lock.' },
        { q: 'What does PG 17’s <code>COPY … ON_ERROR ignore</code> do?', opts: ['Ignores constraint violations', 'Disables triggers', 'Ignores all errors including disk full', 'Skips rows whose values can’t be converted to the column type'], a: 3, why: 'It handles data type conversion errors only; constraint violations (unique, FK, check) still abort the COPY.' },
      ],
      keywords: ['INSERT', 'RETURNING', 'UPDATE FROM', 'DELETE USING', 'TRUNCATE', 'COPY', '\\copy', 'ON_ERROR', 'batch delete'],
      docs: [
        ['Data Manipulation', 'https://www.postgresql.org/docs/current/dml.html'],
        ['UPDATE', 'https://www.postgresql.org/docs/current/sql-update.html'],
        ['COPY', 'https://www.postgresql.org/docs/current/sql-copy.html'],
      ],
      related: ['filtering', 'upsert-returning', 'transactions-isolation', 'vacuum'],
    },

    {
      id: 'filtering',
      stage: 'sql',
      level: 1,
      e: '🔍',
      title: 'Filtering, sorting and pagination',
      one: 'WHERE picks rows, ORDER BY sorts them, LIMIT/FETCH cuts the list, and DISTINCT / DISTINCT ON removes duplicates.',
      why: 'Nearly every query filters and sorts. Small details — <code>BETWEEN</code> with timestamps, NULL ordering, OFFSET pagination — cause real bugs and slow pages. Postgres extras like <code>DISTINCT ON</code> and <code>WITH TIES</code> replace whole subqueries.',
      analogy: { e: '🧺', t: 'WHERE is the sieve, ORDER BY lines up what’s left, LIMIT takes the first handful, and DISTINCT ON keeps one of each kind.' },
      sections: [
        {
          h: 'The sample table',
          p: '<p>All examples in this lesson use this small table. Create it in a scratch database to follow along.</p>',
          code: `CREATE TABLE products (
  id       int PRIMARY KEY,
  name     text NOT NULL,
  category text,
  price    numeric(10,2) NOT NULL,
  stock    int NOT NULL
);
INSERT INTO products VALUES
  (1, 'Coffee mug', 'kitchen',   9.50, 120),
  (2, 'Tea pot',    'kitchen',  24.00,  15),
  (3, 'T-shirt',    'clothing', 19.00,   0),
  (4, 'Hoodie',     'clothing', 45.00,  30),
  (5, 'Notebook',   'office',    4.99, 500),
  (6, 'Desk lamp',  'office',   39.00,   8),
  (7, 'Gift card',  NULL,       24.00, 999);`,
        },
        {
          h: 'WHERE: comparisons, AND/OR, IN, BETWEEN',
          p: '<ul><li>Comparison: <code>=</code>, <code>&lt;&gt;</code> (or <code>!=</code>), <code>&lt;</code>, <code>&lt;=</code>, <code>&gt;</code>, <code>&gt;=</code>.</li><li><code>AND</code> binds tighter than <code>OR</code>. <code>a OR b AND c</code> means <code>a OR (b AND c)</code> — use parentheses whenever you mix them.</li><li><code>IN (…)</code> matches any value in a list; <code>NOT IN</code> the opposite (beware NULLs — see the <b>nulls</b> lesson). From application code, pass an array: <code>WHERE id = ANY($1)</code>.</li><li><code>BETWEEN a AND b</code> is <b>inclusive</b> on both ends.</li></ul>',
          code: `SELECT name, price
FROM products
WHERE category = 'kitchen'
   OR (category = 'office' AND price < 10)
ORDER BY price;

SELECT name FROM products WHERE id IN (1, 3, 5);
SELECT name FROM products WHERE id = ANY (ARRAY[1, 3, 5]);   -- same, array-friendly
SELECT name FROM products WHERE price BETWEEN 10 AND 25;     -- 10 <= price <= 25`,
          out: `    name    | price
------------+-------
 Notebook   |  4.99
 Coffee mug |  9.50
 Tea pot    | 24.00
(3 rows)`,
          tip: 'For time ranges, prefer half-open intervals: <code>created_at &gt;= \'2025-01-01\' AND created_at &lt; \'2025-02-01\'</code>. <code>BETWEEN \'2025-01-01\' AND \'2025-01-31\'</code> silently misses everything after midnight on the 31st.',
        },
        {
          h: 'Pattern matching: LIKE, ILIKE, regex',
          p: '<ul><li><code>LIKE</code>: <code>%</code> = any run of characters, <code>_</code> = exactly one. Case-sensitive.</li><li><code>ILIKE</code>: case-insensitive LIKE (Postgres extension).</li><li>Escape a literal <code>%</code> or <code>_</code> with a backslash: <code>LIKE \'50\\%%\'</code>.</li><li>Regular expressions: <code>~</code> (match), <code>~*</code> (case-insensitive), <code>!~</code> (doesn’t match).</li></ul><p>Performance: a plain B-tree index helps only left-anchored patterns (<code>\'Tea%\'</code>), and only with the <code>C</code> collation or a <code>text_pattern_ops</code> index. <code>\'%mug%\'</code> and <code>ILIKE</code> need a trigram index (<code>pg_trgm</code>).</p>',
          code: `SELECT name FROM products WHERE name LIKE 'T%';        -- Tea pot, T-shirt
SELECT name FROM products WHERE name ILIKE '%lamp%';   -- Desk lamp
SELECT name FROM products WHERE name LIKE '_-shirt';   -- T-shirt
SELECT name FROM products WHERE name ~* '^(tea|coffee)';
SELECT 'Save 50%' LIKE '%50\\%';                        -- true: \\% is a literal %`,
        },
        {
          h: 'ORDER BY and where NULLs go',
          p: '<p>Without <code>ORDER BY</code>, row order is <b>undefined</b> — it can change between runs, after an update, or when the plan changes. Sort by several keys, ascending or descending, by expressions, or by custom priorities with <code>CASE</code>.</p><p>NULLs sort as if <b>larger than any value</b>: last in <code>ASC</code>, first in <code>DESC</code>. Override with <code>NULLS FIRST</code> / <code>NULLS LAST</code>.</p>',
          code: `SELECT name, category FROM products ORDER BY category NULLS FIRST, name;

-- custom order: out-of-stock first, then by price, most expensive first
SELECT name, stock, price
FROM products
ORDER BY CASE WHEN stock = 0 THEN 0 ELSE 1 END, price DESC;`,
          out: `    name    | category
------------+----------
 Gift card  |
 Hoodie     | clothing
 T-shirt    | clothing
 Coffee mug | kitchen
 Tea pot    | kitchen
 Desk lamp  | office
 Notebook   | office
(7 rows)`,
        },
        {
          h: 'LIMIT, OFFSET, FETCH FIRST … WITH TIES',
          p: '<p><code>LIMIT n OFFSET m</code> skips <i>m</i> rows and returns <i>n</i>. The standard spelling is <code>OFFSET m ROWS FETCH FIRST n ROWS ONLY</code>. Always pair them with a deterministic <code>ORDER BY</code> (include a unique column like <code>id</code> as a tie-breaker).</p><p><code>FETCH FIRST n ROWS WITH TIES</code> (PG 13+) also returns any rows that tie with the last one on the <code>ORDER BY</code> key — perfect for “top 3, including ties”.</p>',
          code: `SELECT name, price
FROM products
ORDER BY price DESC
FETCH FIRST 3 ROWS WITH TIES;`,
          out: `   name    | price
-----------+-------
 Hoodie    | 45.00
 Desk lamp | 39.00
 Tea pot   | 24.00
 Gift card | 24.00
(4 rows)`,
        },
        {
          h: 'Keyset pagination: fast pages at any depth',
          p: '<p><code>OFFSET 100000</code> makes Postgres produce and throw away 100,000 rows on every request — page 5,000 is much slower than page 1. Rows inserted or deleted between requests also make pages skip or repeat items.</p><p><b>Keyset</b> (a.k.a. seek or cursor) pagination remembers the last row you showed and asks for rows after it. With a matching index, every page costs the same. Use a <b>row comparison</b> <code>(a, b) &lt; (x, y)</code> so ties on the first column are handled correctly.</p>',
          code: `CREATE INDEX ON orders (created_at DESC, id DESC);

-- first page
SELECT id, created_at, total FROM orders
ORDER BY created_at DESC, id DESC
LIMIT 20;

-- next page: pass the last row's (created_at, id) from the previous page
SELECT id, created_at, total FROM orders
WHERE (created_at, id) < ('2025-06-01 10:15:00+00', 81234)
ORDER BY created_at DESC, id DESC
LIMIT 20;`,
          tip: 'Keyset pagination can’t jump to “page 37” directly. That is usually fine (infinite scroll, “next” buttons, API cursors). Use OFFSET only for small tables or shallow pages.',
        },
        {
          h: 'DISTINCT and DISTINCT ON',
          p: '<p><code>DISTINCT</code> removes duplicate result rows. <code>DISTINCT ON (expr)</code> is a Postgres extension that keeps <b>the first row of each group</b>, where “first” is decided by <code>ORDER BY</code>. The <code>ORDER BY</code> must start with the same expressions as <code>DISTINCT ON</code>. It is the shortest way to write “latest order per customer” or “cheapest product per category”.</p>',
          code: `SELECT DISTINCT category FROM products ORDER BY category;

-- cheapest product in each category
SELECT DISTINCT ON (category) category, name, price
FROM products
ORDER BY category, price, id;`,
          out: ` category |    name    | price
----------+------------+-------
 clothing | T-shirt    | 19.00
 kitchen  | Coffee mug |  9.50
 office   | Notebook   |  4.99
          | Gift card  | 24.00
(4 rows)`,
        },
      ],
      gotchas: [
        'No <code>ORDER BY</code> = no guaranteed order, even if results “always” come back sorted on your laptop.',
        '<code>BETWEEN</code> is inclusive. For timestamps use <code>&gt;= start AND &lt; next_start</code>.',
        'Mixing <code>AND</code> and <code>OR</code> without parentheses is a top source of “why does it return deleted rows?” bugs.',
        'Paginating with ORDER BY on a non-unique column (e.g. only <code>created_at</code>) makes rows with equal values appear on two pages or none. Add <code>id</code> as a tie-breaker.',
        '<code>DISTINCT ON</code> without a full <code>ORDER BY</code> returns an arbitrary row per group.',
      ],
      tryit: [
        { task: 'List products that are in stock and cost between 5 and 30 inclusive, cheapest first.', sol: `SELECT name, price, stock FROM products
WHERE stock > 0 AND price BETWEEN 5 AND 30
ORDER BY price;` },
        { task: 'Find the most expensive product in each category (treat NULL category as its own group).', sol: `SELECT DISTINCT ON (category) category, name, price
FROM products
ORDER BY category, price DESC, id;` },
        { task: 'Return the 2 products with the lowest stock, plus any that tie with the second.', sol: `SELECT name, stock FROM products
ORDER BY stock
FETCH FIRST 2 ROWS WITH TIES;` },
        { task: 'Write the “next page” query for products ordered by price ascending then id, page size 3, after the row (price 19.00, id 3).', sol: `SELECT id, name, price FROM products
WHERE (price, id) > (19.00, 3)
ORDER BY price, id
LIMIT 3;` },
      ],
      quiz: [
        { q: 'In ascending order, where do NULLs appear by default?', opts: ['First', 'Random', 'Last', 'They are excluded'], a: 2, why: 'Postgres treats NULL as larger than any value: last for ASC, first for DESC.' },
        { q: 'Why is <code>OFFSET 500000 LIMIT 20</code> slow?', opts: ['LIMIT disables indexes', 'It sorts twice', 'OFFSET locks the table', 'Postgres must produce and discard 500,000 rows first'], a: 3, why: 'OFFSET rows are still computed, just not returned. Keyset pagination avoids that work.' },
        { q: 'What does <code>DISTINCT ON (customer_id) … ORDER BY customer_id, created_at DESC</code> return?', opts: ['The latest order for each customer', 'All orders', 'The oldest order for each customer', 'An error'], a: 0, why: 'DISTINCT ON keeps the first row per customer_id according to ORDER BY — the newest created_at.' },
        { q: 'Which matches “tea pot”, “Tea Pot” and “TEA POT”?', opts: ['LIKE \'tea%\'', '= \'tea pot\'', 'ILIKE \'tea%\'', 'SIMILAR TO \'Tea\''], a: 2, why: 'ILIKE is case-insensitive; LIKE and = are case-sensitive.' },
        { q: '<code>WHERE a = 1 OR b = 2 AND c = 3</code> is evaluated as…', opts: ['(a = 1 OR b = 2) AND c = 3', 'Left to right', 'a = 1 OR (b = 2 AND c = 3)', 'An error'], a: 2, why: 'AND has higher precedence than OR.' },
      ],
      keywords: ['WHERE', 'LIKE', 'ILIKE', 'BETWEEN', 'IN', 'ORDER BY', 'NULLS LAST', 'keyset pagination', 'DISTINCT ON', 'WITH TIES'],
      docs: [
        ['SELECT', 'https://www.postgresql.org/docs/current/sql-select.html'],
        ['Sorting Rows (ORDER BY)', 'https://www.postgresql.org/docs/current/queries-order.html'],
        ['LIMIT and OFFSET', 'https://www.postgresql.org/docs/current/queries-limit.html'],
      ],
      related: ['nulls', 'indexes-btree', 'query-tuning', 'window-functions'],
    },

    {
      id: 'nulls',
      stage: 'sql',
      level: 1,
      e: '🕳️',
      title: 'NULL and three-valued logic',
      one: 'NULL means “unknown or missing”; any comparison with it is unknown too, which changes how WHERE, aggregates, sorting, uniqueness and NOT IN behave.',
      why: 'NULL bugs are silent: no error, just missing rows or wrong totals. Understanding three-valued logic explains why <code>WHERE x &lt;&gt; 5</code> skips NULL rows and why <code>NOT IN</code> can return nothing at all.',
      analogy: { e: '📦', t: 'NULL is a sealed box. Is the box equal to 5? You don’t know. Is it equal to another sealed box? Still don’t know. The only honest answer you can give is “is it a sealed box?” — that’s IS NULL.' },
      sections: [
        {
          h: 'NULL is not a value, it’s “unknown”',
          p: '<p>Comparing anything to NULL with <code>=</code>, <code>&lt;&gt;</code>, <code>&lt;</code>… gives <b>NULL</b> (unknown), not true or false — even <code>NULL = NULL</code>. <code>WHERE</code> keeps only rows where the condition is <b>true</b>, so unknown rows are dropped.</p><p>Test for NULL with <code>IS NULL</code> / <code>IS NOT NULL</code>. To compare two values treating NULLs as equal, use <code>IS DISTINCT FROM</code> / <code>IS NOT DISTINCT FROM</code>.</p>',
          code: `SELECT NULL = NULL                  AS eq,
       NULL IS NULL                 AS is_null,
       NULL IS DISTINCT FROM NULL   AS null_vs_null,
       1 IS DISTINCT FROM NULL      AS one_vs_null;`,
          out: ` eq | is_null | null_vs_null | one_vs_null
----+---------+--------------+-------------
    | t       | f            | t
(1 row)`,
          tip: 'Add <code>\\pset null \'∅\'</code> to your <code>~/.psqlrc</code> so NULLs are visible in psql instead of looking like empty strings.',
        },
        {
          h: 'Three-valued logic: AND, OR, NOT',
          p: '<p>With TRUE, FALSE and UNKNOWN (NULL):</p><ul><li><code>TRUE AND NULL</code> → NULL; <code>FALSE AND NULL</code> → <b>FALSE</b> (false wins AND).</li><li><code>TRUE OR NULL</code> → <b>TRUE</b> (true wins OR); <code>FALSE OR NULL</code> → NULL.</li><li><code>NOT NULL</code> → NULL.</li></ul><p>Consequence: <code>WHERE status &lt;&gt; \'cancelled\'</code> does <b>not</b> return rows whose status is NULL. If you want them, say so: <code>WHERE status IS DISTINCT FROM \'cancelled\'</code> or <code>WHERE status &lt;&gt; \'cancelled\' OR status IS NULL</code>.</p>',
          code: `CREATE TABLE tasks (id int, status text);
INSERT INTO tasks VALUES (1, 'done'), (2, 'cancelled'), (3, NULL);

SELECT id FROM tasks WHERE status <> 'cancelled';                -- only 1
SELECT id FROM tasks WHERE status IS DISTINCT FROM 'cancelled';  -- 1 and 3`,
        },
        {
          h: 'Replacing NULLs: COALESCE and NULLIF',
          p: '<ul><li><code>COALESCE(a, b, c)</code> returns the first non-NULL argument. Use it for display defaults and to turn “no rows” sums into 0.</li><li><code>NULLIF(a, b)</code> returns NULL if <code>a = b</code>, else <code>a</code>. The classic use: avoid division by zero, or treat empty strings as missing.</li><li><code>num_nulls(…)</code> / <code>num_nonnulls(…)</code> count NULL arguments — handy in CHECK constraints such as “exactly one of these columns is set”.</li></ul>',
          code: `SELECT COALESCE(NULL, NULL, 'fallback')        AS first_non_null,
       100 / NULLIF(0, 0)                      AS safe_div,      -- NULL instead of error
       COALESCE(NULLIF(trim('   '), ''), 'n/a') AS blank_to_na;

-- exactly one contact method must be provided
CREATE TABLE contacts (
  email text, phone text,
  CHECK (num_nonnulls(email, phone) = 1)
);`,
          out: ` first_non_null | safe_div | blank_to_na
----------------+----------+-------------
 fallback       |          | n/a
(1 row)`,
        },
        {
          h: 'NULLs in aggregates',
          p: '<p>Aggregate functions <b>skip NULLs</b>. <code>count(*)</code> counts rows; <code>count(col)</code> counts non-NULL values. <code>avg</code> divides by the non-NULL count. Over zero rows (or all NULLs), <code>sum</code>, <code>avg</code>, <code>min</code>, <code>max</code> return <b>NULL</b>, not 0 — while <code>count</code> returns 0.</p><p>Exceptions: <code>array_agg</code> and <code>json_agg</code> <b>include</b> NULLs; <code>string_agg</code> skips them.</p>',
          code: `CREATE TABLE reviews (id int, rating int);
INSERT INTO reviews VALUES (1, 5), (2, 3), (3, NULL), (4, 4);

SELECT count(*)        AS all_rows,
       count(rating)   AS rated,
       avg(rating)     AS avg_rating,
       sum(rating)     AS total
FROM reviews;

SELECT sum(rating) AS s, COALESCE(sum(rating), 0) AS s0 FROM reviews WHERE id > 100;`,
          out: ` all_rows | rated |     avg_rating     | total
----------+-------+--------------------+-------
        4 |     3 | 4.0000000000000000 |    12
(1 row)

 s | s0
---+----
   |  0
(1 row)`,
        },
        {
          h: 'NULLs in UNIQUE, GROUP BY, DISTINCT, ORDER BY and strings',
          p: '<ul><li><b>UNIQUE</b>: NULLs are distinct by default, so many NULLs are allowed. PG 15+ <code>NULLS NOT DISTINCT</code> changes that.</li><li><b>GROUP BY / DISTINCT / UNION</b>: all NULLs go into <b>one</b> group (here they are treated as equal).</li><li><b>ORDER BY</b>: NULLs sort last in ASC, first in DESC; override with <code>NULLS FIRST/LAST</code>.</li><li><b>Strings</b>: <code>\'a\' || NULL</code> is NULL; <code>concat(\'a\', NULL)</code> and <code>concat_ws</code> skip NULLs. Unlike Oracle, the empty string <code>\'\'</code> is <b>not</b> NULL.</li><li><b>CHECK</b> constraints pass on NULL (unknown is not false).</li></ul>',
          code: `SELECT 'Hello ' || NULL           AS pipes,
       concat('Hello ', NULL)     AS concat_fn,
       concat_ws(' ', 'Ada', NULL, 'Lovelace') AS full_name,
       '' IS NULL                 AS empty_is_null;`,
          out: ` pipes | concat_fn |  full_name   | empty_is_null
-------+-----------+--------------+---------------
       | Hello     | Ada Lovelace | f
(1 row)`,
        },
        {
          h: 'The NOT IN trap',
          p: '<p><code>x NOT IN (1, 2, NULL)</code> means <code>x &lt;&gt; 1 AND x &lt;&gt; 2 AND x &lt;&gt; NULL</code>. The last part is always unknown, so the whole thing can never be true. If a subquery feeding <code>NOT IN</code> returns even one NULL, you get <b>zero rows</b>. Use <code>NOT EXISTS</code> instead — it is NULL-safe and usually faster.</p>',
          code: `SELECT 3 NOT IN (1, 2)       AS without_null,
       3 NOT IN (1, 2, NULL) AS with_null;

-- safe version of "customers with no orders"
SELECT c.id FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);`,
          out: ` without_null | with_null
--------------+-----------
 t            |
(1 row)`,
        },
      ],
      widget: 'nulls',
      gotchas: [
        '<code>WHERE col = NULL</code> never matches anything. Use <code>IS NULL</code>.',
        '<code>WHERE status &lt;&gt; \'x\'</code> silently excludes rows where status is NULL.',
        '<code>NOT IN (subquery)</code> returns no rows if the subquery yields any NULL. Prefer <code>NOT EXISTS</code>.',
        '<code>sum()</code> over no rows is NULL, not 0. Wrap with <code>COALESCE(sum(x), 0)</code> when the app expects a number.',
        '<code>a IS NOT DISTINCT FROM b</code> is NULL-safe but can’t use a regular B-tree index. On hot paths, prefer <code>a = b</code> plus an explicit <code>IS NULL</code> branch.',
      ],
      tryit: [
        { task: 'Using the <code>tasks</code> table, count tasks that are not done — including those with an unknown status.', sol: `SELECT count(*) FROM tasks WHERE status IS DISTINCT FROM 'done';` },
        { task: 'Compute an average rating per review table but show 0 when there are no ratings, and the percentage of reviews that have a rating.', sol: `SELECT COALESCE(round(avg(rating), 2), 0) AS avg_rating,
       round(100.0 * count(rating) / NULLIF(count(*), 0), 1) AS pct_rated
FROM reviews;` },
        { task: 'Show that <code>array_agg</code> keeps NULLs but <code>string_agg</code> drops them.', sol: `SELECT array_agg(rating), string_agg(rating::text, ',') FROM reviews;
-- {5,3,NULL,4} | 5,3,4` },
      ],
      quiz: [
        { q: 'What is <code>NULL = NULL</code>?', opts: ['true', 'false', 'An error', 'NULL (unknown)'], a: 3, why: 'Any ordinary comparison with NULL is unknown. Use IS NOT DISTINCT FROM to treat NULLs as equal.' },
        { q: 'What is <code>FALSE AND NULL</code>?', opts: ['FALSE', 'NULL', 'TRUE', 'Error'], a: 0, why: 'FALSE AND anything is FALSE, whatever the unknown value turns out to be.' },
        { q: 'Table has 10 rows; 4 have NULL in <code>score</code>. What is <code>count(score)</code>?', opts: ['10', 'NULL', '4', '6'], a: 3, why: 'count(col) counts non-NULL values only; count(*) would be 10.' },
        { q: 'Why can <code>WHERE id NOT IN (SELECT customer_id FROM orders)</code> return zero rows?', opts: ['NOT IN is unsupported', 'Subqueries can’t be used with NOT IN', 'If any customer_id is NULL, every comparison becomes unknown', 'It needs an index'], a: 2, why: 'x NOT IN (…, NULL) can never be true. NOT EXISTS doesn’t have this problem.' },
        { q: 'What does <code>COALESCE(NULLIF(x, \'\'), \'none\')</code> do?', opts: ['Returns x always', 'Returns NULL for \'none\'', 'Errors on empty strings', 'Turns empty strings and NULLs into \'none\''], a: 3, why: 'NULLIF maps \'\' to NULL, then COALESCE replaces NULL with \'none\'.' },
      ],
      keywords: ['NULL', 'three-valued logic', 'IS NULL', 'IS DISTINCT FROM', 'COALESCE', 'NULLIF', 'NOT IN', 'count(*)'],
      docs: [
        ['Comparison Functions and Operators', 'https://www.postgresql.org/docs/current/functions-comparison.html'],
        ['Conditional Expressions (COALESCE, NULLIF)', 'https://www.postgresql.org/docs/current/functions-conditional.html'],
      ],
      related: ['filtering', 'subqueries', 'aggregates', 'constraints'],
    },

    {
      id: 'joins',
      stage: 'sql',
      level: 1,
      e: '🔗',
      title: 'Joins: INNER, LEFT, RIGHT, FULL, CROSS, self, semi and anti',
      one: 'A join combines rows from two tables by matching them on a condition, with different rules for what to do with rows that have no match.',
      why: 'Relational design spreads data over many tables; joins put it back together. Picking the wrong join type — or filtering a LEFT JOIN in the wrong place — silently drops or duplicates rows in reports.',
      analogy: { e: '💃', t: 'A dance: INNER JOIN only counts couples. LEFT JOIN lists every person on the left, partnered or not. FULL JOIN lists everyone. CROSS JOIN pairs everyone with everyone.' },
      sections: [
        {
          h: 'The sample tables',
          p: '<p>Three customers and four orders. Chen has no orders; order 13 has no customer (a guest checkout).</p>',
          code: `CREATE TABLE customers (id int PRIMARY KEY, name text NOT NULL);
CREATE TABLE orders (
  id          int PRIMARY KEY,
  customer_id int REFERENCES customers (id),
  amount      numeric(10,2) NOT NULL
);
INSERT INTO customers VALUES (1, 'Asha'), (2, 'Ben'), (3, 'Chen');
INSERT INTO orders VALUES (10, 1, 25.00), (11, 1, 40.00), (12, 2, 15.00), (13, NULL, 99.00);`,
        },
        {
          h: 'INNER JOIN: only matches',
          p: '<p><code>JOIN</code> (= <code>INNER JOIN</code>) returns one row for every pair that satisfies the <code>ON</code> condition. Unmatched rows on either side disappear. A customer with two orders appears twice — joins multiply rows.</p>',
          code: `SELECT c.name, o.id AS order_id, o.amount
FROM customers AS c
JOIN orders    AS o ON o.customer_id = c.id
ORDER BY o.id;`,
          out: ` name | order_id | amount
------+----------+--------
 Asha |       10 |  25.00
 Asha |       11 |  40.00
 Ben  |       12 |  15.00
(3 rows)`,
        },
        {
          h: 'LEFT, RIGHT and FULL OUTER JOIN',
          p: '<ul><li><code>LEFT JOIN</code>: every row from the left table; NULLs where the right side has no match.</li><li><code>RIGHT JOIN</code>: the mirror image. Most people rewrite it as a LEFT JOIN with the tables swapped — easier to read.</li><li><code>FULL JOIN</code>: everything from both sides, NULL-padded where there is no match. Great for reconciling two lists.</li></ul>',
          code: `SELECT c.name, o.id AS order_id, o.amount
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
ORDER BY c.id, o.id;

SELECT c.name, o.id AS order_id, o.amount
FROM customers c
FULL JOIN orders o ON o.customer_id = c.id
ORDER BY o.id;`,
          out: ` name | order_id | amount
------+----------+--------
 Asha |       10 |  25.00
 Asha |       11 |  40.00
 Ben  |       12 |  15.00
 Chen |          |
(4 rows)

 name | order_id | amount
------+----------+--------
 Asha |       10 |  25.00
 Asha |       11 |  40.00
 Ben  |       12 |  15.00
      |       13 |  99.00
 Chen |          |
(5 rows)`,
        },
        {
          h: 'ON vs WHERE in outer joins (the #1 join bug)',
          p: '<p>A condition on the right table in <code>WHERE</code> runs <b>after</b> the join, so it removes the NULL-padded rows and your LEFT JOIN quietly becomes an INNER JOIN. Put conditions that restrict <i>which right rows match</i> into <code>ON</code>.</p>',
          code: `-- WRONG: Chen and Ben vanish (their o.amount is NULL or too small)
SELECT c.name, o.id FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.amount > 20;

-- RIGHT: every customer, with only their big orders attached
SELECT c.name, o.id FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id AND o.amount > 20
ORDER BY c.id, o.id;`,
          out: ` name | id
------+----
 Asha | 10
 Asha | 11
 Ben  |
 Chen |
(4 rows)`,
        },
        {
          h: 'Semi joins and anti joins: “has any” / “has none”',
          p: '<p>A <b>semi join</b> keeps left rows that have at least one match, without duplicating them. An <b>anti join</b> keeps left rows with no match. Write them with <code>EXISTS</code> / <code>NOT EXISTS</code>; Postgres plans these as real semi/anti joins. The <code>LEFT JOIN … WHERE right.id IS NULL</code> pattern is an equivalent anti join.</p>',
          code: `-- customers who ordered (each once, even with 2 orders)
SELECT c.name FROM customers c
WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);

-- customers who never ordered
SELECT c.name FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);

-- same anti join, LEFT JOIN style
SELECT c.name FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.id IS NULL;`,
          out: ` name
------
 Chen
(1 row)`,
        },
        {
          h: 'CROSS JOIN, self joins, USING and NATURAL',
          p: '<ul><li><code>CROSS JOIN</code>: every combination (rows × rows). Useful to generate grids, e.g. every product × every store, or every day × every metric.</li><li><b>Self join</b>: join a table to itself with two aliases — employees and their managers, or pairs of events.</li><li><code>USING (col)</code>: shorthand for <code>ON a.col = b.col</code> when both sides use the same name; the column appears once in <code>SELECT *</code>.</li><li><code>NATURAL JOIN</code>: joins on <b>all</b> same-named columns automatically. Avoid: adding an innocent <code>created_at</code> column to both tables silently changes the join.</li></ul>',
          code: `CREATE TABLE employees (id int PRIMARY KEY, name text, manager_id int REFERENCES employees);
INSERT INTO employees VALUES (1, 'Maya', NULL), (2, 'Omar', 1), (3, 'Lena', 1), (4, 'Raj', 2);

SELECT e.name AS employee, m.name AS manager
FROM employees e
LEFT JOIN employees m ON m.id = e.manager_id
ORDER BY e.id;

SELECT s.size, c.colour
FROM (VALUES ('S'), ('M'), ('L')) AS s(size)
CROSS JOIN (VALUES ('red'), ('blue')) AS c(colour);   -- 6 rows`,
          out: ` employee | manager
----------+---------
 Maya     |
 Omar     | Maya
 Lena     | Maya
 Raj      | Omar
(4 rows)`,
        },
        {
          h: 'Fan-out: why totals double',
          p: '<p>Joining a parent to <b>two</b> different child tables multiplies rows: a customer with 3 orders and 2 support tickets produces 6 rows, so <code>sum(o.amount)</code> is counted twice. Aggregate each child <b>before</b> joining (or use subqueries / LATERAL).</p><p>Under the hood Postgres picks one of three join algorithms — <b>nested loop</b>, <b>hash join</b>, or <b>merge join</b> — based on table sizes and indexes. You’ll read them in <code>EXPLAIN</code> output later.</p>',
          code: `-- correct: pre-aggregate each child table
SELECT c.name,
       COALESCE(o.total, 0)   AS order_total,
       COALESCE(t.tickets, 0) AS tickets
FROM customers c
LEFT JOIN (SELECT customer_id, sum(amount) AS total
           FROM orders GROUP BY customer_id) o ON o.customer_id = c.id
LEFT JOIN (SELECT customer_id, count(*) AS tickets
           FROM support_tickets GROUP BY customer_id) t ON t.customer_id = c.id;`,
        },
      ],
      widget: 'joins',
      gotchas: [
        'Filtering the right-hand table of a LEFT JOIN in <code>WHERE</code> turns it into an INNER JOIN. Move the condition into <code>ON</code>.',
        'Joins multiply rows. If a total looks too big, check for a one-to-many join you forgot about (fan-out).',
        'Forgetting the join condition (or writing <code>FROM a, b</code> without a WHERE) produces a cross join — millions of rows from two modest tables.',
        '<code>NATURAL JOIN</code> silently changes meaning when someone adds a same-named column. Always spell out <code>ON</code> or <code>USING</code>.',
        'Joining on columns of different types (e.g. <code>text</code> vs <code>int</code> ids) needs casts and can prevent index use. Keep FK and PK types identical.',
      ],
      tryit: [
        { task: 'List every order with the customer name, showing “guest” when there is no customer.', sol: `SELECT o.id, COALESCE(c.name, 'guest') AS customer, o.amount
FROM orders o
LEFT JOIN customers c ON c.id = o.customer_id
ORDER BY o.id;` },
        { task: 'For every customer, show the number of orders and total spent, including customers with zero orders.', sol: `SELECT c.name, count(o.id) AS orders, COALESCE(sum(o.amount), 0) AS spent
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
GROUP BY c.id, c.name
ORDER BY c.id;` },
        { task: 'Using <code>employees</code>, list pairs of colleagues who share the same manager (each pair once).', hint: 'Self join on manager_id and use <code>a.id &lt; b.id</code> to avoid duplicates.', sol: `SELECT a.name, b.name, a.manager_id
FROM employees a
JOIN employees b ON a.manager_id = b.manager_id AND a.id < b.id;` },
      ],
      quiz: [
        { q: 'Which join returns customers even if they have no orders?', opts: ['customers LEFT JOIN orders', 'INNER JOIN', 'customers RIGHT JOIN orders', 'CROSS JOIN'], a: 0, why: 'LEFT JOIN keeps all rows of the left table (customers), NULL-padding missing orders.' },
        { q: 'Why does <code>count(o.id)</code> (not <code>count(*)</code>) give 0 for customers without orders in a LEFT JOIN?', opts: ['count(*) is slower', 'The NULL-padded row has o.id = NULL, which count(col) skips', 'count(o.id) uses an index', 'No difference'], a: 1, why: 'count(*) counts the padded row as 1; count(o.id) ignores NULLs, giving 0.' },
        { q: 'A CROSS JOIN of a 1,000-row table and a 500-row table returns…', opts: ['1,500 rows', '500,000 rows', '500 rows', '1,000 rows'], a: 1, why: 'CROSS JOIN pairs every row with every row: 1,000 × 500.' },
        { q: 'Best way to find customers with no orders?', opts: ['WHERE id NOT IN (SELECT customer_id FROM orders)', 'INNER JOIN … WHERE o.id IS NULL', 'WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)', 'CROSS JOIN'], a: 2, why: 'NOT EXISTS is NULL-safe and planned as an anti join. NOT IN breaks if orders.customer_id contains NULLs (it does here).' },
      ],
      keywords: ['INNER JOIN', 'LEFT JOIN', 'FULL JOIN', 'CROSS JOIN', 'self join', 'semi join', 'anti join', 'USING', 'NATURAL', 'fan-out'],
      docs: [
        ['Table Expressions: Joined Tables', 'https://www.postgresql.org/docs/current/queries-table-expressions.html'],
        ['Tutorial: Joins Between Tables', 'https://www.postgresql.org/docs/current/tutorial-join.html'],
      ],
      related: ['subqueries', 'lateral', 'explain', 'aggregates'],
    },

    {
      id: 'aggregates',
      stage: 'sql',
      level: 1,
      e: '🧮',
      title: 'Aggregates: GROUP BY, HAVING, FILTER, ROLLUP and friends',
      one: 'Aggregate functions boil many rows down to one value per group — counts, sums, averages, lists — and GROUP BY decides what the groups are.',
      why: 'Every dashboard, report and metric is an aggregate. Postgres has a few gems — <code>FILTER</code>, ordered <code>string_agg</code>, <code>ROLLUP</code> — that turn ten queries into one.',
      analogy: { e: '🗂️', t: 'GROUP BY sorts receipts into piles by month; aggregates are the sticky notes you write on each pile: “12 receipts, £340 total”. HAVING throws away piles you don’t care about.' },
      sections: [
        {
          h: 'The sample table',
          code: `CREATE TABLE orders (
  id         int PRIMARY KEY,
  customer   text NOT NULL,
  status     text NOT NULL,
  amount     numeric(10,2) NOT NULL,
  created_at date NOT NULL
);
INSERT INTO orders VALUES
  (1, 'asha', 'paid',      25.00, '2025-01-05'),
  (2, 'asha', 'paid',      40.00, '2025-01-20'),
  (3, 'ben',  'cancelled', 15.00, '2025-01-21'),
  (4, 'ben',  'paid',      60.00, '2025-02-02'),
  (5, 'chen', 'paid',      10.00, '2025-02-14'),
  (6, 'chen', 'new',       35.00, '2025-02-28');`,
          p: '<p>Six orders from three customers across two months.</p>',
        },
        {
          h: 'GROUP BY and the core aggregates',
          p: '<p><code>count</code>, <code>sum</code>, <code>avg</code>, <code>min</code>, <code>max</code> are the workhorses. Every column in the SELECT list must either be inside an aggregate or listed in <code>GROUP BY</code> — otherwise Postgres doesn’t know which row’s value to show. (Exception: if you group by a table’s primary key, you may select any other column of that table.)</p><p>Result types: <code>sum(int)</code> returns <code>bigint</code>; <code>avg</code> of integers returns <code>numeric</code>.</p>',
          code: `SELECT customer,
       count(*)              AS orders,
       sum(amount)           AS total,
       round(avg(amount), 2) AS avg_order,
       max(created_at)       AS last_order
FROM orders
GROUP BY customer
ORDER BY total DESC;`,
          out: ` customer | orders | total | avg_order | last_order
----------+--------+-------+-----------+------------
 ben      |      2 | 75.00 |     37.50 | 2025-02-02
 asha     |      2 | 65.00 |     32.50 | 2025-01-20
 chen     |      2 | 45.00 |     22.50 | 2025-02-28
(3 rows)`,
        },
        {
          h: 'WHERE vs HAVING',
          p: '<p><code>WHERE</code> filters <b>rows before</b> grouping; it can’t use aggregates. <code>HAVING</code> filters <b>groups after</b> aggregation. Put every condition that doesn’t need an aggregate in <code>WHERE</code> — it shrinks the data early.</p>',
          code: `SELECT customer, sum(amount) AS paid_total
FROM orders
WHERE status = 'paid'            -- row filter
GROUP BY customer
HAVING sum(amount) > 50          -- group filter
ORDER BY paid_total DESC;`,
          out: ` customer | paid_total
----------+------------
 asha     |      65.00
 ben      |      60.00
(2 rows)`,
        },
        {
          h: 'FILTER: many conditional aggregates in one pass',
          p: '<p><code>agg(…) FILTER (WHERE condition)</code> applies the aggregate only to rows matching the condition. It is the clean, standard replacement for <code>sum(CASE WHEN … THEN 1 ELSE 0 END)</code> and builds pivot-style reports in one scan.</p>',
          code: `SELECT customer,
       count(*) FILTER (WHERE status = 'paid')       AS paid,
       count(*) FILTER (WHERE status = 'cancelled')  AS cancelled,
       sum(amount) FILTER (WHERE status = 'paid')    AS paid_total
FROM orders
GROUP BY customer
ORDER BY customer;`,
          out: ` customer | paid | cancelled | paid_total
----------+------+-----------+------------
 asha     |    2 |         0 |      65.00
 ben      |    1 |         1 |      60.00
 chen     |    1 |         0 |      10.00
(3 rows)`,
        },
        {
          h: 'Lists and more: string_agg, array_agg, json_agg, DISTINCT, percentiles',
          p: '<ul><li><code>string_agg(expr, \', \' ORDER BY …)</code> — joins strings with a separator. The <code>ORDER BY</code> inside the call fixes the order.</li><li><code>array_agg(expr ORDER BY …)</code>, <code>jsonb_agg(…)</code>, <code>jsonb_object_agg(key, value)</code> — build arrays and JSON for APIs.</li><li><code>count(DISTINCT customer)</code> — distinct non-NULL values.</li><li><code>bool_and</code> / <code>bool_or</code> — “all true?” / “any true?”.</li><li>Ordered-set aggregates: <code>percentile_cont(0.5) WITHIN GROUP (ORDER BY amount)</code> (median), <code>mode() WITHIN GROUP (ORDER BY status)</code>.</li><li><code>any_value(col)</code> (PG 16+) — “any value from the group, I don’t care which”.</li></ul>',
          code: `SELECT status,
       string_agg(DISTINCT customer, ', ' ORDER BY customer) AS who,
       array_agg(id ORDER BY id)                             AS ids
FROM orders
GROUP BY status
ORDER BY status;

SELECT count(DISTINCT customer) AS customers,
       percentile_cont(0.5) WITHIN GROUP (ORDER BY amount) AS median_amount,
       bool_or(status = 'cancelled') AS any_cancelled
FROM orders;`,
          out: `  status   |       who       |    ids
-----------+-----------------+-----------
 cancelled | ben             | {3}
 new       | chen            | {6}
 paid      | asha, ben, chen | {1,2,4,5}
(3 rows)`,
        },
        {
          h: 'Subtotals: GROUPING SETS, ROLLUP, CUBE',
          p: '<p>One query can produce several levels of grouping:</p><ul><li><code>ROLLUP (a, b)</code> = groups <code>(a, b)</code>, <code>(a)</code>, and the grand total <code>()</code> — perfect for subtotals.</li><li><code>CUBE (a, b)</code> = every combination: <code>(a, b)</code>, <code>(a)</code>, <code>(b)</code>, <code>()</code>.</li><li><code>GROUPING SETS ((a), (b), ())</code> = exactly the groupings you list.</li></ul><p>Subtotal rows have NULL in the rolled-up columns. <code>GROUPING(col)</code> returns 1 when that NULL means “all”, so you can tell it apart from a real NULL value.</p>',
          code: `SELECT date_trunc('month', created_at)::date AS month,
       status,
       sum(amount) AS total,
       GROUPING(status) AS is_subtotal
FROM orders
GROUP BY ROLLUP (date_trunc('month', created_at)::date, status)
ORDER BY month, status;`,
          out: `   month    |  status   | total  | is_subtotal
------------+-----------+--------+-------------
 2025-01-01 | cancelled |  15.00 |           0
 2025-01-01 | paid      |  65.00 |           0
 2025-01-01 |           |  80.00 |           1
 2025-02-01 | new       |  35.00 |           0
 2025-02-01 | paid      |  70.00 |           0
 2025-02-01 |           | 105.00 |           1
            |           | 185.00 |           1
(7 rows)`,
        },
      ],
      gotchas: [
        '<code>column "orders.status" must appear in the GROUP BY clause or be used in an aggregate function</code> — every non-aggregated column must be grouped (or functionally dependent on a grouped primary key).',
        '<code>sum</code>/<code>avg</code> over no rows return NULL; <code>count</code> returns 0. Use <code>COALESCE</code> where a number is expected.',
        'Aggregates skip NULLs, so <code>avg(rating)</code> averages only rated rows — which may or may not be what the business means.',
        'Aggregating after a one-to-many join counts the parent multiple times (fan-out). Pre-aggregate in a subquery, or use <code>count(DISTINCT …)</code> carefully.',
        'Without <code>ORDER BY</code> inside <code>string_agg</code>/<code>array_agg</code>, element order is not guaranteed.',
      ],
      tryit: [
        { task: 'Monthly revenue from paid orders and the number of distinct paying customers per month.', sol: `SELECT date_trunc('month', created_at)::date AS month,
       sum(amount) AS revenue,
       count(DISTINCT customer) AS payers
FROM orders
WHERE status = 'paid'
GROUP BY 1
ORDER BY 1;` },
        { task: 'One row per customer with total spent on paid orders, the share of their orders that were cancelled (as a percentage), and a comma-separated list of their order ids.', sol: `SELECT customer,
       COALESCE(sum(amount) FILTER (WHERE status = 'paid'), 0) AS paid_total,
       round(100.0 * count(*) FILTER (WHERE status = 'cancelled') / count(*), 1) AS pct_cancelled,
       string_agg(id::text, ',' ORDER BY id) AS order_ids
FROM orders
GROUP BY customer;` },
        { task: 'Build a JSON object mapping each customer to their total, in a single row.', sol: `SELECT jsonb_object_agg(customer, total)
FROM (SELECT customer, sum(amount) AS total FROM orders GROUP BY customer) t;` },
        { task: 'Show totals by status, by customer, and a grand total in one result using GROUPING SETS.', sol: `SELECT status, customer, sum(amount)
FROM orders
GROUP BY GROUPING SETS ((status), (customer), ())
ORDER BY status, customer;` },
      ],
      quiz: [
        { q: 'Where do you filter on <code>sum(amount) &gt; 100</code>?', opts: ['WHERE', 'ON', 'ORDER BY', 'HAVING'], a: 3, why: 'Aggregates are computed after WHERE; HAVING filters groups after aggregation.' },
        { q: 'What does <code>count(*) FILTER (WHERE status = \'paid\')</code> do?', opts: ['Counts only rows with status paid, within each group', 'Counts all rows', 'Filters the result rows', 'Errors — FILTER is MySQL syntax'], a: 0, why: 'FILTER restricts which input rows the aggregate sees; the query still returns every group.' },
        { q: '<code>GROUP BY ROLLUP (region, city)</code> produces which groupings?', opts: ['(region, city) only', '(region, city), (region), ()', 'All four combinations', '(city), ()'], a: 1, why: 'ROLLUP removes columns from the right one at a time down to the grand total. CUBE gives all combinations.' },
        { q: 'Return type of <code>avg()</code> on an integer column?', opts: ['integer', 'numeric', 'bigint', 'real'], a: 1, why: 'avg of integer types returns numeric so fractional averages aren’t lost.' },
      ],
      keywords: ['GROUP BY', 'HAVING', 'FILTER', 'string_agg', 'array_agg', 'count(DISTINCT)', 'percentile_cont', 'ROLLUP', 'CUBE', 'GROUPING SETS'],
      docs: [
        ['Aggregate Functions', 'https://www.postgresql.org/docs/current/functions-aggregate.html'],
        ['GROUP BY and HAVING', 'https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-GROUP'],
        ['Aggregate Expressions (FILTER, ORDER BY)', 'https://www.postgresql.org/docs/current/sql-expressions.html#SYNTAX-AGGREGATES'],
      ],
      related: ['window-functions', 'nulls', 'joins', 'views'],
    },

    {
      id: 'subqueries',
      stage: 'sql',
      level: 2,
      e: '🪆',
      title: 'Subqueries: scalar, IN, EXISTS, ANY/ALL, correlated',
      one: 'A subquery is a SELECT inside another statement — used as a single value, as a list to test against, as a yes/no existence check, or as a temporary table.',
      why: 'Subqueries let you express “customers who…”, “orders above average”, “products never sold” directly. Knowing which form Postgres optimises well (EXISTS) and which has traps (NOT IN) keeps queries both correct and fast.',
      analogy: { e: '🙋', t: 'A subquery is asking a colleague a quick side question in the middle of your task: “what’s the average order?” — then carrying on with the answer.' },
      sections: [
        {
          h: 'Scalar subqueries: one value',
          p: '<p>A subquery in parentheses that returns <b>one column and at most one row</b> can be used anywhere a value can. Zero rows gives NULL; more than one row is an error.</p>',
          code: `-- orders above the overall average
SELECT id, amount
FROM orders
WHERE amount > (SELECT avg(amount) FROM orders);

-- a computed column (correlated: runs per customer row)
SELECT c.name,
       (SELECT count(*) FROM orders o WHERE o.customer_id = c.id) AS order_count
FROM customers c;

SELECT (SELECT id FROM orders);   -- ERROR: more than one row returned by a subquery used as an expression`,
        },
        {
          h: 'IN and EXISTS',
          p: '<ul><li><code>x IN (SELECT col …)</code> — true if x equals any returned value.</li><li><code>EXISTS (SELECT 1 …)</code> — true if the subquery returns at least one row. The select list is ignored; <code>SELECT 1</code> is the convention.</li></ul><p>Postgres converts both into <b>semi joins</b>, so they are usually equally fast. <code>EXISTS</code> is more flexible (multi-column conditions, extra filters) and reads naturally as “there is a…”.</p>',
          code: `-- customers who placed an order over 30
SELECT name FROM customers
WHERE id IN (SELECT customer_id FROM orders WHERE amount > 30);

SELECT c.name FROM customers c
WHERE EXISTS (
  SELECT 1 FROM orders o
  WHERE o.customer_id = c.id AND o.amount > 30
);`,
        },
        {
          h: 'NOT EXISTS vs NOT IN',
          p: '<p>For “no matching row”, always prefer <code>NOT EXISTS</code>. <code>NOT IN</code> returns <b>no rows at all</b> if the subquery produces a single NULL, and Postgres can’t turn it into an efficient anti join. In the sample data from the joins lesson, order 13 has a NULL <code>customer_id</code>:</p>',
          code: `SELECT name FROM customers
WHERE id NOT IN (SELECT customer_id FROM orders);           -- 0 rows!

SELECT name FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);   -- Chen`,
          out: ` name
------
(0 rows)

 name
------
 Chen
(1 row)`,
          tip: 'If you must use NOT IN, filter NULLs inside: <code>NOT IN (SELECT customer_id FROM orders WHERE customer_id IS NOT NULL)</code>. But NOT EXISTS is still the better plan.',
        },
        {
          h: 'ANY / SOME and ALL',
          p: '<p>Compare a value with every row of a subquery (or an array) using any operator:</p><ul><li><code>x &gt; ANY (subquery)</code> — greater than at least one value. <code>= ANY</code> is the same as <code>IN</code>.</li><li><code>x &gt; ALL (subquery)</code> — greater than every value. <code>&lt;&gt; ALL</code> is the same as <code>NOT IN</code> (same NULL trap).</li><li><code>ALL</code> over an empty set is <b>true</b>; <code>ANY</code> over an empty set is false.</li></ul><p><code>= ANY($1)</code> with an array parameter is the idiomatic way to pass a list from application code.</p>',
          code: `-- orders bigger than every one of Ben's orders
SELECT id, amount FROM orders
WHERE amount > ALL (SELECT amount FROM orders WHERE customer_id = 2);

-- array form, great for app parameters
SELECT * FROM orders WHERE id = ANY ('{10,12}'::int[]);`,
        },
        {
          h: 'Subqueries in FROM (derived tables)',
          p: '<p>A subquery in <code>FROM</code> acts like a temporary table for that query. Use it to aggregate before joining or to name intermediate results. Since <b>PG 16</b> the alias is optional; older versions require <code>AS name</code>. For multi-step logic, CTEs (<code>WITH</code>) are often more readable.</p>',
          code: `SELECT c.name, t.total
FROM customers c
JOIN (
  SELECT customer_id, sum(amount) AS total
  FROM orders
  GROUP BY customer_id
) AS t ON t.customer_id = c.id
WHERE t.total > 20;`,
        },
        {
          h: 'Correlated subqueries and performance',
          p: '<p>A <b>correlated</b> subquery refers to the outer row (<code>o.customer_id = c.id</code>). Conceptually it runs once per outer row. <code>EXISTS</code>/<code>IN</code> forms are flattened into joins, but a correlated <b>scalar</b> subquery in the SELECT list appears in <code>EXPLAIN</code> as a <code>SubPlan</code> executed per row. That’s fine when an index makes each probe cheap and the outer set is small; for large sets, a join with GROUP BY or a <code>LATERAL</code> join is usually faster.</p>',
          code: `EXPLAIN
SELECT c.name,
       (SELECT max(amount) FROM orders o WHERE o.customer_id = c.id) AS biggest
FROM customers c;`,
          out: `                              QUERY PLAN
----------------------------------------------------------------------
 Seq Scan on customers c  (cost=...)
   SubPlan 1
     ->  Aggregate  (cost=...)
           ->  Seq Scan on orders o  (cost=...)
                 Filter: (customer_id = c.id)`,
        },
      ],
      gotchas: [
        '<code>NOT IN (subquery)</code> with any NULL in the result returns nothing. Use <code>NOT EXISTS</code>.',
        'A scalar subquery that can return 2+ rows works in testing and fails in production: <code>more than one row returned by a subquery used as an expression</code>. Add <code>LIMIT 1</code> with an <code>ORDER BY</code>, or an aggregate.',
        'A scalar subquery returning zero rows yields NULL — which then flows through arithmetic and comparisons silently.',
        'Correlated scalar subqueries in the SELECT list run per row; without an index on the inner column each run is a full scan.',
      ],
      tryit: [
        { task: 'List orders whose amount is above their own customer’s average order amount.', hint: 'Correlate the inner avg on customer_id.', sol: `SELECT o.id, o.customer_id, o.amount
FROM orders o
WHERE o.amount > (
  SELECT avg(o2.amount) FROM orders o2 WHERE o2.customer_id = o.customer_id
);` },
        { task: 'Find customers who have orders but none above 20.', sol: `SELECT c.name FROM customers c
WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)
  AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id AND o.amount > 20);` },
        { task: 'Reproduce the NOT IN trap, then fix it two ways.', sol: `SELECT name FROM customers WHERE id NOT IN (SELECT customer_id FROM orders);  -- 0 rows
SELECT name FROM customers WHERE id NOT IN (SELECT customer_id FROM orders WHERE customer_id IS NOT NULL);
SELECT name FROM customers c WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);` },
      ],
      quiz: [
        { q: 'What happens if a scalar subquery returns no rows?', opts: ['Error', 'It returns 0', 'It returns NULL', 'The outer row is skipped'], a: 2, why: 'Zero rows produce NULL; more than one row is an error.' },
        { q: 'Which is NULL-safe for “rows with no match”?', opts: ['NOT IN', '&lt;&gt; ALL', 'NOT EXISTS', 'All of them'], a: 2, why: 'NOT IN and &lt;&gt; ALL become unknown when the list contains NULL. NOT EXISTS only checks for row existence.' },
        { q: '<code>x &gt; ALL (empty subquery)</code> is…', opts: ['an error', 'false', 'NULL', 'true'], a: 3, why: 'ALL over an empty set is vacuously true (there is no value x fails to beat).' },
        { q: 'How does Postgres usually execute <code>WHERE EXISTS (correlated subquery)</code>?', opts: ['As a semi join', 'Runs it once per outer row, always', 'As a cross join', 'It materialises the whole outer table'], a: 0, why: 'The planner pulls EXISTS/IN up into semi joins (hash, merge or nested loop), which are efficient.' },
      ],
      keywords: ['subquery', 'scalar subquery', 'IN', 'EXISTS', 'NOT EXISTS', 'ANY', 'ALL', 'correlated', 'semi join', 'SubPlan'],
      docs: [
        ['Subquery Expressions', 'https://www.postgresql.org/docs/current/functions-subquery.html'],
        ['Scalar Subqueries', 'https://www.postgresql.org/docs/current/sql-expressions.html#SQL-SYNTAX-SCALAR-SUBQUERIES'],
      ],
      related: ['joins', 'nulls', 'ctes', 'lateral'],
    },

    {
      id: 'ctes',
      stage: 'sql',
      level: 2,
      e: '🧩',
      title: 'CTEs (WITH queries): readable steps, MATERIALIZED, data-modifying CTEs',
      one: 'A CTE (common table expression) names a subquery with WITH so you can build a query in readable steps — and in Postgres, those steps can even INSERT, UPDATE or DELETE.',
      why: 'Long reporting queries become maintainable when each step has a name. Data-modifying CTEs let you move, archive or create related rows in a single atomic statement — no app round trips.',
      analogy: { e: '🍳', t: 'A recipe’s prep list: “chop onions”, “make sauce”, then “combine”. Each named step is a CTE; the final SELECT is plating up.' },
      sections: [
        {
          h: 'WITH: naming steps',
          p: '<p>Each CTE is <code>name AS (query)</code>, separated by commas. Later CTEs and the main query can refer to earlier ones. They exist only for this one statement.</p>',
          code: `WITH paid AS (
  SELECT customer_id, sum(amount) AS total
  FROM orders
  WHERE status = 'paid'
  GROUP BY customer_id
),
vip AS (
  SELECT customer_id, total
  FROM paid
  WHERE total > 1000
)
SELECT c.name, v.total
FROM vip v
JOIN customers c ON c.id = v.customer_id
ORDER BY v.total DESC;`,
        },
        {
          h: 'Are CTEs slower? Inlining and MATERIALIZED',
          p: '<p>Before <b>PG 12</b>, every CTE was computed separately and stored (“materialised”) — an <b>optimisation fence</b>: filters from the outer query couldn’t be pushed inside, and indexes on the base table were not used for those filters.</p><p>Since PG 12, a non-recursive CTE with no side effects (a plain SELECT without volatile functions) that is referenced <b>once</b> is <b>inlined</b> — planned exactly like a subquery. If it is referenced <b>more than once</b>, it is materialised by default. You can override either way:</p><ul><li><code>AS MATERIALIZED (…)</code> — compute once and reuse; good for an expensive step referenced many times, or to deliberately fence a plan.</li><li><code>AS NOT MATERIALIZED (…)</code> — force inlining even when referenced several times, so outer filters reach the base tables.</li></ul>',
          code: `-- inlined: the WHERE on id is pushed into the scan and can use the primary key index
WITH recent AS (SELECT * FROM orders WHERE created_at > now() - interval '30 days')
SELECT * FROM recent WHERE id = 42;

-- forced materialisation: computed once, then scanned twice
WITH totals AS MATERIALIZED (
  SELECT customer_id, sum(amount) AS total FROM orders GROUP BY customer_id
)
SELECT (SELECT avg(total) FROM totals) AS avg_total,
       (SELECT max(total) FROM totals) AS max_total;`,
          tip: 'In <code>EXPLAIN</code>, a materialised CTE shows up as a <code>CTE Scan</code> node; an inlined one disappears into the normal plan.',
        },
        {
          h: 'Data-modifying CTEs',
          p: '<p>A CTE can be an <code>INSERT</code>, <code>UPDATE</code>, <code>DELETE</code> (or <code>MERGE</code> since PG 17) with <code>RETURNING</code>. The returned rows can feed the next step. The whole statement is <b>atomic</b>: everything succeeds or nothing does.</p>',
          code: `-- move old orders to an archive in one statement
WITH moved AS (
  DELETE FROM orders
  WHERE created_at < now() - interval '2 years'
  RETURNING *
)
INSERT INTO orders_archive
SELECT * FROM moved;

-- create a customer and their first order together
WITH new_customer AS (
  INSERT INTO customers (name, email)
  VALUES ('Dana Lee', 'dana@example.com')
  RETURNING id
)
INSERT INTO orders (customer_id, status, total)
SELECT id, 'new', 49.00 FROM new_customer
RETURNING id, customer_id;`,
        },
        {
          h: 'The rules of data-modifying CTEs',
          p: '<ul><li>Each data-modifying sub-statement runs <b>exactly once</b> and <b>to completion</b>, even if the main query never reads its output.</li><li>All sub-statements and the main query see the <b>same snapshot</b> of the database. They can’t see each other’s changes in the tables — the only way to pass data along is <code>RETURNING</code>.</li><li>Don’t modify the <b>same row twice</b> in one statement (e.g. two CTEs updating the same order): which change wins is unpredictable.</li><li>Data-modifying CTEs must be attached to the top-level statement, not nested inside a subquery.</li></ul>',
          code: `CREATE TABLE stock (sku text PRIMARY KEY, qty int);
INSERT INTO stock VALUES ('MUG-01', 10);

WITH upd AS (
  UPDATE stock SET qty = qty - 1 WHERE sku = 'MUG-01' RETURNING qty
)
SELECT (SELECT qty FROM stock WHERE sku = 'MUG-01') AS seen_in_table,
       (SELECT qty FROM upd) AS returned;`,
          out: ` seen_in_table | returned
---------------+----------
            10 |        9
(1 row)`,
        },
        {
          h: 'A taste of WITH RECURSIVE',
          p: '<p><code>WITH RECURSIVE</code> lets a CTE refer to itself, which is how SQL walks trees and graphs (org charts, category trees, bill of materials). It has its own lesson in the Advanced stage; here is the shape: a starting query, <code>UNION ALL</code>, and a step that references the CTE until it returns no rows.</p>',
          code: `WITH RECURSIVE countdown(n) AS (
  SELECT 5
  UNION ALL
  SELECT n - 1 FROM countdown WHERE n > 1
)
SELECT n FROM countdown;`,
          out: ` n
---
 5
 4
 3
 2
 1
(5 rows)`,
        },
      ],
      gotchas: [
        'On PG 11 and older, CTEs were always optimisation fences. Advice like “CTEs are slow” comes from that era; on 12+ use <code>MATERIALIZED</code>/<code>NOT MATERIALIZED</code> deliberately.',
        'A CTE referenced twice is materialised by default, which can stop index use for filters applied outside it. Add <code>NOT MATERIALIZED</code> if that hurts.',
        'In a data-modifying CTE, the main query reading the modified table sees the <b>old</b> data. Use the RETURNING output instead.',
        'Data-modifying CTEs always run fully: <code>WITH d AS (DELETE … RETURNING *) SELECT * FROM d LIMIT 1</code> still deletes every matching row.',
      ],
      tryit: [
        { task: 'Rewrite a nested query as CTEs: find customers whose total spend is above the average customer total.', sol: `WITH totals AS (
  SELECT customer_id, sum(amount) AS total FROM orders GROUP BY customer_id
), avg_total AS (
  SELECT avg(total) AS v FROM totals
)
SELECT t.customer_id, t.total
FROM totals t, avg_total a
WHERE t.total > a.v;` },
        { task: 'In one statement, mark all <code>new</code> orders older than 7 days as <code>cancelled</code> and insert a row per order into an <code>order_events</code> log table.', sol: `CREATE TABLE IF NOT EXISTS order_events (order_id bigint, event text, at timestamptz DEFAULT now());
WITH cancelled AS (
  UPDATE orders SET status = 'cancelled'
  WHERE status = 'new' AND created_at < now() - interval '7 days'
  RETURNING id
)
INSERT INTO order_events (order_id, event)
SELECT id, 'auto_cancelled' FROM cancelled;` },
        { task: 'Use <code>EXPLAIN</code> to compare the same CTE with <code>MATERIALIZED</code> and <code>NOT MATERIALIZED</code>, filtering by primary key outside.', sol: `EXPLAIN WITH o AS MATERIALIZED (SELECT * FROM orders) SELECT * FROM o WHERE id = 1;
EXPLAIN WITH o AS NOT MATERIALIZED (SELECT * FROM orders) SELECT * FROM o WHERE id = 1;` },
      ],
      quiz: [
        { q: 'Since PG 12, what happens to a simple side-effect-free CTE referenced once?', opts: ['Always materialised', 'Inlined into the main query like a subquery', 'Executed twice', 'Cached across sessions'], a: 1, why: 'PG 12 started inlining such CTEs so the planner can optimise them together with the outer query.' },
        { q: 'In <code>WITH u AS (UPDATE t … RETURNING *) SELECT * FROM t</code>, what does the main SELECT see in t?', opts: ['The updated values', 'Nothing — it errors', 'The values before the update', 'A random mix'], a: 2, why: 'All parts share one snapshot taken before the statement; changes are visible only through RETURNING.' },
        { q: 'What does <code>AS MATERIALIZED</code> do?', opts: ['Creates a materialized view', 'Adds an index', 'Makes the CTE persistent', 'Forces the CTE to be computed once and stored for this query'], a: 3, why: 'It forces separate evaluation, useful for expensive steps reused several times or to fence a plan.' },
        { q: 'Which statement types can appear in a data-modifying CTE?', opts: ['INSERT, UPDATE, DELETE (and MERGE in PG 17+) with RETURNING', 'Only SELECT', 'Only INSERT', 'Any DDL'], a: 0, why: 'DML statements can be used in WITH; RETURNING passes their rows onward. DDL cannot.' },
      ],
      keywords: ['CTE', 'WITH', 'MATERIALIZED', 'NOT MATERIALIZED', 'inlining', 'data-modifying CTE', 'RETURNING', 'WITH RECURSIVE'],
      docs: [
        ['WITH Queries (Common Table Expressions)', 'https://www.postgresql.org/docs/current/queries-with.html'],
      ],
      related: ['subqueries', 'recursive-ctes', 'upsert-returning', 'explain'],
    },

    {
      id: 'set-ops',
      stage: 'sql',
      level: 1,
      e: '➕',
      title: 'UNION, INTERSECT, EXCEPT',
      one: 'Set operations stack the results of two queries: UNION combines them, INTERSECT keeps rows in both, EXCEPT keeps rows in the first but not the second.',
      why: 'They are the natural way to merge lists from different tables, compare two datasets, or diff a table before and after a migration. Knowing UNION vs UNION ALL avoids an unnecessary (and sometimes huge) sort.',
      analogy: { e: '⭕', t: 'Venn diagrams: UNION is both circles, INTERSECT is the overlap, EXCEPT is the left circle with the overlap cut out.' },
      sections: [
        {
          h: 'UNION vs UNION ALL',
          p: '<p><code>UNION</code> appends the second result to the first and then <b>removes duplicates</b> (which costs a sort or hash over everything). <code>UNION ALL</code> just appends — faster and keeps duplicates. Use <code>UNION ALL</code> unless you specifically need de-duplication.</p>',
          code: `SELECT x FROM (VALUES (1), (2), (2), (3)) AS a(x)
UNION
SELECT x FROM (VALUES (3), (4)) AS b(x)
ORDER BY x;

SELECT x FROM (VALUES (1), (2), (2), (3)) AS a(x)
UNION ALL
SELECT x FROM (VALUES (3), (4)) AS b(x);`,
          out: ` x
---
 1
 2
 3
 4
(4 rows)

 x
---
 1
 2
 2
 3
 3
 4
(6 rows)`,
        },
        {
          h: 'INTERSECT and EXCEPT (and their ALL forms)',
          p: '<ul><li><code>INTERSECT</code> — rows present in both results.</li><li><code>EXCEPT</code> — rows in the first result that are not in the second (other databases call it MINUS).</li><li>Without <code>ALL</code>, results are de-duplicated. With <code>ALL</code>, duplicates are counted: <code>EXCEPT ALL</code> removes one left copy per matching right copy.</li><li>NULLs are treated as <b>equal</b> in set operations (unlike <code>=</code>).</li></ul>',
          code: `SELECT x FROM (VALUES (1), (2), (2), (3)) a(x)
INTERSECT
SELECT x FROM (VALUES (3), (4)) b(x);          -- 3

SELECT x FROM (VALUES (1), (2), (2), (3)) a(x)
EXCEPT
SELECT x FROM (VALUES (3), (4)) b(x);          -- 1, 2

SELECT x FROM (VALUES (1), (2), (2), (3)) a(x)
EXCEPT ALL
SELECT x FROM (VALUES (3), (4)) b(x);          -- 1, 2, 2`,
        },
        {
          h: 'Rules: columns, types, names',
          p: '<ul><li>Both queries must return the <b>same number of columns</b>.</li><li>Columns are matched by <b>position</b>, not by name. <code>SELECT name, email … UNION SELECT email, name …</code> happily mixes them up.</li><li>Corresponding columns must have compatible types; Postgres resolves a common type (e.g. <code>int</code> + <code>numeric</code> → <code>numeric</code>) and errors if there is none.</li><li>Output column names come from the <b>first</b> query.</li><li>Add a literal column to tag where each row came from.</li></ul>',
          code: `SELECT 'customer' AS source, email FROM customers
UNION ALL
SELECT 'newsletter', email FROM newsletter_subscribers
ORDER BY email, source;

SELECT 1 UNION SELECT 'a';      -- ERROR:  invalid input syntax for type integer: "a"
SELECT 1, 2 UNION SELECT 3;     -- ERROR:  each UNION query must have the same number of columns`,
        },
        {
          h: 'ORDER BY, LIMIT and precedence',
          p: '<p>An <code>ORDER BY</code> / <code>LIMIT</code> at the end applies to the <b>whole</b> combined result, and may only use output column <b>names or positions</b> (not arbitrary expressions). To sort or limit one branch, wrap it in parentheses.</p><p>Precedence: <code>INTERSECT</code> binds tighter than <code>UNION</code> and <code>EXCEPT</code>, which are evaluated left to right. Use parentheses to make intent obvious.</p>',
          code: `-- 3 newest orders from each of two tables
(SELECT id, created_at FROM orders        ORDER BY created_at DESC LIMIT 3)
UNION ALL
(SELECT id, created_at FROM orders_archive ORDER BY created_at DESC LIMIT 3)
ORDER BY created_at DESC;`,
        },
        {
          h: 'Real uses: diffing tables and OR rewrites',
          p: '<p><b>Compare two tables</b> (e.g. before/after a migration, or prod vs staging extracts). <code>TABLE t</code> is shorthand for <code>SELECT * FROM t</code>.</p><p><b>OR → UNION ALL</b>: <code>WHERE a = 1 OR b = 2</code> on different indexed columns sometimes plans better as two indexed queries combined (Postgres can often do this itself with a BitmapOr, but not always).</p>',
          code: `-- rows that differ between two copies, in either direction
(TABLE products EXCEPT TABLE products_backup)
UNION ALL
(TABLE products_backup EXCEPT TABLE products);

-- OR across two columns, as two index-friendly branches
SELECT id FROM users WHERE email = 'a@example.com'
UNION
SELECT id FROM users WHERE phone = '+15551234';`,
        },
      ],
      gotchas: [
        '<code>UNION</code> silently de-duplicates — including rows you meant to keep, like two identical payments. Use <code>UNION ALL</code> by default.',
        'Columns line up by <b>position</b>. Reordering the SELECT list in one branch mixes up data without any error if the types are compatible.',
        '<code>ORDER BY</code> after a UNION applies to the whole result and can only use output names/positions: <code>invalid UNION/INTERSECT/EXCEPT ORDER BY clause</code> means you used an expression.',
        '<code>INTERSECT</code> has higher precedence than <code>UNION</code>: <code>A UNION B INTERSECT C</code> is <code>A UNION (B INTERSECT C)</code>.',
      ],
      tryit: [
        { task: 'Make one list of all email addresses from <code>customers</code> and <code>newsletter_subscribers</code>, without duplicates, tagged “both” if in both tables.', hint: 'Build it from INTERSECT and EXCEPT pieces, or use a FULL JOIN.', sol: `(SELECT email, 'both' AS src FROM customers INTERSECT SELECT email, 'both' FROM newsletter_subscribers)
UNION ALL
(SELECT email, 'customer' FROM customers EXCEPT SELECT email, 'customer' FROM newsletter_subscribers)
UNION ALL
(SELECT email, 'newsletter' FROM newsletter_subscribers EXCEPT SELECT email, 'newsletter' FROM customers)
ORDER BY email;` },
        { task: 'Check that a copy of a table is identical to the original (no rows returned means identical, ignoring duplicates).', sol: `CREATE TABLE products_backup AS TABLE products;
(TABLE products EXCEPT TABLE products_backup)
UNION ALL
(TABLE products_backup EXCEPT TABLE products);` },
        { task: 'Show the effect of EXCEPT vs EXCEPT ALL on a list with duplicates.', sol: `SELECT unnest('{a,a,b,c}'::text[]) EXCEPT     SELECT unnest('{a}'::text[]);  -- b, c
SELECT unnest('{a,a,b,c}'::text[]) EXCEPT ALL SELECT unnest('{a}'::text[]);  -- a, b, c` },
      ],
      quiz: [
        { q: 'Which is faster when duplicates are impossible or fine?', opts: ['UNION', 'UNION ALL', 'INTERSECT', 'They are identical'], a: 1, why: 'UNION must de-duplicate with a sort or hash; UNION ALL just appends.' },
        { q: 'How are columns matched between the two queries?', opts: ['By name', 'By position', 'By type', 'Alphabetically'], a: 1, why: 'Set operations pair columns by position; names come from the first query.' },
        { q: 'Which returns rows in the first query that are not in the second?', opts: ['MINUS', 'INTERSECT', 'EXCEPT', 'NOT UNION'], a: 2, why: 'Postgres uses the standard EXCEPT; MINUS is Oracle’s name.' },
        { q: 'In set operations, two NULLs are…', opts: ['Different', 'Removed', 'An error', 'Equal'], a: 3, why: 'Set operations (like DISTINCT and GROUP BY) treat NULLs as equal, so duplicates with NULLs are removed by UNION.' },
      ],
      keywords: ['UNION', 'UNION ALL', 'INTERSECT', 'EXCEPT', 'EXCEPT ALL', 'TABLE', 'set operations'],
      docs: [
        ['Combining Queries (UNION, INTERSECT, EXCEPT)', 'https://www.postgresql.org/docs/current/queries-union.html'],
        ['UNION, CASE, and Related Constructs (type resolution)', 'https://www.postgresql.org/docs/current/typeconv-union-case.html'],
      ],
      related: ['filtering', 'subqueries', 'query-tuning', 'ctes'],
    },

    {
      id: 'views',
      stage: 'sql',
      level: 2,
      e: '🪟',
      title: 'Views and materialized views',
      one: 'A view is a saved query you can select from like a table; a materialized view also stores the query’s result so reading it is fast, at the cost of being refreshed manually.',
      why: 'Views give complex logic one name, hide columns from some roles, and keep a stable interface while tables change underneath. Materialized views turn slow dashboard queries into instant reads.',
      analogy: { e: '🖼️', t: 'A view is a window: you always see the live garden behind it. A materialized view is a photo of the garden: instant to look at, but you must take a new photo to see changes.' },
      sections: [
        {
          h: 'Creating and using a view',
          p: '<p>A view stores only the <b>query</b>, not data. Selecting from it runs the query; the planner merges the view’s query with yours, so a simple view has essentially no performance cost.</p>',
          code: `CREATE VIEW paid_orders AS
SELECT id, customer_id, status, total, created_at
FROM orders
WHERE status = 'paid';

SELECT customer_id, sum(total) FROM paid_orders GROUP BY customer_id;

\\dv                 -- list views
\\d+ paid_orders     -- shows the definition`,
        },
        {
          h: 'Changing views',
          p: '<p><code>CREATE OR REPLACE VIEW</code> can change the query, but only if the new column list starts with the same columns (same names, same types, same order). You may add new columns at the end. To rename, drop or retype columns, <code>DROP VIEW</code> and recreate it (and anything depending on it).</p><p><code>SELECT *</code> in a view is expanded <b>when the view is created</b>: columns added to the table later do not appear until you recreate the view.</p>',
          code: `CREATE OR REPLACE VIEW paid_orders AS
SELECT id, customer_id, status, total, created_at, shipped_at   -- new column at the end: OK
FROM orders
WHERE status = 'paid';

ALTER VIEW paid_orders RENAME TO orders_paid;

ALTER TABLE orders ALTER COLUMN total TYPE numeric(14,2);
-- ERROR:  cannot alter type of a column used by a view or rule`,
        },
        {
          h: 'Updatable views and WITH CHECK OPTION',
          p: '<p>Simple views are <b>automatically updatable</b>: you can INSERT/UPDATE/DELETE through them. The view must select from exactly one table (or updatable view) and must not use <code>DISTINCT</code>, <code>GROUP BY</code>, <code>HAVING</code>, <code>LIMIT</code>/<code>OFFSET</code>, set operations, aggregates or window functions. Computed columns are read-only. For anything more complex, write <code>INSTEAD OF</code> triggers.</p><p><code>WITH CHECK OPTION</code> rejects writes that would produce rows the view can’t see — otherwise you could insert a row through <code>paid_orders</code> that immediately vanishes from it.</p>',
          code: `CREATE OR REPLACE VIEW paid_orders AS
SELECT id, customer_id, status, total, created_at, shipped_at
FROM orders
WHERE status = 'paid'
WITH CHECK OPTION;

UPDATE paid_orders SET total = total + 1 WHERE id = 7;      -- fine
UPDATE paid_orders SET status = 'cancelled' WHERE id = 7;`,
          out: `UPDATE 1
ERROR:  new row violates check option for view "paid_orders"
DETAIL:  Failing row contains (7, 3, cancelled, ...).`,
        },
        {
          h: 'Views for security: security_invoker and security_barrier',
          p: '<p>By default, a view accesses its underlying tables with the privileges of the <b>view owner</b>. That lets you expose a few columns to a role that has no access to the table itself — a classic way to hide salaries or emails.</p><ul><li><code>WITH (security_invoker = true)</code> (PG 15+) makes the view check the <b>caller’s</b> privileges and row-level security policies instead. Use it when the view is a convenience, not a security boundary.</li><li><code>WITH (security_barrier)</code> stops user-supplied functions in outer WHERE clauses from being evaluated before the view’s own filter, which could leak hidden rows.</li></ul>',
          code: `CREATE VIEW customer_directory AS
SELECT id, name, city FROM customers;           -- no email, no phone

REVOKE ALL ON customers FROM support_agent;
GRANT SELECT ON customer_directory TO support_agent;

CREATE VIEW my_orders WITH (security_invoker = true) AS
SELECT * FROM orders;                           -- obeys the caller's RLS policies`,
        },
        {
          h: 'Materialized views',
          p: '<p>A materialized view runs the query once and <b>stores the result</b> like a table. Reads are fast and can use indexes, but data is only as fresh as the last <code>REFRESH</code> — Postgres never refreshes it automatically.</p><ul><li><code>REFRESH MATERIALIZED VIEW mv</code> rebuilds it while holding an ACCESS EXCLUSIVE lock — <b>reads are blocked</b> during the refresh.</li><li><code>REFRESH MATERIALIZED VIEW CONCURRENTLY mv</code> lets reads continue. It needs a <b>unique index</b> on the materialized view (plain columns, no WHERE clause), the view must already be populated, and it is slower because it computes a diff and applies only the changes.</li><li>Schedule refreshes with <code>pg_cron</code>, a cron job, or your app’s scheduler.</li></ul>',
          code: `CREATE MATERIALIZED VIEW daily_revenue AS
SELECT created_at::date AS day,
       count(*)         AS orders,
       sum(total)       AS revenue
FROM orders
WHERE status = 'paid'
GROUP BY created_at::date
WITH DATA;

CREATE UNIQUE INDEX ON daily_revenue (day);    -- required for CONCURRENTLY

SELECT * FROM daily_revenue ORDER BY day DESC LIMIT 7;

REFRESH MATERIALIZED VIEW CONCURRENTLY daily_revenue;

-- with the pg_cron extension: every 15 minutes
SELECT cron.schedule('refresh-daily-revenue', '*/15 * * * *',
  'REFRESH MATERIALIZED VIEW CONCURRENTLY daily_revenue');`,
          tip: 'If you need always-fresh aggregates on a busy table, consider a summary table maintained by triggers or by your application instead — refreshing a big materialized view every minute is expensive.',
        },
      ],
      gotchas: [
        'A view is not a cache: a slow query is just as slow through a view. Materialize it if you need speed.',
        'Plain <code>REFRESH MATERIALIZED VIEW</code> blocks every reader until it finishes. Use <code>CONCURRENTLY</code> (with a unique index) for anything user-facing.',
        '<code>SELECT *</code> inside a view is frozen at creation time; new table columns don’t show up.',
        'Views depend on table columns. Changing a column’s type or dropping it fails until you drop and recreate dependent views — plan this in migrations.',
        'By default a view runs with its <b>owner’s</b> privileges, which can bypass the caller’s RLS policies. Use <code>security_invoker</code> (PG 15+) when that’s not intended.',
      ],
      tryit: [
        { task: 'Create a view <code>customer_totals</code> with each customer’s name, order count and total spent (0 for no orders). Query it for the top 5.', sol: `CREATE VIEW customer_totals AS
SELECT c.id, c.name, count(o.id) AS orders, COALESCE(sum(o.total), 0) AS spent
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
GROUP BY c.id, c.name;
SELECT * FROM customer_totals ORDER BY spent DESC LIMIT 5;` },
        { task: 'Try to INSERT through <code>customer_totals</code>. Why does it fail?', sol: `INSERT INTO customer_totals (name) VALUES ('X');
-- ERROR: cannot insert into view "customer_totals"
-- DETAIL: Views containing GROUP BY are not automatically updatable.` },
        { task: 'Turn it into a materialized view that can be refreshed without blocking readers.', sol: `CREATE MATERIALIZED VIEW customer_totals_mv AS
SELECT * FROM customer_totals;
CREATE UNIQUE INDEX ON customer_totals_mv (id);
REFRESH MATERIALIZED VIEW CONCURRENTLY customer_totals_mv;` },
        { task: 'List all materialized views in the database with when they are populated.', sol: `SELECT schemaname, matviewname, ispopulated FROM pg_matviews;` },
      ],
      quiz: [
        { q: 'What does a regular view store?', opts: ['Only the query definition', 'A copy of the data', 'An index', 'A cache that expires'], a: 0, why: 'Views store the query; each SELECT runs it against current data.' },
        { q: 'What is required for REFRESH MATERIALIZED VIEW CONCURRENTLY?', opts: ['Superuser', 'A unique index on the materialized view, and it must already be populated', 'A primary key on the base table', 'Nothing'], a: 1, why: 'CONCURRENTLY diffs old and new results by a unique key, so it needs a suitable unique index and existing data.' },
        { q: 'Which view is automatically updatable?', opts: ['SELECT DISTINCT city FROM customers', 'SELECT id, name FROM customers WHERE active', 'SELECT customer_id, count(*) FROM orders GROUP BY 1', 'SELECT … UNION SELECT …'], a: 1, why: 'A single-table view without DISTINCT, GROUP BY, set operations, aggregates or LIMIT is auto-updatable.' },
        { q: 'What does WITH CHECK OPTION prevent?', opts: ['Reading hidden rows', 'Dropping the view', 'Writes through the view that produce rows the view wouldn’t show', 'Slow queries'], a: 2, why: 'It checks that new or updated rows still satisfy the view’s WHERE condition.' },
        { q: 'With default settings, whose privileges does a view use to read its base tables?', opts: ['The caller’s', 'PUBLIC', 'The superuser’s', 'The view owner’s'], a: 3, why: 'Views run with the owner’s privileges unless created with security_invoker = true (PG 15+).' },
      ],
      keywords: ['view', 'CREATE OR REPLACE VIEW', 'updatable view', 'WITH CHECK OPTION', 'security_invoker', 'materialized view', 'REFRESH CONCURRENTLY', 'pg_cron'],
      docs: [
        ['CREATE VIEW', 'https://www.postgresql.org/docs/current/sql-createview.html'],
        ['Materialized Views', 'https://www.postgresql.org/docs/current/rules-materializedviews.html'],
        ['REFRESH MATERIALIZED VIEW', 'https://www.postgresql.org/docs/current/sql-refreshmaterializedview.html'],
      ],
      related: ['aggregates', 'rls', 'roles-privileges', 'triggers'],
    },

    {
      id: 'identity-sequences',
      stage: 'sql',
      level: 2,
      e: '🔑',
      title: 'Sequences, IDENTITY vs SERIAL, and UUIDs',
      one: 'Sequences are fast counters that generate unique numbers; identity columns wire one to a column for auto-increment ids, and UUIDs are the alternative when ids must be globally unique.',
      why: 'Every table needs a key. Choosing <code>bigint</code> identity vs UUID (v4 or v7), knowing why ids have gaps, and fixing a sequence that fell behind after a data import are everyday tasks.',
      analogy: { e: '🎟️', t: 'A sequence is a ticket dispenser at a deli counter. Each customer pulls the next number; if someone pulls a ticket and walks away, that number is simply skipped — the dispenser never goes backwards.' },
      sections: [
        {
          h: 'Identity columns (use these)',
          p: '<p><code>GENERATED … AS IDENTITY</code> is the SQL-standard auto-increment (PG 10+). Postgres creates and owns a sequence behind the scenes.</p><ul><li><code>GENERATED ALWAYS</code> — the database always assigns the value; inserting your own is an error unless you write <code>OVERRIDING SYSTEM VALUE</code>. Prevents accidental collisions.</li><li><code>GENERATED BY DEFAULT</code> — assigns a value only when you don’t supply one. Handy for imports, but manual ids can later collide with generated ones.</li></ul>',
          code: `CREATE TABLE tickets (
  id    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title text NOT NULL
);
INSERT INTO tickets (title) VALUES ('Printer on fire') RETURNING id;
INSERT INTO tickets (id, title) VALUES (100, 'Manual id');`,
          out: ` id
----
  1
(1 row)

ERROR:  cannot insert a non-DEFAULT value into column "id"
DETAIL:  Column "id" is an identity column defined as GENERATED ALWAYS.
HINT:  Use OVERRIDING SYSTEM VALUE to override.`,
        },
        {
          h: 'SERIAL: the old way',
          p: '<p><code>serial</code> / <code>bigserial</code> are not real types, just shorthand for: an <code>integer</code>/<code>bigint</code> column, a new sequence, and <code>DEFAULT nextval(\'tickets_id_seq\')</code>. They still work, but identity columns are better:</p><ul><li>The sequence is a separate object with separate permissions — an app role needs <code>USAGE</code> on it to insert.</li><li>Nothing stops manual ids from colliding with the sequence later.</li><li><code>CREATE TABLE … (LIKE …)</code> copies the default, so two tables can end up sharing one sequence.</li><li><code>serial</code> is a 4-byte int — easy to exhaust. If you must, use <code>bigserial</code>.</li></ul>',
          code: `-- what "id serial" really expands to
CREATE SEQUENCE legacy_id_seq AS integer;
CREATE TABLE legacy (
  id integer NOT NULL DEFAULT nextval('legacy_id_seq')
);
ALTER SEQUENCE legacy_id_seq OWNED BY legacy.id;`,
        },
        {
          h: 'Sequence functions: nextval, currval, setval',
          p: '<ul><li><code>nextval(\'seq\')</code> — advance and return the next value. Safe under concurrency: two sessions never get the same value.</li><li><code>currval(\'seq\')</code> — the value <b>your session</b> last got from nextval (error if you haven’t called it yet in this session). <code>lastval()</code> — same, for whichever sequence you used last.</li><li><code>setval(\'seq\', n)</code> — next nextval returns n+1. <code>setval(\'seq\', n, false)</code> — next nextval returns n.</li><li><code>pg_get_serial_sequence(\'table\', \'column\')</code> — finds the sequence behind a serial or identity column.</li></ul>',
          code: `CREATE SEQUENCE invoice_no START 1000;
SELECT nextval('invoice_no'), nextval('invoice_no');
SELECT currval('invoice_no');
SELECT setval('invoice_no', 5000);      -- next nextval returns 5001

-- after a bulk import with explicit ids, resync the sequence
SELECT setval(pg_get_serial_sequence('tickets', 'id'),
              (SELECT COALESCE(max(id), 0) + 1 FROM tickets), false);

-- identity columns can also be restarted directly
ALTER TABLE tickets ALTER COLUMN id RESTART WITH 10000;`,
          out: ` nextval | nextval
---------+---------
    1000 |    1001
(1 row)

 currval
---------
    1001
(1 row)`,
        },
        {
          h: 'Why ids have gaps (and why that’s fine)',
          p: '<p>Sequences are <b>not transactional</b>: once <code>nextval</code> hands out a number, it is never given back — even if the transaction rolls back. Gaps also come from failed inserts (constraint violations), <code>INSERT … ON CONFLICT</code> (which may consume a value even when it updates), per-session <code>CACHE</code> settings, and crashes or failovers (sequences are WAL-logged in batches, so they can jump ahead by up to 32 values).</p><p>This is by design: it lets thousands of sessions get ids without waiting for each other. Never rely on ids being contiguous. If you truly need gapless numbers (some invoice laws do), use a counter row updated inside the same transaction — accepting that it serialises those inserts.</p>',
          code: `BEGIN;
INSERT INTO tickets (title) VALUES ('Will be rolled back');   -- consumes the next id
ROLLBACK;
INSERT INTO tickets (title) VALUES ('Kept') RETURNING id;      -- skips the rolled-back id forever`,
        },
        {
          h: 'UUIDs: gen_random_uuid() and uuidv7() (PG 18)',
          p: '<p>UUIDs are 128-bit ids you can generate anywhere (database, app, offline client) without coordination, and they don’t reveal how many rows you have. Store them in the native <code>uuid</code> type (16 bytes), never as text.</p><ul><li><code>gen_random_uuid()</code> — random version-4 UUID, built in since PG 13 (no extension needed).</li><li><code>uuidv7()</code> — <b>PG 18+</b>. Time-ordered version-7 UUID: the first 48 bits are a millisecond timestamp. PG 18 also adds <code>uuidv4()</code> as an alias for <code>gen_random_uuid()</code>.</li><li><code>uuid_extract_timestamp(u)</code> and <code>uuid_extract_version(u)</code> (PG 17+) read the embedded time/version.</li></ul><p>Why v7 matters: random v4 values land all over a B-tree index, so every insert touches a random page — more cache misses, page splits and WAL on big tables. v7 values arrive in roughly increasing order, so inserts append at the right edge of the index like a <code>bigint</code> identity does.</p>',
          code: `CREATE TABLE api_events (
  id         uuid PRIMARY KEY DEFAULT uuidv7(),       -- PG 18; use gen_random_uuid() before
  kind       text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO api_events (kind) VALUES ('login') RETURNING id;

SELECT uuid_extract_version(id), uuid_extract_timestamp(id) FROM api_events;`,
          out: `                  id
--------------------------------------
 0199f171-635e-7b3a-9d42-5e8f1c2a6b70
(1 row)

 uuid_extract_version |   uuid_extract_timestamp
----------------------+----------------------------
                    7 | 2025-10-17 09:12:44.126+00
(1 row)`,
        },
        {
          h: 'bigint identity or UUID?',
          p: '<ul><li><b>bigint identity</b>: 8 bytes, smallest and fastest indexes, readable in logs. Downsides: guessable/enumerable in URLs, reveals volume, needs the database to assign it.</li><li><b>UUID v7</b>: 16 bytes, globally unique, app-generatable, index-friendly. Downside: exposes the creation time to anyone who sees the id.</li><li><b>UUID v4</b>: fully random, reveals nothing, but hurts insert performance on very large tables.</li></ul><p>A common pattern: <code>bigint</code> identity as the internal primary key and foreign keys, plus a <code>uuid</code> “public id” column (unique) used in URLs and APIs.</p>',
        },
      ],
      gotchas: [
        '<code>integer</code> / <code>serial</code> ids run out at 2,147,483,647: <code>nextval: reached maximum value of sequence</code>. Converting to bigint later rewrites the table. Start with <code>bigint</code>.',
        'After loading rows with explicit ids (restores, imports, <code>GENERATED BY DEFAULT</code>), the sequence still starts low and the next insert fails with a duplicate key. Resync with <code>setval</code>.',
        'Sequence values are never rolled back — gaps are normal. Don’t use ids to count rows or to detect missing records.',
        '<code>currval()</code> is per session and errors until that session calls <code>nextval()</code>. It never tells you what other sessions inserted.',
        'Logical replication does not replicate sequence values. After a logical-replication-based upgrade or migration, set sequences on the new server before switching over.',
      ],
      tryit: [
        { task: 'Create a table with a <code>GENERATED BY DEFAULT</code> identity, insert rows with explicit ids 1–3, then insert one without an id and observe the error. Fix the sequence.', sol: `CREATE TABLE imported (id bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY, v text);
INSERT INTO imported (id, v) VALUES (1,'a'), (2,'b'), (3,'c');
INSERT INTO imported (v) VALUES ('d');   -- ERROR: duplicate key (id)=(1)
SELECT setval(pg_get_serial_sequence('imported', 'id'), (SELECT max(id) FROM imported));
INSERT INTO imported (v) VALUES ('d') RETURNING id;   -- 4` },
        { task: 'Show that a rolled-back insert leaves a gap.', sol: `BEGIN; INSERT INTO imported (v) VALUES ('x'); ROLLBACK;
INSERT INTO imported (v) VALUES ('y') RETURNING id;` },
        { task: 'Generate five v4 UUIDs and (on PG 18) five v7 UUIDs and compare how they sort.', sol: `SELECT gen_random_uuid() FROM generate_series(1, 5) ORDER BY 1;
SELECT uuidv7() FROM generate_series(1, 5) ORDER BY 1;   -- PG 18: sorts in creation order` },
        { task: 'List every sequence in the database with its last value.', sol: `SELECT schemaname, sequencename, last_value, max_value FROM pg_sequences;` },
      ],
      quiz: [
        { q: 'Why does an id sequence have gaps after a rollback?', opts: ['Sequences are non-transactional: a value handed out is never returned', 'A bug', 'VACUUM removes ids', 'The index is corrupt'], a: 0, why: 'nextval is not undone on rollback, so concurrent sessions never wait for each other.' },
        { q: 'What does <code>GENERATED ALWAYS AS IDENTITY</code> do if you insert an explicit id?', opts: ['Silently ignores it', 'Raises an error unless you use OVERRIDING SYSTEM VALUE', 'Uses it', 'Adds it to the sequence'], a: 1, why: 'ALWAYS protects the column from manual values; BY DEFAULT would accept them.' },
        { q: 'Which function generates time-ordered UUIDs natively?', opts: ['gen_random_uuid() (PG 13)', 'uuid_generate_v4()', 'uuidv7() (PG 18)', 'md5(random()::text)'], a: 2, why: 'PG 18 added uuidv7(). gen_random_uuid() and uuid-ossp’s uuid_generate_v4() are random v4.' },
        { q: 'Why can random v4 UUID primary keys slow inserts on huge tables?', opts: ['They are 64 bytes', 'They need an extension', 'They can’t be indexed', 'Each insert lands on a random B-tree page, hurting cache locality and causing page splits'], a: 3, why: 'Random keys scatter inserts across the index; time-ordered keys (identity, v7) append at one end.' },
        { q: 'After restoring rows with explicit ids, inserts fail with duplicate key. Fix?', opts: ['setval() the sequence to max(id)', 'REINDEX', 'VACUUM FULL', 'Drop the primary key'], a: 0, why: 'The sequence wasn’t advanced by the explicit inserts; move it past the current max with setval.' },
      ],
      keywords: ['sequence', 'nextval', 'currval', 'setval', 'IDENTITY', 'SERIAL', 'gen_random_uuid', 'uuidv7', 'gaps'],
      docs: [
        ['CREATE SEQUENCE', 'https://www.postgresql.org/docs/current/sql-createsequence.html'],
        ['Sequence Manipulation Functions', 'https://www.postgresql.org/docs/current/functions-sequence.html'],
        ['UUID Functions', 'https://www.postgresql.org/docs/current/functions-uuid.html'],
      ],
      related: ['create-table', 'schema-design', 'indexes-btree', 'replication-logical'],
    },
  ]);
})(window.SD);
