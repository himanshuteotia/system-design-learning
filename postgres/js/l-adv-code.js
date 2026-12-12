// Postgres lessons — Advanced SQL & data types, Server-side programming.
(function (SD) {
  'use strict';
  SD.pgAdd([
    // ───────────────────────────── adv: window-functions
    {
      id: 'window-functions',
      stage: 'adv',
      level: 2,
      e: '🪟',
      title: 'Window functions — rankings, running totals and “compare with the previous row”',
      one: 'A window function computes a value for every row using a group of related rows (its “window”), without collapsing those rows like GROUP BY does.',
      why: 'Leaderboards, running balances, month-over-month growth, “latest order per customer”, de-duplication, moving averages — all of these are one short query with window functions, and painful (or slow) without them. They are the single biggest upgrade from “basic SQL” to “I can answer any report question”.',
      analogy: { e: '🚆', t: 'GROUP BY squashes each carriage of a train into one summary. A window function walks down every seat and, for each passenger, looks around their own carriage (or the few seats in front and behind) and writes a note on their ticket — every passenger stays on board.' },
      sections: [
        {
          h: 'The idea: aggregate without collapsing',
          p: '<p>With <code>GROUP BY region</code> you get <b>one row per region</b>. With <code>sum(amount) OVER (PARTITION BY region)</code> you keep <b>every row</b> and each row also gets its region’s total next to it.</p><p>Anatomy of a window call:</p><ul><li><code>function(...) OVER ( ... )</code> — the <code>OVER</code> keyword is what makes it a window function.</li><li><code>PARTITION BY</code> — splits rows into independent groups (like GROUP BY, but rows are kept). Optional: no partition = the whole result is one window.</li><li><code>ORDER BY</code> — order of rows <i>inside</i> each partition. Needed for rankings, <code>lag</code>/<code>lead</code> and running totals.</li><li><b>frame</b> — which rows around the current row count (e.g. “the previous 6 rows”). Covered below.</li></ul><p>Window functions run <b>after</b> <code>WHERE</code>, <code>GROUP BY</code> and <code>HAVING</code>, and before the final <code>ORDER BY</code>/<code>LIMIT</code>. That ordering explains most of the rules.</p>',
          code: `CREATE TABLE sales (
  id      int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  region  text          NOT NULL,
  rep     text          NOT NULL,
  sold_on date          NOT NULL,
  amount  numeric(10,2) NOT NULL
);
INSERT INTO sales (region, rep, sold_on, amount) VALUES
  ('east', 'ana', '2025-01-01', 100), ('east', 'ana', '2025-01-02', 300),
  ('east', 'bo',  '2025-01-02', 300), ('east', 'bo',  '2025-01-03',  50),
  ('west', 'cy',  '2025-01-01', 200), ('west', 'cy',  '2025-01-03', 400),
  ('west', 'di',  '2025-01-02', 150);

-- every row keeps its identity, plus its region total and share
SELECT region, rep, amount,
       sum(amount) OVER (PARTITION BY region)                         AS region_total,
       round(100 * amount / sum(amount) OVER (PARTITION BY region), 1) AS pct
FROM sales
ORDER BY region, amount DESC;`,
          out: ` region | rep | amount | region_total | pct
--------+-----+--------+--------------+------
 east   | ana | 300.00 |       750.00 | 40.0
 east   | bo  | 300.00 |       750.00 | 40.0
 east   | ana | 100.00 |       750.00 | 13.3
 east   | bo  |  50.00 |       750.00 |  6.7
 west   | cy  | 400.00 |       750.00 | 53.3
 west   | cy  | 200.00 |       750.00 | 26.7
 west   | di  | 150.00 |       750.00 | 20.0
(7 rows)`,
        },
        {
          h: 'Ranking: row_number, rank, dense_rank (and friends)',
          p: '<p>The three ranking functions differ only in how they treat <b>ties</b>:</p><ul><li><code>row_number()</code> — 1, 2, 3, 4 … always unique. Ties get an arbitrary order unless you add a tie-breaker column to <code>ORDER BY</code>.</li><li><code>rank()</code> — 1, 1, 3, 4 … ties share a rank, then a gap (“Olympic” ranking).</li><li><code>dense_rank()</code> — 1, 1, 2, 3 … ties share a rank, no gap.</li></ul><p>Also useful: <code>ntile(4)</code> splits rows into 4 roughly equal buckets (quartiles), <code>percent_rank()</code> gives 0…1 relative rank, <code>cume_dist()</code> gives the fraction of rows ≤ the current row.</p><p>If several calls share a window, name it once with the <code>WINDOW</code> clause.</p>',
          code: `SELECT region, rep, amount,
       row_number() OVER w AS row_number,
       rank()       OVER w AS rank,
       dense_rank() OVER w AS dense_rank
FROM sales
WINDOW w AS (PARTITION BY region ORDER BY amount DESC)
ORDER BY region, amount DESC;`,
          out: ` region | rep | amount | row_number | rank | dense_rank
--------+-----+--------+------------+------+------------
 east   | ana | 300.00 |          1 |    1 |          1
 east   | bo  | 300.00 |          2 |    1 |          1
 east   | ana | 100.00 |          3 |    3 |          2
 east   | bo  |  50.00 |          4 |    4 |          3
 west   | cy  | 400.00 |          1 |    1 |          1
 west   | cy  | 200.00 |          2 |    2 |          2
 west   | di  | 150.00 |          3 |    3 |          3
(7 rows)`,
          tip: 'You <b>cannot</b> use a window function in <code>WHERE</code> (WHERE runs before windows are computed). Wrap the query in a subquery or CTE and filter outside — that is the classic <b>top-N per group</b> pattern below.',
        },
        {
          h: 'Top-N per group and de-duplication',
          p: '<p>“The 2 biggest sales per region”, “the latest order per customer”, “keep one row per email and delete the rest” — all the same pattern: number the rows inside each group, then keep <code>rn = 1</code> (or <code>&lt;= N</code>).</p><p>Since <b>PG 15</b> the planner recognises <code>rn &lt;= N</code> on <code>row_number()</code>/<code>rank()</code>/<code>dense_rank()</code>/<code>count()</code> in the outer query and adds a <b>Run Condition</b> to the WindowAgg node, so it stops computing rows it would throw away anyway.</p><p>For “just the first row per group”, Postgres also has <code>DISTINCT ON</code>, which is often shorter. For “N per group” on large tables with an index, a <code>LATERAL</code> join can be much faster (see the LATERAL lesson).</p>',
          code: `-- top 2 sales per region
SELECT region, rep, amount
FROM (
  SELECT region, rep, amount,
         row_number() OVER (PARTITION BY region ORDER BY amount DESC, id) AS rn
  FROM sales
) ranked
WHERE rn <= 2
ORDER BY region, rn;

-- de-duplicate: delete all but the newest row per email
DELETE FROM signups s
USING (
  SELECT id, row_number() OVER (PARTITION BY lower(email) ORDER BY created_at DESC, id DESC) AS rn
  FROM signups
) d
WHERE s.id = d.id AND d.rn > 1;`,
          out: ` region | rep | amount
--------+-----+--------
 east   | ana | 300.00
 east   | bo  | 300.00
 west   | cy  | 400.00
 west   | cy  | 200.00
(4 rows)`,
        },
        {
          h: 'lag, lead, first_value, nth_value — looking at other rows',
          p: '<p><code>lag(expr [, offset [, default]])</code> reads a value from a row <i>before</i> the current one in window order; <code>lead(...)</code> reads one <i>after</i>. Perfect for “change since last period”, “time between events”, “next scheduled step”.</p><p><code>first_value(expr)</code>, <code>last_value(expr)</code> and <code>nth_value(expr, n)</code> read from the <b>frame</b> (see next section) — which is why <code>last_value</code> surprises everyone.</p>',
          code: `WITH daily AS (
  SELECT sold_on, sum(amount) AS total
  FROM sales
  GROUP BY sold_on
)
SELECT sold_on, total,
       lag(total) OVER (ORDER BY sold_on)         AS prev,
       total - lag(total) OVER (ORDER BY sold_on) AS change,
       lead(sold_on, 1, 'infinity') OVER (ORDER BY sold_on) AS next_day
FROM daily
ORDER BY sold_on;`,
          out: `  sold_on   | total  |  prev  | change  |  next_day
------------+--------+--------+---------+------------
 2025-01-01 | 300.00 |        |         | 2025-01-02
 2025-01-02 | 750.00 | 300.00 |  450.00 | 2025-01-03
 2025-01-03 | 450.00 | 750.00 | -300.00 | infinity
(3 rows)`,
          tip: 'Window functions can be used over the result of <code>GROUP BY</code> — even directly: <code>SELECT sold_on, sum(amount), lag(sum(amount)) OVER (ORDER BY sold_on) FROM sales GROUP BY sold_on</code> works, because windows are computed after grouping.',
        },
        {
          h: 'Frames: ROWS, RANGE, GROUPS (running totals and moving averages)',
          p: '<p>Aggregate functions (<code>sum</code>, <code>avg</code>, <code>count</code>, <code>min</code>, <code>max</code>, …) used with <code>OVER</code> work on a <b>frame</b>: a sliding subset of the partition relative to the current row.</p><p>Syntax: <code>{ROWS | RANGE | GROUPS} BETWEEN start AND end [EXCLUDE ...]</code>, where start/end is one of <code>UNBOUNDED PRECEDING</code>, <code>n PRECEDING</code>, <code>CURRENT ROW</code>, <code>n FOLLOWING</code>, <code>UNBOUNDED FOLLOWING</code>.</p><ul><li><code>ROWS</code> — counts physical rows. “The previous 6 rows.”</li><li><code>RANGE</code> — uses values of the ORDER BY column. <code>RANGE BETWEEN interval \'6 days\' PRECEDING AND CURRENT ROW</code> means “the last 7 calendar days” even if some days have no rows (offsets need PG 11+). Rows with equal ORDER BY values are <b>peers</b> and are always in or out together.</li><li><code>GROUPS</code> — counts groups of peers. “The previous 2 distinct dates.”</li><li><code>EXCLUDE CURRENT ROW | GROUP | TIES | NO OTHERS</code> — drop the current row (or its peers) from the frame.</li></ul><p><b>The default frame trap:</b> with <code>ORDER BY</code> and no frame, the default is <code>RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW</code>. With duplicates in the sort key, peers are summed together — see how both 2025-01-02 rows get 700 below. Without <code>ORDER BY</code> the frame is the whole partition.</p>',
          code: `SELECT sold_on, amount,
       sum(amount) OVER (ORDER BY sold_on)                    AS range_total,
       sum(amount) OVER (ORDER BY sold_on, id
                         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS rows_total,
       avg(amount) OVER (ORDER BY sold_on
                         RANGE BETWEEN interval '1 day' PRECEDING AND CURRENT ROW) AS avg_2_days
FROM sales
WHERE region = 'east'
ORDER BY sold_on, id;`,
          out: `  sold_on   | amount | range_total | rows_total |      avg_2_days
------------+--------+-------------+------------+----------------------
 2025-01-01 | 100.00 |      100.00 |     100.00 | 100.0000000000000000
 2025-01-02 | 300.00 |      700.00 |     400.00 | 233.3333333333333333
 2025-01-02 | 300.00 |      700.00 |     700.00 | 233.3333333333333333
 2025-01-03 |  50.00 |      750.00 |     750.00 | 216.6666666666666667
(4 rows)`,
          tip: 'For a true row-by-row running total, either make the ORDER BY unique (add <code>id</code>) or say <code>ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW</code> explicitly. Both is best.',
        },
        {
          h: 'Real patterns: FILTER, gaps-and-islands, percent of previous',
          p: '<p>Aggregate window calls accept <code>FILTER (WHERE ...)</code>: <code>count(*) FILTER (WHERE status = \'failed\') OVER (PARTITION BY user_id)</code>.</p><p><b>Gaps and islands</b> — find streaks of consecutive days. Subtract <code>row_number()</code> days from each date: consecutive dates produce the same “anchor” value, so you can GROUP BY it.</p>',
          code: `CREATE TABLE logins (user_id int, day date, PRIMARY KEY (user_id, day));
INSERT INTO logins VALUES
  (1,'2025-03-01'),(1,'2025-03-02'),(1,'2025-03-03'),
  (1,'2025-03-07'),(1,'2025-03-08');

SELECT user_id, min(day) AS streak_start, max(day) AS streak_end, count(*) AS days
FROM (
  SELECT user_id, day,
         day - (row_number() OVER (PARTITION BY user_id ORDER BY day))::int AS grp
  FROM logins
) t
GROUP BY user_id, grp
ORDER BY streak_start;`,
          out: ` user_id | streak_start | streak_end | days
---------+--------------+------------+------
       1 | 2025-03-01   | 2025-03-03 |    3
       1 | 2025-03-07   | 2025-03-08 |    2
(2 rows)`,
        },
        {
          h: 'Performance notes',
          p: '<ul><li>A window needs its rows sorted by <code>PARTITION BY</code> + <code>ORDER BY</code>. Look for a <b>Sort</b> node under <b>WindowAgg</b> in <code>EXPLAIN</code>. An index on <code>(region, amount DESC)</code> can supply that order and remove the sort.</li><li>Different window definitions in one query can mean several sorts. Reuse the same window (the <code>WINDOW</code> clause helps) when you can.</li><li>Big sorts spill to disk when they exceed <code>work_mem</code> (“Sort Method: external merge”).</li><li>The window is computed over all rows that survive <code>WHERE</code>. Filter as early as possible — but remember filtering <i>before</i> the window changes the result (e.g. a rank among filtered rows).</li><li><code>LIMIT</code> on the outer query does not always stop window computation early; the PG 15 run condition helps only for the monotonic ranking/count functions.</li></ul>',
        },
      ],
      widget: 'window',
      gotchas: [
        '<code>last_value(x) OVER (ORDER BY t)</code> returns the <i>current</i> row’s value, because the default frame ends at the current row. Use <code>ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING</code>, or simply <code>first_value(x) OVER (ORDER BY t DESC)</code>.',
        'Running totals with duplicate ORDER BY values “jump”, because the default <code>RANGE</code> frame includes all peers. Make the order unique or use <code>ROWS</code>.',
        '<code>row_number()</code> with ties in <code>ORDER BY</code> is non-deterministic — the same query can number rows differently from run to run. Always add a tie-breaker such as the primary key.',
        'Window functions are not allowed in <code>WHERE</code>, <code>GROUP BY</code> or <code>HAVING</code>. Filter on them from an outer query.',
        '<code>count(*) OVER ()</code> (total row count next to each row) is handy for pagination UIs, but it forces Postgres to compute every matching row before returning the first page.',
      ],
      tryit: [
        { task: 'Using <code>sales</code>, show each sale with the rep’s running total over time (by <code>sold_on</code>, then <code>id</code>).', hint: 'PARTITION BY rep, ORDER BY sold_on, id', sol: `SELECT rep, sold_on, amount,
       sum(amount) OVER (PARTITION BY rep ORDER BY sold_on, id
                         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running
FROM sales
ORDER BY rep, sold_on, id;` },
        { task: 'For each region, return only the single best rep by total amount sold (ties: alphabetical rep).', hint: 'Aggregate first, then rank the aggregates.', sol: `SELECT region, rep, total
FROM (
  SELECT region, rep, sum(amount) AS total,
         row_number() OVER (PARTITION BY region ORDER BY sum(amount) DESC, rep) AS rn
  FROM sales
  GROUP BY region, rep
) t
WHERE rn = 1;` },
        { task: 'Show each sale and how much bigger or smaller it is than the previous sale <i>in the same region</i>. The first sale in each region should show 0, not NULL.', hint: 'lag takes a default as its third argument.', sol: `SELECT region, sold_on, amount,
       amount - lag(amount, 1, amount) OVER (PARTITION BY region ORDER BY sold_on, id) AS diff
FROM sales
ORDER BY region, sold_on, id;` },
      ],
      quiz: [
        { q: 'Scores are 90, 80, 80, 70. What does dense_rank() (ORDER BY score DESC) give?', opts: ['1, 2, 3, 4', '1, 2, 2, 4', '1, 2, 2, 3', '1, 1, 2, 3'], a: 2, why: '<code>dense_rank</code> gives ties the same rank and leaves no gap. <code>rank</code> would give 1, 2, 2, 4 and <code>row_number</code> 1, 2, 3, 4.' },
        { q: 'With OVER (ORDER BY day) and no frame clause, what is the default frame?', opts: ['The whole partition', 'ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW', 'RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW', 'Only the current row'], a: 2, why: 'With ORDER BY, the default is <code>RANGE ... CURRENT ROW</code>, which includes the current row’s peers (rows with the same <code>day</code>). Without ORDER BY the frame is the whole partition.' },
        { q: 'Why does WHERE row_number() OVER (...) = 1 fail?', opts: ['row_number needs PARTITION BY', 'Window functions are computed after WHERE, so they cannot be used there', 'You must use rank() instead', 'It works only in PG 15+'], a: 1, why: 'Logical order: FROM → WHERE → GROUP BY → HAVING → window functions → SELECT list → ORDER BY/LIMIT. Wrap the query and filter outside.' },
        { q: 'You need a 7-calendar-day moving average, but some days have no rows. Which frame?', opts: ['ROWS BETWEEN 6 PRECEDING AND CURRENT ROW', 'RANGE BETWEEN interval \'6 days\' PRECEDING AND CURRENT ROW', 'GROUPS BETWEEN 6 PRECEDING AND CURRENT ROW', 'No frame, just ORDER BY'], a: 1, why: '<code>RANGE</code> with an interval offset uses the date values, so missing days are simply absent. <code>ROWS</code> counts rows (7 rows might span 3 weeks) and <code>GROUPS</code> counts distinct dates present.' },
      ],
      keywords: ['OVER', 'PARTITION BY', 'row_number', 'rank', 'dense_rank', 'lag', 'lead', 'frame', 'ROWS RANGE GROUPS', 'running total'],
      docs: [
        ['Window Functions tutorial', 'https://www.postgresql.org/docs/current/tutorial-window.html'],
        ['Window function calls (syntax)', 'https://www.postgresql.org/docs/current/sql-expressions.html#SYNTAX-WINDOW-FUNCTIONS'],
        ['Window function list', 'https://www.postgresql.org/docs/current/functions-window.html'],
      ],
      related: ['aggregates', 'lateral', 'filtering', 'explain'],
    },

    // ───────────────────────────── adv: recursive-ctes
    {
      id: 'recursive-ctes',
      stage: 'adv',
      level: 3,
      e: '🌳',
      title: 'Recursive CTEs — trees, org charts and graphs with WITH RECURSIVE',
      one: 'WITH RECURSIVE lets a query refer to its own output, so it can walk hierarchies and graphs of any depth in a single SQL statement.',
      why: 'Categories with sub-categories, comment threads, org charts, bill-of-materials, folder trees, “who can reach whom” in a network — data that points to itself. Without recursion you either hard-code N self-joins or make N round trips from the app.',
      analogy: { e: '🪆', t: 'Open a Russian doll (the starting row), find the dolls inside it (one join), then open each of those, and keep going until there is nothing left inside. WITH RECURSIVE is that loop, written as a query.' },
      sections: [
        {
          h: 'How it works: anchor + recursive step',
          p: '<p>A recursive CTE has two parts joined by <code>UNION ALL</code> (or <code>UNION</code>):</p><ol><li>The <b>anchor</b> (non-recursive term) — the starting rows.</li><li>The <b>recursive term</b> — a query that references the CTE itself and produces the next level.</li></ol><p>Postgres evaluates it as a loop: run the anchor → put the rows in a “working table” → run the recursive term using <i>only the rows produced in the previous step</i> → append the new rows → repeat until a step produces no rows. Then the outer query reads everything.</p><p>It is really <b>iteration</b>, not recursion — which is why it is efficient.</p>',
          code: `-- the "hello world": count to 5
WITH RECURSIVE n(i) AS (
  SELECT 1                        -- anchor
  UNION ALL
  SELECT i + 1 FROM n WHERE i < 5 -- recursive term + stop condition
)
SELECT i FROM n;`,
          out: ` i
---
 1
 2
 3
 4
 5
(5 rows)`,
          tip: 'For plain number or date sequences, prefer <code>generate_series()</code>. Use recursion when each step depends on data you just found.',
        },
        {
          h: 'Walking a tree: org chart top-down',
          p: '<p>The classic “adjacency list” model: each row stores its parent’s id. Start from the root (or any node) and join children onto the rows found so far. Carry extra columns along the way: <b>depth</b> and a <b>path</b> are the two you almost always want.</p>',
          code: `CREATE TABLE employees (
  id         int PRIMARY KEY,
  name       text NOT NULL,
  manager_id int REFERENCES employees(id)
);
CREATE INDEX ON employees (manager_id);   -- the recursive join uses this
INSERT INTO employees VALUES
  (1,'Grace',NULL), (2,'Alan',1), (3,'Ada',1),
  (4,'Linus',2),    (5,'Barbara',2), (6,'Ken',3);

WITH RECURSIVE org AS (
  SELECT id, name, manager_id, 1 AS depth, name AS path
  FROM employees
  WHERE manager_id IS NULL                       -- anchor: the CEO
  UNION ALL
  SELECT e.id, e.name, e.manager_id, o.depth + 1, o.path || ' > ' || e.name
  FROM employees e
  JOIN org o ON e.manager_id = o.id              -- children of last level
)
SELECT depth, path FROM org ORDER BY path;`,
          out: ` depth |          path
-------+------------------------
     1 | Grace
     2 | Grace > Ada
     3 | Grace > Ada > Ken
     2 | Grace > Alan
     3 | Grace > Alan > Barbara
     3 | Grace > Alan > Linus
(6 rows)`,
        },
        {
          h: 'Walking up: ancestors, breadcrumbs and subtotals',
          p: '<p>Flip the join to go from a node to its parents — e.g. breadcrumbs for a category page. You can also aggregate over a subtree, like “headcount under each manager” or “total quantity of each part in a bill of materials” (multiply quantities as you go down).</p>',
          code: `-- chain of command above Ken
WITH RECURSIVE up AS (
  SELECT id, name, manager_id, 0 AS level FROM employees WHERE name = 'Ken'
  UNION ALL
  SELECT e.id, e.name, e.manager_id, up.level + 1
  FROM employees e JOIN up ON e.id = up.manager_id
)
SELECT string_agg(name, ' < ' ORDER BY level) AS chain FROM up;

-- bill of materials: how many screws does one bike need?
-- parts(parent, child, qty)
WITH RECURSIVE bom AS (
  SELECT child, qty FROM parts WHERE parent = 'bike'
  UNION ALL
  SELECT p.child, bom.qty * p.qty
  FROM parts p JOIN bom ON p.parent = bom.child
)
SELECT child, sum(qty) FROM bom GROUP BY child;`,
          out: `       chain
-------------------
 Ken < Ada < Grace
(1 row)`,
        },
        {
          h: 'SEARCH: depth-first or breadth-first order (PG 14+)',
          p: '<p>Rows come out of a recursive CTE level by level (breadth-first-ish), and the order is not guaranteed. To display a tree properly (each child right under its parent) you need a sort key. The old trick is building a path array; since <b>PG 14</b> the SQL-standard <code>SEARCH</code> clause builds it for you:</p><ul><li><code>SEARCH DEPTH FIRST BY col SET ordcol</code> — sort by <code>ordcol</code> to get a tree view.</li><li><code>SEARCH BREADTH FIRST BY col SET ordcol</code> — level by level.</li></ul>',
          code: `WITH RECURSIVE org AS (
  SELECT id, name, 1 AS depth FROM employees WHERE manager_id IS NULL
  UNION ALL
  SELECT e.id, e.name, o.depth + 1
  FROM employees e JOIN org o ON e.manager_id = o.id
) SEARCH DEPTH FIRST BY name SET ord
SELECT repeat('  ', depth - 1) || name AS tree
FROM org
ORDER BY ord;`,
          out: `    tree
-------------
 Grace
   Ada
     Ken
   Alan
     Barbara
     Linus
(6 rows)`,
        },
        {
          h: 'Graphs and cycles: the CYCLE clause (PG 14+)',
          p: '<p>Trees never loop. Graphs (friends, flight routes, links between pages, a corrupted <code>manager_id</code>) can — and a recursive CTE over a cycle with <code>UNION ALL</code> runs <b>forever</b>.</p><p>Defences:</p><ul><li><code>CYCLE col SET is_cycle USING path</code> (PG 14+) — Postgres tracks the visited values in <code>path</code>; when a row repeats a value it is marked <code>is_cycle = true</code> and not expanded further.</li><li>Manual version (any PG): carry <code>ARRAY[id] AS path</code>, append with <code>path || next_id</code>, and add <code>WHERE NOT next_id = ANY(path)</code>.</li><li><code>UNION</code> instead of <code>UNION ALL</code> discards rows that are exact duplicates of rows already produced, which stops simple cycles — but only if no column (like depth) keeps changing.</li><li>A depth limit (<code>WHERE depth &lt; 20</code>) as a safety net.</li></ul>',
          code: `CREATE TABLE links (src text, dst text);
INSERT INTO links VALUES ('a','b'), ('b','c'), ('c','a'), ('c','d');

WITH RECURSIVE reach(node) AS (
  SELECT 'a'::text
  UNION ALL
  SELECT l.dst FROM links l JOIN reach r ON l.src = r.node
) CYCLE node SET is_cycle USING path
SELECT node, is_cycle, path FROM reach;`,
          out: ` node | is_cycle |       path
------+----------+-------------------
 a    | f        | {(a)}
 b    | f        | {(a),(b)}
 c    | f        | {(a),(b),(c)}
 a    | t        | {(a),(b),(c),(a)}
 d    | f        | {(a),(b),(c),(d)}
(5 rows)`,
          tip: 'The row that closes the loop is still returned (with <code>is_cycle = t</code>). Add <code>WHERE NOT is_cycle</code> in the outer query to hide it.',
        },
        {
          h: 'Rules, limits and performance',
          p: '<ul><li>The recursive term may reference the CTE only <b>once</b>, and not inside a subquery or on the nullable side of an outer join.</li><li>No aggregate functions, <code>ORDER BY</code>, <code>LIMIT</code> or <code>OFFSET</code> inside the recursive term. Aggregate in the outer query instead.</li><li>Column types are fixed by the anchor. If the anchor yields <code>varchar(10)</code> and the recursive term builds a longer string you get a type error — cast in the anchor (<code>name::text</code>).</li><li>Index the join column (<code>manager_id</code>): every iteration is a join against the previous level.</li><li>Very deep or huge graphs can explode in row count (every path, not every node). For heavy graph work consider the <code>ltree</code> extension (materialized paths), closure tables, or a graph database.</li></ul>',
        },
      ],
      gotchas: [
        'An infinite loop is easy: a cycle in the data + <code>UNION ALL</code> + no stop condition. Always add a CYCLE clause, a visited-path check, or a depth limit when the data could contain loops.',
        '“recursive query column has type X in non-recursive term but type Y overall” — the anchor decides column types. Cast in the anchor: <code>name::text</code>, <code>1::bigint</code>.',
        'Output order of a recursive CTE is not guaranteed. Use <code>SEARCH DEPTH FIRST</code> or a path column plus <code>ORDER BY</code> for tree display.',
        '<code>UNION</code> deduplicates whole rows. If you carry depth or a path, rows are never identical and UNION will not stop a cycle.',
      ],
      tryit: [
        { task: 'Using <code>employees</code>, list everyone who reports (directly or indirectly) to Alan, with their depth below Alan.', sol: `WITH RECURSIVE sub AS (
  SELECT id, name, 0 AS depth FROM employees WHERE name = 'Alan'
  UNION ALL
  SELECT e.id, e.name, s.depth + 1
  FROM employees e JOIN sub s ON e.manager_id = s.id
)
SELECT name, depth FROM sub WHERE depth > 0 ORDER BY depth, name;` },
        { task: 'Show each manager with their total headcount (all levels below them).', hint: 'Start the anchor from every employee, remembering the root id.', sol: `WITH RECURSIVE t AS (
  SELECT id AS root, id FROM employees
  UNION ALL
  SELECT t.root, e.id FROM employees e JOIN t ON e.manager_id = t.id
)
SELECT r.name, count(*) - 1 AS headcount
FROM t JOIN employees r ON r.id = t.root
GROUP BY r.name
HAVING count(*) > 1
ORDER BY headcount DESC;` },
        { task: 'Without using the CYCLE clause, list the nodes reachable from <code>a</code> in <code>links</code> without looping forever.', hint: 'Carry an array of visited nodes.', sol: `WITH RECURSIVE reach AS (
  SELECT 'a'::text AS node, ARRAY['a'::text] AS path
  UNION ALL
  SELECT l.dst, r.path || l.dst
  FROM links l JOIN reach r ON l.src = r.node
  WHERE NOT l.dst = ANY (r.path)
)
SELECT DISTINCT node FROM reach ORDER BY node;` },
      ],
      quiz: [
        { q: 'In each iteration, what does the recursive term see when it references the CTE?', opts: ['All rows produced so far', 'Only the rows produced by the previous iteration', 'Only the anchor rows', 'The whole base table'], a: 1, why: 'Postgres keeps a “working table” containing only the newest rows. That is why each step finds the next level, not everything again.' },
        { q: 'What stops a WITH RECURSIVE ... UNION ALL query?', opts: ['A LIMIT inside the recursive term', 'An iteration that returns zero new rows', 'Reaching max_recursion_depth', 'It always runs exactly 100 iterations'], a: 1, why: 'The loop ends when the recursive term produces no rows. There is no built-in depth limit — you must add your own stop condition.' },
        { q: 'Which PG 14+ clause marks rows that revisit a node so the query terminates on cyclic data?', opts: ['SEARCH BREADTH FIRST', 'CYCLE ... SET ... USING ...', 'NOT MATERIALIZED', 'DISTINCT ON'], a: 1, why: '<code>CYCLE node SET is_cycle USING path</code> tracks visited values and stops expanding a row whose value already appears in its path.' },
        { q: 'Why might switching UNION ALL to UNION not stop a cycle?', opts: ['UNION is not allowed in recursive CTEs', 'UNION only removes rows identical in every column; a changing depth/path column makes each row unique', 'UNION sorts the rows', 'UNION removes the anchor rows'], a: 1, why: 'Deduplication compares whole rows. As soon as you carry depth or path, the “same” node at a new depth is a different row.' },
      ],
      keywords: ['WITH RECURSIVE', 'anchor', 'recursive term', 'hierarchy', 'adjacency list', 'SEARCH DEPTH FIRST', 'CYCLE', 'graph traversal'],
      docs: [
        ['WITH queries — recursive', 'https://www.postgresql.org/docs/current/queries-with.html#QUERIES-WITH-RECURSIVE'],
        ['SELECT — WITH clause', 'https://www.postgresql.org/docs/current/sql-select.html#SQL-WITH'],
      ],
      related: ['ctes', 'joins', 'arrays', 'schema-design'],
    },

    // ───────────────────────────── adv: upsert-returning
    {
      id: 'upsert-returning',
      stage: 'adv',
      level: 2,
      e: '🔁',
      title: 'Upsert, RETURNING and MERGE — insert-or-update in one atomic statement',
      one: 'INSERT ... ON CONFLICT turns a would-be duplicate insert into an update (or a no-op), RETURNING hands back the affected rows, and MERGE applies a whole set of insert/update/delete rules at once.',
      why: 'The “SELECT, then INSERT if missing” pattern is a race condition: two requests at once both see “missing” and one crashes with a duplicate key error. Upsert is atomic and race-free. RETURNING saves a round trip after every write, and MERGE replaces hundreds of lines of sync code.',
      analogy: { e: '🏨', t: 'A hotel front desk: “Check this guest in. If they already have a room, just extend their stay.” One instruction, handled at the desk, no chance of two clerks giving away the same room.' },
      sections: [
        {
          h: 'RETURNING: get the rows back from any write',
          p: '<p><code>INSERT</code>, <code>UPDATE</code>, <code>DELETE</code> (and <code>MERGE</code> since PG 17) accept <code>RETURNING</code>, which works like a SELECT list over the affected rows. Use it to get generated ids, defaults, computed columns, or the rows you just deleted — no second query, no race.</p><p>Combined with a data-modifying CTE it can move rows between tables atomically.</p>',
          code: `CREATE TABLE inventory (
  sku        text PRIMARY KEY,
  qty        int  NOT NULL DEFAULT 0 CHECK (qty >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO inventory (sku, qty) VALUES ('mug', 5), ('cap', 2)
RETURNING sku, qty, updated_at;

UPDATE inventory SET qty = qty - 1 WHERE sku = 'mug' AND qty > 0
RETURNING qty AS remaining;      -- zero rows back = out of stock

-- move finished jobs to an archive in one statement
WITH done AS (
  DELETE FROM jobs WHERE finished_at < now() - interval '30 days'
  RETURNING *
)
INSERT INTO jobs_archive SELECT * FROM done;`,
          out: ` remaining
-----------
         4
(1 row)`,
        },
        {
          h: 'INSERT ... ON CONFLICT: the upsert',
          p: '<p>Syntax: <code>INSERT ... ON CONFLICT [target] DO NOTHING</code> or <code>ON CONFLICT target DO UPDATE SET ... [WHERE ...]</code>.</p><ul><li><b>target</b> — which uniqueness rule to check: a column list <code>(sku)</code> (Postgres finds the matching unique index), <code>(lower(email))</code> for an expression index, <code>(email) WHERE deleted_at IS NULL</code> for a partial unique index, or <code>ON CONSTRAINT constraint_name</code>. It is required for <code>DO UPDATE</code>, optional for <code>DO NOTHING</code> (then any unique violation is ignored).</li><li><b><code>EXCLUDED</code></b> — a pseudo-table holding the row you <i>tried</i> to insert. The existing row is referred to by the table name (or alias).</li><li>The optional <code>WHERE</code> on <code>DO UPDATE</code> skips the update when it is false — the row is then locked but untouched and not returned by RETURNING.</li></ul><p>It is atomic even under heavy concurrency: Postgres either inserts or updates, never errors with a duplicate key for the targeted constraint (in Read Committed).</p>',
          code: `-- add stock: insert new SKUs, increment existing ones
INSERT INTO inventory AS i (sku, qty)
VALUES ('mug', 10), ('hat', 3)
ON CONFLICT (sku) DO UPDATE
  SET qty        = i.qty + EXCLUDED.qty,
      updated_at = now()
RETURNING sku, qty, (xmax = 0) AS inserted;

-- idempotent insert: ignore duplicates
INSERT INTO processed_events (event_id) VALUES ('evt_123')
ON CONFLICT (event_id) DO NOTHING
RETURNING event_id;         -- returns 0 rows if it was a duplicate

-- only write when something actually changed (avoids dead rows)
INSERT INTO prices (sku, price) VALUES ('mug', 9.99)
ON CONFLICT (sku) DO UPDATE SET price = EXCLUDED.price
WHERE prices.price IS DISTINCT FROM EXCLUDED.price;`,
          out: ` sku | qty | inserted
-----+-----+----------
 mug |  14 | f
 hat |   3 | t
(2 rows)`,
          tip: '<code>(xmax = 0) AS inserted</code> is a popular trick (the system column <code>xmax</code> is 0 for a freshly inserted row) but it relies on internals. On PG 18 use the documented way: <code>RETURNING old.sku IS NULL AS inserted</code>.',
        },
        {
          h: 'OLD and NEW in RETURNING (PG 18)',
          p: '<p>Before PG 18, <code>RETURNING</code> in an UPDATE could only show the <b>new</b> values. PG 18 adds the special names <code>old</code> and <code>new</code> to INSERT, UPDATE, DELETE and MERGE:</p><ul><li>UPDATE — <code>old.price</code> is the value before, <code>new.price</code> after.</li><li>INSERT — <code>old.*</code> is all NULL (no previous row)… unless ON CONFLICT DO UPDATE fired, in which case <code>old</code> is the existing row.</li><li>DELETE — <code>new.*</code> is all NULL.</li></ul><p>If those names clash with your table/alias names, rename them: <code>RETURNING WITH (OLD AS o, NEW AS n) o.price, n.price</code>.</p>',
          code: `-- PG 18+
UPDATE products SET price = price * 1.10
WHERE category = 'mugs'
RETURNING id, old.price AS before, new.price AS after;

INSERT INTO inventory (sku, qty) VALUES ('mug', 1)
ON CONFLICT (sku) DO UPDATE SET qty = inventory.qty + EXCLUDED.qty
RETURNING sku, old.qty AS old_qty, new.qty AS new_qty,
          old.sku IS NULL AS inserted;`,
          out: ` id | before | after
----+--------+-------
  7 |  10.00 | 11.00
  9 |  12.50 | 13.75
(2 rows)`,
        },
        {
          h: 'MERGE (PG 15+): one statement, many rules',
          p: '<p><code>MERGE</code> compares a <b>source</b> (table, subquery, VALUES) to a <b>target</b> table on a join condition and runs the first matching <code>WHEN</code> clause for each source row:</p><ul><li><code>WHEN MATCHED [AND cond] THEN UPDATE SET ... | DELETE | DO NOTHING</code></li><li><code>WHEN NOT MATCHED [BY TARGET] [AND cond] THEN INSERT ... | DO NOTHING</code></li><li><code>WHEN NOT MATCHED BY SOURCE [AND cond] THEN UPDATE | DELETE | DO NOTHING</code> — <b>PG 17+</b>: target rows that no source row matched. This makes full “sync this table to that feed” possible.</li></ul><p>Since <b>PG 17</b>, MERGE supports <code>RETURNING</code>, with the function <code>merge_action()</code> returning <code>\'INSERT\'</code>, <code>\'UPDATE\'</code> or <code>\'DELETE\'</code>. PG 17 also allows MERGE on updatable views.</p>',
          code: `CREATE TABLE stock_feed (sku text PRIMARY KEY, qty int NOT NULL);
INSERT INTO stock_feed VALUES ('mug', 20), ('cap', 0), ('scarf', 7);

MERGE INTO inventory AS i
USING stock_feed AS f ON i.sku = f.sku
WHEN MATCHED AND f.qty = 0 THEN
  DELETE
WHEN MATCHED THEN
  UPDATE SET qty = f.qty, updated_at = now()
WHEN NOT MATCHED THEN
  INSERT (sku, qty) VALUES (f.sku, f.qty)
WHEN NOT MATCHED BY SOURCE THEN      -- PG 17+: SKUs missing from the feed
  DELETE
RETURNING merge_action() AS action, i.sku, i.qty;   -- PG 17+`,
          out: ` action | sku   | qty
--------+-------+-----
 UPDATE | mug   |  20
 DELETE | cap   |   2
 INSERT | scarf |   7
 DELETE | hat   |   3
(4 rows)`,
          tip: 'For a DELETE action, RETURNING shows the row as it was before deletion (that is why <code>cap</code> shows 2).',
        },
        {
          h: 'ON CONFLICT vs MERGE: which one?',
          p: '<ul><li><b>Concurrent single-row upserts</b> from an app (API requests, event ingestion) → <code>INSERT ... ON CONFLICT</code>. It uses the unique index to arbitrate races and never raises a duplicate-key error for its target.</li><li><b>Batch sync / ETL</b> (apply a staging table, handle deletes, many conditions) → <code>MERGE</code>. But MERGE does <b>not</b> have ON CONFLICT’s race protection: if another session inserts the same key after MERGE decided “not matched”, MERGE fails with a unique violation. Run batch merges where concurrent writers on the same keys are unlikely, or retry.</li><li>MERGE does not need a unique index at all — any join condition works.</li></ul>',
        },
      ],
      gotchas: [
        '“there is no unique or exclusion constraint matching the ON CONFLICT specification” — the target must match an existing unique index exactly (same columns or expression, same partial WHERE).',
        '“ON CONFLICT DO UPDATE command cannot affect row a second time” — your VALUES list (or SELECT) contains the same key twice. Deduplicate the input first (e.g. <code>SELECT DISTINCT ON (sku) ...</code>). MERGE raises the same error for duplicate source rows.',
        'Every attempted insert consumes a sequence value, even when it turns into an update or no-op. Upsert-heavy tables get big gaps in identity ids — harmless, but surprising.',
        '<code>DO NOTHING ... RETURNING</code> returns nothing for skipped rows. To always get the id, use a CTE that falls back to a SELECT, or do a no-op <code>DO UPDATE SET col = EXCLUDED.col</code> (which writes a new row version).',
        'MERGE is not a race-free upsert: under concurrency it can still raise unique violations. Use ON CONFLICT for that.',
      ],
      tryit: [
        { task: 'Create <code>page_views(path text PRIMARY KEY, hits int)</code>. Write one statement that counts a hit for <code>/home</code>: inserts 1 the first time, increments afterwards. Run it three times.', sol: `CREATE TABLE page_views (path text PRIMARY KEY, hits int NOT NULL);

INSERT INTO page_views (path, hits) VALUES ('/home', 1)
ON CONFLICT (path) DO UPDATE SET hits = page_views.hits + 1
RETURNING hits;` },
        { task: 'Insert two SKUs into <code>inventory</code>, one new and one existing, and return which were inserted vs updated.', hint: 'PG 18: old.sku IS NULL. Older: xmax = 0.', sol: `INSERT INTO inventory (sku, qty) VALUES ('mug', 1), ('scarf', 1)
ON CONFLICT (sku) DO UPDATE SET qty = inventory.qty + EXCLUDED.qty
RETURNING sku, qty, (xmax = 0) AS inserted;` },
        { task: 'Use MERGE to apply <code>stock_feed</code> to <code>inventory</code>: update matches, insert new, and (PG 17+) report what happened to each row.', sol: `MERGE INTO inventory i
USING stock_feed f ON i.sku = f.sku
WHEN MATCHED THEN UPDATE SET qty = f.qty, updated_at = now()
WHEN NOT MATCHED THEN INSERT (sku, qty) VALUES (f.sku, f.qty)
RETURNING merge_action(), i.*;` },
      ],
      quiz: [
        { q: 'In ON CONFLICT (sku) DO UPDATE SET qty = ..., what does EXCLUDED.qty refer to?', opts: ['The existing row’s qty', 'The qty value you tried to insert', 'The qty before the transaction began', 'A deleted row'], a: 1, why: '<code>EXCLUDED</code> is the proposed row that was rejected by the conflict. The existing row is referenced by the table name or its alias.' },
        { q: 'Two app servers run “SELECT; if not found INSERT” for the same email at the same time. What usually goes wrong?', opts: ['Nothing, Postgres serializes it', 'Both see nothing, both insert; one fails with a duplicate key error (or you get duplicates if there is no unique index)', 'Postgres deadlocks', 'The SELECT blocks'], a: 1, why: 'Check-then-act is a race. <code>INSERT ... ON CONFLICT</code> is atomic against the unique index.' },
        { q: 'Which MERGE feature requires PG 17?', opts: ['WHEN MATCHED THEN DELETE', 'WHEN NOT MATCHED THEN INSERT', 'RETURNING with merge_action()', 'USING a subquery as source'], a: 2, why: 'MERGE arrived in PG 15. PG 17 added RETURNING (with <code>merge_action()</code>), <code>WHEN NOT MATCHED BY SOURCE</code>, and MERGE on updatable views.' },
        { q: 'In PG 18, for an UPDATE ... RETURNING old.price, new.price, what is old.price?', opts: ['Always NULL', 'The price before the update', 'The price in the last committed transaction', 'Not valid syntax'], a: 1, why: 'PG 18 adds <code>old</code>/<code>new</code> in RETURNING. For UPDATE, old is the pre-update row version; for INSERT old is NULL; for DELETE new is NULL.' },
      ],
      keywords: ['ON CONFLICT', 'DO NOTHING', 'EXCLUDED', 'RETURNING', 'MERGE', 'merge_action', 'upsert', 'OLD NEW'],
      docs: [
        ['INSERT (ON CONFLICT)', 'https://www.postgresql.org/docs/current/sql-insert.html#SQL-ON-CONFLICT'],
        ['MERGE', 'https://www.postgresql.org/docs/current/sql-merge.html'],
        ['Returning data from modified rows', 'https://www.postgresql.org/docs/current/dml-returning.html'],
      ],
      related: ['crud', 'constraints', 'ctes', 'identity-sequences'],
    },

    // ───────────────────────────── adv: lateral
    {
      id: 'lateral',
      stage: 'adv',
      level: 2,
      e: '🔗',
      title: 'LATERAL joins — a subquery that runs once per row',
      one: 'LATERAL lets a subquery or function in FROM refer to columns of tables listed before it, so it is evaluated once for each of those rows — like a for-each loop inside SQL.',
      why: '“The 3 latest orders for each customer”, “expand each row’s JSON array into rows”, “compute a value once and reuse it in WHERE and SELECT” — LATERAL makes these short, readable and, with the right index, extremely fast.',
      analogy: { e: '🧾', t: 'A waiter going table by table: for each table (outer row), they fetch that table’s last two orders from the kitchen (the lateral subquery). A normal subquery in FROM is a waiter who must fetch orders without knowing which table they are for.' },
      sections: [
        {
          h: 'Why you need it',
          p: '<p>Normally each item in <code>FROM</code> is independent: a subquery there cannot see the other tables. Try it and Postgres says <i>invalid reference to FROM-clause entry for table "c"</i>.</p><p>Put <code>LATERAL</code> in front and the subquery may reference earlier FROM items. Postgres then evaluates it for each row of those items and joins the results.</p><ul><li><code>CROSS JOIN LATERAL (...) x</code> (or <code>, LATERAL (...) x</code>) — outer rows with no result disappear (like an inner join).</li><li><code>LEFT JOIN LATERAL (...) x ON true</code> — outer rows are kept, with NULLs, when the subquery returns nothing.</li></ul>',
          code: `CREATE TABLE customers (id int PRIMARY KEY, name text NOT NULL);
CREATE TABLE orders (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id int NOT NULL REFERENCES customers(id),
  total       numeric(10,2) NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON orders (customer_id, created_at DESC);
INSERT INTO customers VALUES (1, 'Ana'), (2, 'Bo'), (3, 'Cy');
INSERT INTO orders (customer_id, total, created_at) VALUES
  (1, 20, '2025-05-01'), (1, 35, '2025-05-03'), (1, 15, '2025-05-07'),
  (2, 99, '2025-05-02');

-- the 2 most recent orders per customer (customers without orders kept)
SELECT c.name, o.total, o.created_at::date
FROM customers c
LEFT JOIN LATERAL (
  SELECT total, created_at
  FROM orders
  WHERE orders.customer_id = c.id      -- refers to the outer row!
  ORDER BY created_at DESC
  LIMIT 2
) o ON true
ORDER BY c.name, o.created_at DESC;`,
          out: ` name | total | created_at
------+-------+------------
 Ana  | 15.00 | 2025-05-07
 Ana  | 35.00 | 2025-05-03
 Bo   | 99.00 | 2025-05-02
 Cy   |       |
(4 rows)`,
        },
        {
          h: 'Top-N per group: LATERAL vs window functions',
          p: '<p>Both solve “N rows per group”, but they execute very differently:</p><ul><li><b>Window function</b> (<code>row_number() ... WHERE rn &lt;= 2</code>) reads <b>all</b> orders, sorts them, numbers them, then discards most. Fine when groups are small or you need most rows anyway.</li><li><b>LATERAL + LIMIT</b> runs a tiny index scan per customer on <code>(customer_id, created_at DESC)</code> and stops after 2 rows. When each customer has thousands of orders, this reads a few pages instead of the whole table.</li></ul><p>In <code>EXPLAIN</code> you will see a <b>Nested Loop</b> with the lateral side as an <b>Index Scan</b> + <b>Limit</b>, executed <code>loops=N</code> times. Without a supporting index the lateral side becomes a seq scan per outer row — disastrous. Always check the plan.</p>',
          code: `EXPLAIN (COSTS OFF)
SELECT c.name, o.total
FROM customers c
CROSS JOIN LATERAL (
  SELECT total FROM orders
  WHERE customer_id = c.id
  ORDER BY created_at DESC LIMIT 2
) o;`,
          out: `                              QUERY PLAN
-----------------------------------------------------------------------
 Nested Loop
   ->  Seq Scan on customers c
   ->  Limit
         ->  Index Scan using orders_customer_id_created_at_idx on orders
               Index Cond: (customer_id = c.id)
(5 rows)`,
        },
        {
          h: 'Set-returning functions: unnest, jsonb_array_elements, generate_series',
          p: '<p>Functions in <code>FROM</code> are <b>implicitly lateral</b> — the keyword is optional. This is how you turn one row with a list into many rows:</p><ul><li><code>unnest(array) WITH ORDINALITY AS t(value, n)</code> — one row per element plus its position.</li><li><code>unnest(arr1, arr2)</code> — zips arrays side by side (multi-argument form, FROM only).</li><li><code>jsonb_array_elements(doc->\'items\')</code> — one row per JSON array element.</li><li><code>generate_series(start, stop, step)</code> — e.g. one row per month of a subscription.</li><li><code>ROWS FROM (f1(...), f2(...))</code> — run several SRFs side by side.</li></ul>',
          code: `CREATE TABLE posts (id int PRIMARY KEY, title text, tags text[]);
INSERT INTO posts VALUES (1, 'Intro to MVCC', '{postgres,internals}'),
                         (2, 'Indexing 101',  '{postgres,performance,indexes}');

SELECT p.id, t.tag, t.pos
FROM posts p
CROSS JOIN unnest(p.tags) WITH ORDINALITY AS t(tag, pos)   -- LATERAL implied
ORDER BY p.id, t.pos;

-- expand JSON line items into rows
SELECT o.id, item->>'sku' AS sku, (item->>'qty')::int AS qty
FROM shop_orders o,
     jsonb_array_elements(o.doc->'items') AS item;

-- one row per billing month of each subscription
SELECT s.id, m::date AS bill_month
FROM subscriptions s,
     generate_series(date_trunc('month', s.starts_on),
                     date_trunc('month', coalesce(s.ends_on, now())),
                     interval '1 month') AS m;`,
          out: ` id |     tag     | pos
----+-------------+-----
  1 | postgres    |   1
  1 | internals   |   2
  2 | postgres    |   1
  2 | performance |   2
  2 | indexes     |   3
(5 rows)`,
          tip: 'Set-returning functions in the SELECT list also work (<code>SELECT id, unnest(tags) FROM posts</code>), but putting them in FROM is clearer, lets you use <code>WITH ORDINALITY</code>, and lets you filter on the result.',
        },
        {
          h: 'Computed columns you can reuse',
          p: '<p>SQL does not let you reference a SELECT-list alias in <code>WHERE</code>. A lateral subquery with no FROM computes values once per row and gives them names you can use everywhere — and later lateral items can build on earlier ones.</p>',
          code: `SELECT oi.order_id, calc.subtotal, tax.amount AS tax
FROM order_items oi
CROSS JOIN LATERAL (SELECT oi.unit_price * oi.qty            AS subtotal) calc
CROSS JOIN LATERAL (SELECT round(calc.subtotal * 0.05, 2)     AS amount)   tax
WHERE calc.subtotal > 100
ORDER BY calc.subtotal DESC;

-- per-customer stats next to each customer (aggregates always return 1 row)
SELECT c.name, s.n_orders, s.lifetime
FROM customers c
CROSS JOIN LATERAL (
  SELECT count(*) AS n_orders, coalesce(sum(total), 0) AS lifetime
  FROM orders o WHERE o.customer_id = c.id
) s;`,
        },
      ],
      gotchas: [
        '<code>CROSS JOIN LATERAL</code> silently drops outer rows when the subquery returns no rows. Use <code>LEFT JOIN LATERAL ... ON true</code> to keep them.',
        'A lateral subquery is usually executed as a nested loop — once per outer row. Without an index matching its WHERE + ORDER BY it becomes N full scans.',
        'ORDER BY inside the lateral subquery orders rows only within that subquery. Add an outer ORDER BY for the final result order.',
        'Multi-argument <code>unnest(a, b)</code> pads the shorter array with NULLs; it is only allowed in FROM.',
      ],
      tryit: [
        { task: 'For each customer, show their single largest order (keep customers with no orders).', sol: `SELECT c.name, o.total
FROM customers c
LEFT JOIN LATERAL (
  SELECT total FROM orders WHERE customer_id = c.id
  ORDER BY total DESC LIMIT 1
) o ON true;` },
        { task: 'Count how many posts use each tag, using unnest in FROM.', sol: `SELECT t.tag, count(*) AS posts
FROM posts p, unnest(p.tags) AS t(tag)
GROUP BY t.tag
ORDER BY posts DESC, t.tag;` },
        { task: 'Run <code>EXPLAIN ANALYZE</code> on the “2 latest orders per customer” query, then drop the <code>(customer_id, created_at DESC)</code> index and compare the plan.', hint: 'Use \\di to find the index name.', sol: `EXPLAIN ANALYZE
SELECT c.name, o.total
FROM customers c
CROSS JOIN LATERAL (
  SELECT total FROM orders WHERE customer_id = c.id
  ORDER BY created_at DESC LIMIT 2
) o;
DROP INDEX orders_customer_id_created_at_idx;
-- run the EXPLAIN ANALYZE again and compare` },
      ],
      quiz: [
        { q: 'What does LATERAL allow a subquery in FROM to do?', opts: ['Return more than one column', 'Reference columns from FROM items listed before it', 'Run in parallel', 'Skip the planner'], a: 1, why: 'Without LATERAL, FROM items are independent. With it, the subquery is evaluated per row of the preceding items and can use their columns.' },
        { q: 'Which join keeps customers who have no rows in the lateral subquery?', opts: ['CROSS JOIN LATERAL', 'JOIN LATERAL ... ON false', 'LEFT JOIN LATERAL ... ON true', 'NATURAL JOIN LATERAL'], a: 2, why: '<code>LEFT JOIN LATERAL ... ON true</code> keeps the outer row and fills NULLs. CROSS JOIN behaves like an inner join.' },
        { q: 'Do you need the LATERAL keyword for SELECT ... FROM posts p, unnest(p.tags)?', opts: ['Yes, always', 'No, functions in FROM are implicitly lateral', 'Only for arrays of text', 'Only in PG 17+'], a: 1, why: 'Function calls in FROM may always reference earlier FROM items; LATERAL is optional for them (required for subqueries).' },
        { q: 'When is LATERAL + LIMIT usually much faster than row_number() for top-N per group?', opts: ['When groups are tiny', 'When each group has many rows and an index matches (group_col, sort_col)', 'When there is no index', 'Never; they are always the same'], a: 1, why: 'The lateral side can do a short index scan per group and stop after N rows, instead of reading and sorting the whole table.' },
      ],
      keywords: ['LATERAL', 'CROSS JOIN LATERAL', 'LEFT JOIN LATERAL', 'top-N per group', 'unnest', 'WITH ORDINALITY', 'set-returning function', 'nested loop'],
      docs: [
        ['LATERAL subqueries', 'https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-LATERAL'],
        ['Set returning functions', 'https://www.postgresql.org/docs/current/functions-srf.html'],
      ],
      related: ['window-functions', 'joins', 'arrays', 'jsonb'],
    },

    // ───────────────────────────── adv: dates-times
    {
      id: 'dates-times',
      stage: 'adv',
      level: 2,
      e: '🕰️',
      title: 'Dates, times and time zones — timestamptz, intervals, date_trunc and friends',
      one: 'Postgres has rich date/time types and functions; the key skill is storing instants as timestamptz and doing arithmetic and bucketing with intervals, date_trunc and date_bin.',
      why: 'Time bugs are the sneakiest bugs: reports off by a day for users in Dubai, a cron job that runs twice on DST night, “last month” that skips the 31st. Getting the types and a handful of functions right prevents nearly all of them.',
      analogy: { e: '🌍', t: 'timestamptz is a moment on a world clock — the same instant everywhere, shown in whatever local time the viewer asks for. timestamp (without time zone) is a time written on a sticky note with no city: “12:00” — but 12:00 where?' },
      sections: [
        {
          h: 'The types',
          p: '<ul><li><code>date</code> (4 bytes) — a calendar day. Birthdays, invoice dates.</li><li><code>timestamptz</code> = <code>timestamp with time zone</code> (8 bytes) — an absolute <b>instant</b>. Input is converted to UTC and stored; output is converted to the session’s <code>TimeZone</code>. Despite the name, it does <b>not</b> store which zone you used — store that separately if you need it.</li><li><code>timestamp</code> = <code>timestamp without time zone</code> (8 bytes) — a wall-clock reading with no zone. Any offset in the input is <b>silently ignored</b>.</li><li><code>interval</code> (16 bytes) — a duration, stored as months + days + microseconds separately.</li><li><code>time</code> — a time of day (“opens at 09:00”). <code>timetz</code> exists but is almost never useful.</li></ul><p>Resolution is 1 microsecond. Special values: <code>\'infinity\'</code>, <code>\'-infinity\'</code> (and infinite intervals since PG 17).</p><p><b>Rule of thumb:</b> use <code>timestamptz</code> for “when did/will this happen”. Use <code>timestamp</code> + a zone name column only for future local events whose wall-clock time must not move if time-zone rules change (e.g. “dentist at 10:00 Paris time next year”).</p>',
          code: `SET timezone = 'Asia/Dubai';

SELECT timestamptz '2025-01-01 12:00:00+00' AS instant,      -- shown in Dubai time
       timestamp   '2025-01-01 12:00:00+05' AS wall_clock;   -- +05 ignored!`,
          out: `        instant         |     wall_clock
------------------------+---------------------
 2025-01-01 16:00:00+04 | 2025-01-01 12:00:00
(1 row)`,
          tip: 'Set the server and app sessions to UTC (<code>timezone = \'UTC\'</code> in postgresql.conf or per role) and convert to local time at the edges — in the UI or with <code>AT TIME ZONE</code> in reports.',
        },
        {
          h: 'Time zones and AT TIME ZONE',
          p: '<p><code>AT TIME ZONE</code> converts in both directions — and flips the type:</p><ul><li><code>timestamptz AT TIME ZONE \'Europe/Berlin\'</code> → <code>timestamp</code>: “what did the clock on the wall in Berlin show at this instant?”</li><li><code>timestamp AT TIME ZONE \'Europe/Berlin\'</code> → <code>timestamptz</code>: “this wall-clock time was in Berlin; which instant is that?”</li><li><code>AT LOCAL</code> (PG 17+) is shorthand for the session’s time zone.</li></ul><p>Always use full IANA names (<code>America/New_York</code>, <code>Asia/Kolkata</code>) — they know DST history. Abbreviations like <code>EST</code> are fixed offsets, and POSIX-style strings like <code>\'UTC+4\'</code> use the <b>opposite sign</b> (positive = west of Greenwich). See all names in <code>pg_timezone_names</code>.</p>',
          code: `SET timezone = 'UTC';
SELECT now() AT TIME ZONE 'Asia/Kolkata'                      AS india_wall_clock,
       timestamp '2025-07-01 09:00' AT TIME ZONE 'America/New_York' AS ny_9am_as_instant;

-- per-user local day for a report
SELECT (o.created_at AT TIME ZONE u.time_zone)::date AS local_day, count(*)
FROM orders o JOIN users u ON u.id = o.user_id
GROUP BY 1 ORDER BY 1;`,
        },
        {
          h: 'Now, today and the clock functions',
          p: '<ul><li><code>now()</code> = <code>current_timestamp</code> = <code>transaction_timestamp()</code> — the start of the <b>current transaction</b>. Every call in the same transaction returns the same value (great for consistent “created_at” across many rows).</li><li><code>statement_timestamp()</code> — start of the current statement.</li><li><code>clock_timestamp()</code> — the real time right now; changes even within one statement. Use it for timing loops.</li><li><code>current_date</code>, <code>localtimestamp</code> (timestamp without zone), <code>current_time</code>.</li></ul>',
          code: `BEGIN;
SELECT now(), clock_timestamp();
SELECT pg_sleep(1);
SELECT now(), clock_timestamp();   -- now() unchanged, clock moved ~1s
COMMIT;

-- build dates/times from parts, parse and format
SELECT make_date(2025, 2, 28),
       make_interval(days => 3, hours => 4),
       to_timestamp(1735689600)                  AS from_unix_epoch,
       to_date('17/10/2026', 'DD/MM/YYYY'),
       to_char(now(), 'YYYY-MM-DD HH24:MI TZ')   AS formatted;`,
        },
        {
          h: 'Intervals and date arithmetic',
          p: '<ul><li><code>date + integer</code> → date (days). <code>date - date</code> → integer days.</li><li><code>timestamp(tz) ± interval</code> → timestamp(tz). <code>date + interval</code> → <b>timestamp</b>.</li><li><code>timestamptz - timestamptz</code> → interval in days + time (never months).</li><li><code>age(a, b)</code> → “symbolic” interval in years/months/days; <code>age(ts)</code> measures from today at midnight.</li><li>Months have different lengths: <code>\'2025-01-31\' + 1 month</code> = <code>2025-02-28</code> (clamped).</li><li>Because interval keeps days and hours apart, <code>+ interval \'1 day\'</code> across a DST change keeps the same wall-clock time, while <code>+ interval \'24 hours\'</code> adds exactly 24 hours.</li><li><code>extract(epoch FROM interval)</code> → total seconds.</li></ul>',
          code: `SET timezone = 'Europe/Berlin';      -- DST starts 2025-03-30
SELECT timestamptz '2025-03-29 12:00' + interval '1 day'    AS plus_1_day,
       timestamptz '2025-03-29 12:00' + interval '24 hours' AS plus_24h;

SELECT date '2025-01-31' + interval '1 month'          AS clamped,
       date '2025-03-15' - date '2025-01-01'           AS days_between,
       age(date '2025-03-15', date '2024-01-01')       AS age;`,
          out: `       plus_1_day       |        plus_24h
------------------------+------------------------
 2025-03-30 12:00:00+02 | 2025-03-30 13:00:00+02
(1 row)

       clamped       | days_between |          age
---------------------+--------------+-----------------------
 2025-02-28 00:00:00 |           73 | 1 year 2 mons 14 days
(1 row)`,
        },
        {
          h: 'Bucketing: date_trunc, extract, date_bin, generate_series',
          p: '<ul><li><code>date_trunc(\'month\', ts)</code> — round down to the start of the unit: <code>minute, hour, day, week</code> (Monday), <code>month, quarter, year</code>… For timestamptz it truncates in the session time zone, or pass a zone as 3rd argument (PG 12+): <code>date_trunc(\'day\', ts, \'Asia/Dubai\')</code>.</li><li><code>extract(field FROM ts)</code> — pull out a part: <code>year, month, day, hour, dow</code> (0 = Sunday), <code>isodow</code> (1 = Monday), <code>doy, week</code> (ISO week), <code>epoch</code>. Returns <code>numeric</code> since PG 14.</li><li><code>date_bin(stride, ts, origin)</code> (PG 14+) — buckets of any size: 15 minutes, 6 hours, 10 days (not months/years).</li><li><code>generate_series(start, stop, step)</code> — a row per day/hour/month; LEFT JOIN your data to it to show <b>zero</b> for empty buckets.</li></ul>',
          code: `-- orders per 15-minute bucket
SELECT date_bin('15 minutes', created_at, timestamptz '2000-01-01') AS bucket,
       count(*)
FROM orders GROUP BY 1 ORDER BY 1;

-- daily signups for the last 7 days, including days with zero
SELECT d::date AS day, count(u.id) AS signups
FROM generate_series(current_date - 6, current_date, interval '1 day') AS d
LEFT JOIN users u
       ON u.created_at >= d AND u.created_at < d + interval '1 day'
GROUP BY d ORDER BY d;`,
          tip: 'For index-friendly filters, compare the raw column to a half-open range: <code>created_at &gt;= \'2025-05-01\' AND created_at &lt; \'2025-06-01\'</code>. <code>date_trunc(\'month\', created_at) = ...</code> or <code>extract(month FROM created_at) = 5</code> cannot use a plain index on <code>created_at</code>.',
        },
      ],
      gotchas: [
        '<code>timestamp \'2025-01-01 12:00+05\'</code> silently drops the <code>+05</code>. If your data has offsets, the column must be <code>timestamptz</code>.',
        '<code>BETWEEN \'2025-05-01\' AND \'2025-05-31\'</code> on a timestamp excludes everything after midnight on the 31st. Use <code>&gt;= start AND &lt; next_start</code>.',
        '<code>now()</code> does not move inside a transaction. A long transaction that stamps rows with <code>now()</code> gives them all the start time — use <code>clock_timestamp()</code> if you need real time.',
        '<code>DEFAULT \'now\'</code> (a string) is evaluated once at CREATE TABLE time, so every row gets the same timestamp. Write <code>DEFAULT now()</code>.',
        'POSIX zone strings have reversed signs: <code>AT TIME ZONE \'UTC+4\'</code> means 4 hours <i>behind</i> UTC. Use IANA names like <code>Asia/Dubai</code>.',
      ],
      tryit: [
        { task: 'Show the current time in UTC, in Asia/Dubai and in America/Los_Angeles, as wall-clock timestamps.', sol: `SELECT now() AT TIME ZONE 'UTC'                 AS utc,
       now() AT TIME ZONE 'Asia/Dubai'          AS dubai,
       now() AT TIME ZONE 'America/Los_Angeles' AS la;` },
        { task: 'Generate the first day of each month in 2025 together with the number of days in that month.', hint: 'Next month’s first day minus this one’s gives an integer.', sol: `SELECT m::date AS month_start,
       (m + interval '1 month')::date - m::date AS days
FROM generate_series(date '2025-01-01', date '2025-12-01', interval '1 month') AS m;` },
        { task: 'Given <code>orders(created_at timestamptz)</code>, count orders per ISO week for the current year, using an index-friendly filter.', sol: `SELECT date_trunc('week', created_at) AS week_start, count(*)
FROM orders
WHERE created_at >= date_trunc('year', now())
  AND created_at <  date_trunc('year', now()) + interval '1 year'
GROUP BY 1
ORDER BY 1;` },
      ],
      quiz: [
        { q: 'What does a timestamptz column actually store?', opts: ['The local time plus the zone name', 'A UTC instant; it is displayed in the session TimeZone', 'A string with an offset', 'Seconds since 1970 as an integer, plus the offset'], a: 1, why: 'Input is converted to UTC and stored as an 8-byte instant. The original zone is not kept; output is rendered in the session’s TimeZone.' },
        { q: 'Inside one transaction, you call now() twice, 5 seconds apart. What do you get?', opts: ['Two values 5 seconds apart', 'The same value both times', 'An error', 'NULL the second time'], a: 1, why: '<code>now()</code> is the transaction start time. <code>clock_timestamp()</code> gives the real current time.' },
        { q: 'What is date \'2025-01-31\' + interval \'1 month\'?', opts: ['2025-03-03', '2025-02-28 00:00:00', '2025-02-31', 'An error'], a: 1, why: 'Month arithmetic clamps to the last valid day of the target month. date + interval returns a timestamp.' },
        { q: 'Which function buckets timestamps into 15-minute intervals (PG 14+)?', opts: ['date_trunc(\'15 minutes\', ts)', 'date_bin(\'15 minutes\', ts, origin)', 'extract(minute FROM ts) / 15', 'age(ts, \'15 minutes\')'], a: 1, why: '<code>date_trunc</code> only knows fixed units (minute, hour…). <code>date_bin</code> accepts any stride shorter than a month, aligned to an origin.' },
      ],
      keywords: ['timestamptz', 'timestamp', 'interval', 'AT TIME ZONE', 'date_trunc', 'date_bin', 'extract', 'generate_series', 'now()', 'age'],
      docs: [
        ['Date/Time types', 'https://www.postgresql.org/docs/current/datatype-datetime.html'],
        ['Date/Time functions and operators', 'https://www.postgresql.org/docs/current/functions-datetime.html'],
        ['Data type formatting functions (to_char)', 'https://www.postgresql.org/docs/current/functions-formatting.html'],
      ],
      related: ['data-types', 'ranges', 'partitioning', 'schema-design'],
    },

    // ───────────────────────────── adv: strings-regex
    {
      id: 'strings-regex',
      stage: 'adv',
      level: 1,
      e: '🔤',
      title: 'Strings and regular expressions — functions, format(), regex and collations',
      one: 'Postgres ships dozens of string functions, a safe printf-style format(), full POSIX regular expressions, and collations that decide how text sorts and compares.',
      why: 'Cleaning imported data, parsing codes out of free text, building safe dynamic SQL, case-insensitive logins, sorting names correctly — all daily jobs. Knowing the built-ins saves you from pulling data into app code just to tidy it.',
      sections: [
        {
          h: 'Text types and literals',
          p: '<ul><li><code>text</code> — unlimited length. The default choice.</li><li><code>varchar(n)</code> — same storage and speed as text, plus a length check. Use it only when the limit is a real business rule (or use <code>text</code> + a CHECK).</li><li><code>char(n)</code> — pads with spaces; trailing spaces are ignored in comparisons. Avoid.</li></ul><p>Literals: <code>\'It\'\'s\'</code> (double the quote), escape strings <code>E\'line1\\nline2\'</code> (backslash escapes only work with the <code>E</code> prefix), and <b>dollar quoting</b> <code>$$It\'s easy$$</code> — handy for function bodies.</p>',
          code: `SELECT 'It''s' AS doubled,
       E'It\\'s escaped' AS escape_string,
       $$It's dollar-quoted$$ AS dollar,
       $tag$Contains $$ inside$tag$ AS tagged;`,
          out: ` doubled | escape_string |       dollar       |       tagged
---------+---------------+--------------------+--------------------
 It's    | It's escaped  | It's dollar-quoted | Contains $$ inside
(1 row)`,
        },
        {
          h: 'Everyday string functions',
          p: '<ul><li>Concatenate: <code>a || b</code> (NULL if either is NULL), <code>concat(a, b, ...)</code> (ignores NULLs), <code>concat_ws(\', \', a, b, c)</code> (with separator, skips NULLs).</li><li>Length: <code>length</code>/<code>char_length</code> (characters), <code>octet_length</code> (bytes — UTF-8 characters can be 1–4 bytes).</li><li>Case: <code>lower</code>, <code>upper</code>, <code>initcap</code>; PG 18 adds <code>casefold()</code> for proper Unicode case-insensitive matching.</li><li>Trim/pad: <code>trim</code>, <code>ltrim</code>, <code>rtrim</code>, <code>btrim(s, \'xy\')</code>, <code>lpad</code>, <code>rpad</code>.</li><li>Pieces: <code>left</code>, <code>right</code>, <code>substring(s FROM 2 FOR 3)</code>, <code>split_part(s, \',\', n)</code> (negative n counts from the end, PG 14+), <code>position(\'x\' IN s)</code>/<code>strpos</code>, <code>starts_with(s, \'pre\')</code> (or <code>s ^@ \'pre\'</code>).</li><li>Change: <code>replace</code>, <code>translate(s, \'abc\', \'xyz\')</code>, <code>repeat</code>, <code>reverse</code>, <code>overlay</code>.</li><li>Lists: <code>string_to_array(s, \',\')</code>, <code>array_to_string(arr, \',\')</code>, <code>string_agg(col, \', \' ORDER BY col)</code>, <code>string_to_table(s, \',\')</code> (PG 14+).</li><li>Hashing/encoding: <code>md5</code>, <code>sha256(bytea)</code>, <code>encode(bytes, \'base64\')</code>, <code>decode</code>.</li></ul>',
          code: `SELECT length('café')               AS chars,
       octet_length('café')         AS bytes,
       initcap('hello wORLD')       AS initcap,
       lpad('42', 5, '0')           AS padded,
       split_part('a,b,c', ',', -1) AS last_part,
       concat_ws(' ', 'Ada', NULL, 'Lovelace') AS full_name,
       'Ada' || NULL                AS null_concat;`,
          out: ` chars | bytes |   initcap   | padded | last_part |  full_name   | null_concat
-------+-------+-------------+--------+-----------+--------------+-------------
     4 |     5 | Hello World | 00042  | c         | Ada Lovelace |
(1 row)`,
        },
        {
          h: 'format(): safe, readable string building',
          p: '<p><code>format(template, args...)</code> is printf for SQL:</p><ul><li><code>%s</code> — the value as plain text (NULL becomes an empty string).</li><li><code>%I</code> — an <b>identifier</b> (table/column name), double-quoted only when needed. Safe against injection.</li><li><code>%L</code> — a <b>literal</b>, single-quoted with quotes escaped; NULL becomes the bare word <code>NULL</code>.</li><li><code>%%</code> — a literal percent sign. Positional args: <code>%1$s</code>, <code>%2$I</code>. Width: <code>%-10s</code> (left-justify in 10 chars).</li></ul><p><code>%I</code> and <code>%L</code> are the foundation of safe dynamic SQL in PL/pgSQL (see that lesson). Older helpers: <code>quote_ident</code>, <code>quote_literal</code>, <code>quote_nullable</code>.</p>',
          code: `SELECT format('Hello %s, you have %s new messages', 'Ana', 3);

SELECT format('SELECT * FROM %I WHERE name = %L AND note = %L',
              'Customer List', 'O''Brien', NULL);

SELECT format('|%-8s|%8s|', 'left', 'right');`,
          out: `              format
-----------------------------------
 Hello Ana, you have 3 new messages
(1 row)

                                format
-----------------------------------------------------------------------
 SELECT * FROM "Customer List" WHERE name = 'O''Brien' AND note = NULL
(1 row)

       format
---------------------
 |left    |   right|
(1 row)`,
        },
        {
          h: 'Pattern matching: LIKE, ILIKE and regex operators',
          p: '<ul><li><code>LIKE</code> — <code>%</code> = any run of characters, <code>_</code> = exactly one. <code>ILIKE</code> is the case-insensitive version (a Postgres extension). Escape wildcards with <code>\\</code> or <code>ESCAPE \'!\'</code>.</li><li>Regex operators (POSIX “advanced” regex): <code>~</code> matches, <code>~*</code> matches case-insensitively, <code>!~</code> and <code>!~*</code> negate.</li><li><code>SIMILAR TO</code> is an odd SQL-standard hybrid of LIKE and regex. Skip it.</li></ul><p>Regex classes you will use most: <code>\\d</code> digit, <code>\\s</code> whitespace, <code>\\w</code> word char, <code>^</code>/<code>$</code> anchors, <code>[A-Z]</code>, <code>{2,4}</code> repetition, <code>(...)</code> capture, <code>(?:...)</code> non-capturing, <code>\\m</code>/<code>\\M</code> start/end of word.</p>',
          code: `SELECT email FROM users WHERE email ILIKE '%@example.com';
SELECT sku   FROM products WHERE sku ~ '^[A-Z]{3}-\\d{4}$';      -- e.g. ABC-1234
SELECT name  FROM products WHERE name ~* '\\mcoffee\\M';          -- whole word, any case
SELECT note  FROM tickets  WHERE note LIKE '%100\\%%';           -- literally "100%"`,
          tip: 'Performance: <code>LIKE \'abc%\'</code> (prefix) can use a B-tree index only with the <code>C</code> collation or an index built with <code>text_pattern_ops</code>. <code>LIKE \'%abc%\'</code>, <code>ILIKE</code> and regex need a <b>pg_trgm</b> GIN index (<code>CREATE INDEX ... USING gin (name gin_trgm_ops)</code>).',
        },
        {
          h: 'Regex functions: replace, extract, split, count',
          p: '<ul><li><code>regexp_replace(s, pattern, replacement [, flags])</code> — <code>\\1</code>…<code>\\9</code> refer to capture groups; flag <code>g</code> replaces all matches, <code>i</code> ignores case.</li><li><code>regexp_match(s, pattern)</code> — first match as a <code>text[]</code> of capture groups, or NULL. Use <code>(regexp_match(...))[1]</code> to grab a group.</li><li><code>regexp_matches(s, pattern, \'g\')</code> — a <b>set</b> of text[] rows, one per match.</li><li><code>regexp_split_to_table</code> / <code>regexp_split_to_array</code> — split on a pattern.</li><li>PG 15+: <code>regexp_count</code>, <code>regexp_instr</code>, <code>regexp_like</code>, <code>regexp_substr</code> (Oracle-compatible helpers).</li></ul>',
          code: `SELECT regexp_replace('2025-05-17', '(\\d+)-(\\d+)-(\\d+)', '\\3/\\2/\\1') AS dmy,
       regexp_replace('too    many   spaces', '\\s+', ' ', 'g')      AS squeezed,
       (regexp_match('Order #4521 shipped', '#(\\d+)'))[1]           AS order_no,
       regexp_count('banana', 'a')                                  AS a_count;

SELECT regexp_split_to_table('red, green;blue', '[,;]\\s*') AS colour;`,
          out: `    dmy     |      squeezed      | order_no | a_count
------------+--------------------+----------+---------
 17/05/2025 | too many spaces    | 4521     |       3
(1 row)

 colour
--------
 red
 green
 blue
(3 rows)`,
        },
        {
          h: 'Collations: how text sorts and compares',
          p: '<p>A <b>collation</b> defines sort order and equality for text. It comes from the database’s locale (set at <code>initdb</code>/<code>CREATE DATABASE</code>) and can be overridden per column or per expression with <code>COLLATE</code>.</p><ul><li><code>"C"</code> — plain byte order. Fast, stable, but <code>\'B\' &lt; \'a\'</code> and accents sort oddly.</li><li>Language collations (<code>en-US-x-icu</code>, <code>de_DE.utf8</code>) — human-friendly ordering.</li><li>Providers: <code>libc</code> (OS), <code>icu</code> (ICU library), and <code>builtin</code> (PG 17+, e.g. <code>C.UTF-8</code>, plus <code>PG_UNICODE_FAST</code> in PG 18) which never changes with OS upgrades.</li><li>Case-insensitive options: an expression index on <code>lower(email)</code>, the <code>citext</code> extension, or a <b>nondeterministic</b> ICU collation.</li></ul>',
          code: `SELECT 'a' < 'B' COLLATE "C"     AS c_order,     -- false: 'B' (66) < 'a' (97)
       'a' < 'B' COLLATE "en-US-x-icu" AS icu_order; -- true

CREATE COLLATION case_insensitive (provider = icu, locale = 'und-u-ks-level2', deterministic = false);
CREATE TABLE accounts (email text COLLATE case_insensitive UNIQUE);
INSERT INTO accounts VALUES ('Ana@Example.com');
SELECT * FROM accounts WHERE email = 'ana@example.com';   -- found`,
          tip: 'libc and ICU collation rules can change when the OS or ICU library is upgraded, which can silently corrupt indexes on text. Postgres warns about a “collation version mismatch”; the fix is to <code>REINDEX</code> affected indexes and then <code>ALTER DATABASE ... REFRESH COLLATION VERSION</code>.',
        },
      ],
      gotchas: [
        '<code>\'Hello \' || NULL</code> is NULL. Use <code>concat()</code>/<code>concat_ws()</code> or <code>coalesce()</code> when parts can be NULL.',
        '<code>regexp_matches()</code> is set-returning: in a SELECT list, rows with <b>no match disappear</b> from the result. Use <code>regexp_match()</code> (singular), which returns NULL instead.',
        '<code>length()</code> counts characters, <code>octet_length()</code> counts bytes. A <code>varchar(10)</code> limit is in characters.',
        '<code>WHERE lower(email) = ...</code> cannot use a plain index on <code>email</code>. Create <code>CREATE INDEX ON users (lower(email))</code> or use citext / a nondeterministic collation.',
        'Sort order depends on collation: the same <code>ORDER BY name</code> can differ between your laptop (C/ICU) and production (glibc).',
      ],
      tryit: [
        { task: 'Turn <code>\'  ada LOVELACE  \'</code> into <code>\'Ada Lovelace\'</code>.', sol: `SELECT initcap(trim('  ada LOVELACE  '));` },
        { task: 'Extract the domain from emails in a <code>users</code> table and count users per domain.', hint: 'split_part or a regex capture.', sol: `SELECT lower(split_part(email, '@', 2)) AS domain, count(*)
FROM users
GROUP BY 1
ORDER BY 2 DESC;` },
        { task: 'Normalise phone numbers by removing every non-digit character from <code>\'+971 (50) 123-4567\'</code>.', sol: `SELECT regexp_replace('+971 (50) 123-4567', '\\D', '', 'g');   -- 971501234567` },
        { task: 'Use format() to build a statement that counts rows in a table whose name is held in a variable, quoting it safely.', sol: `SELECT format('SELECT count(*) FROM %I.%I', 'public', 'Order Items');
-- SELECT count(*) FROM public."Order Items"` },
      ],
      quiz: [
        { q: 'What does SELECT concat(\'a\', NULL, \'b\') return?', opts: ['NULL', 'ab', 'aNULLb', 'An error'], a: 1, why: '<code>concat</code> treats NULL as an empty string. The <code>||</code> operator would return NULL.' },
        { q: 'In format(), which placeholder safely quotes a table name?', opts: ['%s', '%L', '%I', '%T'], a: 2, why: '<code>%I</code> quotes identifiers (only when needed). <code>%L</code> is for literal values; <code>%s</code> inserts text unquoted and is unsafe for user input.' },
        { q: 'Which query can use a pg_trgm GIN index but not a plain B-tree?', opts: ['WHERE name = \'mug\'', 'WHERE name LIKE \'%mug%\'', 'WHERE id = 5', 'ORDER BY name'], a: 1, why: 'A leading wildcard defeats B-tree. Trigram indexes support LIKE/ILIKE with arbitrary wildcards and regex.' },
        { q: 'regexp_match(\'abc\', \'x(\\d)\') returns…', opts: ['An empty array', 'NULL', 'Zero rows', 'An error'], a: 1, why: '<code>regexp_match</code> returns NULL when there is no match. <code>regexp_matches</code> would return zero rows.' },
      ],
      keywords: ['text', 'concat', 'format', '%I %L', 'regexp_replace', 'regexp_match', 'ILIKE', 'collation', 'ICU', 'pg_trgm'],
      docs: [
        ['String functions and operators', 'https://www.postgresql.org/docs/current/functions-string.html'],
        ['Pattern matching (LIKE, regex)', 'https://www.postgresql.org/docs/current/functions-matching.html'],
        ['Collation support', 'https://www.postgresql.org/docs/current/collation.html'],
      ],
      related: ['data-types', 'full-text-search', 'plpgsql', 'popular-extensions'],
    },

    // ───────────────────────────── adv: arrays
    {
      id: 'arrays',
      stage: 'adv',
      level: 2,
      e: '🧺',
      title: 'Arrays — lists inside a column, and when not to use them',
      one: 'Any Postgres type can be stored as an array (text[], int[], uuid[] …), with operators for membership, containment and overlap, and functions to build and unpack them.',
      why: 'Tags, small ordered lists, “pass me a list of ids” query parameters, and turning rows into lists (and back) are everyday tasks. Arrays handle them neatly — but used for the wrong job they turn into a schema you cannot constrain or index well.',
      analogy: { e: '🎒', t: 'An array is a small backpack attached to a row: great for carrying a few items that belong together. If you keep stuffing it, or other people need to find things inside it, you really wanted a shelf (a separate table).' },
      sections: [
        {
          h: 'Declaring, writing and reading arrays',
          p: '<ul><li>Declare with <code>[]</code>: <code>tags text[]</code>, <code>scores int[]</code>. A size like <code>int[3]</code> is accepted but <b>not enforced</b>.</li><li>Write with the constructor <code>ARRAY[\'a\', \'b\']</code> or the literal <code>\'{a,b}\'</code> (quote elements with spaces or commas: <code>\'{"New York",Paris}\'</code>).</li><li>Index from <b>1</b>: <code>tags[1]</code>. Slices: <code>tags[2:3]</code>. Out-of-range subscripts return NULL, not an error.</li><li>Size: <code>cardinality(arr)</code> (total elements, 0 for empty) or <code>array_length(arr, 1)</code> (length of dimension 1 — NULL for an empty array!).</li></ul>',
          code: `CREATE TABLE articles (
  id     int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title  text   NOT NULL,
  tags   text[] NOT NULL DEFAULT '{}',
  scores int[]
);
INSERT INTO articles (title, tags, scores) VALUES
  ('MVCC explained',    ARRAY['postgres','internals'],  '{5,4,5}'),
  ('Index basics',      '{postgres,performance}',       '{3,4}'),
  ('Redis vs Postgres', '{redis,postgres,caching}',     NULL);

SELECT title, tags[1] AS first_tag, cardinality(tags) AS n_tags, tags[2:3] AS rest
FROM articles;`,
          out: `       title       | first_tag | n_tags |        rest
-------------------+-----------+--------+--------------------
 MVCC explained    | postgres  |      2 | {internals}
 Index basics      | postgres  |      2 | {performance}
 Redis vs Postgres | redis     |      3 | {postgres,caching}
(3 rows)`,
        },
        {
          h: 'Searching: ANY, @>, <@, &&',
          p: '<ul><li><code>value = ANY(arr)</code> — is the value in the array? (<code>value &lt;&gt; ALL(arr)</code> = not in it.)</li><li><code>arr @&gt; ARRAY[...]</code> — contains <b>all</b> of these.</li><li><code>arr &lt;@ ARRAY[...]</code> — is contained by (every element is in the list).</li><li><code>arr &amp;&amp; ARRAY[...]</code> — overlaps: shares <b>at least one</b> element.</li><li><code>array_position(arr, v)</code> / <code>array_positions</code> — where is it?</li></ul><p><code>= ANY($1)</code> is also the best way to pass a variable-length list from an app: <code>WHERE id = ANY($1::bigint[])</code> is one prepared statement for any number of ids, and it uses the normal B-tree index on <code>id</code>.</p>',
          code: `SELECT title FROM articles WHERE 'internals' = ANY (tags);
SELECT title FROM articles WHERE tags @> ARRAY['postgres', 'performance'];
SELECT title FROM articles WHERE tags && ARRAY['redis', 'caching'];

-- from an app: one statement, any number of ids
SELECT * FROM articles WHERE id = ANY ('{1,3}'::int[]);`,
        },
        {
          h: 'Changing arrays and converting rows ↔ arrays',
          p: '<ul><li>Add: <code>array_append(arr, v)</code>, <code>array_prepend(v, arr)</code>, <code>arr || v</code>, <code>array_cat(a, b)</code> / <code>a || b</code>.</li><li>Remove/replace: <code>array_remove(arr, v)</code> (all occurrences), <code>array_replace(arr, old, new)</code>.</li><li>Rows → array: <code>array_agg(x ORDER BY y)</code>, or <code>ARRAY(SELECT ...)</code>.</li><li>Array → rows: <code>unnest(arr)</code> (with <code>WITH ORDINALITY</code> for positions).</li><li>Text ↔ array: <code>string_to_array(\'a,b\', \',\')</code>, <code>array_to_string(arr, \', \')</code>.</li><li>Newer helpers: <code>array_sample</code>, <code>array_shuffle</code> (PG 16); <code>array_sort</code>, <code>array_reverse</code> (PG 18).</li></ul>',
          code: `UPDATE articles SET tags = array_append(tags, 'beginner') WHERE id = 2;
UPDATE articles SET tags = array_remove(tags, 'redis')    WHERE id = 3;

-- de-duplicate and sort an array
SELECT ARRAY(SELECT DISTINCT t FROM unnest(tags) AS t ORDER BY t) FROM articles;

-- rows to arrays and back
SELECT a.id, array_agg(c.body ORDER BY c.created_at) AS comments
FROM articles a JOIN comments c ON c.article_id = a.id
GROUP BY a.id;

SELECT title, avg(s) AS avg_score
FROM articles, unnest(scores) AS s
GROUP BY title;`,
        },
        {
          h: 'Indexing arrays with GIN',
          p: '<p>A <b>GIN</b> (Generalized Inverted Index) index stores, for each element, the list of rows containing it — exactly what tag searches need. The default operator class supports <code>@&gt;</code>, <code>&lt;@</code>, <code>&amp;&amp;</code> and <code>=</code>.</p><p>Important: <code>\'x\' = ANY(tags)</code> <b>cannot</b> use a GIN index. Rewrite it as <code>tags @&gt; ARRAY[\'x\']</code>.</p>',
          code: `CREATE INDEX articles_tags_gin ON articles USING gin (tags);

EXPLAIN (COSTS OFF)
SELECT title FROM articles WHERE tags @> ARRAY['postgres'];`,
          out: `                     QUERY PLAN
-----------------------------------------------------
 Bitmap Heap Scan on articles
   Recheck Cond: (tags @> '{postgres}'::text[])
   ->  Bitmap Index Scan on articles_tags_gin
         Index Cond: (tags @> '{postgres}'::text[])
(4 rows)`,
          tip: 'On a tiny table the planner will prefer a Seq Scan anyway. Add a few thousand rows, or <code>SET enable_seqscan = off</code> in your session just to see the index plan.',
        },
        {
          h: 'When to use arrays — and when not to',
          p: '<p><b>Good fits:</b> tags/labels, small ordered lists that are always read together (e.g. a shipment’s tracking codes), denormalised read models, list parameters from apps, and intermediate results in queries.</p><p><b>Use a separate table instead when:</b></p><ul><li>elements must reference another table — there are <b>no foreign keys on array elements</b>;</li><li>each element has its own attributes (quantity, date, who added it);</li><li>the list grows without limit or is updated one element at a time — every update rewrites the whole array (and the whole row);</li><li>you need per-element uniqueness, counts and joins all the time.</li></ul><p>Multi-dimensional arrays exist (<code>\'{{1,2},{3,4}}\'</code>) but must be rectangular; they are rarely the right model in a database.</p>',
        },
      ],
      gotchas: [
        'Arrays are 1-based. <code>tags[0]</code> is just NULL, silently.',
        '<code>array_length(\'{}\'::int[], 1)</code> is NULL, not 0. Use <code>cardinality()</code> for “how many elements”.',
        '<code>x = ANY(col)</code> does not use a GIN index on <code>col</code>; <code>col @&gt; ARRAY[x]</code> does.',
        'Type mismatches: <code>varchar[] @&gt; ARRAY[\'a\']</code> can fail with “operator does not exist: character varying[] @&gt; text[]”. Cast one side, or use <code>text[]</code> columns.',
        'No referential integrity: an array of user ids will happily keep ids of deleted users.',
      ],
      tryit: [
        { task: 'Find all articles tagged with <b>both</b> postgres and internals, then those with <b>either</b> redis or performance.', sol: `SELECT title FROM articles WHERE tags @> ARRAY['postgres','internals'];
SELECT title FROM articles WHERE tags && ARRAY['redis','performance'];` },
        { task: 'Produce a list of every distinct tag with the number of articles using it.', sol: `SELECT tag, count(*) FROM articles, unnest(tags) AS tag
GROUP BY tag ORDER BY count(*) DESC, tag;` },
        { task: 'For each article, show its tags as one comma-separated string sorted alphabetically.', sol: `SELECT title,
       (SELECT string_agg(t, ', ' ORDER BY t) FROM unnest(tags) AS t) AS tag_list
FROM articles;` },
      ],
      quiz: [
        { q: 'What does tags && ARRAY[\'a\',\'b\'] test?', opts: ['tags contains both a and b', 'tags shares at least one element with {a,b}', 'tags equals {a,b}', 'tags is contained by {a,b}'], a: 1, why: '<code>&amp;&amp;</code> is overlap. <code>@&gt;</code> is “contains all”, <code>&lt;@</code> is “contained by”.' },
        { q: 'Which query can use a GIN index on tags?', opts: ['WHERE \'x\' = ANY(tags)', 'WHERE tags[1] = \'x\'', 'WHERE tags @> ARRAY[\'x\']', 'WHERE array_length(tags,1) > 2'], a: 2, why: 'GIN array_ops supports @&gt;, &lt;@, &amp;&amp; and =. <code>= ANY</code> is not an indexable operator for GIN.' },
        { q: 'Why is “WHERE id = ANY($1::bigint[])” popular in application code?', opts: ['It is the only way to query by id', 'It lets one prepared statement handle any number of ids and still uses the id index', 'It avoids the planner', 'It is faster than equality for one id'], a: 1, why: 'A long <code>IN (...)</code> list changes the SQL text for each length. A single array parameter keeps one statement and plan shape.' },
        { q: 'Which is a strong reason NOT to store order line items as an array?', opts: ['Arrays cannot hold numbers', 'Line items have their own attributes and need foreign keys to products', 'Arrays are slower to read', 'Arrays cannot be returned to apps'], a: 1, why: 'Elements with their own attributes and references belong in a child table with foreign keys.' },
      ],
      keywords: ['text[]', 'ARRAY[]', 'ANY', '@>', '&&', 'unnest', 'array_agg', 'cardinality', 'GIN'],
      docs: [
        ['Arrays', 'https://www.postgresql.org/docs/current/arrays.html'],
        ['Array functions and operators', 'https://www.postgresql.org/docs/current/functions-array.html'],
      ],
      related: ['lateral', 'jsonb', 'index-types', 'schema-design'],
    },

    // ───────────────────────────── adv: jsonb
    {
      id: 'jsonb',
      stage: 'adv',
      level: 2,
      e: '🧩',
      title: 'JSONB — documents inside a relational database',
      one: 'jsonb stores JSON in a parsed binary form you can query with operators, SQL/JSON path expressions and JSON_TABLE, and index with GIN.',
      why: 'Webhook payloads, product attributes that differ per category, user settings, event data — semi-structured data is everywhere. JSONB lets you keep it next to your relational data, query it with SQL and index it, which is why many teams never need a separate document database.',
      analogy: { e: '🗂️', t: 'Regular columns are a form with fixed boxes. A jsonb column is an envelope stapled to the form: you can put any shaped paper inside, and Postgres can still open it, read it and index what is inside.' },
      sections: [
        {
          h: 'json vs jsonb',
          p: '<ul><li><code>json</code> stores the <b>exact text</b>: whitespace, key order and duplicate keys are kept. Every query re-parses it.</li><li><code>jsonb</code> stores a <b>decomposed binary</b> format: slightly slower to write, much faster to query, supports containment operators and GIN indexes. Duplicate keys are dropped (last one wins) and key order is not preserved.</li></ul><p>Use <code>jsonb</code> unless you must preserve the exact original text (then store it as <code>json</code> or <code>text</code>, perhaps alongside a jsonb copy).</p>',
          code: `SELECT '{"b": 1, "a": 2, "a": 3}'::json  AS as_json,
       '{"b": 1, "a": 2, "a": 3}'::jsonb AS as_jsonb;`,
          out: `         as_json          |     as_jsonb
--------------------------+------------------
 {"b": 1, "a": 2, "a": 3} | {"a": 3, "b": 1}
(1 row)`,
        },
        {
          h: 'Reading: -> ->> #> #>> and subscripts',
          p: '<ul><li><code>doc -&gt; \'key\'</code> / <code>doc -&gt; 0</code> — get a field / array element as <b>jsonb</b>.</li><li><code>doc -&gt;&gt; \'key\'</code> — get it as <b>text</b>. Cast for numbers: <code>(doc-&gt;&gt;\'amount\')::numeric</code>.</li><li><code>doc #&gt; \'{user,id}\'</code> / <code>#&gt;&gt;</code> — follow a path (jsonb / text).</li><li>Subscripts (PG 14+): <code>doc[\'user\'][\'id\']</code> returns jsonb and also works on the left side of UPDATE.</li><li><code>jsonb_typeof</code>, <code>jsonb_array_length</code>, <code>jsonb_object_keys</code>, <code>jsonb_pretty</code> for inspection.</li></ul>',
          code: `CREATE TABLE events (
  id      bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  payload jsonb NOT NULL
);
INSERT INTO events (payload) VALUES
 ('{"type":"signup","user":{"id":7,"email":"ana@example.com"},"tags":["web","promo"]}'),
 ('{"type":"purchase","user":{"id":7},"amount":49.90,
    "items":[{"sku":"mug","qty":2},{"sku":"cap","qty":1}]}'),
 ('{"type":"purchase","user":{"id":9},"amount":15,"items":[{"sku":"pen","qty":5}]}');

SELECT id,
       payload->>'type'            AS type,
       payload->'user'->>'email'   AS email,
       payload#>>'{user,id}'       AS user_id,
       payload['items'][0]['sku']  AS first_sku
FROM events;`,
          out: ` id |   type   |      email      | user_id | first_sku
----+----------+-----------------+---------+-----------
  1 | signup   | ana@example.com | 7       |
  2 | purchase |                 | 7       | "mug"
  3 | purchase |                 | 9       | "pen"
(3 rows)`,
          tip: 'Notice <code>"mug"</code> keeps its quotes: subscripts and <code>-&gt;</code> return jsonb. Use <code>-&gt;&gt;</code> (or <code>#&gt;&gt;</code>) when you want plain text.',
        },
        {
          h: 'Filtering: containment and existence',
          p: '<ul><li><code>doc @&gt; \'{"type":"purchase"}\'</code> — does the document <b>contain</b> this structure? Works at any depth, and for arrays: <code>\'{"items":[{"sku":"mug"}]}\'</code> matches if any item has sku mug.</li><li><code>doc ? \'amount\'</code> — does this top-level key (or array string element) exist? <code>?|</code> = any of, <code>?&amp;</code> = all of.</li><li><code>doc @? \'jsonpath\'</code> — does the path return anything? <code>doc @@ \'jsonpath predicate\'</code> — is the predicate true?</li></ul><p>These are the operators GIN indexes accelerate — prefer them over <code>-&gt;&gt; =</code> when you have a GIN index.</p>',
          code: `SELECT id FROM events WHERE payload @> '{"type": "purchase"}';
SELECT id FROM events WHERE payload @> '{"items": [{"sku": "mug"}]}';
SELECT id FROM events WHERE payload ? 'tags';
SELECT id FROM events WHERE payload @? '$.items[*] ? (@.qty >= 5)';
SELECT id FROM events WHERE payload @@ '$.amount > 20';`,
        },
        {
          h: 'Modifying and building JSON',
          p: '<ul><li><code>a || b</code> — merge objects (top level only; right side wins) or concatenate arrays.</li><li><code>doc - \'key\'</code>, <code>doc - 2</code> (array index), <code>doc #- \'{user,email}\'</code> (path) — remove.</li><li><code>jsonb_set(doc, \'{path}\', new_jsonb [, create_missing])</code> — replace a nested value. The new value must be jsonb: strings need inner quotes (<code>\'"x"\'</code>) or <code>to_jsonb(text_value)</code>.</li><li><code>jsonb_insert</code> — insert into arrays; <code>jsonb_strip_nulls</code> — drop null fields.</li><li>Subscript assignment (PG 14+): <code>UPDATE t SET doc[\'status\'] = \'"done"\'</code>.</li><li>Build: <code>jsonb_build_object</code>, <code>jsonb_build_array</code>, <code>to_jsonb(row)</code>, <code>jsonb_agg</code>, <code>jsonb_object_agg</code> — great for returning API-shaped responses straight from SQL.</li><li>Unpack: <code>jsonb_each</code>, <code>jsonb_array_elements</code>, <code>jsonb_to_recordset(doc-&gt;\'items\') AS x(sku text, qty int)</code>.</li></ul>',
          code: `UPDATE events SET payload = payload || '{"processed": true}' WHERE id = 2;
UPDATE events SET payload = jsonb_set(payload, '{user,email}', to_jsonb('new@example.com'::text))
WHERE id = 1;
UPDATE events SET payload['user']['plan'] = '"pro"' WHERE id = 1;   -- PG 14+
UPDATE events SET payload = payload - 'tags' WHERE id = 1;

-- shape an API response in SQL
SELECT jsonb_build_object(
         'user_id', (payload#>>'{user,id}')::int,
         'orders',  jsonb_agg(payload->'items')
       ) AS api_json
FROM events
WHERE payload @> '{"type":"purchase"}'
GROUP BY payload#>>'{user,id}';`,
        },
        {
          h: 'SQL/JSON path and JSON_TABLE (PG 17)',
          p: '<p><b>jsonpath</b> is a small query language for JSON: <code>$</code> is the document, <code>.key</code> and <code>[*]</code> navigate, <code>? (@.qty &gt; 1)</code> filters, and methods like <code>.size()</code>, <code>.double()</code>, <code>.datetime()</code> convert. Default mode is <code>lax</code> (missing keys are ignored); prefix <code>strict</code> to raise errors instead.</p><ul><li><code>jsonb_path_query(doc, path [, vars])</code> — a row per match; <code>jsonb_path_query_array</code>, <code>jsonb_path_query_first</code>, <code>jsonb_path_exists</code>.</li><li>SQL-standard functions: <code>JSON_EXISTS</code>, <code>JSON_VALUE</code> (a scalar, with <code>RETURNING type</code>), <code>JSON_QUERY</code> (a fragment) — PG 17. (PG 16 added <code>IS JSON</code>, <code>JSON_OBJECT</code>, <code>JSON_ARRAY</code>, <code>JSON_ARRAYAGG</code>, <code>JSON_OBJECTAGG</code>.)</li><li><b><code>JSON_TABLE</code></b> (PG 17) — turns JSON into a relational table inside <code>FROM</code>: define columns with <code>PATH</code>, <code>FOR ORDINALITY</code>, defaults <code>ON EMPTY</code> / <code>ON ERROR</code>, and <code>NESTED PATH</code> for arrays inside arrays.</li></ul>',
          code: `SELECT jsonb_path_query(payload, '$.items[*] ? (@.qty > $min).sku', '{"min": 1}') AS sku
FROM events;

SELECT JSON_VALUE(payload, '$.amount' RETURNING numeric DEFAULT 0 ON EMPTY) AS amount
FROM events;

-- PG 17: JSON → rows and typed columns
SELECT e.id, jt.*
FROM events e,
     JSON_TABLE(e.payload, '$.items[*]'
       COLUMNS (
         line FOR ORDINALITY,
         sku  text PATH '$.sku',
         qty  int  PATH '$.qty' DEFAULT 1 ON EMPTY
       )) AS jt
ORDER BY e.id, jt.line;`,
          out: ` id | line | sku | qty
----+------+-----+-----
  2 |    1 | mug |   2
  2 |    2 | cap |   1
  3 |    1 | pen |   5
(3 rows)`,
        },
        {
          h: 'Indexing JSONB',
          p: '<ul><li><code>USING gin (payload)</code> — default <code>jsonb_ops</code>: supports <code>@&gt;</code>, <code>?</code>, <code>?|</code>, <code>?&amp;</code>, <code>@?</code>, <code>@@</code>. Indexes every key and value.</li><li><code>USING gin (payload jsonb_path_ops)</code> — supports only <code>@&gt;</code>, <code>@?</code>, <code>@@</code>, but is usually much smaller and faster. Best default if you query with containment.</li><li>B-tree <b>expression index</b> on one key: <code>CREATE INDEX ON events ((payload-&gt;&gt;\'type\'))</code> — for <code>=</code>, ranges and ORDER BY on that key.</li><li>Index a sub-document only: <code>USING gin ((payload-&gt;\'items\') jsonb_path_ops)</code>.</li></ul><p>The query must use the indexed form: a GIN index on <code>payload</code> helps <code>payload @&gt; \'{"type":"x"}\'</code> but <b>not</b> <code>payload-&gt;&gt;\'type\' = \'x\'</code>.</p>',
          code: `CREATE INDEX events_payload_gin ON events USING gin (payload jsonb_path_ops);
CREATE INDEX events_type_idx    ON events ((payload->>'type'));

-- uses events_payload_gin
SELECT count(*) FROM events WHERE payload @> '{"type": "purchase"}';
-- uses events_type_idx
SELECT count(*) FROM events WHERE payload->>'type' = 'purchase';`,
        },
        {
          h: 'JSONB or real columns?',
          p: '<p><b>Use real columns</b> for anything you filter, join, sort or aggregate on regularly, anything that needs a type, NOT NULL, CHECK or FOREIGN KEY, and anything with a stable shape. The planner keeps statistics per column; for keys inside jsonb it mostly guesses, which leads to bad plans.</p><p><b>Use jsonb</b> for truly variable attributes (product specs per category), raw external payloads (webhooks, API responses), sparse optional settings, and data you mostly read back whole.</p><p><b>Hybrid</b> is common: core fields as columns + an <code>attributes jsonb</code> column. When a key becomes “hot”, promote it to a generated column and index it.</p><p>Costs to know: any update rewrites the <b>whole</b> document (and big documents are TOASTed — stored compressed out of line — so every update rewrites that too); key names are stored in every row.</p>',
          code: `-- promote a hot key to a typed, indexable column
ALTER TABLE events
  ADD COLUMN user_id int GENERATED ALWAYS AS ((payload#>>'{user,id}')::int) STORED;
CREATE INDEX ON events (user_id);

-- light validation with CHECK
ALTER TABLE events ADD CONSTRAINT payload_is_object
  CHECK (jsonb_typeof(payload) = 'object' AND payload ? 'type');`,
        },
      ],
      gotchas: [
        '<code>-&gt;&gt;</code> returns text, so <code>payload-&gt;&gt;\'amount\' &gt; \'100\'</code> compares strings (<code>\'9\' &gt; \'100\'</code>). Cast: <code>(payload-&gt;&gt;\'amount\')::numeric &gt; 100</code>.',
        'JSON <code>null</code> is not SQL NULL: <code>\'{"a":null}\'::jsonb -&gt; \'a\'</code> is the jsonb value <code>null</code>; <code>-&gt;&gt; \'a\'</code> gives SQL NULL. A missing key also gives SQL NULL.',
        '<code>jsonb_set(doc, path, NULL)</code> returns NULL (the function is strict), so an UPDATE can wipe the whole column. Use <code>jsonb_set_lax</code>, <code>coalesce(..., \'null\'::jsonb)</code> or <code>to_jsonb()</code>.',
        '<code>||</code> merges only the top level: nested objects on the right replace (not merge with) those on the left.',
        'The <code>?</code> operators clash with <code>?</code> placeholders in JDBC/PDO. Use <code>??</code> (JDBC escape), <code>jsonb_exists(doc, key)</code>, or <code>@&gt;</code> instead.',
      ],
      tryit: [
        { task: 'Return each purchase’s id and total quantity of items, using <code>jsonb_array_elements</code>.', sol: `SELECT e.id, sum((item->>'qty')::int) AS total_qty
FROM events e, jsonb_array_elements(e.payload->'items') AS item
WHERE e.payload @> '{"type":"purchase"}'
GROUP BY e.id;` },
        { task: 'Find all events containing an item with sku <code>mug</code>, first with <code>@&gt;</code>, then with a jsonpath and <code>@?</code>.', sol: `SELECT id FROM events WHERE payload @> '{"items":[{"sku":"mug"}]}';
SELECT id FROM events WHERE payload @? '$.items[*] ? (@.sku == "mug")';` },
        { task: '(PG 17) Use JSON_TABLE to list sku and qty for every purchase event, defaulting qty to 1 when missing.', sol: `SELECT e.id, jt.sku, jt.qty
FROM events e,
     JSON_TABLE(e.payload, '$.items[*]'
       COLUMNS (sku text PATH '$.sku',
                qty int  PATH '$.qty' DEFAULT 1 ON EMPTY)) AS jt;` },
        { task: 'Add a GIN index suited to containment queries and confirm with EXPLAIN that it is used (turn off seq scans for the test).', sol: `CREATE INDEX ON events USING gin (payload jsonb_path_ops);
SET enable_seqscan = off;
EXPLAIN SELECT * FROM events WHERE payload @> '{"type":"signup"}';
RESET enable_seqscan;` },
      ],
      quiz: [
        { q: 'What is the difference between -> and ->>?', opts: ['-> is faster', '-> returns jsonb, ->> returns text', '->> follows paths, -> does not', 'There is no difference'], a: 1, why: '<code>-&gt;</code> keeps the value as jsonb (so you can keep navigating). <code>-&gt;&gt;</code> extracts it as text.' },
        { q: 'Which operators does a GIN index with jsonb_path_ops support?', opts: ['?, ?|, ?&', '@>, @?, @@', '->> =', 'All jsonb operators'], a: 1, why: '<code>jsonb_path_ops</code> is smaller and faster but supports only containment and jsonpath operators. The default <code>jsonb_ops</code> also supports the key-existence operators.' },
        { q: 'Which PostgreSQL version added JSON_TABLE?', opts: ['PG 12', 'PG 14', 'PG 16', 'PG 17'], a: 3, why: 'PG 16 added the SQL/JSON constructors and IS JSON; PG 17 added JSON_TABLE, JSON_EXISTS, JSON_QUERY and JSON_VALUE.' },
        { q: 'UPDATE t SET doc = jsonb_set(doc, \'{name}\', NULL) — what happens?', opts: ['name becomes JSON null', 'name is removed', 'doc becomes SQL NULL for every updated row', 'An error is raised'], a: 2, why: 'jsonb_set is strict: any NULL argument makes the result NULL. Use <code>\'null\'::jsonb</code> or <code>jsonb_set_lax</code>.' },
        { q: 'You filter on payload->>\'customer_id\' in almost every query and join on it. Best design?', opts: ['Keep it in jsonb with a default GIN index', 'Make it a real (or generated) column with a B-tree index', 'Store it in json instead', 'Use the ? operator'], a: 1, why: 'Frequently filtered/joined keys deserve a typed column: proper statistics, constraints and a small B-tree index.' },
      ],
      keywords: ['jsonb', '->', '->>', '@>', 'jsonb_set', 'jsonpath', 'JSON_TABLE', 'GIN', 'jsonb_path_ops'],
      docs: [
        ['JSON types', 'https://www.postgresql.org/docs/current/datatype-json.html'],
        ['JSON functions and operators', 'https://www.postgresql.org/docs/current/functions-json.html'],
      ],
      related: ['arrays', 'generated-columns', 'index-types', 'schema-design'],
    },

    // ───────────────────────────── adv: custom-types
    {
      id: 'custom-types',
      stage: 'adv',
      level: 2,
      e: '🧬',
      title: 'Custom types — ENUM, DOMAIN, composite types and CREATE TYPE',
      one: 'Postgres lets you define your own types: enums for fixed value lists, domains for “a base type plus rules”, and composite types for structured values.',
      why: 'A <code>DOMAIN email</code> or <code>positive_amount</code> writes a validation rule once and reuses it in every table. Enums make status columns compact and self-documenting. Knowing their trade-offs saves you from painful migrations later.',
      analogy: { e: '🏷️', t: 'A domain is a labelled container: “this jar holds only sugar”. The jar is still glass (the base type), but the label enforces what may go in, everywhere the jar is used.' },
      sections: [
        {
          h: 'ENUM: a fixed, ordered list of labels',
          p: '<p><code>CREATE TYPE ... AS ENUM</code> defines a type whose values are a fixed set of labels. Each value takes 4 bytes on disk, labels are case-sensitive, and values sort in <b>declaration order</b> (not alphabetically) — so <code>status &gt; \'paid\'</code> means “later in the workflow”.</p><ul><li>Add values: <code>ALTER TYPE t ADD VALUE [IF NOT EXISTS] \'x\' [BEFORE | AFTER \'y\']</code>. Allowed inside a transaction since PG 12, but the new value cannot be <i>used</i> until that transaction commits.</li><li>Rename: <code>ALTER TYPE t RENAME VALUE \'a\' TO \'b\'</code>.</li><li><b>Removing or reordering values is not supported.</b> You must create a new type and migrate the column.</li><li>Inspect: <code>enum_range(NULL::t)</code>, <code>\\dT+ t</code>.</li></ul>',
          code: `CREATE TYPE order_status AS ENUM ('pending', 'paid', 'shipped', 'delivered');

CREATE TABLE purchases (
  id     bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  status order_status NOT NULL DEFAULT 'pending'
);
INSERT INTO purchases (status) VALUES ('shipped'), ('pending'), ('paid');

ALTER TYPE order_status ADD VALUE 'cancelled';
ALTER TYPE order_status ADD VALUE IF NOT EXISTS 'on_hold' BEFORE 'paid';

SELECT status FROM purchases ORDER BY status;   -- workflow order
SELECT enum_range(NULL::order_status);
INSERT INTO purchases (status) VALUES ('lost');`,
          out: ` status
---------
 pending
 paid
 shipped
(3 rows)

                     enum_range
----------------------------------------------------
 {pending,on_hold,paid,shipped,delivered,cancelled}
(1 row)

ERROR:  invalid input value for enum order_status: "lost"`,
        },
        {
          h: 'DOMAIN: a base type with rules attached',
          p: '<p><code>CREATE DOMAIN name AS base_type [DEFAULT ...] [NOT NULL] [CHECK (...)]</code>. Inside the CHECK, <code>VALUE</code> stands for the value being tested. Every column, function parameter or cast that uses the domain gets the rules automatically.</p><ul><li>Change rules later: <code>ALTER DOMAIN d ADD CONSTRAINT c CHECK (...) NOT VALID</code> (skip checking existing rows), then <code>ALTER DOMAIN d VALIDATE CONSTRAINT c</code>.</li><li>Drop a rule: <code>ALTER DOMAIN d DROP CONSTRAINT c</code>. List domains: <code>\\dD</code>.</li><li>Keep checks <b>immutable</b>: a CHECK that looks at other tables or the clock is only evaluated on write and will drift.</li></ul>',
          code: `CREATE DOMAIN email AS text
  CHECK (VALUE ~* '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$');
CREATE DOMAIN positive_money AS numeric(12,2) CHECK (VALUE > 0);
CREATE DOMAIN country_code AS char(2) CHECK (VALUE ~ '^[A-Z]{2}$');

CREATE TABLE suppliers (
  id      int PRIMARY KEY,
  contact email NOT NULL,          -- NOT NULL on the column, not the domain
  credit  positive_money,
  country country_code
);
INSERT INTO suppliers VALUES (1, 'sales@acme.example', 5000, 'AE');
INSERT INTO suppliers VALUES (2, 'not-an-email', 10, 'AE');`,
          out: `INSERT 0 1
ERROR:  value for domain email violates check constraint "email_check"`,
          tip: 'Prefer putting <code>NOT NULL</code> on the column rather than in the domain: a domain’s NOT NULL can still be bypassed in some situations (for example, an outer join can produce a NULL of the domain type).',
        },
        {
          h: 'Composite types: structured values',
          p: '<p>A composite type is a named list of fields — like a table row without a table. <b>Every table automatically has a composite type</b> of the same name, which is why you can write <code>SELECT u FROM users u</code> or <code>to_jsonb(u)</code>.</p><ul><li>Create: <code>CREATE TYPE address AS (street text, city text, ...)</code>.</li><li>Build a value: <code>ROW(\'1 Dock Rd\', \'Dubai\', ...)</code> or <code>(\'1 Dock Rd\', \'Dubai\', ...)::address</code>.</li><li>Read a field: <code>(location).city</code> — the parentheses are required so Postgres does not think <code>location</code> is a table.</li><li>Update a field: <code>UPDATE t SET location.city = \'x\'</code> — no parentheses on the left side.</li></ul><p>They shine as function return types and for grouping values in PL/pgSQL. As table columns they are harder to index, constrain and evolve — usually plain columns are better.</p>',
          code: `CREATE TYPE address AS (street text, city text, postcode text, country char(2));

CREATE TABLE warehouses (id int PRIMARY KEY, name text NOT NULL, location address);
INSERT INTO warehouses VALUES (1, 'Main', ROW('1 Dock Rd', 'Dubai', '00000', 'AE'));

SELECT name, (location).city, (location).country FROM warehouses;
UPDATE warehouses SET location.city = 'Abu Dhabi' WHERE id = 1;

-- functions can return a table's row type
CREATE FUNCTION warehouse_by_id(p_id int) RETURNS warehouses
LANGUAGE sql STABLE AS $$ SELECT * FROM warehouses WHERE id = p_id $$;
SELECT (warehouse_by_id(1)).name;`,
          out: ` name | city  | country
------+-------+---------
 Main | Dubai | AE
(1 row)`,
        },
        {
          h: 'Other CREATE TYPE forms',
          p: '<ul><li><code>CREATE TYPE name AS RANGE (subtype = ...)</code> — your own range type, e.g. a range of <code>time</code> for opening hours (see the ranges lesson).</li><li><code>CREATE TYPE name</code> with input/output functions — a new <b>base type</b> written in C. This is how extensions like PostGIS (<code>geometry</code>) and pgvector (<code>vector</code>) add types. Not something application developers usually do.</li><li>Arrays of any of these come for free: <code>order_status[]</code>, <code>address[]</code>, <code>email[]</code>.</li></ul>',
          code: `CREATE TYPE timerange AS RANGE (subtype = time);
SELECT timerange('09:00', '17:30') @> time '12:15' AS open_now;`,
          out: ` open_now
----------
 t
(1 row)`,
        },
        {
          h: 'Choosing: ENUM vs CHECK vs lookup table',
          p: '<ul><li><b>ENUM</b> — compact (4 bytes), ordered, type-safe, easy to add values. Painful to remove or reorder values. Good for stable, developer-owned lists (order workflow states).</li><li><b>text + CHECK (status IN (...))</b> — trivially changeable (drop and re-add the constraint, with <code>NOT VALID</code> to avoid a long scan), readable everywhere. Slightly larger storage. A safe default.</li><li><b>Lookup table + FOREIGN KEY</b> — values are data: change them without DDL, add columns like label, colour or sort order, let admins edit them. Best for business-owned lists (product categories, countries).</li></ul>',
          code: `-- the CHECK alternative
CREATE TABLE tickets (
  id     int PRIMARY KEY,
  status text NOT NULL DEFAULT 'open'
         CONSTRAINT tickets_status_chk CHECK (status IN ('open', 'pending', 'closed'))
);
-- later: allow a new status without rewriting the table
ALTER TABLE tickets DROP CONSTRAINT tickets_status_chk,
  ADD CONSTRAINT tickets_status_chk
  CHECK (status IN ('open', 'pending', 'closed', 'spam')) NOT VALID;`,
        },
      ],
      gotchas: [
        'You cannot <code>DROP VALUE</code> from an enum. Plan enum values carefully, or use a CHECK constraint / lookup table if the list will churn.',
        'A value added with <code>ALTER TYPE ... ADD VALUE</code> inside a transaction cannot be used until that transaction commits (“unsafe use of new value”). Run it in its own migration step.',
        'Enum labels are case-sensitive: <code>\'Paid\'</code> is not <code>\'paid\'</code>.',
        'Composite field access needs parentheses: <code>location.city</code> is read as table “location”, column “city”. Write <code>(location).city</code>.',
        'Changing a domain’s CHECK does not re-check existing rows when added <code>NOT VALID</code> — remember to <code>VALIDATE CONSTRAINT</code>.',
      ],
      tryit: [
        { task: 'Create an enum <code>priority</code> (low, medium, high), a table using it, and query rows with priority above medium. Then add <code>urgent</code> after high.', sol: `CREATE TYPE priority AS ENUM ('low', 'medium', 'high');
CREATE TABLE tasks (id int PRIMARY KEY, title text, prio priority NOT NULL);
INSERT INTO tasks VALUES (1,'docs','low'), (2,'bug','high'), (3,'refactor','medium');
SELECT * FROM tasks WHERE prio > 'medium';
ALTER TYPE priority ADD VALUE 'urgent' AFTER 'high';` },
        { task: 'Create a domain <code>percentage</code> (numeric between 0 and 100 inclusive) and prove it rejects 101.', sol: `CREATE DOMAIN percentage AS numeric(5,2) CHECK (VALUE BETWEEN 0 AND 100);
SELECT 42.5::percentage;
SELECT 101::percentage;   -- ERROR: value for domain percentage violates check constraint` },
        { task: 'Return every warehouse as a JSON object using the table’s implicit composite type.', sol: `SELECT to_jsonb(w) FROM warehouses w;` },
      ],
      quiz: [
        { q: 'How are enum values ordered in ORDER BY?', opts: ['Alphabetically', 'By declaration order in the type', 'By internal OID, randomly', 'Enums cannot be sorted'], a: 1, why: 'Enums sort by the position of each label in the type definition (including values added with BEFORE/AFTER).' },
        { q: 'Which operation is NOT supported for enums?', opts: ['ADD VALUE', 'RENAME VALUE', 'ADD VALUE ... BEFORE', 'Removing a value'], a: 3, why: 'Postgres has no way to drop an enum value. You must create a new type and migrate.' },
        { q: 'In CREATE DOMAIN ... CHECK (VALUE > 0), what is VALUE?', opts: ['A column called value', 'The value being checked', 'The default value', 'A reserved function'], a: 1, why: 'Inside a domain CHECK, the keyword VALUE refers to the value being validated.' },
        { q: 'How do you read the city field of a composite column named location?', opts: ['location.city', '(location).city', 'location->city', 'location[city]'], a: 1, why: 'Parentheses tell Postgres that <code>location</code> is a column, not a table name.' },
      ],
      keywords: ['ENUM', 'ALTER TYPE ADD VALUE', 'DOMAIN', 'CHECK', 'composite type', 'ROW()', 'CREATE TYPE', 'lookup table'],
      docs: [
        ['Enumerated types', 'https://www.postgresql.org/docs/current/datatype-enum.html'],
        ['CREATE DOMAIN', 'https://www.postgresql.org/docs/current/sql-createdomain.html'],
        ['Composite types', 'https://www.postgresql.org/docs/current/rowtypes.html'],
      ],
      related: ['data-types', 'constraints', 'ranges', 'schema-design'],
    },

    // ───────────────────────────── adv: ranges
    {
      id: 'ranges',
      stage: 'adv',
      level: 3,
      e: '📏',
      title: 'Range and multirange types — bookings, validity periods and no-overlap rules',
      one: 'A range value stores an interval like “14:00 up to 15:00” or “1 to 10” as one column, with operators for overlap and containment and constraints that forbid overlapping rows.',
      why: 'Room bookings, shift schedules, prices valid between two dates, subscription periods — any “from/to” data. Ranges turn error-prone pairs of columns into one value, and an exclusion constraint makes double-booking impossible at the database level, even with concurrent requests.',
      analogy: { e: '📅', t: 'A range is a highlighted block on a calendar instead of two separate “start” and “end” sticky notes. An exclusion constraint is the calendar refusing to let two blocks for the same room overlap.' },
      sections: [
        {
          h: 'Built-in range types and bounds',
          p: '<p>Built-in types: <code>int4range</code>, <code>int8range</code>, <code>numrange</code>, <code>daterange</code>, <code>tsrange</code>, <code>tstzrange</code>. Each has a constructor of the same name: <code>tstzrange(start, end [, bounds])</code>.</p><ul><li>Bounds: <code>[</code> inclusive, <code>(</code> exclusive. The default is <code>[)</code> — includes start, excludes end. That makes back-to-back ranges (14:00–15:00 and 15:00–16:00) <b>not</b> overlap. Use it.</li><li><b>Discrete</b> types (int, date) are normalised to <code>[)</code> form: <code>[1,5]</code> is shown as <code>[1,6)</code>.</li><li>Unbounded: pass NULL — <code>tstzrange(now(), NULL)</code> means “from now on”.</li><li><code>\'empty\'</code> is a valid range that contains nothing.</li><li>Accessors: <code>lower(r)</code>, <code>upper(r)</code>, <code>isempty(r)</code>, <code>lower_inc(r)</code>, <code>upper_inf(r)</code>.</li></ul>',
          code: `SELECT int4range(1, 5)                                   AS half_open,
       int4range(1, 5, '[]')                             AS closed,
       daterange('2025-01-01', '2025-01-10', '[]')       AS dates,
       numrange(1.5, 2.5)                                AS nums,
       upper_inf(tstzrange('2025-01-01', NULL))          AS open_ended;`,
          out: ` half_open | closed |          dates          |   nums    | open_ended
-----------+--------+-------------------------+-----------+------------
 [1,5)     | [1,6)  | [2025-01-01,2025-01-11) | [1.5,2.5) | t
(1 row)`,
        },
        {
          h: 'Operators',
          p: '<ul><li><code>r @&gt; x</code> — range contains an element or another range; <code>x &lt;@ r</code> — is contained by.</li><li><code>a &amp;&amp; b</code> — overlap (share at least one point). The workhorse.</li><li><code>a &lt;&lt; b</code> / <code>a &gt;&gt; b</code> — strictly left / right of; <code>a -|- b</code> — adjacent.</li><li><code>a + b</code> union, <code>a * b</code> intersection, <code>a - b</code> difference. Union/difference fail if the result would not be one contiguous range — that is what multiranges are for.</li></ul><p>Compare with the two-column version: “do [s1,e1) and [s2,e2) overlap?” is <code>s1 &lt; e2 AND s2 &lt; e1</code> — easy to get wrong with NULLs and inclusive/exclusive ends. <code>&amp;&amp;</code> gets it right.</p>',
          code: `SELECT int4range(1, 10) @> 5                    AS contains,
       int4range(1, 10) && int4range(8, 20)      AS overlaps,
       int4range(1, 5)  -|- int4range(5, 9)      AS adjacent,
       int4range(1, 10) *  int4range(5, 20)      AS intersection,
       int4range(1, 5)  +  int4range(5, 9)       AS union_;`,
          out: ` contains | overlaps | adjacent | intersection | union_
----------+----------+----------+--------------+--------
 t        | t        | t        | [5,10)       | [1,9)
(1 row)`,
        },
        {
          h: 'No double bookings: exclusion constraints',
          p: '<p>A UNIQUE constraint says “no two rows are <i>equal</i>”. An <b>exclusion constraint</b> generalises it: “no two rows satisfy <i>all</i> these operators”. For bookings: same room (<code>=</code>) <b>and</b> overlapping time (<code>&amp;&amp;</code>) is forbidden.</p><p>It is backed by a GiST index. Because a plain <code>int</code> column has no GiST support by default, install the <code>btree_gist</code> extension (ships with Postgres). The check is race-free: two concurrent inserts for the same slot cannot both succeed.</p><p>Add a <code>WHERE</code> clause to make it partial, e.g. ignore cancelled bookings.</p>',
          code: `CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE bookings (
  id      bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  room_id int       NOT NULL,
  during  tstzrange NOT NULL,
  status  text      NOT NULL DEFAULT 'confirmed',
  EXCLUDE USING gist (room_id WITH =, during WITH &&) WHERE (status <> 'cancelled')
);

INSERT INTO bookings (room_id, during) VALUES (101, '[2025-06-01 14:00+00, 2025-06-01 15:00+00)');
INSERT INTO bookings (room_id, during) VALUES (101, '[2025-06-01 15:00+00, 2025-06-01 16:00+00)'); -- ok: touches
INSERT INTO bookings (room_id, during) VALUES (101, '[2025-06-01 14:30+00, 2025-06-01 15:30+00)'); -- clash`,
          out: `INSERT 0 1
INSERT 0 1
ERROR:  conflicting key value violates exclusion constraint "bookings_room_id_during_excl"
DETAIL:  Key (room_id, during)=(101, ["2025-06-01 14:30:00+00","2025-06-01 15:30:00+00")) conflicts with existing key (room_id, during)=(101, ["2025-06-01 14:00:00+00","2025-06-01 15:00:00+00")).`,
          tip: 'The GiST index created by the constraint also speeds up queries like <code>WHERE room_id = 101 AND during &amp;&amp; tstzrange(\'2025-06-01\', \'2025-06-02\')</code>.',
        },
        {
          h: 'Temporal keys: WITHOUT OVERLAPS and PERIOD (PG 18)',
          p: '<p>PG 18 adds SQL-standard <b>temporal constraints</b>, a shorter way to say “unique per key, for non-overlapping periods”:</p><ul><li><code>PRIMARY KEY (room_id, valid_during WITHOUT OVERLAPS)</code> or <code>UNIQUE (...)</code> — the last column must be a range (or multirange); rows with the same <code>room_id</code> may not have overlapping periods. Implemented with a GiST index, so <code>btree_gist</code> is still needed for scalar columns.</li><li><code>FOREIGN KEY (room_id, PERIOD stay) REFERENCES room_prices (room_id, PERIOD valid_during)</code> — a <b>temporal foreign key</b>: the referencing period must be fully covered by matching rows in the parent (possibly several adjoining ones). Cascading actions are not supported for temporal foreign keys yet.</li></ul>',
          code: `-- PG 18+
CREATE TABLE room_prices (
  room_id      int,
  valid_during daterange,
  price        numeric(10,2) NOT NULL,
  PRIMARY KEY (room_id, valid_during WITHOUT OVERLAPS)
);
INSERT INTO room_prices VALUES
  (101, '[2025-01-01,2025-07-01)', 120),
  (101, '[2025-07-01,2026-01-01)', 150);

CREATE TABLE stays (
  id      int PRIMARY KEY,
  room_id int,
  stay    daterange,
  FOREIGN KEY (room_id, PERIOD stay) REFERENCES room_prices (room_id, PERIOD valid_during)
);
INSERT INTO stays VALUES (1, 101, '[2025-06-28,2025-07-03)');   -- ok: covered by two price rows
INSERT INTO stays VALUES (2, 101, '[2025-12-30,2026-01-05)');   -- fails: no price for 2026`,
        },
        {
          h: 'Multiranges (PG 14+)',
          p: '<p>A <b>multirange</b> is an ordered set of non-overlapping ranges: <code>int4multirange</code>, <code>datemultirange</code>, <code>tstzmultirange</code>, … (each range type has one). They solve “union of ranges with gaps”:</p><ul><li><code>range_agg(r)</code> — aggregate ranges into a multirange (merging overlaps).</li><li><code>range_intersect_agg(r)</code> — the common part of all ranges.</li><li>The same operators work: <code>@&gt;</code>, <code>&amp;&amp;</code>, <code>+</code>, <code>-</code>, <code>*</code>.</li><li><code>unnest(multirange)</code> — back to individual ranges.</li></ul><p>Classic use: <b>free time = working hours minus bookings</b>.</p>',
          code: `SELECT unnest(
         tstzmultirange(tstzrange('2025-06-01 09:00+00', '2025-06-01 18:00+00'))
         - range_agg(during)
       ) AS free_slot
FROM bookings
WHERE room_id = 101
  AND during && tstzrange('2025-06-01 09:00+00', '2025-06-01 18:00+00');`,
          out: `                      free_slot
-----------------------------------------------------
 ["2025-06-01 09:00:00+00","2025-06-01 14:00:00+00")
 ["2025-06-01 16:00:00+00","2025-06-01 18:00:00+00")
(2 rows)`,
        },
        {
          h: 'Use cases and indexing',
          p: '<ul><li>Reservations (rooms, cars, doctors), shifts, maintenance windows.</li><li><b>Slowly changing data</b>: prices, tax rates, employee roles valid during a period. Query “the price on date X” with <code>WHERE valid_during @&gt; date \'2025-03-15\'</code>.</li><li>Age brackets, score bands, version ranges.</li></ul><p>Index range columns with <b>GiST</b> (or SP-GiST) for <code>&amp;&amp;</code>, <code>@&gt;</code>, <code>&lt;@</code>. A B-tree on a range only helps equality and sorting.</p>',
          code: `CREATE INDEX ON room_prices USING gist (valid_during);
SELECT price FROM room_prices
WHERE room_id = 101 AND valid_during @> date '2025-03-15';`,
        },
      ],
      gotchas: [
        'Inclusive end bounds (<code>[]</code>) make back-to-back bookings overlap: 14:00–15:00 and 15:00–16:00 share 15:00. Stick to the default <code>[)</code>.',
        'An exclusion constraint on <code>(room_id WITH =, ...)</code> fails with “data type integer has no default operator class for access method gist” until you <code>CREATE EXTENSION btree_gist</code>.',
        '<code>int4range(1,5) + int4range(7,9)</code> raises “result of range union would not be contiguous”. Use multiranges (<code>range_agg</code> or <code>int4multirange(...)</code>).',
        'Discrete ranges are normalised: inserting <code>[1,5]</code> stores <code>[1,6)</code>. Do not compare the text form with what you inserted.',
        'Two empty ranges never overlap anything, so they slip past exclusion constraints. Add <code>CHECK (NOT isempty(during))</code> if empty ranges make no sense.',
      ],
      tryit: [
        { task: 'Create the <code>bookings</code> table with the exclusion constraint, then insert two overlapping bookings for different rooms (should succeed) and two for the same room (should fail).', sol: `INSERT INTO bookings (room_id, during) VALUES
  (201, '[2025-06-02 10:00+00, 2025-06-02 12:00+00)'),
  (202, '[2025-06-02 10:00+00, 2025-06-02 12:00+00)');   -- ok
INSERT INTO bookings (room_id, during) VALUES
  (201, '[2025-06-02 11:00+00, 2025-06-02 13:00+00)');   -- ERROR` },
        { task: 'Find all rooms that are free for the whole of 2025-06-01 13:00–14:00 among rooms 101, 201, 202.', sol: `SELECT r.room_id
FROM unnest(ARRAY[101, 201, 202]) AS r(room_id)
WHERE NOT EXISTS (
  SELECT 1 FROM bookings b
  WHERE b.room_id = r.room_id
    AND b.status <> 'cancelled'
    AND b.during && tstzrange('2025-06-01 13:00+00', '2025-06-01 14:00+00')
);` },
        { task: 'Merge these date ranges into a minimal set: [2025-01-01,2025-01-05), [2025-01-03,2025-01-08), [2025-01-10,2025-01-12).', sol: `SELECT range_agg(r)
FROM (VALUES (daterange('2025-01-01','2025-01-05')),
             (daterange('2025-01-03','2025-01-08')),
             (daterange('2025-01-10','2025-01-12'))) AS v(r);
-- {[2025-01-01,2025-01-08),[2025-01-10,2025-01-12)}` },
      ],
      quiz: [
        { q: 'Do tstzrange(\'14:00\',\'15:00\') and tstzrange(\'15:00\',\'16:00\') overlap with default bounds?', opts: ['Yes, they share 15:00', 'No, the default [) excludes the end', 'Only if they are on the same date', 'Ranges cannot be compared'], a: 1, why: 'Default bounds are <code>[)</code>, so 15:00 belongs only to the second range. That is exactly what booking systems want.' },
        { q: 'What does EXCLUDE USING gist (room_id WITH =, during WITH &&) forbid?', opts: ['Two rows with the same room_id', 'Two rows with overlapping during', 'Two rows with the same room_id AND overlapping during', 'NULL values'], a: 2, why: 'A row is rejected only if, for some existing row, every listed operator returns true.' },
        { q: 'Why is btree_gist needed in that constraint?', opts: ['To index ranges', 'To give scalar types like int a GiST operator class for =', 'To enable multiranges', 'It is not needed'], a: 1, why: 'GiST supports ranges natively, but plain scalar equality needs the btree_gist operator classes.' },
        { q: 'Which PG 18 syntax declares a temporal primary key?', opts: ['PRIMARY KEY (room_id, during) EXCLUDE', 'PRIMARY KEY (room_id, during WITHOUT OVERLAPS)', 'PRIMARY KEY PERIOD (during)', 'UNIQUE NULLS NOT DISTINCT (during)'], a: 1, why: 'PG 18 adds <code>WITHOUT OVERLAPS</code> on the last column of a PRIMARY KEY or UNIQUE constraint, and <code>PERIOD</code> for temporal foreign keys.' },
      ],
      keywords: ['tstzrange', 'daterange', 'multirange', '&&', '@>', 'exclusion constraint', 'btree_gist', 'WITHOUT OVERLAPS', 'range_agg'],
      docs: [
        ['Range types', 'https://www.postgresql.org/docs/current/rangetypes.html'],
        ['Range/multirange functions and operators', 'https://www.postgresql.org/docs/current/functions-range.html'],
        ['Exclusion constraints', 'https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-EXCLUSION'],
      ],
      related: ['constraints', 'dates-times', 'index-types', 'custom-types'],
    },

    // ───────────────────────────── adv: full-text-search
    {
      id: 'full-text-search',
      stage: 'adv',
      level: 2,
      e: '🔎',
      title: 'Full-text search — tsvector, tsquery, ranking and GIN',
      one: 'Postgres full-text search turns documents into normalised words (tsvector), turns search input into a query (tsquery), matches them with @@, ranks the results and indexes everything with GIN.',
      why: 'A search box over articles, products or tickets is a very common feature. <code>LIKE \'%word%\'</code> cannot handle “running” matching “run”, ranking, or phrases, and cannot use a normal index. Built-in full-text search handles all of that without running Elasticsearch.',
      analogy: { e: '📖', t: 'The index at the back of a book: words are reduced to their root (“run” for running, ran, runs), filler words (“the”, “of”) are skipped, and each word lists the pages it appears on.' },
      sections: [
        {
          h: 'tsvector: the document side',
          p: '<p><code>to_tsvector(config, text)</code> parses text into tokens, drops <b>stop words</b> (“the”, “over”), reduces words to <b>lexemes</b> with a stemmer (“foxes” → “fox”, “jumped” → “jump”), and records positions. The <code>config</code> (e.g. <code>\'english\'</code>, <code>\'simple\'</code>) decides the rules — always pass it explicitly.</p>',
          code: `SELECT to_tsvector('english', 'The quick brown foxes jumped over the lazy dogs');`,
          out: `                      to_tsvector
-------------------------------------------------------
 'brown':3 'dog':9 'fox':4 'jump':5 'lazi':8 'quick':2
(1 row)`,
          tip: 'The stemmed form (“lazi”) looks odd but is only used for matching. The same stemmer runs on the query, so “lazy” and “laziness” both find it.',
        },
        {
          h: 'tsquery: the search side, and @@',
          p: '<p>A <code>tsquery</code> combines lexemes with <code>&amp;</code> (and), <code>|</code> (or), <code>!</code> (not), <code>&lt;-&gt;</code> (followed by — phrases) and <code>:*</code> (prefix). Ways to build one:</p><ul><li><code>to_tsquery(\'english\', \'jump &amp; (fox | dog)\')</code> — you write the operators; invalid syntax raises an error. For trusted input.</li><li><code>plainto_tsquery</code> — all words ANDed.</li><li><code>phraseto_tsquery</code> — words must appear in order.</li><li><code>websearch_to_tsquery</code> (PG 11+) — Google-style input: <code>"quoted phrase"</code>, <code>-exclude</code>, <code>or</code>. Never errors. <b>Use this for user input.</b></li></ul><p>Match with <code>tsvector @@ tsquery</code>.</p>',
          code: `SELECT websearch_to_tsquery('english', '"quick fox" -cat or dog') AS q;

SELECT to_tsvector('english', 'The quick brown foxes jumped')
       @@ to_tsquery('english', 'jumping & fox') AS match,
       to_tsvector('english', 'Postgres performance tips')
       @@ to_tsquery('english', 'perform:*')      AS prefix_match;`,
          out: `                 q
-----------------------------------
 'quick' <-> 'fox' & !'cat' | 'dog'
(1 row)

 match | prefix_match
-------+--------------
 t     | t
(1 row)`,
        },
        {
          h: 'A real setup: weighted generated column + GIN index',
          p: '<p>Computing <code>to_tsvector</code> on every row for every search is slow. Store it in a <b>generated column</b> and index it with <b>GIN</b>. Use <code>setweight</code> to mark where words came from (A = most important … D) so title matches rank higher than body matches.</p><p>Alternative: an expression index <code>USING gin (to_tsvector(\'english\', body))</code> — queries must then repeat exactly the same expression, including the config.</p>',
          code: `CREATE TABLE docs (
  id     int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title  text NOT NULL,
  body   text NOT NULL,
  search tsvector GENERATED ALWAYS AS (
           setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
           setweight(to_tsvector('english', coalesce(body,  '')), 'B')
         ) STORED
);
CREATE INDEX docs_search_idx ON docs USING gin (search);

INSERT INTO docs (title, body) VALUES
  ('Tuning vacuum', 'Vacuum removes dead rows. Tune autovacuum scale factors for big tables.'),
  ('Index basics',  'A B-tree index speeds up lookups; vacuum keeps it healthy.'),
  ('Backups',       'Use pg_dump for logical backups and test restores.');

SELECT id, title
FROM docs, websearch_to_tsquery('english', 'vacuum') AS q
WHERE search @@ q
ORDER BY ts_rank(search, q) DESC
LIMIT 20;`,
          out: ` id |     title
----+---------------
  1 | Tuning vacuum
  2 | Index basics
(2 rows)`,
          tip: 'Row 1 ranks first because it matches in the title (weight A) as well as the body (weight B). Note that <code>autovacuum</code> is a separate word and does <b>not</b> match <code>vacuum</code> — check how text is tokenised with <code>ts_debug</code> before shipping.',
        },
        {
          h: 'Ranking and highlighting',
          p: '<ul><li><code>ts_rank(vector, query [, normalization])</code> — based on how often terms appear, weighted by A/B/C/D. <code>ts_rank_cd</code> also rewards terms that appear close together (cover density).</li><li>Normalization flags adjust for document length, e.g. <code>32</code> scales rank to 0–1.</li><li><code>ts_headline(config, text, query, options)</code> — returns a snippet with matches wrapped in <code>&lt;b&gt;</code>…<code>&lt;/b&gt;</code> (configurable with <code>StartSel</code>/<code>StopSel</code>, <code>MaxWords</code>, <code>MinWords</code>, <code>MaxFragments</code>).</li></ul><p>Ranking needs to read every matching row’s tsvector (the index only finds matches), and <code>ts_headline</code> re-parses the original text, so it is slow. Rank and LIMIT first, then highlight only the final page.</p>',
          code: `SELECT id, title,
       ts_headline('english', body, q, 'MaxWords=12, MinWords=4') AS snippet
FROM (
  SELECT id, title, body, q
  FROM docs, websearch_to_tsquery('english', 'dead rows') AS q
  WHERE search @@ q
  ORDER BY ts_rank_cd(search, q) DESC
  LIMIT 10
) top;`,
        },
        {
          h: 'Configurations, dictionaries and accents',
          p: '<p>A <b>text search configuration</b> = a parser + a chain of <b>dictionaries</b> per token type. Built-ins cover ~30 languages (<code>\\dF</code> lists them) plus <code>simple</code> (lowercase only, no stemming, no stop words — good for names, codes and mixed-language text). Set a default with <code>default_text_search_config</code>, but pass the config explicitly in indexed expressions.</p><p>Debug tools: <code>ts_debug(\'english\', \'text\')</code> shows each token and which dictionary handled it; <code>ts_lexize(\'english_stem\', \'running\')</code> tests a dictionary.</p><p>Accent-insensitive search uses the <code>unaccent</code> extension in a custom configuration:</p>',
          code: `CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE TEXT SEARCH CONFIGURATION english_unaccent (COPY = english);
ALTER TEXT SEARCH CONFIGURATION english_unaccent
  ALTER MAPPING FOR hword, hword_part, word WITH unaccent, english_stem;

SELECT to_tsvector('english_unaccent', 'Crème brûlée café') AS v;`,
          out: `              v
------------------------------
 'brule':2 'cafe':3 'creme':1
(1 row)`,
        },
        {
          h: 'Full-text search vs pg_trgm vs a search engine',
          p: '<ul><li><b>Full-text search</b> — words and language: stemming, stop words, phrases, ranking. Weak at partial words inside tokens, typos, product codes.</li><li><b>pg_trgm</b> (extension) — splits text into 3-character chunks: fuzzy matching (<code>similarity()</code>, the <code>%</code> operator), typo tolerance (“postgers” → “postgres”), and indexed <code>LIKE \'%gres%\'</code> / <code>ILIKE</code>. Great for autocomplete and name search.</li><li>Often both: FTS for the main search box, trigram for “did you mean” and name lookup.</li><li><b>Dedicated engine</b> (Elasticsearch/OpenSearch, or extensions like ParadeDB’s BM25 index) when you need BM25 relevance, facets at scale, or heavy ranking over millions of matches.</li></ul>',
          code: `CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX docs_title_trgm ON docs USING gin (title gin_trgm_ops);

SELECT title, similarity(title, 'tunning vacum') AS sim
FROM docs
WHERE title % 'tunning vacum'          -- similarity above pg_trgm.similarity_threshold (0.3)
ORDER BY sim DESC;`,
        },
      ],
      gotchas: [
        'Calling <code>to_tsvector(body)</code> without a config uses <code>default_text_search_config</code>, which can differ between servers — and an index on the one-argument form is impossible because it is not immutable. Always write <code>to_tsvector(\'english\', body)</code>.',
        '<code>to_tsquery</code> raises a syntax error on raw user input like <code>cats dogs</code> or <code>c++</code>. Use <code>websearch_to_tsquery</code> (or <code>plainto_tsquery</code>) for anything a user typed.',
        'Stemming is language-specific: indexing with <code>\'english\'</code> and querying with <code>\'simple\'</code> silently finds nothing.',
        'Compound words are single tokens: <code>autovacuum</code> does not match <code>vacuum</code>. Check with <code>ts_debug</code>; use pg_trgm or prefix queries (<code>vacuum:*</code> only matches words <i>starting</i> with it).',
        '<code>ts_headline</code> on thousands of rows is very slow. Highlight only the rows you display.',
      ],
      tryit: [
        { task: 'See how Postgres tokenises a sentence of your choice, including which words are dropped as stop words.', sol: `SELECT alias, token, dictionaries, lexemes
FROM ts_debug('english', 'The databases were running smoothly');` },
        { task: 'Search <code>docs</code> for the phrase “dead rows” (words adjacent, in order) and for documents mentioning backup but not restore.', sol: `SELECT title FROM docs WHERE search @@ phraseto_tsquery('english', 'dead rows');
SELECT title FROM docs WHERE search @@ websearch_to_tsquery('english', 'backup -restore');` },
        { task: 'Confirm the GIN index is used for a search (disable seq scans for the test because the table is tiny).', sol: `SET enable_seqscan = off;
EXPLAIN SELECT id FROM docs WHERE search @@ websearch_to_tsquery('english', 'index');
RESET enable_seqscan;` },
      ],
      quiz: [
        { q: 'Which function is safest for raw text typed into a search box?', opts: ['to_tsquery', 'websearch_to_tsquery', 'to_tsvector', 'ts_rank'], a: 1, why: '<code>websearch_to_tsquery</code> accepts free-form input (quotes, minus, or) and never raises a syntax error.' },
        { q: 'Why does to_tsvector(\'english\', \'foxes jumped\') store fox and jump?', opts: ['It truncates words', 'The english configuration stems words to lexemes', 'It removes vowels', 'It uses trigrams'], a: 1, why: 'The Snowball English stemmer reduces inflected forms to a common lexeme, and the query is stemmed the same way.' },
        { q: 'Best index for a tsvector column?', opts: ['B-tree', 'Hash', 'GIN', 'BRIN'], a: 2, why: 'GIN is an inverted index: lexeme → rows. GiST also works (smaller, lossy, slower to search), but GIN is the usual choice.' },
        { q: 'A user searches “postgers” (typo). Which tool finds “postgres”?', opts: ['Full-text search with english config', 'pg_trgm similarity', 'A B-tree index', 'ts_headline'], a: 1, why: 'Trigram similarity tolerates spelling mistakes. FTS matches whole lexemes and would miss the typo.' },
      ],
      keywords: ['tsvector', 'tsquery', '@@', 'to_tsvector', 'websearch_to_tsquery', 'ts_rank', 'ts_headline', 'GIN', 'unaccent', 'pg_trgm'],
      docs: [
        ['Full Text Search', 'https://www.postgresql.org/docs/current/textsearch.html'],
        ['Text search functions', 'https://www.postgresql.org/docs/current/functions-textsearch.html'],
        ['pg_trgm', 'https://www.postgresql.org/docs/current/pgtrgm.html'],
      ],
      related: ['strings-regex', 'generated-columns', 'index-types', 'popular-extensions'],
    },

    // ───────────────────────────── adv: generated-columns
    {
      id: 'generated-columns',
      stage: 'adv',
      level: 2,
      e: '🧮',
      title: 'Defaults and generated columns — STORED and VIRTUAL',
      one: 'A DEFAULT fills a column when you do not supply a value; a generated column is always computed from other columns of the same row, either stored on disk or (PG 18) computed when read.',
      why: 'Totals, normalised emails, full names, search vectors, values pulled out of JSON — derived data that must never drift out of sync. Generated columns keep it correct without triggers or app code, and make it indexable.',
      analogy: { e: '🧾', t: 'A DEFAULT is a pre-filled field on a form that you may overwrite. A generated column is the “Total” box on an invoice that the printer fills in from the line items — you are not allowed to write in it.' },
      sections: [
        {
          h: 'DEFAULT values',
          p: '<p><code>DEFAULT expr</code> is used when an INSERT omits the column or says <code>DEFAULT</code>. The expression can call functions (<code>now()</code>, <code>gen_random_uuid()</code>, <code>nextval()</code>, <code>current_user</code>) but <b>cannot reference other columns</b>. A default can always be overridden by supplying a value.</p><ul><li><code>ALTER TABLE ... ALTER COLUMN c SET DEFAULT ...</code> affects only future inserts.</li><li><code>ALTER TABLE ... ADD COLUMN c type DEFAULT const</code> is instant since PG 11 (no table rewrite) as long as the default is not volatile; a volatile default like <code>clock_timestamp()</code> rewrites every row.</li><li>Defaults are not applied when you explicitly insert <code>NULL</code>.</li></ul>',
          code: `CREATE TABLE api_keys (
  id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  owner      text        NOT NULL DEFAULT current_user,
  scopes     text[]      NOT NULL DEFAULT '{read}',
  created_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO api_keys DEFAULT VALUES RETURNING owner, scopes;`,
          out: `  owner   | scopes
----------+--------
 postgres | {read}
(1 row)`,
        },
        {
          h: 'GENERATED ALWAYS AS (...) STORED',
          p: '<p>A <b>stored</b> generated column (PG 12+) is computed on every INSERT and UPDATE and written to disk like a normal column. Reads are free, it can be indexed, and it can be used in constraints.</p><p>You cannot write to it: inserting a value raises an error (writing the keyword <code>DEFAULT</code> is allowed). It updates automatically when the columns it depends on change.</p>',
          code: `CREATE TABLE line_items (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  qty        int           NOT NULL CHECK (qty > 0),
  unit_price numeric(10,2) NOT NULL,
  total      numeric(12,2) GENERATED ALWAYS AS (qty * unit_price) STORED
);
INSERT INTO line_items (qty, unit_price) VALUES (3, 4.50) RETURNING *;
UPDATE line_items SET qty = 4 WHERE id = 1 RETURNING total;
INSERT INTO line_items (qty, unit_price, total) VALUES (1, 1, 99);`,
          out: ` id | qty | unit_price | total
----+-----+------------+-------
  1 |   3 |       4.50 | 13.50
(1 row)

 total
-------
 18.00
(1 row)

ERROR:  cannot insert a non-DEFAULT value into column "total"
DETAIL:  Column "total" is a generated column.`,
        },
        {
          h: 'VIRTUAL generated columns (PG 18)',
          p: '<p>PG 18 adds <b>virtual</b> generated columns: computed when the row is read, taking no disk space. In PG 18 <b>VIRTUAL is the default</b> when you write neither keyword (before PG 18 the <code>STORED</code> keyword was mandatory).</p><ul><li><b>Pros:</b> no storage, no write cost, adding one is instant (no table rewrite).</li><li><b>Cons (PG 18):</b> computed on every read; cannot be indexed (create an expression index on the same expression instead); the expression may only use built-in functions and types.</li></ul><p>Choose <b>STORED</b> when the value is expensive to compute (like a tsvector), read often, or needs an index; choose <b>VIRTUAL</b> for cheap expressions on wide or write-heavy tables.</p>',
          code: `-- PG 18+
CREATE TABLE people (
  id         int PRIMARY KEY,
  first_name text NOT NULL,
  last_name  text NOT NULL,
  full_name  text GENERATED ALWAYS AS (first_name || ' ' || last_name),           -- VIRTUAL (default)
  email      text NOT NULL,
  email_norm text GENERATED ALWAYS AS (lower(email)) STORED                       -- indexable
);
CREATE UNIQUE INDEX ON people (email_norm);`,
        },
        {
          h: 'Rules for the expression',
          p: '<ul><li>Must be <b>IMMUTABLE</b>: same inputs, same output, forever. <code>now()</code>, <code>random()</code>, anything depending on the session time zone or locale is rejected with “generation expression is not immutable”.</li><li>May reference only columns of the <b>same row</b> — no subqueries, no other tables, no other generated columns, no system columns (except <code>tableoid</code>).</li><li>A generated column cannot have a DEFAULT and cannot be an identity column.</li><li>Manage later: <code>ALTER TABLE t ALTER COLUMN c DROP EXPRESSION</code> (PG 13+, turns it into a normal column keeping its values); <code>ALTER COLUMN c SET EXPRESSION AS (...)</code> (PG 17+, rewrites the table for stored columns).</li></ul>',
          code: `-- fails: concat() is only STABLE (it depends on type output settings)
ALTER TABLE people ADD COLUMN label text
  GENERATED ALWAYS AS (concat(first_name, ' ', last_name)) STORED;
-- ERROR:  generation expression is not immutable

-- fails: casting timestamptz to date depends on the session TimeZone
-- GENERATED ALWAYS AS (created_at::date) STORED

-- works: pin the zone explicitly
ALTER TABLE orders ADD COLUMN order_day date
  GENERATED ALWAYS AS ((created_at AT TIME ZONE 'UTC')::date) STORED;`,
        },
        {
          h: 'Generated columns vs triggers vs expression indexes',
          p: '<ul><li><b>Generated column</b> — derived from the same row, immutable logic. Simplest and cannot be bypassed.</li><li><b>Trigger</b> — needed when the value depends on time (<code>updated_at = now()</code>), other rows or tables (counters, denormalised totals), or non-immutable functions.</li><li><b>Expression index</b> — if you only need to <i>search</i> by an expression (<code>lower(email)</code>), an index on the expression gives the speed without storing an extra column. The query must use the same expression.</li></ul>',
          tip: 'Adding a <b>STORED</b> generated column to a big existing table rewrites the whole table under an ACCESS EXCLUSIVE lock. On a live system, consider a VIRTUAL column (PG 18) or a regular column filled in batches plus a trigger.',
        },
      ],
      gotchas: [
        '“generation expression is not immutable” — usual suspects: <code>concat()</code>/<code>concat_ws()</code> (STABLE), <code>to_char()</code> on timestamptz, <code>timestamptz::date</code>, <code>now()</code>. Use <code>||</code>, explicit <code>AT TIME ZONE \'UTC\'</code>, or a trigger.',
        'Marking your own function IMMUTABLE when it is not (e.g. it reads a table) lets you create the column, but stored values silently go stale.',
        'Generated columns cannot be written: ORMs that send every column in INSERT/UPDATE must be told to skip them.',
        'Before PG 18, <code>GENERATED ALWAYS AS (...)</code> without <code>STORED</code> is a syntax error; in PG 18 it silently creates a VIRTUAL column. Be explicit in migrations that must run on several versions.',
      ],
      tryit: [
        { task: 'Create <code>products(price numeric, tax_rate numeric)</code> with a stored <code>price_with_tax</code>, insert a row, then update <code>tax_rate</code> and watch it recompute.', sol: `CREATE TABLE products (
  id int PRIMARY KEY,
  price numeric(10,2) NOT NULL,
  tax_rate numeric(4,3) NOT NULL DEFAULT 0.05,
  price_with_tax numeric(12,2) GENERATED ALWAYS AS (round(price * (1 + tax_rate), 2)) STORED
);
INSERT INTO products (id, price) VALUES (1, 100) RETURNING price_with_tax;
UPDATE products SET tax_rate = 0.10 WHERE id = 1 RETURNING price_with_tax;` },
        { task: 'Add a generated column that holds a lower-cased email and enforce case-insensitive uniqueness with it.', sol: `ALTER TABLE users ADD COLUMN email_lower text
  GENERATED ALWAYS AS (lower(email)) STORED;
CREATE UNIQUE INDEX users_email_lower_key ON users (email_lower);` },
        { task: 'Try to create a generated column using <code>now()</code> and read the error. What would you use instead for <code>updated_at</code>?', sol: `ALTER TABLE products ADD COLUMN touched timestamptz GENERATED ALWAYS AS (now()) STORED;
-- ERROR: generation expression is not immutable
-- Use a DEFAULT now() for created_at and a BEFORE UPDATE trigger for updated_at.` },
      ],
      quiz: [
        { q: 'In PG 18, what kind of generated column does GENERATED ALWAYS AS (a + b) create when no keyword is given?', opts: ['STORED', 'VIRTUAL', 'IDENTITY', 'It is a syntax error'], a: 1, why: 'PG 18 introduced virtual generated columns and made VIRTUAL the default. Earlier versions required STORED.' },
        { q: 'Which expression can be used in a generated column?', opts: ['now()', 'qty * unit_price', '(SELECT max(id) FROM t)', 'random()'], a: 1, why: 'Generation expressions must be immutable and refer only to the same row. now() and random() are not immutable; subqueries are not allowed.' },
        { q: 'You need a column always equal to lower(email) and a unique index on it, on PG 18. Which works?', opts: ['A VIRTUAL generated column with a unique index on it', 'A STORED generated column with a unique index, or a unique expression index on lower(email)', 'A DEFAULT lower(email)', 'A domain'], a: 1, why: 'Virtual generated columns cannot be indexed in PG 18. DEFAULT cannot reference other columns.' },
        { q: 'Can a DEFAULT expression reference another column of the same row?', opts: ['Yes', 'No — use a generated column or trigger', 'Only for numeric columns', 'Only in PG 18'], a: 1, why: 'DEFAULT expressions cannot refer to other columns; that is what generated columns (or triggers) are for.' },
      ],
      keywords: ['DEFAULT', 'GENERATED ALWAYS AS', 'STORED', 'VIRTUAL', 'IMMUTABLE', 'expression index', 'DROP EXPRESSION', 'SET EXPRESSION'],
      docs: [
        ['Generated columns', 'https://www.postgresql.org/docs/current/ddl-generated-columns.html'],
        ['Default values', 'https://www.postgresql.org/docs/current/ddl-default.html'],
      ],
      related: ['create-table', 'triggers', 'index-tricks', 'functions-sql'],
    },

    // ───────────────────────────── code: functions-sql
    {
      id: 'functions-sql',
      stage: 'code',
      level: 2,
      e: '🧰',
      title: 'SQL functions — parameters, return types, volatility and security',
      one: 'CREATE FUNCTION packages a query or expression under a name, with typed parameters and a return type, so it can be reused in any SQL statement.',
      why: 'Functions put shared business rules (tax, pricing, permissions) next to the data, give apps a stable API over changing tables, and — when labelled correctly — can be used in indexes, generated columns and RLS policies. Labelling them wrong causes wrong results or slow queries.',
      analogy: { e: '🍳', t: 'A recipe card: give it ingredients (parameters), it always produces the dish (return value). Volatility labels say whether the dish comes out the same every time (immutable), the same during one dinner (stable), or can change on every plate (volatile).' },
      sections: [
        {
          h: 'Anatomy of CREATE FUNCTION',
          p: '<p>The parts: name and parameters, <code>RETURNS</code> type, <code>LANGUAGE</code> (<code>sql</code>, <code>plpgsql</code>, or extension languages like <code>plpython3u</code>), attributes, and the body.</p><p>Two body styles for SQL functions:</p><ul><li><b>String body</b> <code>AS $$ ... $$</code> — the classic form. The text is stored and re-parsed when used; no dependencies are recorded.</li><li><b>SQL-standard body</b> (PG 14+) — <code>RETURN expr</code> or <code>BEGIN ATOMIC ... END</code>. Parsed once at creation: names are resolved then (so later <code>search_path</code> changes cannot redirect them) and dependencies are tracked, so you cannot accidentally drop a table it uses.</li></ul><p>Parameters can have <code>DEFAULT</code>s and be passed by position or by name with <code>=&gt;</code>.</p>',
          code: `CREATE OR REPLACE FUNCTION add_tax(amount numeric, rate numeric DEFAULT 0.05)
RETURNS numeric
LANGUAGE sql
IMMUTABLE PARALLEL SAFE
RETURN round(amount * (1 + rate), 2);          -- PG 14+ standard body

SELECT add_tax(100)                  AS default_rate,
       add_tax(100, 0.20)            AS positional,
       add_tax(rate => 0.1, amount => 50) AS named;

-- classic string body, reading a table
CREATE OR REPLACE FUNCTION customer_total(p_customer_id int)
RETURNS numeric
LANGUAGE sql
STABLE
AS $$
  SELECT coalesce(sum(total), 0) FROM orders WHERE customer_id = p_customer_id;
$$;`,
          out: ` default_rate | positional | named
--------------+------------+-------
       105.00 |     120.00 | 55.00
(1 row)`,
        },
        {
          h: 'Return types: scalar, row, SETOF, TABLE, void',
          p: '<ul><li><b>Scalar</b> — <code>RETURNS numeric</code>: the first column of the first row of the last statement.</li><li><b>One row</b> — <code>RETURNS some_table</code> (a table’s row type) or several <code>OUT</code> parameters.</li><li><b>Many rows</b> — <code>RETURNS SETOF type</code> or <code>RETURNS TABLE (col type, ...)</code>: all rows of the last statement. Call it in <code>FROM</code>, like a table.</li><li><code>RETURNS void</code> — for side effects only.</li><li><code>VARIADIC</code> — accept any number of arguments as an array.</li></ul>',
          code: `CREATE FUNCTION recent_orders(p_customer_id int, p_limit int DEFAULT 5)
RETURNS TABLE (order_id bigint, total numeric, created_at timestamptz)
LANGUAGE sql STABLE
AS $$
  SELECT id, total, created_at
  FROM orders
  WHERE customer_id = p_customer_id
  ORDER BY created_at DESC
  LIMIT p_limit
$$;
SELECT * FROM recent_orders(1, 2);

CREATE FUNCTION order_stats(p_customer_id int, OUT n_orders bigint, OUT lifetime numeric)
LANGUAGE sql STABLE AS $$
  SELECT count(*), coalesce(sum(total), 0) FROM orders WHERE customer_id = p_customer_id
$$;
SELECT * FROM order_stats(1);

CREATE FUNCTION greatest_of(VARIADIC nums numeric[]) RETURNS numeric
LANGUAGE sql IMMUTABLE AS $$ SELECT max(n) FROM unnest(nums) AS n $$;
SELECT greatest_of(3, 9, 4);`,
          out: ` order_id | total |       created_at
----------+-------+------------------------
        3 | 15.00 | 2025-05-07 00:00:00+00
        2 | 35.00 | 2025-05-03 00:00:00+00
(2 rows)

 n_orders | lifetime
----------+----------
        3 |    70.00
(1 row)`,
        },
        {
          h: 'Volatility: IMMUTABLE, STABLE, VOLATILE',
          p: '<p>This label is a promise to the planner. It decides where the function may be used and how often it is called:</p><ul><li><code>VOLATILE</code> (default) — may return different results on every call or modify data (<code>random()</code>, <code>nextval()</code>, anything that writes). Re-evaluated for every row; never optimised away.</li><li><code>STABLE</code> — same result for the same arguments <b>within one statement</b>; may read tables (<code>now()</code>, lookups). Can be used as an index-scan comparison value (<code>WHERE created_at &gt; stable_fn()</code>).</li><li><code>IMMUTABLE</code> — same result for the same arguments <b>forever</b>; touches no tables, no settings (<code>lower()</code>, arithmetic). Required for <b>expression indexes</b> and <b>generated columns</b>; calls with constant arguments are folded at plan time.</li></ul><p>Related attributes: <code>STRICT</code> (returns NULL immediately if any argument is NULL, without running the body), <code>PARALLEL SAFE</code> (default is UNSAFE, which disables parallel query for any statement calling it), <code>COST</code> and <code>ROWS</code> (planner hints), <code>LEAKPROOF</code> (for RLS; superuser only).</p>',
          code: `-- wrong label: claims IMMUTABLE but reads a table
CREATE FUNCTION vat_rate(country text) RETURNS numeric
LANGUAGE sql IMMUTABLE AS $$ SELECT rate FROM vat_rates WHERE code = country $$;
-- an index on (price * vat_rate(country)) will NOT update when vat_rates changes,
-- and plans may cache the old rate. Mark it STABLE instead.`,
          tip: 'Rule of thumb: if it reads any table or depends on a setting (time zone, search_path, locale), it is at most STABLE. If it writes or is random, it is VOLATILE.',
        },
        {
          h: 'Inlining: when the planner sees through your function',
          p: '<p>Simple SQL functions can be <b>inlined</b>: the planner pastes the body into the calling query and optimises the whole thing, so indexes can be used and there is no per-call overhead.</p><ul><li><b>Scalar</b> functions whose body is a single <code>SELECT expression</code> (no FROM) are inlined when they are not SECURITY DEFINER, have no <code>SET</code> clause, and meet a few other conditions.</li><li><b>Table functions</b> (<code>SETOF</code>/<code>TABLE</code>) called in FROM are inlined like a parameterised view when they are a single SELECT, LANGUAGE sql, <code>STABLE</code> or <code>IMMUTABLE</code>, not STRICT, not SECURITY DEFINER, and have no SET clause.</li><li><b>PL/pgSQL functions are never inlined</b> — they are black boxes, and a set-returning one is estimated at 1000 rows unless you set <code>ROWS</code>.</li></ul><p>Check with EXPLAIN: an inlined function shows the underlying scans; a non-inlined one shows <b>Function Scan</b>.</p>',
          code: `EXPLAIN (COSTS OFF) SELECT * FROM recent_orders(1, 2);`,
          out: `                               QUERY PLAN
-------------------------------------------------------------------------
 Limit
   ->  Index Scan using orders_customer_id_created_at_idx on orders
         Index Cond: (customer_id = 1)
(3 rows)`,
        },
        {
          h: 'SECURITY DEFINER done safely',
          p: '<p>By default a function runs with the privileges of the <b>caller</b> (<code>SECURITY INVOKER</code>). <code>SECURITY DEFINER</code> runs it with the privileges of the function’s <b>owner</b> — like a setuid program. Useful to expose one narrow, privileged action (reset a counter, read one column of a protected table) without granting table access.</p><p>Three rules:</p><ol><li><b>Pin the search_path</b> with <code>SET search_path = ...</code> (ending in <code>pg_temp</code>), and/or schema-qualify every name. Otherwise a caller can create a same-named function or table in a schema earlier in their path and hijack the owner’s privileges.</li><li><b>Revoke EXECUTE from PUBLIC</b> — new functions are executable by everyone by default — then grant it to the roles that need it.</li><li>Keep it small and validate inputs.</li></ol>',
          code: `CREATE FUNCTION app.unlock_user(p_user_id int)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
  UPDATE app.users SET failed_logins = 0, locked = false WHERE id = p_user_id;
$$;

REVOKE EXECUTE ON FUNCTION app.unlock_user(int) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION app.unlock_user(int) TO support_agent;

-- optional: stop future functions being public by default
ALTER DEFAULT PRIVILEGES REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;`,
        },
        {
          h: 'Managing functions',
          p: '<ul><li>psql: <code>\\df</code> (list), <code>\\df+ name</code> (details), <code>\\sf name</code> (show source), <code>\\ef name</code> (edit in $EDITOR).</li><li>Functions are identified by <b>name + argument types</b>. Same name with different argument types = an <b>overload</b>. <code>DROP FUNCTION</code> needs the types when overloads exist: <code>DROP FUNCTION add_tax(numeric, numeric)</code>.</li><li><code>CREATE OR REPLACE</code> can change the body and attributes but not the return type or argument types (that would be a new function). Changing the return type requires DROP + CREATE (and re-granting).</li><li><code>ALTER FUNCTION ... SET work_mem = \'64MB\'</code>, <code>OWNER TO</code>, <code>RENAME TO</code>, <code>STABLE</code> etc.</li></ul>',
          code: `\\df public.*
\\sf customer_total
ALTER FUNCTION customer_total(int) PARALLEL SAFE;
DROP FUNCTION IF EXISTS greatest_of(numeric[]);`,
        },
      ],
      gotchas: [
        '<code>CREATE OR REPLACE FUNCTION f(bigint)</code> when <code>f(int)</code> exists creates a <b>second</b> function. Callers may now hit either one — or get “function is not unique”.',
        'String-body functions do not record dependencies: you can drop a column they use and only find out when someone calls them. PG 14+ <code>RETURN</code>/<code>BEGIN ATOMIC</code> bodies are tracked.',
        'Lying about volatility: an IMMUTABLE function that reads a table gives stale expression indexes and wrong cached plans. A VOLATILE label on a pure function blocks index use and parallelism.',
        'SECURITY DEFINER without <code>SET search_path</code> is a privilege-escalation hole. Always pin it, and revoke EXECUTE from PUBLIC.',
        'In SQL functions, if a parameter has the same name as a column used in the body, the <b>column wins</b>. Prefix parameters (<code>p_customer_id</code>) to avoid surprises.',
      ],
      tryit: [
        { task: 'Write an IMMUTABLE SQL function <code>slugify(text)</code> that lower-cases, trims and replaces runs of non-alphanumeric characters with a single <code>-</code>.', sol: `CREATE OR REPLACE FUNCTION slugify(p text) RETURNS text
LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE
RETURN trim(BOTH '-' FROM regexp_replace(lower(trim(p)), '[^a-z0-9]+', '-', 'g'));

SELECT slugify('  Hello, Postgres World! ');   -- hello-postgres-world` },
        { task: 'Write a set-returning SQL function <code>orders_between(from timestamptz, to timestamptz)</code> and verify with EXPLAIN that it is inlined.', sol: `CREATE FUNCTION orders_between(p_from timestamptz, p_to timestamptz)
RETURNS SETOF orders
LANGUAGE sql STABLE
AS $$ SELECT * FROM orders WHERE created_at >= p_from AND created_at < p_to $$;

EXPLAIN SELECT * FROM orders_between('2025-05-01', '2025-06-01');
-- inlined: you see a scan on orders, not "Function Scan on orders_between"` },
        { task: 'Create a SECURITY DEFINER function that returns only the count of rows in a table the caller cannot read, with a pinned search_path and EXECUTE revoked from PUBLIC.', sol: `CREATE FUNCTION public.user_count() RETURNS bigint
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$ SELECT count(*) FROM public.users $$;
REVOKE EXECUTE ON FUNCTION public.user_count() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.user_count() TO reporting;` },
      ],
      quiz: [
        { q: 'Which volatility is required for a function used in an expression index?', opts: ['VOLATILE', 'STABLE', 'IMMUTABLE', 'Any'], a: 2, why: 'Index entries are computed once and must stay valid forever, so the function must be IMMUTABLE.' },
        { q: 'A function looks up a rate in a table. Correct label?', opts: ['IMMUTABLE', 'STABLE', 'LEAKPROOF', 'STRICT'], a: 1, why: 'It reads data that can change between statements, so it cannot be IMMUTABLE. Within one statement the result is consistent, so STABLE.' },
        { q: 'What is the main extra risk of SECURITY DEFINER?', opts: ['It is slower', 'It runs with the owner’s privileges, so a hijacked search_path or loose EXECUTE grant can escalate privileges', 'It cannot read tables', 'It disables indexes'], a: 1, why: 'Pin <code>search_path</code>, schema-qualify names, and grant EXECUTE only to the roles that need it.' },
        { q: 'Which function can never be inlined by the planner?', opts: ['A LANGUAGE sql scalar function returning an expression', 'A STABLE LANGUAGE sql function RETURNS TABLE with one SELECT', 'Any LANGUAGE plpgsql function', 'An IMMUTABLE SQL function'], a: 2, why: 'Inlining only applies to simple LANGUAGE sql functions. PL/pgSQL is always executed as an opaque call.' },
      ],
      keywords: ['CREATE FUNCTION', 'RETURNS TABLE', 'SETOF', 'IMMUTABLE', 'STABLE', 'VOLATILE', 'STRICT', 'SECURITY DEFINER', 'inlining', 'BEGIN ATOMIC'],
      docs: [
        ['CREATE FUNCTION', 'https://www.postgresql.org/docs/current/sql-createfunction.html'],
        ['Query language (SQL) functions', 'https://www.postgresql.org/docs/current/xfunc-sql.html'],
        ['Function volatility categories', 'https://www.postgresql.org/docs/current/xfunc-volatility.html'],
      ],
      related: ['plpgsql', 'procedures-transactions', 'generated-columns', 'roles-privileges'],
    },

    // ───────────────────────────── code: plpgsql
    {
      id: 'plpgsql',
      stage: 'code',
      level: 2,
      e: '🧠',
      title: 'PL/pgSQL — variables, control flow, errors and safe dynamic SQL',
      one: 'PL/pgSQL is Postgres’s built-in procedural language: SQL plus variables, IF/CASE, loops, error handling and dynamic SQL, used for functions, procedures, triggers and DO blocks.',
      why: 'Triggers must be written in a procedural language, multi-step logic sometimes belongs next to the data, and admin scripts (create partitions, grant on every table) need loops and dynamic SQL. Writing dynamic SQL safely — with <code>format()</code> and <code>USING</code> — is the difference between a handy tool and an injection hole.',
      sections: [
        {
          h: 'Block structure, variables and SELECT INTO',
          p: '<p>A PL/pgSQL body is a <b>block</b>: <code>[DECLARE ...] BEGIN ... [EXCEPTION ...] END;</code>. Blocks can be nested.</p><ul><li>Declare: <code>v_total numeric := 0;</code>, <code>c_limit CONSTANT int := 100;</code>, <code>v_email users.email%TYPE;</code> (same type as a column), <code>v_user users%ROWTYPE;</code> (a whole row), <code>r record;</code> (any row shape).</li><li><code>SELECT ... INTO var</code> stores the <b>first</b> row (others are ignored). <code>INTO STRICT</code> requires exactly one row, raising <code>NO_DATA_FOUND</code> or <code>TOO_MANY_ROWS</code> otherwise.</li><li><code>FOUND</code> is true if the last SQL statement affected/returned a row; <code>GET DIAGNOSTICS n = ROW_COUNT</code> gives the count.</li><li>Any SQL statement can be written directly. A SELECT whose result you do not need is written <code>PERFORM ...</code>.</li></ul>',
          code: `CREATE OR REPLACE FUNCTION order_label(p_order_id bigint)
RETURNS text
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  v_total  numeric;
  v_label  text;
BEGIN
  SELECT total INTO v_total
  FROM orders WHERE id = p_order_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'order % not found', p_order_id
      USING ERRCODE = 'no_data_found', HINT = 'Check the order id.';
  END IF;

  IF v_total >= 1000 THEN
    v_label := 'big';
  ELSIF v_total >= 100 THEN
    v_label := 'medium';
  ELSE
    v_label := 'small';
  END IF;

  RETURN format('%s order (%s)', v_label, v_total);
END;
$$;

SELECT order_label(2);
SELECT order_label(999);`,
          out: `     order_label
---------------------
 small order (35.00)
(1 row)

ERROR:  order 999 not found
HINT:  Check the order id.
CONTEXT:  PL/pgSQL function order_label(bigint) line 10 at RAISE`,
        },
        {
          h: 'Control flow: IF, CASE and loops',
          p: '<ul><li><code>IF ... THEN ... ELSIF ... ELSE ... END IF;</code></li><li><code>CASE x WHEN 1 THEN ... ELSE ... END CASE;</code> or searched <code>CASE WHEN cond THEN ...</code>. With no match and no ELSE it raises <code>CASE_NOT_FOUND</code> (unlike SQL’s CASE, which returns NULL).</li><li><code>LOOP ... EXIT WHEN cond; END LOOP;</code> · <code>WHILE cond LOOP</code> · <code>FOR i IN 1..10 [BY 2] LOOP</code> · <code>FOR i IN REVERSE 10..1 LOOP</code></li><li><code>FOR r IN SELECT ... LOOP</code> — iterate query rows (fetched in batches via a cursor, so it is memory-safe).</li><li><code>FOREACH x IN ARRAY arr LOOP</code> — iterate an array.</li><li><code>CONTINUE [WHEN ...]</code>, and labels <code>&lt;&lt;outer&gt;&gt;</code> with <code>EXIT outer</code> for nested loops.</li></ul>',
          code: `DO $$
DECLARE
  r      record;
  v_tag  text;
  v_sum  numeric := 0;
BEGIN
  FOR r IN SELECT id, total FROM orders ORDER BY id LOOP
    CONTINUE WHEN r.total < 20;
    v_sum := v_sum + r.total;
  END LOOP;
  RAISE NOTICE 'sum of orders >= 20: %', v_sum;

  FOREACH v_tag IN ARRAY ARRAY['postgres', 'sql', 'mvcc'] LOOP
    RAISE NOTICE 'tag: %', v_tag;
  END LOOP;
END;
$$;`,
          out: `NOTICE:  sum of orders >= 20: 154.00
NOTICE:  tag: postgres
NOTICE:  tag: sql
NOTICE:  tag: mvcc
DO`,
          tip: 'A loop that updates one row at a time is often 10–100× slower than a single set-based <code>UPDATE ... FROM</code>. Use loops for control logic, not for bulk data changes.',
        },
        {
          h: 'RAISE, ASSERT and exception handling',
          p: '<p><code>RAISE level \'format with %\', args [USING option = value, ...]</code>. Levels: <code>DEBUG</code>, <code>LOG</code>, <code>INFO</code>, <code>NOTICE</code>, <code>WARNING</code>, <code>EXCEPTION</code> (the only one that aborts). Options: <code>MESSAGE</code>, <code>DETAIL</code>, <code>HINT</code>, <code>ERRCODE</code> (condition name or 5-char SQLSTATE), <code>COLUMN</code>, <code>CONSTRAINT</code>, <code>TABLE</code>. <code>ASSERT cond, \'msg\'</code> is for internal sanity checks.</p><p>Catch errors with an <code>EXCEPTION</code> section: <code>WHEN unique_violation THEN</code>, <code>WHEN SQLSTATE \'23505\'</code>, <code>WHEN OTHERS</code>. Inside a handler <code>SQLSTATE</code> and <code>SQLERRM</code> describe the error, <code>GET STACKED DIAGNOSTICS</code> gives detail and context, and a bare <code>RAISE;</code> re-throws.</p><p>When an error is caught, everything the block did is <b>rolled back</b> (the block runs as a subtransaction), but the outer transaction continues.</p>',
          code: `CREATE OR REPLACE FUNCTION safe_signup(p_email text)
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  v_detail text;
BEGIN
  INSERT INTO subscribers (email) VALUES (p_email);
  RETURN 'created';
EXCEPTION
  WHEN unique_violation THEN
    RETURN 'already registered';
  WHEN check_violation OR not_null_violation THEN
    GET STACKED DIAGNOSTICS v_detail = MESSAGE_TEXT;
    RAISE WARNING 'invalid signup: %', v_detail;
    RETURN 'invalid';
END;
$$;`,
          tip: 'An EXCEPTION block costs a subtransaction every time the block is entered. Do not wrap the body of a hot loop in one; and more than 64 open subtransactions per transaction can hurt performance on busy servers and replicas. For “insert unless it exists”, <code>ON CONFLICT</code> is cheaper.',
        },
        {
          h: 'Dynamic SQL: EXECUTE with format() and USING',
          p: '<p>Static SQL in PL/pgSQL is parsed once and its plan cached. When a <b>table or column name</b> is only known at run time, build the statement as a string and run it with <code>EXECUTE</code>. Do it safely:</p><ul><li><b>Identifiers</b> (schema, table, column names) → <code>format(\'%I\', name)</code>. Quoted when needed, so <code>Order Items</code> or a malicious <code>x; DROP TABLE y</code> become harmless quoted names.</li><li><b>Values</b> → placeholders <code>$1, $2</code> plus <code>USING val1, val2</code>. Values are sent separately, typed, never parsed as SQL.</li><li><b>Values that must be embedded in the text</b> (DDL and utility commands, which do not accept parameters, e.g. partition bounds, <code>SET</code>) → <code>format(\'%L\', val)</code>.</li><li><code>EXECUTE ... INTO var</code> captures a result; <code>RETURN QUERY EXECUTE ... USING ...</code> returns rows.</li></ul><p><b>Never</b> concatenate input into SQL: <code>\'... WHERE name = \'\'\' || p_name || \'\'\'\'</code> is an injection waiting to happen.</p>',
          code: `CREATE OR REPLACE FUNCTION count_rows(p_schema text, p_table text, p_status text DEFAULT NULL)
RETURNS bigint
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  v_count bigint;
BEGIN
  IF p_status IS NULL THEN
    EXECUTE format('SELECT count(*) FROM %I.%I', p_schema, p_table)
      INTO v_count;
  ELSE
    EXECUTE format('SELECT count(*) FROM %I.%I WHERE status = $1', p_schema, p_table)
      INTO v_count
      USING p_status;                       -- value bound, not spliced
  END IF;
  RETURN v_count;
END;
$$;

SELECT count_rows('public', 'tickets', 'open');

-- DDL cannot take $1 parameters: use %L for the literal values
DO $$
DECLARE
  d date := date_trunc('month', now())::date;
BEGIN
  EXECUTE format(
    'CREATE TABLE IF NOT EXISTS %I PARTITION OF measurements FOR VALUES FROM (%L) TO (%L)',
    'measurements_' || to_char(d, 'YYYY_MM'), d, (d + interval '1 month')::date);
END;
$$;`,
          tip: 'Debug dynamic SQL by printing it first: <code>RAISE NOTICE \'%\', format(...);</code>. <code>EXECUTE</code> re-plans the statement on every run — fine for admin tasks, worth knowing in hot paths.',
        },
        {
          h: 'Returning rows: RETURN QUERY and RETURN NEXT',
          p: '<p>For <code>RETURNS TABLE</code> / <code>SETOF</code> functions, <code>RETURN QUERY select</code> appends a query’s rows to the result; <code>RETURN NEXT</code> appends one row (the current values of the OUT columns, or a given value). The function finishes with a final <code>RETURN;</code> (optional at the end).</p><p><b>Name clash trap:</b> the column names in <code>RETURNS TABLE (customer_id int, ...)</code> are variables inside the function. If a query also mentions a column <code>customer_id</code>, PL/pgSQL raises <i>column reference "customer_id" is ambiguous</i>. Qualify columns with a table alias (best), rename the output columns, or add <code>#variable_conflict use_column</code>.</p>',
          code: `CREATE OR REPLACE FUNCTION big_customers(p_min numeric)
RETURNS TABLE (customer_id int, lifetime numeric)
LANGUAGE plpgsql STABLE
AS $$
BEGIN
  RETURN QUERY
    SELECT o.customer_id, sum(o.total)      -- qualified: no ambiguity
    FROM orders o
    GROUP BY o.customer_id
    HAVING sum(o.total) >= p_min;

  -- add a synthetic "total" row with RETURN NEXT
  customer_id := NULL;
  SELECT sum(o.total) INTO lifetime FROM orders o;
  RETURN NEXT;
END;
$$;

SELECT * FROM big_customers(50);`,
          out: ` customer_id | lifetime
-------------+----------
           1 |    70.00
           2 |    99.00
             |   169.00
(3 rows)`,
        },
        {
          h: 'DO blocks, plan caching and tooling',
          p: '<ul><li><code>DO $$ ... $$;</code> runs an anonymous PL/pgSQL block once — no parameters, no return value. Perfect for migrations and admin scripts (grant on every table, create next month’s partitions).</li><li><b>Plan caching:</b> static statements in a function are prepared on first use per session. After five executions Postgres may switch to a <i>generic</i> plan (see <code>plan_cache_mode</code>) — usually good, occasionally a cause of “fast in psql, slow in the function”.</li><li><b>Lint:</b> the <code>plpgsql_check</code> extension finds typos, unused variables and type problems that otherwise appear only at run time (PL/pgSQL checks only syntax at CREATE time).</li><li>Other languages exist: <code>plpython3u</code>, <code>plperl</code>, <code>plv8</code> (JavaScript), <code>pljava</code> — “u” means untrusted (superuser only).</li></ul>',
          code: `-- grant SELECT on every table in a schema to a reporting role
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN SELECT schemaname, tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('GRANT SELECT ON %I.%I TO %I', r.schemaname, r.tablename, 'reporting');
    RAISE NOTICE 'granted on %.%', r.schemaname, r.tablename;
  END LOOP;
END;
$$;`,
        },
      ],
      gotchas: [
        '<code>SELECT ... INTO v</code> silently takes the first row and ignores the rest; with no rows it sets <code>v</code> to NULL without error. Use <code>INTO STRICT</code> when exactly one row is expected.',
        'Output column names of <code>RETURNS TABLE</code> and parameter names are variables: an unqualified column with the same name gives “column reference is ambiguous”. Prefix parameters (<code>p_</code>, <code>v_</code>) and alias tables.',
        'Building SQL with <code>||</code> and user input is SQL injection. Use <code>%I</code> for identifiers, <code>USING</code> for values, <code>%L</code> only where parameters are impossible.',
        'Errors in PL/pgSQL bodies (misspelled columns, wrong types) appear only when that line runs — CREATE FUNCTION checks syntax, not semantics. Test every branch or use plpgsql_check.',
        'A <code>WHEN OTHERS THEN NULL</code> handler swallows every error, including bugs — and rolls back what the block did, silently.',
      ],
      tryit: [
        { task: 'Write a function <code>fizzbuzz(n int)</code> returning <code>SETOF text</code> using a FOR loop, CASE and RETURN NEXT.', sol: `CREATE OR REPLACE FUNCTION fizzbuzz(n int) RETURNS SETOF text
LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN
  FOR i IN 1..n LOOP
    RETURN NEXT CASE
      WHEN i % 15 = 0 THEN 'FizzBuzz'
      WHEN i % 3  = 0 THEN 'Fizz'
      WHEN i % 5  = 0 THEN 'Buzz'
      ELSE i::text
    END;
  END LOOP;
END;
$$;
SELECT * FROM fizzbuzz(15);` },
        { task: 'Write a function <code>max_id(p_table text)</code> that returns <code>max(id)</code> from any table in <code>public</code>, using EXECUTE with %I safely. Call it with a table name containing a space.', sol: `CREATE OR REPLACE FUNCTION max_id(p_table text) RETURNS bigint
LANGUAGE plpgsql STABLE AS $$
DECLARE v bigint;
BEGIN
  EXECUTE format('SELECT max(id) FROM public.%I', p_table) INTO v;
  RETURN v;
END;
$$;
CREATE TABLE "order items" (id bigint);
SELECT max_id('order items');` },
        { task: 'Write a DO block that tries to insert a duplicate primary key, catches <code>unique_violation</code>, and prints SQLSTATE and SQLERRM.', sol: `CREATE TABLE IF NOT EXISTS demo_pk (id int PRIMARY KEY);
INSERT INTO demo_pk VALUES (1) ON CONFLICT DO NOTHING;
DO $$
BEGIN
  INSERT INTO demo_pk VALUES (1);
EXCEPTION WHEN unique_violation THEN
  RAISE NOTICE 'caught % : %', SQLSTATE, SQLERRM;
END;
$$;` },
      ],
      quiz: [
        { q: 'Which format() placeholder should hold a table name in dynamic SQL?', opts: ['%s', '%L', '%I', '$1'], a: 2, why: '<code>%I</code> quotes identifiers. <code>$1</code> placeholders (with USING) only work for values, never for table or column names.' },
        { q: 'Best way to pass a user-supplied value into EXECUTE?', opts: ['Concatenate with ||', 'format(\'%s\')', 'A $1 placeholder plus USING', 'quote_ident()'], a: 2, why: 'With USING the value is bound as a parameter: typed, never parsed as SQL. %L is the fallback for statements that cannot take parameters (DDL).' },
        { q: 'SELECT name INTO v FROM users WHERE id = 42 finds no row. What happens (no STRICT)?', opts: ['Error NO_DATA_FOUND', 'v becomes NULL and FOUND is false', 'The function returns', 'v keeps its old value and FOUND is true'], a: 1, why: 'Without STRICT, zero rows sets the target to NULL and FOUND to false. With STRICT it raises NO_DATA_FOUND.' },
        { q: 'What happens to changes made inside a BEGIN ... EXCEPTION ... END block when an error is caught?', opts: ['They are kept', 'They are rolled back; the outer transaction continues', 'The whole transaction aborts', 'They are committed'], a: 1, why: 'The block runs as a subtransaction. Catching the error rolls back to the block start, and execution continues in the handler.' },
      ],
      keywords: ['PL/pgSQL', 'DECLARE', '%ROWTYPE', 'RAISE', 'EXCEPTION', 'EXECUTE format', 'USING', 'RETURN QUERY', 'DO block', 'FOUND'],
      docs: [
        ['PL/pgSQL', 'https://www.postgresql.org/docs/current/plpgsql.html'],
        ['Executing dynamic commands', 'https://www.postgresql.org/docs/current/plpgsql-statements.html#PLPGSQL-STATEMENTS-EXECUTING-DYN'],
        ['Errors and messages', 'https://www.postgresql.org/docs/current/plpgsql-errors-and-messages.html'],
      ],
      related: ['functions-sql', 'triggers', 'procedures-transactions', 'strings-regex'],
    },

    // ───────────────────────────── code: procedures-transactions
    {
      id: 'procedures-transactions',
      stage: 'code',
      level: 2,
      e: '📦',
      title: 'Procedures — CALL, and COMMIT/ROLLBACK inside server-side code',
      one: 'A procedure (PG 11+) is like a function that you CALL instead of SELECT, returns no value, and — unlike a function — may COMMIT or ROLLBACK in the middle of its work.',
      why: 'Long maintenance jobs (purge a billion old rows, backfill a column) must commit in batches so they do not hold locks for hours, bloat the table, or lose everything on an error at 99%. Procedures let that loop live in the database instead of a cron script.',
      analogy: { e: '🚚', t: 'A function is a single delivery: everything arrives together or nothing does. A procedure is a moving company making several trips — each trip (COMMIT) is final, even if the truck breaks down on the next one.' },
      sections: [
        {
          h: 'CREATE PROCEDURE and CALL',
          p: '<p><code>CREATE [OR REPLACE] PROCEDURE name(params) LANGUAGE ... AS $$ ... $$;</code> and run it with <code>CALL name(args);</code>. Procedures have no <code>RETURNS</code> clause and no volatility labels. They can be written in SQL (including <code>BEGIN ATOMIC</code>) or PL/pgSQL.</p><p>To hand values back, use <code>INOUT</code> (and, since PG 14, <code>OUT</code>) parameters: <code>CALL</code> then returns a single result row. Pass <code>NULL</code> for those arguments.</p>',
          code: `CREATE TABLE accounts (id int PRIMARY KEY, balance numeric(12,2) NOT NULL CHECK (balance >= 0));
INSERT INTO accounts VALUES (1, 500), (2, 100);

CREATE OR REPLACE PROCEDURE transfer(p_from int, p_to int, p_amount numeric,
                                     INOUT p_new_from_balance numeric DEFAULT NULL)
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE accounts SET balance = balance - p_amount WHERE id = p_from
  RETURNING balance INTO p_new_from_balance;
  UPDATE accounts SET balance = balance + p_amount WHERE id = p_to;
END;
$$;

CALL transfer(1, 2, 50);`,
          out: ` p_new_from_balance
--------------------
             450.00
(1 row)`,
        },
        {
          h: 'Transaction control: batch processing with COMMIT',
          p: '<p>Inside a procedure (or a <code>DO</code> block) you can write <code>COMMIT</code> and <code>ROLLBACK</code>. A new transaction starts automatically right after. <code>COMMIT AND CHAIN</code> starts the next one with the same characteristics (e.g. isolation level).</p><p>The classic use is deleting or updating in batches: each batch commits, releasing row locks and letting autovacuum reclaim space, and an error only loses the current batch.</p>',
          code: `CREATE OR REPLACE PROCEDURE purge_old_logs(p_batch int DEFAULT 10000)
LANGUAGE plpgsql
AS $$
DECLARE
  v_deleted bigint;
  v_total   bigint := 0;
BEGIN
  LOOP
    DELETE FROM app_logs
    WHERE id IN (
      SELECT id FROM app_logs
      WHERE logged_at < now() - interval '90 days'
      ORDER BY id
      LIMIT p_batch
    );
    GET DIAGNOSTICS v_deleted = ROW_COUNT;
    v_total := v_total + v_deleted;
    COMMIT;                                   -- batch is now permanent
    RAISE NOTICE 'deleted % (total %)', v_deleted, v_total;
    EXIT WHEN v_deleted < p_batch;
  END LOOP;
END;
$$;

CALL purge_old_logs(5000);`,
          out: `NOTICE:  deleted 5000 (total 5000)
NOTICE:  deleted 5000 (total 10000)
NOTICE:  deleted 1834 (total 11834)
CALL`,
          tip: 'Each batch is its own transaction, so <code>now()</code> is re-evaluated per batch. If the cutoff must be fixed for the whole job, compute it once into a variable before the loop.',
        },
        {
          h: 'The rules of transaction control',
          p: '<p>COMMIT/ROLLBACK work only when the procedure controls the transaction:</p><ul><li><code>CALL</code> must be executed at the <b>top level</b> — not inside an explicit <code>BEGIN ... COMMIT</code> block, and not from inside a function or a <code>SELECT</code>. Otherwise: <i>invalid transaction termination</i>. Nested <code>CALL</code>/<code>DO</code> chains are fine.</li><li>Not inside a block that has an <code>EXCEPTION</code> section (that block is a subtransaction): <i>cannot commit while a subtransaction is active</i>.</li><li>Not in <code>SECURITY DEFINER</code> procedures or procedures with a <code>SET</code> clause.</li><li><b>Drivers:</b> many client libraries open a transaction automatically (psycopg’s default, JDBC with autocommit off). The CALL then runs inside a transaction block and the COMMIT fails. Switch the connection to autocommit for that call.</li></ul>',
          code: `BEGIN;
CALL purge_old_logs();
-- ERROR:  invalid transaction termination
ROLLBACK;`,
        },
        {
          h: 'Functions vs procedures',
          p: '<ul><li><b>Call style</b> — function: <code>SELECT f(x)</code>, usable anywhere an expression is (WHERE, indexes, views, generated columns). Procedure: only <code>CALL p(x)</code>.</li><li><b>Result</b> — function returns a value or a set of rows. Procedure returns nothing, except a single row of OUT/INOUT parameters.</li><li><b>Transactions</b> — a function always runs inside the caller’s transaction and can never commit. A procedure called at top level can commit and roll back.</li><li><b>Attributes</b> — functions have volatility, STRICT, PARALLEL, COST/ROWS; procedures do not.</li><li><b>Not available in either</b>: autonomous transactions (Oracle’s <code>PRAGMA AUTONOMOUS_TRANSACTION</code>, e.g. an error log that survives a rollback). Workarounds use <code>dblink</code> or the <code>pg_background</code> extension to run SQL in a separate session.</li></ul>',
          tip: 'Choose a <b>function</b> when you need a value inside a query. Choose a <b>procedure</b> for jobs and workflows — especially ones that should commit as they go.',
        },
      ],
      gotchas: [
        '“invalid transaction termination” — the CALL ran inside a transaction block (explicit BEGIN, a function, or a driver that is not in autocommit mode).',
        '“cannot commit while a subtransaction is active” — you used COMMIT inside a BEGIN … EXCEPTION … END block. Move the error handling into a nested block that does not contain the COMMIT.',
        'You cannot <code>SELECT my_procedure()</code> or use a procedure in an expression; and you cannot CALL a function.',
        'After COMMIT inside a loop, variables keep their values but locks and snapshots are released — another session may have changed the data you read earlier.',
      ],
      tryit: [
        { task: 'Create the <code>accounts</code> table and <code>transfer</code> procedure, CALL it, then try to overdraw an account and observe that the CHECK constraint rolls back the whole CALL.', sol: `CALL transfer(2, 1, 1000);
-- ERROR: new row for relation "accounts" violates check constraint "accounts_balance_check"
SELECT * FROM accounts;   -- unchanged` },
        { task: 'Write a procedure that inserts 5 rows into a table, committing after each, then rolls back a sixth. Check which rows survive.', sol: `CREATE TABLE steps (n int);
CREATE OR REPLACE PROCEDURE demo_commits()
LANGUAGE plpgsql AS $$
BEGIN
  FOR i IN 1..5 LOOP
    INSERT INTO steps VALUES (i);
    COMMIT;
  END LOOP;
  INSERT INTO steps VALUES (6);
  ROLLBACK;
END;
$$;
CALL demo_commits();
SELECT * FROM steps;   -- 1..5` },
        { task: 'Wrap <code>CALL demo_commits();</code> in <code>BEGIN; ... ROLLBACK;</code> and read the error message.', sol: `BEGIN;
CALL demo_commits();   -- ERROR: invalid transaction termination
ROLLBACK;` },
      ],
      quiz: [
        { q: 'Which can execute COMMIT in its body?', opts: ['A STABLE function', 'Any function', 'A procedure invoked with CALL at top level', 'A trigger function'], a: 2, why: 'Only procedures (and DO blocks) invoked outside an explicit transaction block can control transactions. Functions always run inside the caller’s transaction.' },
        { q: 'How does a procedure return values to the caller?', opts: ['RETURNS clause', 'RETURN NEXT', 'OUT / INOUT parameters, returned as one row by CALL', 'It cannot'], a: 2, why: 'Procedures have no return type. OUT (PG 14+) and INOUT parameters come back as a single result row.' },
        { q: 'Your Python app runs CALL purge() and gets “invalid transaction termination”. Likely cause?', opts: ['The procedure is STABLE', 'The driver opened a transaction implicitly (autocommit off)', 'COMMIT is misspelled', 'Procedures need superuser'], a: 1, why: 'Many drivers wrap statements in a transaction by default. Enable autocommit for that connection or call.' },
        { q: 'Why delete old rows in committed batches instead of one huge DELETE?', opts: ['Batches use less CPU in total', 'Shorter transactions: fewer long-held locks, vacuum can reclaim space sooner, and an error loses only one batch', 'DELETE has a row limit', 'Indexes are skipped'], a: 1, why: 'A single giant transaction holds locks and old row versions until it ends, causes replication lag spikes, and is all-or-nothing.' },
      ],
      keywords: ['CREATE PROCEDURE', 'CALL', 'COMMIT', 'ROLLBACK', 'COMMIT AND CHAIN', 'INOUT', 'batch processing', 'invalid transaction termination'],
      docs: [
        ['CREATE PROCEDURE', 'https://www.postgresql.org/docs/current/sql-createprocedure.html'],
        ['Transaction management in PL/pgSQL', 'https://www.postgresql.org/docs/current/plpgsql-transactions.html'],
      ],
      related: ['functions-sql', 'plpgsql', 'transactions-isolation', 'vacuum'],
      ver: 'PG 11+',
    },

    // ───────────────────────────── code: triggers
    {
      id: 'triggers',
      stage: 'code',
      level: 2,
      e: '🪤',
      title: 'Triggers — run code automatically on INSERT, UPDATE, DELETE (and DDL)',
      one: 'A trigger attaches a function to a table so it runs automatically before, after or instead of data changes, either once per row or once per statement.',
      why: 'Some rules must hold no matter which app, script or person changes the data: stamp <code>updated_at</code>, write an audit trail, keep a denormalised counter in sync, block an illegal state change. Triggers enforce these in one place — but used carelessly they hide logic and slow bulk writes.',
      analogy: { e: '🚪', t: 'A motion-sensor light by a door: nobody has to remember to switch it on — it fires every time someone walks through. Handy, until it fires a thousand times while you carry in a thousand boxes.' },
      sections: [
        {
          h: 'The moving parts',
          p: '<p>A trigger has two pieces: a <b>trigger function</b> (<code>RETURNS trigger</code>, usually PL/pgSQL) and the <b>trigger</b> that binds it to a table.</p><p><code>CREATE [OR REPLACE] TRIGGER name {BEFORE | AFTER | INSTEAD OF} {INSERT | UPDATE [OF col, ...] | DELETE | TRUNCATE} [OR ...] ON table [REFERENCING ...] FOR EACH {ROW | STATEMENT} [WHEN (condition)] EXECUTE FUNCTION fn(args)</code></p><ul><li><b>BEFORE ROW</b> — can inspect and <b>modify</b> <code>NEW</code> before it is written. Return <code>NEW</code> to continue, <code>NULL</code> to silently skip this row (return <code>OLD</code> for DELETE).</li><li><b>AFTER ROW</b> — sees the final row; return value ignored. Use for side effects: audit rows, notifications, updating other tables.</li><li><b>FOR EACH STATEMENT</b> — runs once per statement, even if 0 rows changed.</li><li><b>INSTEAD OF</b> — on views only: do the write yourself.</li><li><code>WHEN (...)</code> — cheap filter evaluated before the function is called.</li></ul><p>Inside the function: <code>NEW</code>, <code>OLD</code> (NULL when not applicable), <code>TG_OP</code> (<code>\'INSERT\'</code>/<code>\'UPDATE\'</code>/<code>\'DELETE\'</code>/<code>\'TRUNCATE\'</code>), <code>TG_TABLE_NAME</code>, <code>TG_TABLE_SCHEMA</code>, <code>TG_WHEN</code>, <code>TG_LEVEL</code>, <code>TG_ARGV[]</code>. Several triggers on the same event fire in <b>alphabetical order by name</b>.</p>',
        },
        {
          h: 'Example: keep updated_at current',
          p: '<p>A <code>DEFAULT now()</code> only fills <code>created_at</code> on insert. For <code>updated_at</code> you need a BEFORE UPDATE trigger. One generic function can serve every table. The <code>WHEN</code> clause skips no-op updates so the timestamp only moves when something really changed.</p>',
          code: `CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;                 -- BEFORE trigger: the (modified) row to write
END;
$$;

CREATE TABLE products (
  id         int PRIMARY KEY,
  name       text NOT NULL,
  price      numeric(10,2) NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER products_set_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW
  WHEN (OLD.* IS DISTINCT FROM NEW.*)
  EXECUTE FUNCTION set_updated_at();

INSERT INTO products VALUES (1, 'Mug', 10.00, '2025-01-01');
UPDATE products SET price = 12.00 WHERE id = 1 RETURNING price, updated_at > '2025-01-01' AS bumped;`,
          out: ` price | bumped
-------+--------
 12.00 | t
(1 row)`,
        },
        {
          h: 'Example: a generic audit log',
          p: '<p>An AFTER ROW trigger can write every change into an audit table. <code>to_jsonb(OLD)</code> / <code>to_jsonb(NEW)</code> capture whole rows without listing columns, so the same function works on any table.</p>',
          code: `CREATE TABLE audit_log (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  table_name text        NOT NULL,
  op         text        NOT NULL,
  row_id     text,
  old_row    jsonb,
  new_row    jsonb,
  changed_by text        NOT NULL DEFAULT current_user,
  changed_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION audit_row() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO audit_log (table_name, op, row_id, old_row, new_row)
  VALUES (TG_TABLE_SCHEMA || '.' || TG_TABLE_NAME, TG_OP,
          coalesce(NEW.id, OLD.id)::text,       -- NEW is NULL on DELETE, OLD on INSERT
          to_jsonb(OLD), to_jsonb(NEW));
  RETURN NULL;                                  -- ignored for AFTER triggers
END;
$$;

CREATE TRIGGER products_audit
  AFTER INSERT OR UPDATE OR DELETE ON products
  FOR EACH ROW EXECUTE FUNCTION audit_row();

UPDATE products SET price = 14.00 WHERE id = 1;
SELECT op, row_id, old_row->>'price' AS old_price, new_row->>'price' AS new_price
FROM audit_log;`,
          out: `   op   | row_id | old_price | new_price
--------+--------+-----------+-----------
 UPDATE | 1      | 12.00     | 14.00
(1 row)`,
          tip: 'For serious auditing also consider the <code>pgaudit</code> extension (statement-level logging) or change data capture via logical decoding — they cannot be bypassed by disabling a trigger.',
        },
        {
          h: 'Statement triggers with transition tables',
          p: '<p>A row trigger runs once per row: an UPDATE of 1 million rows means 1 million function calls. An <b>AFTER ... FOR EACH STATEMENT</b> trigger with <b>transition tables</b> (PG 10+) runs once and sees all changed rows as two tables you can query with set-based SQL — far faster for bulk changes.</p><p><code>REFERENCING OLD TABLE AS o NEW TABLE AS n</code>. OLD TABLE is available for UPDATE/DELETE, NEW TABLE for INSERT/UPDATE. Transition tables are not allowed with column lists (<code>UPDATE OF</code>) or INSTEAD OF triggers.</p>',
          code: `CREATE TABLE price_history (
  product_id int, old_price numeric, new_price numeric,
  changed_at timestamptz DEFAULT now()
);

CREATE OR REPLACE FUNCTION log_price_changes() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO price_history (product_id, old_price, new_price)
  SELECT o.id, o.price, n.price
  FROM old_rows o JOIN new_rows n USING (id)
  WHERE o.price IS DISTINCT FROM n.price;
  RETURN NULL;
END;
$$;

CREATE TRIGGER products_price_history
  AFTER UPDATE ON products
  REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows
  FOR EACH STATEMENT
  EXECUTE FUNCTION log_price_changes();

UPDATE products SET price = price * 1.1;   -- one trigger call, however many rows`,
        },
        {
          h: 'Event triggers: reacting to DDL',
          p: '<p>Event triggers fire on database-wide events rather than table rows: <code>ddl_command_start</code>, <code>ddl_command_end</code>, <code>sql_drop</code>, <code>table_rewrite</code>, and <code>login</code> (PG 17+). The function <code>RETURNS event_trigger</code>; helper functions like <code>pg_event_trigger_ddl_commands()</code> and <code>pg_event_trigger_dropped_objects()</code> say what happened. Creating them requires superuser.</p><p>Uses: log all schema changes, block <code>DROP TABLE</code> in production, auto-grant privileges on newly created tables.</p>',
          code: `CREATE OR REPLACE FUNCTION log_ddl() RETURNS event_trigger
LANGUAGE plpgsql AS $$
DECLARE r record;
BEGIN
  FOR r IN SELECT * FROM pg_event_trigger_ddl_commands() LOOP
    RAISE NOTICE 'DDL: % on %', r.command_tag, r.object_identity;
  END LOOP;
END;
$$;
CREATE EVENT TRIGGER log_ddl ON ddl_command_end EXECUTE FUNCTION log_ddl();

CREATE OR REPLACE FUNCTION no_drops() RETURNS event_trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'DROP is disabled on this database (%)', tg_tag;
END;
$$;
CREATE EVENT TRIGGER no_drops ON ddl_command_start
  WHEN TAG IN ('DROP TABLE', 'DROP SCHEMA')
  EXECUTE FUNCTION no_drops();`,
        },
        {
          h: 'Pitfalls and operations',
          p: '<ul><li><b>Hidden behaviour.</b> Developers reading app code do not see triggers. Name them clearly, keep them small, and document them. <code>\\d table</code> lists a table’s triggers.</li><li><b>Bulk loads.</b> <code>COPY</code> and multi-row INSERTs fire row triggers for every row. For one-off loads: <code>ALTER TABLE t DISABLE TRIGGER trigger_name</code> (or <code>USER</code> for all non-internal ones) and re-enable afterwards. <code>DISABLE TRIGGER ALL</code> also disables foreign-key checks and needs superuser.</li><li><b>Recursion.</b> A trigger that updates its own table fires itself again. Guard with a <code>WHEN</code> clause or <code>pg_trigger_depth()</code>.</li><li><b>TRUNCATE</b> does not fire DELETE triggers — add an <code>ON TRUNCATE ... FOR EACH STATEMENT</code> trigger if you must know.</li><li><b>Upserts:</b> <code>INSERT ... ON CONFLICT DO UPDATE</code> fires BEFORE INSERT row triggers for every proposed row, then UPDATE triggers for conflicting ones.</li><li><b>Replication/restore:</b> with <code>session_replication_role = replica</code> (used by logical replication apply), ordinary triggers do not fire. Use <code>ALTER TABLE ... ENABLE ALWAYS TRIGGER</code> for ones that must.</li><li>Partitioned tables: row triggers created on the parent are cloned to every partition.</li></ul>',
        },
      ],
      gotchas: [
        'Returning <code>NULL</code> from a BEFORE ROW trigger silently skips the row — no error, the INSERT just reports <code>INSERT 0 0</code>.',
        'Modifying <code>NEW</code> in an AFTER trigger does nothing; the row is already written. Use BEFORE for changes to the row itself.',
        'Triggers fire in alphabetical order by name, not creation order. Prefix names (<code>a10_</code>, <code>a20_</code>) if order matters.',
        'Row triggers make bulk writes much slower. Prefer statement triggers with transition tables for audit/aggregation of big changes.',
        'An exception in any trigger aborts the whole statement — including the change that fired it.',
      ],
      tryit: [
        { task: 'Create <code>products</code> and the <code>set_updated_at</code> trigger. Update a row twice: once changing nothing (<code>SET price = price</code>), once changing the price. When does <code>updated_at</code> move?', sol: `UPDATE products SET price = price WHERE id = 1 RETURNING updated_at;   -- unchanged (WHEN filtered it)
UPDATE products SET price = 20 WHERE id = 1 RETURNING updated_at;      -- moves` },
        { task: 'Write a BEFORE INSERT trigger that lower-cases and trims an <code>email</code> column on a <code>users</code> table.', sol: `CREATE OR REPLACE FUNCTION normalize_email() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.email := lower(trim(NEW.email));
  RETURN NEW;
END;
$$;
CREATE TRIGGER users_normalize_email
  BEFORE INSERT OR UPDATE OF email ON users
  FOR EACH ROW EXECUTE FUNCTION normalize_email();` },
        { task: 'Write a trigger that prevents deleting products that still have a price above 0, raising a clear error.', sol: `CREATE OR REPLACE FUNCTION forbid_delete_priced() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.price > 0 THEN
    RAISE EXCEPTION 'cannot delete product % while it has a price', OLD.id
      USING HINT = 'Set price to 0 first.';
  END IF;
  RETURN OLD;     -- allow the delete
END;
$$;
CREATE TRIGGER products_forbid_delete
  BEFORE DELETE ON products
  FOR EACH ROW EXECUTE FUNCTION forbid_delete_priced();` },
      ],
      quiz: [
        { q: 'Which trigger type can change the values about to be inserted?', opts: ['AFTER ROW', 'BEFORE ROW', 'AFTER STATEMENT', 'Event trigger'], a: 1, why: 'Only BEFORE ROW triggers can modify <code>NEW</code> (and return it) before the row is written.' },
        { q: 'A BEFORE INSERT row trigger returns NULL. What happens?', opts: ['The row is inserted with NULLs', 'An error is raised', 'The row is silently skipped', 'The trigger is disabled'], a: 2, why: 'Returning NULL from a BEFORE ROW trigger cancels the operation for that row, without an error.' },
        { q: 'What do transition tables give a statement-level trigger?', opts: ['Access to other databases', 'All old/new rows affected by the statement, queryable as tables', 'A way to modify NEW', 'Automatic retries'], a: 1, why: '<code>REFERENCING OLD TABLE AS ... NEW TABLE AS ...</code> exposes the full set of changed rows once per statement.' },
        { q: 'Which event fires an event trigger?', opts: ['A row UPDATE', 'A DDL command such as CREATE TABLE', 'A SELECT', 'A NOTIFY'], a: 1, why: 'Event triggers react to DDL (ddl_command_start/end, sql_drop, table_rewrite) and, since PG 17, logins.' },
      ],
      keywords: ['CREATE TRIGGER', 'BEFORE', 'AFTER', 'INSTEAD OF', 'NEW', 'OLD', 'TG_OP', 'transition tables', 'event trigger', 'audit log'],
      docs: [
        ['Triggers', 'https://www.postgresql.org/docs/current/triggers.html'],
        ['CREATE TRIGGER', 'https://www.postgresql.org/docs/current/sql-createtrigger.html'],
        ['Event triggers', 'https://www.postgresql.org/docs/current/event-triggers.html'],
      ],
      related: ['plpgsql', 'generated-columns', 'listen-notify', 'replication-logical'],
    },

    // ───────────────────────────── code: listen-notify
    {
      id: 'listen-notify',
      stage: 'code',
      level: 2,
      e: '📣',
      title: 'LISTEN / NOTIFY — lightweight pub/sub inside Postgres',
      one: 'NOTIFY sends a short message on a named channel, and every session that has run LISTEN on that channel receives it once the sending transaction commits.',
      why: 'Apps often need a nudge when data changes: invalidate a cache, wake up a job worker, push an update to a dashboard. LISTEN/NOTIFY does this with no extra infrastructure — as long as you respect that it is a doorbell, not a mailbox.',
      analogy: { e: '🔔', t: 'A doorbell: whoever is home hears it ring. If nobody is home, the ring is gone forever — so the parcel itself (the data) must be left somewhere safe, like a table.' },
      sections: [
        {
          h: 'The basics',
          p: '<ul><li><code>LISTEN channel;</code> — subscribe this session. <code>UNLISTEN channel;</code> / <code>UNLISTEN *;</code> to stop. <code>pg_listening_channels()</code> lists subscriptions.</li><li><code>NOTIFY channel [, \'payload\'];</code> — send. The payload is an optional string.</li><li><code>SELECT pg_notify(\'channel\', payload);</code> — the function form: use it when the channel or payload is computed (in triggers, with parameters).</li></ul><p>In psql, notifications are printed after the next command you run in the listening session.</p>',
          code: `-- session A
LISTEN order_events;

-- session B
NOTIFY order_events, 'order 42 paid';
SELECT pg_notify('order_events', json_build_object('id', 43, 'status', 'paid')::text);

-- session A (run any command, e.g. SELECT 1;)`,
          out: `Asynchronous notification "order_events" with payload "order 42 paid" received from server process with PID 52311.
Asynchronous notification "order_events" with payload "{"id" : 43, "status" : "paid"}" received from server process with PID 52311.`,
        },
        {
          h: 'Delivery semantics — read this before relying on it',
          p: '<ul><li><b>Transactional:</b> notifications are sent only when the sending transaction <b>commits</b>; a rollback discards them. Listeners get them between their own transactions.</li><li><b>De-duplicated:</b> within one transaction, identical channel + payload pairs are delivered once.</li><li><b>Ordered:</b> in send order within a transaction; transactions are delivered in commit order.</li><li><b>Not durable:</b> no listener connected = message lost. A listener that disconnects (deploy, network blip) misses everything sent meanwhile. No acknowledgements, no replay.</li><li><b>Small:</b> the payload must be shorter than 8000 bytes. Send an id, not the row.</li><li><b>Bounded queue:</b> pending notifications share an 8 GB queue. A listener stuck in a long transaction stops the queue from draining; when it fills, transactions that NOTIFY fail at commit. Watch <code>pg_notification_queue_usage()</code>.</li><li><b>Primary only:</b> you cannot LISTEN on a hot standby; notifications are not replicated.</li></ul>',
          tip: 'The robust pattern: <b>the table is the truth, the notification is a hint.</b> On startup and on every reconnect, the listener re-reads the table for anything it missed; while connected, NOTIFY just tells it to look now instead of polling every second.',
        },
        {
          h: 'Use case: cache invalidation from a trigger',
          p: '<p>Fire a notification whenever a product changes; every app server listening invalidates its local cache entry. The trigger means it works no matter who changed the row.</p>',
          code: `CREATE OR REPLACE FUNCTION notify_product_change() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM pg_notify(
    'product_changed',
    json_build_object('op', TG_OP, 'id', coalesce(NEW.id, OLD.id))::text
  );
  RETURN NULL;
END;
$$;

CREATE TRIGGER products_notify
  AFTER INSERT OR UPDATE OR DELETE ON products
  FOR EACH ROW EXECUTE FUNCTION notify_product_change();`,
        },
        {
          h: 'Listening from an application',
          p: '<p>A listener needs a <b>dedicated, long-lived connection</b> that stays in LISTEN mode. Every driver exposes notifications as events or a blocking wait. Example with node-postgres:</p>',
          code: `const { Client } = require('pg');

async function main() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  await client.query('LISTEN product_changed');

  client.on('notification', (msg) => {
    const { op, id } = JSON.parse(msg.payload);
    cache.delete('product:' + id);
  });

  client.on('error', () => process.exit(1));   // let the supervisor restart and re-sync
}
main();`,
          lang: 'text',
          tip: 'Through PgBouncer in <b>transaction</b> pooling mode, LISTEN does not work (the session is handed to someone else after each transaction). Send NOTIFY through the pool if you like, but connect listeners directly to Postgres (or via a session-mode pool).',
        },
        {
          h: 'Good fits and bad fits',
          p: '<p><b>Good:</b> cache invalidation, waking job workers that then claim work with <code>SELECT ... FOR UPDATE SKIP LOCKED</code>, live dashboards and WebSocket fan-out, “reload config” signals between services.</p><p><b>Not a fit:</b> anything that must not be lost (use a queue table or a real broker), high-volume event streams (use logical decoding / CDC tools like Debezium, or Kafka), large payloads. Under very high NOTIFY rates, commit throughput suffers because committing transactions that sent notifications are serialised on a global lock.</p>',
        },
      ],
      gotchas: [
        'Channel names are identifiers: <code>NOTIFY OrderEvents</code> is folded to <code>orderevents</code>, but <code>pg_notify(\'OrderEvents\', ...)</code> uses the exact string. Mixing them means listeners never hear anything. Use lower-case names.',
        'Notifications sent inside a transaction that rolls back are never delivered — and messages are not delivered until commit, so a long transaction delays them.',
        'If no session is listening at the moment of commit, the message is simply dropped.',
        'The payload limit is just under 8000 bytes; big JSON payloads raise “payload string too long”.',
        'Listeners behind PgBouncer transaction pooling silently receive nothing.',
      ],
      tryit: [
        { task: 'Open two psql sessions. LISTEN in one, NOTIFY with a payload from the other, then run <code>SELECT 1;</code> in the first to see it.', sol: `-- session A
LISTEN demo;
-- session B
NOTIFY demo, 'hello from B';
-- session A
SELECT 1;` },
        { task: 'Prove notifications are transactional: in session B, NOTIFY inside a transaction and ROLLBACK; then do the same with COMMIT.', sol: `-- session B
BEGIN; NOTIFY demo, 'rolled back'; ROLLBACK;   -- A receives nothing
BEGIN; NOTIFY demo, 'committed';   COMMIT;     -- A receives this one` },
        { task: 'Send the same notification three times in one transaction and two different ones; count what the listener receives.', sol: `BEGIN;
NOTIFY demo, 'same'; NOTIFY demo, 'same'; NOTIFY demo, 'same';
NOTIFY demo, 'different 1'; NOTIFY demo, 'different 2';
COMMIT;
-- listener receives 3 notifications: 'same' once, plus the two different ones` },
      ],
      quiz: [
        { q: 'When is a NOTIFY delivered to listeners?', opts: ['Immediately when executed', 'When the sending transaction commits', 'At the next checkpoint', 'When the listener polls the table'], a: 1, why: 'NOTIFY is transactional: queued until commit, discarded on rollback.' },
        { q: 'Your listener restarts for a deploy. What happens to notifications sent while it was down?', opts: ['They are queued for it', 'They are lost', 'They are written to a table', 'They are replayed from WAL'], a: 1, why: 'There is no durability or replay. Re-read your source-of-truth table after reconnecting.' },
        { q: 'Why use pg_notify() instead of NOTIFY in a trigger?', opts: ['It is faster', 'It accepts the channel and payload as expressions/parameters', 'It is durable', 'NOTIFY is deprecated'], a: 1, why: 'NOTIFY takes a literal channel name and literal payload; pg_notify is a normal function, so computed values work.' },
        { q: 'What should a notification payload usually contain?', opts: ['The full changed row as JSON', 'An identifier (and maybe the operation), so the receiver can fetch fresh data', 'Binary data', 'Nothing; payloads are not allowed'], a: 1, why: 'Payloads are limited to under 8000 bytes and may be stale by the time they are read; send ids and let the receiver query.' },
      ],
      keywords: ['LISTEN', 'NOTIFY', 'pg_notify', 'UNLISTEN', 'payload', 'pub/sub', 'cache invalidation', 'pg_notification_queue_usage'],
      docs: [
        ['NOTIFY', 'https://www.postgresql.org/docs/current/sql-notify.html'],
        ['LISTEN', 'https://www.postgresql.org/docs/current/sql-listen.html'],
      ],
      related: ['triggers', 'queue-skip-locked', 'connection-pooling', 'app-integration'],
    },

    // ───────────────────────────── code: extensions
    {
      id: 'extensions',
      stage: 'code',
      level: 1,
      e: '🧩',
      title: 'Extensions — adding features with CREATE EXTENSION',
      one: 'An extension is a packaged bundle of types, functions, operators and index methods that you install into a database with CREATE EXTENSION.',
      why: 'Extensibility is Postgres’s superpower: PostGIS, pgvector, TimescaleDB, pg_stat_statements and dozens of built-in “contrib” modules turn one database into a geo store, vector DB, time-series engine or monitoring tool. Knowing how extensions are installed, upgraded and secured is basic operational hygiene.',
      analogy: { e: '🔌', t: 'Apps on a phone: the phone (Postgres) ships with core features, and you install apps (extensions) for maps, cameras or games. The app store (your package manager or cloud provider) decides which apps are available.' },
      sections: [
        {
          h: 'Two steps: files on the server, then CREATE EXTENSION',
          p: '<ol><li><b>Make the files available</b> on the database server. The <b>contrib</b> modules ship with Postgres (in the main package on most PGDG builds; a separate <code>postgresql-contrib</code> package on some distros). Third-party ones come from your package manager, e.g. <code>apt install postgresql-17-pgvector</code>, or from the image/cloud provider.</li><li><b>Install into each database</b> that needs it: <code>CREATE EXTENSION [IF NOT EXISTS] name [SCHEMA s] [VERSION v] [CASCADE];</code> (<code>CASCADE</code> also installs required extensions).</li></ol><p>Extensions are <b>per database</b>. Their objects are tracked as a unit: <code>pg_dump</code> emits just <code>CREATE EXTENSION</code>, and <code>DROP EXTENSION</code> removes everything it created.</p>',
          code: `SELECT name, default_version, installed_version, comment
FROM pg_available_extensions
WHERE name IN ('pg_trgm', 'pgcrypto', 'vector')
ORDER BY name;

CREATE EXTENSION IF NOT EXISTS pgcrypto;
\\dx`,
          out: `   name   | default_version | installed_version |                              comment
----------+-----------------+-------------------+-------------------------------------------------------------------
 pg_trgm  | 1.6             | 1.6               | text similarity measurement and index searching based on trigrams
 pgcrypto | 1.3             |                   | cryptographic functions
 vector   | 0.8.0           |                   | vector data type and ivfflat and hnsw access methods
(3 rows)`,
        },
        {
          h: 'Extensions that need shared_preload_libraries',
          p: '<p>Some extensions hook into the server itself (shared memory, background workers, the executor) and must be loaded at server start: <code>pg_stat_statements</code>, <code>pg_cron</code>, <code>timescaledb</code>, <code>pg_partman</code>’s background worker, <code>pgaudit</code>. Add them to <code>shared_preload_libraries</code>, <b>restart</b>, then run <code>CREATE EXTENSION</code>.</p><p>A few modules are libraries only, with no CREATE EXTENSION at all — e.g. <code>auto_explain</code>, loaded via <code>shared_preload_libraries</code>, <code>session_preload_libraries</code> or <code>LOAD \'auto_explain\'</code>.</p>',
          code: `SHOW shared_preload_libraries;
-- careful: this REPLACES the whole list, so include what is already there
ALTER SYSTEM SET shared_preload_libraries = 'pg_stat_statements,pg_cron';
-- restart the server (e.g. sudo systemctl restart postgresql), then:
CREATE EXTENSION pg_stat_statements;`,
        },
        {
          h: 'A tour of useful contrib modules',
          p: '<ul><li><b>Performance &amp; diagnostics:</b> <code>pg_stat_statements</code> (query stats), <code>auto_explain</code>, <code>pg_buffercache</code> (what is in shared buffers), <code>pgstattuple</code> (bloat), <code>pg_prewarm</code>, <code>pg_visibility</code>, <code>pg_walinspect</code> (PG 15+), <code>amcheck</code> (index corruption checks).</li><li><b>Text &amp; search:</b> <code>pg_trgm</code> (fuzzy/LIKE indexing), <code>unaccent</code>, <code>fuzzystrmatch</code> (levenshtein, soundex), <code>citext</code> (case-insensitive text).</li><li><b>Types &amp; indexing:</b> <code>hstore</code> (key/value), <code>ltree</code> (tree paths), <code>intarray</code>, <code>cube</code>/<code>earthdistance</code>, <code>btree_gist</code>/<code>btree_gin</code>, <code>bloom</code>.</li><li><b>Security &amp; ids:</b> <code>pgcrypto</code> (hashing, encryption), <code>uuid-ossp</code> (rarely needed now: <code>gen_random_uuid()</code> is built in since PG 13, and <code>uuidv7()</code> since PG 18).</li><li><b>Integration:</b> <code>postgres_fdw</code>, <code>file_fdw</code>, <code>dblink</code>, <code>tablefunc</code> (crosstab).</li></ul><p>Popular third-party: PostGIS, pgvector, TimescaleDB, Citus, pg_cron, pg_partman, pg_repack, pg_hint_plan, pgaudit.</p>',
        },
        {
          h: 'Versions and upgrades',
          p: '<p>An extension has its own version, separate from Postgres. Installing a newer package puts new files on disk, but each database keeps the old version until you run <code>ALTER EXTENSION name UPDATE [TO \'version\']</code>, which runs the upgrade scripts.</p><ul><li><code>pg_available_extension_versions</code> shows every version available.</li><li>Before a major upgrade with <code>pg_upgrade</code>, the same extensions must be installed in the new version’s binaries.</li><li>After upgrading, check <code>installed_version</code> vs <code>default_version</code> for each database.</li></ul>',
          code: `SELECT name, installed_version, default_version
FROM pg_available_extensions
WHERE installed_version IS NOT NULL
  AND installed_version <> default_version;

ALTER EXTENSION pg_trgm UPDATE;
ALTER EXTENSION vector  UPDATE TO '0.8.0';`,
        },
        {
          h: 'Who may install: trusted extensions and security',
          p: '<p>Historically only superusers could run CREATE EXTENSION. Since <b>PG 13</b>, extensions marked <b>trusted</b> (for example <code>pgcrypto</code>, <code>pg_trgm</code>, <code>hstore</code>, <code>citext</code>, <code>btree_gist</code>, <code>unaccent</code>) can be installed by any role with <code>CREATE</code> privilege on the database. Untrusted ones (file access, server programs, foreign connections) still need a superuser.</p><p>Managed services (RDS, Cloud SQL, Azure, Supabase…) give you an allow-list and a special admin role instead of superuser.</p><p>Security: an extension can run C code inside the server with full access to its memory and files. Install only from trusted sources, keep them updated, and consider installing into a dedicated schema (<code>CREATE SCHEMA extensions; CREATE EXTENSION citext SCHEMA extensions;</code>). PG 18 adds <code>extension_control_path</code> to load extensions from extra directories (handy in containers).</p>',
          code: `SELECT name, version, trusted, superuser
FROM pg_available_extension_versions
WHERE name IN ('pgcrypto', 'file_fdw', 'pg_trgm', 'postgres_fdw')
ORDER BY name, version DESC;`,
        },
      ],
      gotchas: [
        '“could not open extension control file …” means the package is not installed on the server. CREATE EXTENSION cannot download anything.',
        'Extensions are per database: installing pg_trgm in <code>app_dev</code> does nothing for <code>app_prod</code> on the same server.',
        '<code>DROP EXTENSION ... CASCADE</code> also drops everything that depends on it — including table <b>columns</b> of its types (e.g. citext or vector columns) and indexes.',
        '<code>ALTER SYSTEM SET shared_preload_libraries = \'x\'</code> replaces the whole list; forgetting an existing entry can disable monitoring or even stop the server from starting cleanly.',
        'Upgrading the package does not upgrade the extension inside databases — run <code>ALTER EXTENSION ... UPDATE</code>.',
      ],
      tryit: [
        { task: 'List all extensions available on your server and those installed in your current database.', sol: `SELECT name, default_version, installed_version FROM pg_available_extensions ORDER BY name;
\\dx` },
        { task: 'Install <code>pgcrypto</code> and hash a password with bcrypt, then verify it.', sol: `CREATE EXTENSION IF NOT EXISTS pgcrypto;
SELECT crypt('s3cret', gen_salt('bf')) AS hash;   -- store this
-- verify: crypt(input, stored_hash) = stored_hash
SELECT crypt('s3cret', h) = h AS ok
FROM (SELECT crypt('s3cret', gen_salt('bf')) AS h) t;` },
        { task: 'Install <code>citext</code> into a dedicated schema and use it for a case-insensitive unique email column.', sol: `CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS citext SCHEMA extensions;
CREATE TABLE members (email extensions.citext UNIQUE);
INSERT INTO members VALUES ('Ana@Example.com');
INSERT INTO members VALUES ('ana@example.com');   -- duplicate key error` },
      ],
      quiz: [
        { q: 'You installed the pgvector package on the server. What else is needed before using the vector type in database app?', opts: ['Nothing', 'CREATE EXTENSION vector; in that database', 'A server restart only', 'pg_upgrade'], a: 1, why: 'Packages put files on disk; CREATE EXTENSION installs the objects into a specific database.' },
        { q: 'Which extension must be listed in shared_preload_libraries?', opts: ['pg_trgm', 'citext', 'pg_stat_statements', 'hstore'], a: 2, why: 'pg_stat_statements needs shared memory allocated at server start. The others are plain SQL/C objects loaded on demand.' },
        { q: 'What does “trusted” mean for an extension (PG 13+)?', opts: ['It is signed by the PostgreSQL project', 'Non-superusers with CREATE privilege on the database may install it', 'It cannot contain C code', 'It runs in a sandbox'], a: 1, why: 'Trusted extensions are deemed safe for non-superusers to install; untrusted ones still require superuser.' },
        { q: 'After upgrading the pg_trgm package, how do you upgrade it inside a database?', opts: ['DROP and CREATE EXTENSION', 'ALTER EXTENSION pg_trgm UPDATE', 'REINDEX DATABASE', 'It happens automatically'], a: 1, why: 'ALTER EXTENSION ... UPDATE runs the version upgrade scripts in place, keeping dependent objects.' },
      ],
      keywords: ['CREATE EXTENSION', 'pg_available_extensions', 'contrib', 'shared_preload_libraries', 'ALTER EXTENSION UPDATE', 'trusted extension', '\\dx'],
      docs: [
        ['CREATE EXTENSION', 'https://www.postgresql.org/docs/current/sql-createextension.html'],
        ['Additional supplied modules (contrib)', 'https://www.postgresql.org/docs/current/contrib.html'],
        ['Packaging related objects into an extension', 'https://www.postgresql.org/docs/current/extend-extensions.html'],
      ],
      related: ['popular-extensions', 'fdw', 'managed-postgres', 'pg-stat-statements'],
    },

    // ───────────────────────────── code: fdw
    {
      id: 'fdw',
      stage: 'code',
      level: 3,
      e: '🌉',
      title: 'Foreign data wrappers — query other databases and files as if they were tables',
      one: 'A foreign data wrapper (FDW) lets Postgres expose data that lives elsewhere — another Postgres, MySQL, Oracle, a CSV file — as foreign tables you can SELECT from, join and even write to.',
      why: 'Postgres cannot join across databases natively. FDWs fill the gap for reporting across services, migrating data from another engine, archiving old data to a cheaper server, or loading files — without building an ETL pipeline. The catch is performance: you must understand what gets “pushed down” to the remote side.',
      analogy: { e: '📞', t: 'A foreign table is a phone extension that forwards to another office. You dial it like any local number, but every call goes over the line — so ask precise questions (“just Q1 invoices”) rather than “read me everything”.' },
      sections: [
        {
          h: 'The four objects',
          p: '<ol><li><b>Wrapper</b> — the driver, installed as an extension: <code>postgres_fdw</code>, <code>file_fdw</code> (both contrib), or third-party ones such as <code>mysql_fdw</code>, <code>oracle_fdw</code>, <code>tds_fdw</code> (SQL Server), <code>sqlite_fdw</code>.</li><li><b>Server</b> — where the data lives: <code>CREATE SERVER ... FOREIGN DATA WRAPPER ... OPTIONS (host, port, dbname)</code>.</li><li><b>User mapping</b> — which remote credentials a local role uses: <code>CREATE USER MAPPING FOR role SERVER ... OPTIONS (user, password)</code>.</li><li><b>Foreign table</b> — a local table definition that proxies a remote table; create one by one or with <code>IMPORT FOREIGN SCHEMA</code>.</li></ol>',
          code: `CREATE EXTENSION IF NOT EXISTS postgres_fdw;

CREATE SERVER billing_srv
  FOREIGN DATA WRAPPER postgres_fdw
  OPTIONS (host 'billing-db.internal', port '5432', dbname 'billing');

CREATE USER MAPPING FOR app_user
  SERVER billing_srv
  OPTIONS (user 'billing_reader', password 'change-me');

CREATE SCHEMA billing;
IMPORT FOREIGN SCHEMA public LIMIT TO (invoices, payments)
  FROM SERVER billing_srv INTO billing;

-- now join local and remote data
SELECT c.name, sum(i.amount) AS billed
FROM customers c
JOIN billing.invoices i ON i.customer_id = c.id
WHERE i.issued_on >= date '2025-01-01'
GROUP BY c.name;`,
          tip: 'Grant <code>USAGE ON FOREIGN SERVER billing_srv</code> to roles that may create user mappings or foreign tables. Non-superusers must authenticate to the remote with a password (or, in PG 18, the <code>use_scram_passthrough</code> option), so the remote cannot be accessed as the local OS user.',
        },
        {
          h: 'Defining foreign tables by hand',
          p: '<p><code>IMPORT FOREIGN SCHEMA</code> copies definitions once — it does <b>not</b> follow later changes on the remote side. When the remote table changes, re-import (drop and import again) or <code>ALTER FOREIGN TABLE</code>. You can also declare tables manually, choosing local names and only the columns you need.</p>',
          code: `CREATE FOREIGN TABLE billing.recent_invoices (
  id          bigint,
  customer_id int,
  amount      numeric(12,2),
  issued_on   date
)
SERVER billing_srv
OPTIONS (schema_name 'public', table_name 'invoices');

ANALYZE billing.recent_invoices;   -- collect local statistics by sampling the remote table`,
        },
        {
          h: 'Pushdown: the key to performance',
          p: '<p><b>Pushdown</b> means sending work to the remote server instead of fetching rows and doing it locally. postgres_fdw can push down:</p><ul><li><code>WHERE</code> conditions that use built-in, immutable operators and functions;</li><li>joins between foreign tables on the <b>same</b> server;</li><li>aggregates, <code>ORDER BY</code> and <code>LIMIT</code> (PG 12+);</li><li>functions from extensions listed in the server’s <code>extensions</code> option (when installed on both sides).</li></ul><p>Not pushed: conditions with your own functions or volatile functions, and joins with <b>local</b> tables — Postgres pulls the remote rows and joins locally. Always check with <code>EXPLAIN (VERBOSE)</code> and look at <b>Remote SQL</b>.</p>',
          code: `EXPLAIN (VERBOSE, COSTS OFF)
SELECT customer_id, sum(amount)
FROM billing.invoices
WHERE issued_on >= date '2025-01-01'
GROUP BY customer_id;`,
          out: `                                                   QUERY PLAN
-----------------------------------------------------------------------------------------------------------------
 Foreign Scan
   Output: customer_id, (sum(amount))
   Relations: Aggregate on (billing.invoices)
   Remote SQL: SELECT customer_id, sum(amount) FROM public.invoices WHERE ((issued_on >= '2025-01-01'::date)) GROUP BY 1
(4 rows)`,
        },
        {
          h: 'Tuning options and writes',
          p: '<ul><li><code>use_remote_estimate \'true\'</code> (server or table) — ask the remote for cost estimates; better plans for complex queries, at the cost of extra round trips.</li><li><code>fetch_size</code> (default 100) — rows per round trip when reading; raise it for big scans.</li><li><code>batch_size</code> (PG 14+) — rows per remote INSERT for bulk writes.</li><li><code>async_capable \'true\'</code> (PG 14+) — scan several foreign partitions in parallel under an Append.</li><li>Writes: postgres_fdw supports <code>INSERT</code>, <code>UPDATE</code>, <code>DELETE</code> and (PG 14+) <code>TRUNCATE</code> on foreign tables (<code>updatable</code>/<code>truncatable</code> options can turn them off).</li><li>Connections are cached per session: see <code>postgres_fdw_get_connections()</code>, close with <code>postgres_fdw_disconnect_all()</code> (PG 14+).</li></ul><p><b>Transactions:</b> the remote transaction commits when the local one commits, but this is <b>not</b> two-phase commit — a crash at the wrong moment can commit one side and not the other. Remote work runs in REPEATABLE READ (or SERIALIZABLE if the local transaction is).</p>',
          code: `ALTER SERVER billing_srv OPTIONS (ADD fetch_size '5000', ADD use_remote_estimate 'true');
ALTER FOREIGN TABLE billing.invoices OPTIONS (ADD batch_size '1000');`,
        },
        {
          h: 'file_fdw: query a CSV in place',
          p: '<p><code>file_fdw</code> reads a file <b>on the database server</b> (not your laptop) as a read-only table, using the same options as <code>COPY</code>. Requires superuser or the <code>pg_read_server_files</code> role. Handy for recurring imports: query, validate and upsert from it with plain SQL. The <code>program</code> option reads a command’s output instead (needs <code>pg_execute_server_program</code>).</p>',
          code: `CREATE EXTENSION IF NOT EXISTS file_fdw;
CREATE SERVER files FOREIGN DATA WRAPPER file_fdw;

CREATE FOREIGN TABLE import_users (email text, full_name text, signed_up date)
  SERVER files
  OPTIONS (filename '/var/lib/postgresql/import/users.csv', format 'csv', header 'true');

INSERT INTO users (email, name, created_at)
SELECT lower(email), full_name, signed_up
FROM import_users
WHERE email LIKE '%@%'
ON CONFLICT (email) DO NOTHING;`,
        },
        {
          h: 'Use cases and limits',
          p: '<p><b>Use cases:</b> cross-database reporting (Postgres has no native cross-database queries), migrating from MySQL/Oracle/SQL Server (pull data with the matching FDW), archiving old partitions to another server (a foreign table can be a partition), loading files, simple sharding experiments.</p><p><b>Limits:</b> every query pays network latency; un-pushed filters can drag whole tables across the network; planner estimates are weak without <code>ANALYZE</code> or remote estimates; credentials live in the catalog (visible to superusers via <code>pg_user_mappings</code>); remote schema changes are not tracked. For continuous replication of data between databases, logical replication is usually the better tool. <code>dblink</code> is an older alternative for ad-hoc remote queries as strings.</p>',
        },
      ],
      gotchas: [
        'A filter using your own function (or a non-immutable built-in) is applied locally after fetching <b>every</b> remote row. Check <code>Remote SQL</code> in <code>EXPLAIN VERBOSE</code>.',
        'Joining a foreign table to a local table cannot be pushed down: Postgres fetches the remote rows (possibly all of them) and joins locally.',
        'Foreign table definitions do not follow remote schema changes; an added or renamed remote column surfaces as errors or missing data until you re-import.',
        'Local COMMIT and remote COMMIT are not atomic together. Do not rely on postgres_fdw for cross-server money movements.',
        'file_fdw paths are on the database server. On managed services file_fdw is usually unavailable.',
      ],
      tryit: [
        { task: 'Loop back to your own server: create a second database <code>remote_demo</code> with a table, then query it through postgres_fdw from your main database.', sol: `-- as a superuser
CREATE DATABASE remote_demo;
\\c remote_demo
CREATE TABLE invoices (id int, amount numeric);
INSERT INTO invoices VALUES (1, 10), (2, 25);
\\c postgres
CREATE EXTENSION IF NOT EXISTS postgres_fdw;
CREATE SERVER loopback FOREIGN DATA WRAPPER postgres_fdw
  OPTIONS (host 'localhost', dbname 'remote_demo');
CREATE USER MAPPING FOR CURRENT_USER SERVER loopback
  OPTIONS (user 'postgres', password 'your-password');
CREATE SCHEMA remote;
IMPORT FOREIGN SCHEMA public FROM SERVER loopback INTO remote;
SELECT * FROM remote.invoices;` },
        { task: 'Run EXPLAIN VERBOSE on a filtered and aggregated query against the foreign table and find the Remote SQL line.', sol: `EXPLAIN (VERBOSE, COSTS OFF)
SELECT sum(amount) FROM remote.invoices WHERE amount > 15;` },
        { task: 'Compare pushdown of a built-in condition vs a custom SQL function on the foreign table.', sol: `CREATE FUNCTION is_big(numeric) RETURNS boolean
LANGUAGE sql IMMUTABLE AS $$ SELECT $1 > 15 $$;
EXPLAIN (VERBOSE, COSTS OFF) SELECT * FROM remote.invoices WHERE amount > 15;   -- in Remote SQL
EXPLAIN (VERBOSE, COSTS OFF) SELECT * FROM remote.invoices WHERE is_big(amount); -- may be inlined; if not, a local Filter` },
      ],
      quiz: [
        { q: 'Which object stores the remote username and password for a local role?', opts: ['FOREIGN DATA WRAPPER', 'SERVER', 'USER MAPPING', 'FOREIGN TABLE'], a: 2, why: 'A user mapping links a local role to remote credentials for one foreign server.' },
        { q: 'How do you verify that a WHERE clause is executed on the remote server?', opts: ['Check pg_stat_activity', 'EXPLAIN (VERBOSE) and read the Remote SQL', 'It always is', 'Look at the server log'], a: 1, why: 'The Remote SQL line shows exactly what is sent; filters missing from it are applied locally.' },
        { q: 'After a column is added to a remote table, what happens to a foreign table created with IMPORT FOREIGN SCHEMA?', opts: ['It updates automatically', 'Nothing — re-import or ALTER FOREIGN TABLE to add it', 'It is dropped', 'It becomes read-only'], a: 1, why: 'Imported definitions are a one-time snapshot of the remote schema.' },
        { q: 'Is a transaction that writes to a local table and a postgres_fdw foreign table atomic across both servers?', opts: ['Yes, via two-phase commit', 'No — remote commit happens at local commit but without 2PC, so a crash can leave them inconsistent', 'Writes to foreign tables are not allowed', 'Only in SERIALIZABLE'], a: 1, why: 'postgres_fdw coordinates commits on a best-effort basis; it does not use two-phase commit.' },
      ],
      keywords: ['postgres_fdw', 'file_fdw', 'CREATE SERVER', 'USER MAPPING', 'IMPORT FOREIGN SCHEMA', 'foreign table', 'pushdown', 'Remote SQL', 'SQL/MED'],
      docs: [
        ['postgres_fdw', 'https://www.postgresql.org/docs/current/postgres-fdw.html'],
        ['file_fdw', 'https://www.postgresql.org/docs/current/file-fdw.html'],
        ['Foreign data', 'https://www.postgresql.org/docs/current/ddl-foreign-data.html'],
      ],
      related: ['extensions', 'replication-logical', 'partitioning', 'popular-extensions'],
    },
  ]);
})(window.SD);
