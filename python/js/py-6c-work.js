// Stage 6 (continued) — Python at work: databases with sqlite3 (SQL basics, parameters, transactions).
(function (SD) {
  'use strict';
  const R = SD.pyR;
  SD.pyAdd([
    {
      id: 'sqlite', stage: 'work', e: '🗄️', level: 2,
      title: 'Databases with sqlite3: tables, SQL, safe queries',
      one: 'A database keeps data in <b>tables</b> and answers questions written in <b>SQL</b>. <code>sqlite3</code> comes with Python: the whole database is one file, with no server to install. Always pass values with <code>?</code> placeholders.',
      why: 'When a CSV gets big, or two scripts write at once, or you need “all orders of customers in Pune”, a database is the right tool. SQL is also asked in almost every data or backend interview — and SQLite is the easiest place to learn it.',
      remember: '<code>con.execute(sql, params)</code> runs SQL; loop over the result to get tuples. Use <code>?</code> for values — <b>never</b> f-strings. <code>with con:</code> commits on success and rolls back on error.',
      analogy: { e: '🗃️', t: 'A database is a filing cabinet with a very fast clerk. Tables are drawers, rows are cards, columns are the boxes on each card. SQL is the note you hand the clerk: “all cards in the orders drawer where qty is at least 3, biggest first”. You say <b>what</b> you want; the clerk decides <b>how</b> to find it.' },
      sections: [
        { h: 'Create a table, add rows, ask a question', p: '<code>":memory:"</code> makes a throw-away database in RAM — perfect for learning and tests. With a file name it is saved to disk.',
          code: R`
import sqlite3

con = sqlite3.connect(":memory:")            # a real app: sqlite3.connect("shop.db")
con.execute("CREATE TABLE orders (id INTEGER PRIMARY KEY, customer TEXT, product TEXT, qty INTEGER)")

rows = [("Asha", "pen", 10), ("Ben", "notebook", 2), ("Asha", "ink", 3), ("Chen", "pen", 5)]
con.executemany("INSERT INTO orders (customer, product, qty) VALUES (?, ?, ?)", rows)
con.commit()

for row in con.execute("SELECT id, customer, product FROM orders WHERE qty >= ?", (3,)):
    print(row)

count = con.execute("SELECT COUNT(*) FROM orders").fetchone()[0]
print("orders:", count)`, out: "(1, 'Asha', 'pen')\n(3, 'Asha', 'ink')\n(4, 'Chen', 'pen')\norders: 4",
          tip: '<code>INTEGER PRIMARY KEY</code> gives every row a unique id automatically. <code>fetchone()</code> returns one row; <code>fetchall()</code> a list of rows.' },
        { h: 'SQL in one playground', p: 'Two small tables: <b>customers</b> and <b>orders</b>. Pick a query to see its result and the Python that runs it. Then write your own SQL at the bottom.',
          widget: { id: 'sqlplay', title: 'Query the shop database', try: 'compare <b>JOIN</b> and <b>LEFT JOIN</b>: who appears only in one of them? Then write your own: <code>SELECT city, COUNT(*) FROM customers GROUP BY city</code>.' } },
        { h: 'Never build SQL with f-strings', p: 'If a value goes into the SQL text, a user can type SQL. This is <b>SQL injection</b> — one of the most common security holes. With <code>?</code> the value is always treated as data.',
          code: R`
import sqlite3

con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE users (name TEXT, is_admin INTEGER)")
con.executemany("INSERT INTO users VALUES (?, ?)", [("asha", 1), ("ben", 0)])

name = "nobody' OR '1'='1"                           # typed into a login form

unsafe = f"SELECT name FROM users WHERE name = '{name}'"
print("f-string:", con.execute(unsafe).fetchall())  # every user leaks!

safe = con.execute("SELECT name FROM users WHERE name = ?", (name,)).fetchall()
print("with ?:  ", safe)`, out: "f-string: [('asha',), ('ben',)]\nwith ?:   []",
          tip: 'Note the comma in <code>(name,)</code>: parameters must be a tuple, even for one value.' },
        { h: 'Rows as dicts', p: 'Set <code>row_factory = sqlite3.Row</code> and you can read columns by name — much clearer than <code>row[2]</code>.',
          code: R`
import sqlite3

con = sqlite3.connect(":memory:")
con.row_factory = sqlite3.Row
con.execute("CREATE TABLE products (sku TEXT, name TEXT, price REAL)")
con.execute("INSERT INTO products VALUES (?, ?, ?)", ("P1", "pen", 1.5))

row = con.execute("SELECT * FROM products").fetchone()
print(row["name"], row["price"])
print(dict(row))`, out: "pen 1.5\n{'sku': 'P1', 'name': 'pen', 'price': 1.5}" },
        { h: 'Transactions: all or nothing', p: 'Moving money is two updates. If the program crashes between them, money disappears. <code>with con:</code> wraps them in a <b>transaction</b>: both happen, or neither.',
          code: R`
import sqlite3

con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE accounts (name TEXT PRIMARY KEY, balance INTEGER)")
con.executemany("INSERT INTO accounts VALUES (?, ?)", [("asha", 100), ("ben", 20)])
con.commit()

def transfer(src, dst, amount, crash=False):
    try:
        with con:                                   # commit if OK, rollback on error
            con.execute("UPDATE accounts SET balance = balance - ? WHERE name = ?", (amount, src))
            if crash:
                raise RuntimeError("power cut!")
            con.execute("UPDATE accounts SET balance = balance + ? WHERE name = ?", (amount, dst))
    except RuntimeError as e:
        print("failed:", e)
    print(dict(con.execute("SELECT name, balance FROM accounts")))

transfer("asha", "ben", 30)
transfer("asha", "ben", 50, crash=True)`, out: "{'asha': 70, 'ben': 50}\nfailed: power cut!\n{'asha': 70, 'ben': 50}",
          tip: 'After the crash Asha still has 70: the half-done update was rolled back.' },
        { h: 'From SQLite to the real world', p: 'The SQL is almost the same in PostgreSQL, MySQL or SQL Server. For bigger apps people add a library: <b>SQLAlchemy</b> (works with any database) or an ORM that maps tables to classes. pandas can read a query straight into a DataFrame.',
          code: R`
import sqlite3
import pandas as pd

con = sqlite3.connect("shop.db")
df = pd.read_sql_query("SELECT product, SUM(qty) AS units FROM orders GROUP BY product", con)

# PostgreSQL with SQLAlchemy (python -m pip install sqlalchemy psycopg)
from sqlalchemy import create_engine, text
engine = create_engine("postgresql+psycopg://app:secret@db.example.com/shop")
with engine.connect() as conn:
    rows = conn.execute(text("SELECT * FROM orders WHERE qty >= :min"), {"min": 3}).all()`, norun: true },
      ],
      gotchas: [
        'Forgetting <code>con.commit()</code> (or <code>with con:</code>): your inserts vanish when the program ends.',
        'Building SQL with f-strings or <code>+</code> → SQL injection. Always use <code>?</code> placeholders.',
        'One value still needs a tuple: <code>(name,)</code>, not <code>(name)</code>.',
        'Comparing with NULL: use <code>IS NULL</code>, not <code>= NULL</code> (which is never true).',
        'SQLite is great for one app on one machine. Many users writing at once → use PostgreSQL or similar.',
      ],
      tryit: [
        { task: 'Create a table <code>notes(id INTEGER PRIMARY KEY, text TEXT)</code>, insert two notes, and print them ordered by id descending.', hint: 'ORDER BY id DESC', sol: 'import sqlite3\n\ncon = sqlite3.connect(":memory:")\ncon.execute("CREATE TABLE notes (id INTEGER PRIMARY KEY, text TEXT)")\ncon.executemany("INSERT INTO notes (text) VALUES (?)", [("buy milk",), ("call Ben",)])\nfor row in con.execute("SELECT id, text FROM notes ORDER BY id DESC"):\n    print(row)', lang: 'py' },
        { task: 'With the same table, update note 1 to “buy oat milk” using placeholders, then delete note 2. Print what is left.', sol: 'import sqlite3\n\ncon = sqlite3.connect(":memory:")\ncon.execute("CREATE TABLE notes (id INTEGER PRIMARY KEY, text TEXT)")\ncon.executemany("INSERT INTO notes (text) VALUES (?)", [("buy milk",), ("call Ben",)])\ncon.execute("UPDATE notes SET text = ? WHERE id = ?", ("buy oat milk", 1))\ncon.execute("DELETE FROM notes WHERE id = ?", (2,))\nprint(con.execute("SELECT * FROM notes").fetchall())', lang: 'py' },
        { task: 'Count customers per city in the playground data with <code>GROUP BY</code>.', sol: 'import sqlite3\n\ncon = sqlite3.connect(":memory:")\ncon.execute("CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT, city TEXT)")\ncon.executemany("INSERT INTO customers (name, city) VALUES (?, ?)", [("Asha", "Pune"), ("Ben", "Leeds"), ("Chen", "Pune"), ("Dana", "Oslo")])\nfor row in con.execute("SELECT city, COUNT(*) FROM customers GROUP BY city ORDER BY COUNT(*) DESC, city"):\n    print(row)', lang: 'py' },
      ],
      quiz: [
        { q: 'Which query is safe from SQL injection?', opts: ['con.execute("SELECT * FROM u WHERE name = ?", (name,))', 'con.execute(f"SELECT * FROM u WHERE name = \'{name}\'")', 'con.execute("SELECT * FROM u WHERE name = \'" + name + "\'")', 'All of them'], a: 0, why: 'Placeholders keep data and SQL separate.' },
        { q: 'You want customers <b>with no orders</b> to appear in the result. Which join?', opts: ['LEFT JOIN', 'JOIN', 'CROSS JOIN', 'No join is possible'], a: 0, why: 'LEFT JOIN keeps every row of the left table.' },
        { q: 'Filter <b>groups</b> (e.g. customers who spent more than 10) with…', opts: ['HAVING', 'WHERE', 'ORDER BY', 'LIMIT'], a: 0, why: 'WHERE works on rows before grouping; HAVING on groups after.' },
        { q: 'What does <code>with con:</code> do for an sqlite3 connection?', opts: ['Commits on success, rolls back on error', 'Closes the connection', 'Creates a new database', 'Nothing'], a: 0, why: 'It is a transaction, not a close.' },
      ],
      keywords: ['sqlite3', 'SQL', 'table', 'row', 'column', 'PRIMARY KEY', 'SELECT', 'WHERE', 'ORDER BY', 'GROUP BY', 'HAVING', 'JOIN', 'LEFT JOIN', 'placeholder ?', 'SQL injection', 'commit', 'transaction', 'sqlite3.Row'],
      docs: [['sqlite3 module', 'https://docs.python.org/3/library/sqlite3.html'], ['SQLite: SQL as understood by SQLite', 'https://www.sqlite.org/lang.html'], ['SQLBolt (interactive SQL lessons)', 'https://sqlbolt.com/']],
      related: ['csv-reports', 'context-managers', 'fastapi', 'dicts'],
    },
  ]);
})(window.SD);
