// Stage 6 — Python at work: calling web APIs (JSON, requests, status codes, retries), command-line scripts (argparse).
(function (SD) {
  'use strict';
  const R = SD.pyR;
  SD.pyAdd([
    // ------------------------------------------------------------------
    {
      id: 'apis', stage: 'work', e: '🌐', level: 2,
      title: 'Calling web APIs: JSON, requests, status codes',
      one: 'An API answers an HTTP request with a <b>status code</b> and usually <b>JSON</b>. In Python: <code>requests.get(url, timeout=10)</code>, check the status, then <code>r.json()</code> gives you dicts and lists.',
      why: 'Most work scripts talk to some service: Jira, Slack, a payment provider, your own backend. Doing it well means handling the bad days — slow servers, rate limits, expired tokens — not just the happy path.',
      remember: 'Always set <code>timeout=</code>. Call <code>r.raise_for_status()</code>. Retry only 429 and 5xx (with a wait). Keep tokens in environment variables, never in code.',
      analogy: { e: '🍽️', t: 'An API is a restaurant counter. You hand over an order slip (the request: what, where, which options). You get back a tray (the response) with a ticket on top: <b>200</b> “here is your food”, <b>404</b> “we don’t have that”, <b>429</b> “too many orders, come back in 3 minutes”, <b>500</b> “the kitchen is on fire”.' },
      sections: [
        { h: 'JSON ↔ Python', p: 'JSON is text. <code>json.loads</code> turns it into Python objects; <code>json.dumps</code> turns objects back into text. Note: JSON <code>true / null</code> become <code>True / None</code>.',
          code: R`
import json

text = '{"id": 7, "name": "Asha", "tags": ["admin", "ops"], "active": true, "manager": null}'
user = json.loads(text)                 # str → dict
print(user["name"], user["tags"][0], user["active"], user["manager"])

user["tags"].append("billing")
print(json.dumps(user, indent=2))       # dict → str`, out: 'Asha admin True None\n{\n  "id": 7,\n  "name": "Asha",\n  "tags": [\n    "admin",\n    "ops",\n    "billing"\n  ],\n  "active": true,\n  "manager": null\n}' },
        { h: 'A GET request with requests', p: '<code>requests</code> is the standard library-of-choice for HTTP (install it in your venv). This is the shape of almost every API call you will write.',
          code: R`
import requests                          # python -m pip install requests

r = requests.get("https://api.github.com/repos/python/cpython", timeout=10)
r.raise_for_status()                     # 4xx/5xx → raises requests.HTTPError
repo = r.json()                          # JSON text → dict
print(repo["full_name"], repo["stargazers_count"])
print(r.status_code, r.headers["Content-Type"])`, norun: true,
          tip: 'The browser playground has no internet access, so real requests do not run here. Copy this into a <code>.py</code> file on your machine to try it.' },
        { h: 'Query params, headers and POST', p: 'Pass <code>params=</code> instead of building the <code>?a=1&b=2</code> part by hand — requests encodes spaces and symbols for you. Send JSON with <code>json=</code>. Put tokens in <code>headers</code>.',
          code: R`
import os
import requests

API = "https://api.example.com"
headers = {"Authorization": f"Bearer {os.environ['API_TOKEN']}"}   # token from the environment

r = requests.get(f"{API}/orders", params={"status": "open", "q": "blue pen"}, headers=headers, timeout=10)
# GET https://api.example.com/orders?status=open&q=blue+pen

r = requests.post(f"{API}/orders", json={"item": "pen", "qty": 3}, headers=headers, timeout=10)
print(r.status_code)        # 201 Created
print(r.json()["id"])`, norun: true },
        { h: 'What params= does', p: 'This part runs here: the standard library builds the same query string that requests builds.',
          code: R`
from urllib.parse import urlencode

params = {"status": "open", "q": "blue pen", "page": 2}
print("https://api.example.com/orders?" + urlencode(params))`, out: 'https://api.example.com/orders?status=open&q=blue+pen&page=2' },
        { h: 'Good days and bad days', p: 'Pick what the (fake) server answers. The same <code>fetch_user</code> function handles each case — success, not found, rate limit, server errors, timeouts and a bad token.',
          widget: { id: 'httpsim', title: 'Status codes and retries', try: 'pick <b>429 then 200</b>: the wait comes from the server. Then <b>500, 503, 200</b>: the wait doubles. Which cases are <b>never</b> retried?' } },
        { h: 'Status codes in one table', p: '<b>2xx</b> success (200 OK, 201 Created, 204 No Content). <b>3xx</b> redirect (requests follows them). <b>4xx</b> your request is wrong: 400 bad data, 401 no/bad token, 403 not allowed, 404 not found, 409 conflict, 422 invalid fields, 429 slow down. <b>5xx</b> the server failed: 500, 502, 503, 504.',
          tip: 'Rule of thumb: retry <b>429 and 5xx</b> (and timeouts) a few times with a growing wait. Never retry other 4xx — the same request will fail the same way.' },
        { h: 'Many pages of results', p: 'APIs return big lists in <b>pages</b>. A generator hides the paging: the caller just loops over items. (The fake <code>get_page</code> stands in for <code>session.get(url, params={"page": n}).json()</code>.)',
          code: R`
PAGES = {1: {"items": ["a", "b"], "next": 2},
         2: {"items": ["c", "d"], "next": 3},
         3: {"items": ["e"], "next": None}}

def get_page(n):
    print("GET page", n)
    return PAGES[n]

def all_items():
    page = 1
    while page:
        data = get_page(page)
        yield from data["items"]
        page = data["next"]

for item in all_items():
    print(item, end=" ")`, out: 'GET page 1\na b GET page 2\nc d GET page 3\ne ',
          tip: 'For many calls to the same server use <code>with requests.Session() as s:</code> — it reuses the connection and keeps your headers.' },
      ],
      gotchas: [
        'No <code>timeout=</code> means requests may wait <b>forever</b> on a dead server. Always set one.',
        'A 404 or 500 does <b>not</b> raise by itself. Call <code>r.raise_for_status()</code> or check <code>r.status_code</code>.',
        '<code>r.json()</code> fails if the body is not JSON (an HTML error page, for example). Check the status first.',
        'Never paste API tokens into code or commit them. Read them with <code>os.environ["API_TOKEN"]</code> or a <code>.env</code> file that is in <code>.gitignore</code>.',
        'Retrying a POST can create the same order twice. Retry only safe calls, or use the API’s idempotency key.',
      ],
      tryit: [
        { task: 'Parse <code>\'[{"sku": "A1", "qty": 2}, {"sku": "B7", "qty": 5}]\'</code> and print the total quantity.', hint: 'json.loads then sum(...)', sol: 'import json\n\nrows = json.loads(\'[{"sku": "A1", "qty": 2}, {"sku": "B7", "qty": 5}]\')\nprint(sum(r["qty"] for r in rows))', lang: 'py' },
        { task: 'Write <code>should_retry(status)</code> that returns True for 429 and 500–599, False for everything else. Check 200, 404, 429, 503.', sol: 'def should_retry(status):\n    return status == 429 or 500 <= status <= 599\n\nprint([should_retry(s) for s in (200, 404, 429, 503)])', lang: 'py' },
        { task: 'Use <code>json.dumps(..., sort_keys=True)</code> to print <code>{"b": 1, "a": 2}</code> with sorted keys.', sol: 'import json\nprint(json.dumps({"b": 1, "a": 2}, sort_keys=True))', lang: 'py' },
      ],
      quiz: [
        { q: 'The API answers 404 for a user id. What should your code usually do?', opts: ['Treat it as “no such user” — do not retry', 'Retry 5 times', 'Crash the program', 'Wait and retry'], a: 0, why: '404 is a real answer; asking again gives the same answer.' },
        { q: 'Which responses are worth retrying after a wait?', opts: ['429 and 5xx', '400 and 401', 'Only 200', '404'], a: 0, why: 'Rate limits and server failures can go away; bad requests cannot.' },
        { q: 'What does <code>json.loads(\'{"ok": true}\')["ok"]</code> give?', opts: ['True', '"true"', 'true', '1'], a: 0, why: 'JSON true becomes Python True.' },
        { q: 'Where should an API token live?', opts: ['In an environment variable', 'In the code', 'In the URL', 'In a comment'], a: 0, why: 'Code is shared and committed; secrets must not be.' },
      ],
      keywords: ['API', 'HTTP', 'JSON', 'json.loads', 'json.dumps', 'requests', 'status code', 'raise_for_status', 'timeout', 'params', 'headers', 'Bearer token', '429', 'Retry-After', 'pagination', 'Session'],
      docs: [['requests: quickstart', 'https://requests.readthedocs.io/en/latest/user/quickstart/'], ['json module', 'https://docs.python.org/3/library/json.html'], ['MDN: HTTP status codes', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status']],
      related: ['dicts', 'exceptions', 'generators', 'async'],
    },
    // ------------------------------------------------------------------
    {
      id: 'cli', stage: 'work', e: '⌨️', level: 2,
      title: 'Command-line scripts: sys.argv, argparse, exit codes',
      one: 'A good script takes its inputs from the command line, not from editing the code. <code>argparse</code> reads <code>python report.py sales.csv --top 5</code>, checks the types, makes <code>--help</code>, and gives you <code>args.file</code>, <code>args.top</code>.',
      why: 'A script with options is a tool your whole team can use — and that cron, CI or a scheduler can run. Exit codes tell those tools whether it worked.',
      remember: 'Put the work in <code>main(argv=None)</code>, end the file with <code>if __name__ == "__main__": sys.exit(main())</code>. Exit code <b>0</b> = success, anything else = failure. Errors go to <code>stderr</code>.',
      analogy: { e: '☕', t: 'A coffee machine with buttons (options) beats one where you open the case and rewire it for every cup. <code>argparse</code> builds the buttons and the label on the front (<code>--help</code>), and refuses nonsense like “sugar: five-ish”.' },
      sections: [
        { h: 'What the script receives: sys.argv', p: '<code>sys.argv</code> is a list of strings: the script name, then every word you typed after it. Here we set it by hand to see what <code>python greet.py Asha --loud</code> gives you.',
          code: R`
import sys

sys.argv = ["greet.py", "Asha", "--loud"]     # what the terminal would pass
print(sys.argv)

name = sys.argv[1]
msg = f"Hello, {name}!"
print(msg.upper() if "--loud" in sys.argv else msg)`, out: "['greet.py', 'Asha', '--loud']\nHELLO, ASHA!",
          tip: 'Everything is a string — <code>"5"</code>, not 5. For more than one or two arguments, switch to argparse.' },
        { h: 'argparse: a real command line', p: 'Type a command or pick one. ▶ Run shows what your script would get — or the error and usage message argparse prints for you.',
          widget: { id: 'argplay', title: 'Try a command line', try: 'run <code>report sales.csv --top five</code>, then <code>report -h</code>. Notice the exit codes: 2 and 0.' } },
        { h: 'Common argument types', p: 'Positional arguments are required and come in order. Options start with <code>--</code> and can have defaults. <code>action="store_true"</code> makes an on/off flag. <code>nargs="+"</code> accepts one or more values.',
          code: R`
import argparse

p = argparse.ArgumentParser(prog="backup")
p.add_argument("folders", nargs="+", help="one or more folders")
p.add_argument("--keep", type=int, default=7, help="days to keep")
p.add_argument("--dry-run", action="store_true", help="only show what would happen")
p.add_argument("--level", choices=["fast", "best"], default="fast")

args = p.parse_args(["docs", "photos", "--keep", "30", "--dry-run"])
print(args.folders, args.keep, args.dry_run, args.level)`, out: "['docs', 'photos'] 30 True fast",
          tip: '<code>--dry-run</code> becomes <code>args.dry_run</code> (dash → underscore).' },
        { h: 'A complete script: main() and exit codes', p: 'Pass <code>argv</code> into <code>main()</code> so you can call it from tests. Return 0 for success and 1 for “nothing to do / failed”. Messages for humans go to <code>stderr</code>, data goes to <code>stdout</code>.',
          code: R`
import argparse, csv, io, sys

DATA = "region,amount\nnorth,120\nsouth,80\nnorth,50\neast,200\n"   # real script: open(args.file)

def main(argv=None):
    p = argparse.ArgumentParser(description="Total sales by region.")
    p.add_argument("--min", type=float, default=0, help="hide totals below this")
    args = p.parse_args(argv)

    totals = {}
    for row in csv.DictReader(io.StringIO(DATA)):
        totals[row["region"]] = totals.get(row["region"], 0) + float(row["amount"])
    shown = {r: t for r, t in sorted(totals.items()) if t >= args.min}
    if not shown:
        print(f"nothing above {args.min}", file=sys.stderr)
        return 1
    for region, total in shown.items():
        print(f"{region:6} {total:8.2f}")
    return 0

print("exit code:", main(["--min", "100"]))
print("exit code:", main(["--min", "500"]))

# The end of a real script file:
# if __name__ == "__main__":
#     sys.exit(main())`, out: 'east     200.00\nnorth    170.00\nexit code: 0\nnothing above 500.0\nexit code: 1' },
        { h: 'Subcommands: git-style tools', p: 'One tool, several actions: <code>todo add "buy milk"</code>, <code>todo done 3</code>. Each subcommand has its own arguments.',
          code: R`
import argparse

p = argparse.ArgumentParser(prog="todo")
sub = p.add_subparsers(dest="cmd", required=True)
add = sub.add_parser("add", help="add a task")
add.add_argument("text")
done = sub.add_parser("done", help="mark a task as done")
done.add_argument("number", type=int)

for line in (["add", "buy milk"], ["done", "3"]):
    print(p.parse_args(line))`, out: "Namespace(cmd='add', text='buy milk')\nNamespace(cmd='done', number=3)" },
        { h: 'Run it, check it, schedule it', p: 'The shell keeps the last exit code in <code>$?</code> (<code>$LASTEXITCODE</code> in PowerShell). <code>&&</code> runs the next command only on success — that is how CI and cron chain steps.',
          code: R`
python report.py sales.csv --top 5
echo $?                                   # 0 = it worked

python report.py missing.csv || echo "report failed"
python report.py sales.csv > top.txt      # stdout to a file; errors still show

# cron: every weekday at 07:30
30 7 * * 1-5  cd /srv/reports && .venv/bin/python report.py sales.csv --top 10`, lang: 'sh',
          tip: 'Want <code>report</code> as a real command? Add <code>[project.scripts] report = "report:main"</code> to <code>pyproject.toml</code> and <code>pip install -e .</code>' },
      ],
      gotchas: [
        'Every <code>sys.argv</code> value is a string. argparse converts with <code>type=int</code> / <code>type=float</code>.',
        'Code at the top level of a file runs on <code>import</code> too. Keep it inside <code>main()</code> behind <code>if __name__ == "__main__":</code>.',
        'argparse calls <code>sys.exit(2)</code> on bad input. In tests, catch it with <code>pytest.raises(SystemExit)</code>.',
        'Printing an error and still exiting with 0 makes cron and CI think everything is fine. Return a non-zero code.',
        'A path argument is relative to where the user <b>runs</b> the command, not where the script lives.',
      ],
      tryit: [
        { task: 'Make a parser with a positional <code>name</code> and an option <code>--times</code> (int, default 1). Parse <code>["Ben", "--times", "3"]</code> and print the name that many times.', hint: 'print((args.name + " ") * args.times)', sol: 'import argparse\n\np = argparse.ArgumentParser()\np.add_argument("name")\np.add_argument("--times", type=int, default=1)\nargs = p.parse_args(["Ben", "--times", "3"])\nfor _ in range(args.times):\n    print(args.name)', lang: 'py' },
        { task: 'Add a <code>-q / --quiet</code> flag (store_true). Parse <code>["-q"]</code> and print <code>args.quiet</code>.', sol: 'import argparse\n\np = argparse.ArgumentParser()\np.add_argument("-q", "--quiet", action="store_true")\nprint(p.parse_args(["-q"]).quiet)', lang: 'py' },
        { task: 'Catch the exit when <code>--times</code> gets <code>"x"</code>, and print the exit code.', sol: 'import argparse\n\np = argparse.ArgumentParser(prog="hi")\np.add_argument("--times", type=int)\ntry:\n    p.parse_args(["--times", "x"])\nexcept SystemExit as e:\n    print("exit code:", e.code)', lang: 'py' },
      ],
      quiz: [
        { q: 'For <code>python app.py a.csv --top 5</code>, what is <code>sys.argv[2]</code>?', opts: ['"--top"', '"5"', '"a.csv"', '5'], a: 0, why: 'argv[0] is app.py, argv[1] is a.csv, argv[2] is --top.' },
        { q: 'Which exit code means success?', opts: ['0', '1', '2', '-1'], a: 0, why: 'Zero = success. Any other number = some kind of failure.' },
        { q: 'How do you make an on/off flag like --verbose?', opts: ['action="store_true"', 'type=bool', 'nargs="?"', 'default="on"'], a: 0, why: 'type=bool is a trap: bool("False") is True.' },
        { q: 'Why write <code>def main(argv=None)</code> instead of reading sys.argv inside?', opts: ['So tests can call main with their own arguments', 'It runs faster', 'argparse needs it', 'To avoid imports'], a: 0, why: 'parse_args(None) reads sys.argv; tests pass a list.' },
      ],
      keywords: ['sys.argv', 'argparse', 'ArgumentParser', 'add_argument', 'positional', 'option', 'store_true', 'choices', 'nargs', 'subparsers', 'exit code', 'sys.exit', 'stderr', '__main__', 'cron'],
      docs: [['argparse tutorial', 'https://docs.python.org/3/howto/argparse.html'], ['sys.argv', 'https://docs.python.org/3/library/sys.html#sys.argv']],
      related: ['modules', 'files', 'testing', 'functions'],
    },
  ]);
})(window.SD);
