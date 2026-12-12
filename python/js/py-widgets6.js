// Python playgrounds (stage 5 end + stage 6 — Python at work): a pytest bug lab, an async timeline,
// an HTTP status simulator and an argparse command line. Expected outputs are computed here and
// checked against real Python (Pyodide) in the browser.
(function (SD) {
  'use strict';
  const { h, kit } = SD;
  const W = SD.pyWidgets;

  // ------------------------------------------------------------------
  // 1. Test lab: add bugs, see which pytest tests catch them
  // ------------------------------------------------------------------
  const TESTS = [
    ['test_ten_percent', 'apply_discount(50, 10) == 45', (b) => !b.a],
    ['test_rounding', 'apply_discount(9.99, 15) == 8.49', (b) => !b.a && !b.b],
    ['test_zero_percent', 'apply_discount(20, 0) == 20', () => true],
    ['test_too_big_raises', 'apply_discount(20, 150) raises ValueError', (b) => !b.c],
  ];
  SD.pyTestCode = (b) => {
    const check = b.c ? '    # (forgot the range check)\n' : '    if not 0 <= percent <= 100:\n        raise ValueError("percent must be 0-100")\n';
    const cut = b.a ? '    cut = price * percent              # BUG: forgot / 100\n' : '    cut = price * percent / 100\n';
    const ret = b.b ? '    return price - cut                 # BUG: forgot round()\n' : '    return round(price - cut, 2)\n';
    return `import pytest\n\ndef apply_discount(price, percent):\n${check}${cut}${ret}\ndef test_ten_percent():\n    assert apply_discount(50, 10) == 45\n\ndef test_rounding():\n    assert apply_discount(9.99, 15) == 8.49\n\ndef test_zero_percent():\n    assert apply_discount(20, 0) == 20\n\ndef test_too_big_raises():\n    with pytest.raises(ValueError):\n        apply_discount(20, 150)`;
  };
  SD.pyTestExpect = (b) => {
    const res = TESTS.map((t) => t[2](b));
    const fail = res.filter((x) => !x).length, pass = res.length - fail;
    return { res, dots: res.map((x) => (x ? '.' : 'F')).join(''), summary: (fail ? `${fail} failed, ` : '') + `${pass} passed` };
  };
  W.testrunner = (root) => {
    const b = { a: false, b: false, c: false };
    const grid = h('div', { class: 'py-tests' }), box = h('div'), note = h('div', { class: 'w-note' });
    function draw() {
      const E = SD.pyTestExpect(b);
      grid.innerHTML = '';
      TESTS.forEach(([name, what], i) => grid.append(h('div', { class: 'py-test ' + (E.res[i] ? 'good' : 'bad') }, h('b', null, (E.res[i] ? '✓ ' : '✗ ') + name), h('small', null, what))));
      grid.append(h('div', { class: 'py-test-sum ' + (E.res.every(Boolean) ? 'good' : 'bad') }, h('code', null, E.dots), ' ', E.summary));
      box.innerHTML = '';
      box.append(SD.pyCode(SD.pyTestCode(b), 'py', null, { pytest: true }));
      const n = [b.a, b.b, b.c].filter(Boolean).length;
      note.innerHTML = n === 0 ? 'All green. Now add a bug — a good test suite should turn red.' :
        b.b && !b.a ? 'Only <b>test_rounding</b> notices the missing <code>round()</code>: the other inputs give whole numbers. <b>One test per tricky case</b> is how you find this kind of bug.' :
        b.c && !b.a && !b.b ? 'Without <code>pytest.raises</code>, nobody would notice that bad input is now silently accepted. <b>Test the error paths too.</b>' :
        'Press ▶ Run to see real pytest output. Read the <b>E</b> lines: pytest shows the values on both sides of <code>==</code>.';
    }
    root.append(h('div', { class: 'py-w-row' }, kit.toggle('bug: forget / 100', (v) => { b.a = v; draw(); }), kit.toggle('bug: forget round()', (v) => { b.b = v; draw(); }), kit.toggle('bug: forget range check', (v) => { b.c = v; draw(); })), grid, box, note);
    draw();
  };

  // ------------------------------------------------------------------
  // 2. Async timeline: one by one vs gather vs a Semaphore limit
  // ------------------------------------------------------------------
  const JOBS = [['report', 3], ['emails', 1], ['photos', 4], ['backup', 5], ['invoices', 2]];
  SD.pyAsyncPlan = (limit) => {               // limit 1 = one by one, 0 = no limit
    const n = limit || JOBS.length, slots = new Array(n).fill(0);
    return JOBS.map(([name, d], i) => {
      let j = 0;
      slots.forEach((t, k) => { if (t < slots[j]) j = k; });
      const s = slots[j];
      slots[j] = s + d;
      return { name, i, s, e: s + d };
    });
  };
  SD.pyAsyncCode = (mode) => {
    const head = 'import asyncio, time\n\nJOBS = [("report", 3), ("emails", 1), ("photos", 4), ("backup", 5), ("invoices", 2)]\nSPEED = 0.1      # 1 "second" in this demo = 0.1 real seconds\nstart = time.perf_counter()\n\ndef now():\n    return round((time.perf_counter() - start) / SPEED)\n\n';
    const job = (lim) => `async def job(name, secs${lim ? ', limit' : ''}):\n` + (lim ? '    async with limit:                 # wait for a free slot\n        t0 = now()\n        await asyncio.sleep(secs * SPEED)\n        print(f"{name:9} {t0}s → {now()}s")\n' : '    t0 = now()\n    await asyncio.sleep(secs * SPEED)     # waiting: other jobs can run now\n    print(f"{name:9} {t0}s → {now()}s")\n');
    const main = mode === 'seq' ? 'async def main():\n    for name, secs in JOBS:\n        await job(name, secs)             # wait for each job before the next\n' :
      mode === 'all' ? 'async def main():\n    await asyncio.gather(*(job(n, s) for n, s in JOBS))   # start all at once\n' :
      `async def main():\n    limit = asyncio.Semaphore(${mode})          # at most ${mode} jobs at the same time\n    await asyncio.gather(*(job(n, s, limit) for n, s in JOBS))\n`;
    return head + job(mode !== 'seq' && mode !== 'all') + '\n' + main + '    print("total:", now(), "s")\n\nasyncio.run(main())';
  };
  SD.pyAsyncExpect = (mode) => {
    const plan = SD.pyAsyncPlan(mode === 'seq' ? 1 : mode === 'all' ? 0 : +mode);
    const lines = plan.slice().sort((x, y) => x.e - y.e || x.i - y.i).map((p) => `${p.name.padEnd(9)} ${p.s}s → ${p.e}s`);
    return lines.join('\n') + `\ntotal: ${Math.max(...plan.map((p) => p.e))} s`;
  };
  W.asynctimeline = (root) => {
    let mode = 'seq';
    const chart = h('div', { class: 'py-gantt' }), stats = h('div', { class: 'py-w-row' }), box = h('div'), note = h('div', { class: 'w-note' });
    const tTotal = kit.stat('total time', ''), tBusy = kit.stat('work done', '15 s');
    function draw() {
      const plan = SD.pyAsyncPlan(mode === 'seq' ? 1 : mode === 'all' ? 0 : +mode);
      const total = Math.max(...plan.map((p) => p.e)), max = 15;
      chart.innerHTML = '';
      plan.forEach((p) => chart.append(h('div', { class: 'py-gantt-row' }, h('span', { class: 'py-gantt-name' }, p.name),
        h('div', { class: 'py-gantt-track' }, h('div', { class: 'py-gantt-bar', style: { left: (p.s / max * 100) + '%', width: (((p.e - p.s) / max) * 100) + '%' } }, `${p.s}→${p.e}s`)))));
      chart.append(h('div', { class: 'py-gantt-row' }, h('span', { class: 'py-gantt-name' }), h('div', { class: 'py-gantt-track py-gantt-axis' }, h('div', { class: 'py-gantt-end', style: { left: (total / max * 100) + '%' } }, `done at ${total}s`))));
      tTotal.set(total + ' s');
      box.innerHTML = '';
      box.append(SD.pyCode(SD.pyAsyncCode(mode), 'py', SD.pyAsyncExpect(mode)));
      note.innerHTML = mode === 'seq' ? 'One by one: the program sits idle while each job waits. Total = 3+1+4+5+2 = <b>15 s</b>.' :
        mode === 'all' ? 'All at once: while one job waits, the others run. Total = the <b>longest</b> job (5 s). But 1,000 jobs at once could overload the server you call.' :
        `A Semaphore lets only ${mode} jobs run together. A job starts as soon as a slot is free. Real code uses this to be polite to APIs (rate limits) — still much faster than one by one.`;
    }
    root.append(h('div', { class: 'py-w-row' }, kit.pills([['seq', 'one by one'], ['2', 'limit 2'], ['3', 'limit 3'], ['all', 'gather all']], mode, (v) => { mode = v; draw(); })),
      chart, h('div', { class: 'py-w-row' }, tTotal, tBusy), box, note);
    draw();
  };

  // ------------------------------------------------------------------
  // 3. HTTP simulator: status codes and what your code should do
  // ------------------------------------------------------------------
  const HTTP = {
    ok: ['200 OK', [[200, '{"id": 7, "name": "Asha"}']], 'Success. <code>r.json()</code> turns the JSON text into a dict.'],
    nf: ['404 Not Found', [[404, '']], 'The user does not exist. That is an <b>answer</b>, not a failure — return None and move on. Never retry a 404.'],
    rl: ['429 then 200', [[429, '', 3], [200, '{"id": 7, "name": "Asha"}']], '429 = “too many requests”. The server says how long to wait in the <code>Retry-After</code> header. Respect it, then retry.'],
    se: ['500, 503, 200', [[500, ''], [503, ''], [200, '{"id": 7, "name": "Asha"}']], '5xx = the server had a problem. It may work a moment later: retry with a growing wait (2, 4, 8 s…).'],
    to: ['timeout ×3', [['timeout'], ['timeout'], ['timeout']], 'No answer at all. Always pass <code>timeout=</code> — without it, requests can wait <b>forever</b>. After a few tries, give up loudly.'],
    au: ['401 Unauthorized', [[401, '']], '4xx (except 404/429) = <b>your</b> request is wrong: a bad API key, a missing field. Retrying will not help — stop and show the error.'],
  };
  SD.pyHttpCode = (key) => {
    const server = HTTP[key][1].map((r) => r[0] === 'timeout' ? '"timeout"' : `Response(${r[0]}${r[1] ? `, '${r[1]}'` : ''}${r[2] ? `, headers={"Retry-After": "${r[2]}"}` : ''})`).join(',\n          ');
    return `import json

class HTTPError(Exception): pass
class Timeout(Exception): pass

class Response:                       # a tiny stand-in for requests.Response
    def __init__(self, status, text="", headers=None):
        self.status_code, self.text, self.headers = status, text, headers or {}
    def json(self):
        return json.loads(self.text)
    def raise_for_status(self):
        if self.status_code >= 400:
            raise HTTPError(f"{self.status_code} error")

# What the fake server answers, call by call:
SERVER = [${server}]

def get(url, timeout):                # a stand-in for requests.get
    r = SERVER.pop(0)
    if r == "timeout":
        raise Timeout(f"no answer in {timeout}s")
    return r

def fetch_user(user_id, tries=3):
    for attempt in range(1, tries + 1):
        try:
            r = get(f"https://api.example.com/users/{user_id}", timeout=5)
        except Timeout as e:
            print(f"try {attempt}: timeout ({e})")
            continue
        print(f"try {attempt}: {r.status_code}")
        if r.status_code == 404:
            return None                          # no such user: an answer, not a failure
        if r.status_code == 429 or r.status_code >= 500:
            wait = int(r.headers.get("Retry-After", 2 ** attempt))
            print(f"  wait {wait}s, then retry")    # real code: time.sleep(wait)
            continue
        r.raise_for_status()                     # 400, 401, 403… → stop with an error
        return r.json()
    raise RuntimeError(f"gave up after {tries} tries")

try:
    print(fetch_user(7))
except Exception as e:
    print(f"ERROR {type(e).__name__}: {e}")`;
  };
  SD.pyHttpExpect = (key) => {
    const out = [];
    const rs = HTTP[key][1];
    for (let a = 1; a <= 3; a++) {
      const r = rs[a - 1];
      if (r[0] === 'timeout') { out.push(`try ${a}: timeout (no answer in 5s)`); continue; }
      out.push(`try ${a}: ${r[0]}`);
      if (r[0] === 404) return out.concat('None').join('\n');
      if (r[0] === 429 || r[0] >= 500) { out.push(`  wait ${r[2] || 2 ** a}s, then retry`); continue; }
      if (r[0] >= 400) return out.concat(`ERROR HTTPError: ${r[0]} error`).join('\n');
      return out.concat("{'id': 7, 'name': 'Asha'}").join('\n');
    }
    return out.concat('ERROR RuntimeError: gave up after 3 tries').join('\n');
  };
  W.httpsim = (root) => {
    let key = 'ok';
    const flow = h('div', { class: 'py-chips' }), box = h('div'), note = h('div', { class: 'w-note' });
    function draw() {
      flow.innerHTML = '';
      HTTP[key][1].forEach((r, i) => {
        const s = r[0], cls = s === 'timeout' || s >= 500 ? 'bad' : s >= 400 ? 'warn' : 'good';
        flow.append(h('span', { class: 'py-http ' + cls }, `call ${i + 1}: ${s === 'timeout' ? '⏳ timeout' : s}`));
      });
      box.innerHTML = '';
      box.append(SD.pyCode(SD.pyHttpCode(key), 'py', SD.pyHttpExpect(key)));
      note.innerHTML = HTTP[key][2];
    }
    root.append(h('div', { class: 'py-w-row' }, kit.pills(Object.keys(HTTP).map((k) => [k, HTTP[k][0]]), key, (v) => { key = v; draw(); })), h('div', { class: 'mini-title' }, 'What the server answers'), flow, box, note);
    draw();
  };

  // ------------------------------------------------------------------
  // 4. argparse: type a command line, see what your script receives
  // ------------------------------------------------------------------
  const ARGS = [
    'report sales.csv',
    'report sales.csv --top 5 -v',
    'report sales.csv --region north',
    'report --top 5',
    'report sales.csv --top five',
    'report sales.csv --region moon',
    'report -h',
  ];
  SD.pyArgCode = (cmd) => `import argparse, shlex

parser = argparse.ArgumentParser(prog="report", description="Summarise a sales CSV.")
parser.add_argument("file", help="CSV file to read")
parser.add_argument("--top", type=int, default=3, help="how many rows to show")
parser.add_argument("--region", choices=["north", "south", "east", "west"])
parser.add_argument("-v", "--verbose", action="store_true", help="print more detail")

# In a real script: args = parser.parse_args()  (it reads sys.argv)
command = ${JSON.stringify(cmd)}
try:
    args = parser.parse_args(shlex.split(command)[1:])
    print(args)
    print("top rows:", args.top, "| verbose:", args.verbose)
except SystemExit as e:
    print("exit code:", e.code)`;
  W.argplay = (root) => {
    const input = h('input', { type: 'text', value: ARGS[1], class: 'iq-search py-mono' });
    const box = h('div'), note = h('div', { class: 'w-note' });
    function draw() {
      box.innerHTML = '';
      box.append(SD.pyCode(SD.pyArgCode(input.value.trim() || 'report'), 'py', null));
      note.innerHTML = 'Press <b>▶ Run</b>. argparse checks the types and choices for you, writes the error message, and exits with code <b>2</b>. <code>-h</code> prints help made from your <code>help=</code> texts and exits with code <b>0</b>.';
    }
    input.addEventListener('input', draw);
    root.append(h('div', { class: 'py-chips' }, ARGS.map((a) => h('button', { type: 'button', class: 'py-chip', onclick: () => { input.value = a; draw(); } }, a))),
      h('div', { class: 'py-w-row' }, h('span', { class: 'py-mono' }, '$'), input), box, note);
    draw();
  };
  SD.pyArgPresets = ARGS;
})(window.SD);
